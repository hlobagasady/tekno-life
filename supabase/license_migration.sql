-- TeknoLife — Licensing & Admin RPC Migration (Trial / 6 Bulan Cloud / 1 Tahun Cloud)
-- Jalankan script ini di Supabase SQL Editor SETELAH supabase/schema.sql.

CREATE EXTENSION IF NOT EXISTS "uuid-ossp";

-- 1. Tabel Admin Aplikasi
CREATE TABLE IF NOT EXISTS public.app_admins (
  email TEXT PRIMARY KEY,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 2. Tabel Kunci Lisensi (6 Bulan & 1 Tahun Cloud)
CREATE TABLE IF NOT EXISTS public.license_keys (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  code TEXT NOT NULL UNIQUE,
  plan TEXT NOT NULL CHECK (plan IN ('6_months', 'yearly')),
  is_used BOOLEAN NOT NULL DEFAULT FALSE,
  used_email TEXT,
  used_by UUID REFERENCES auth.users(id) ON DELETE SET NULL,
  notes TEXT DEFAULT '',
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- Hapus baris lama ber-plan 'lifetime' (jika ada) sebelum memperbarui constraint
ALTER TABLE public.license_keys DROP CONSTRAINT IF EXISTS license_keys_plan_check;
DELETE FROM public.license_keys WHERE plan NOT IN ('6_months', 'yearly');
ALTER TABLE public.license_keys ADD CONSTRAINT license_keys_plan_check CHECK (plan IN ('6_months', 'yearly'));

-- 3. Tabel Lisensi Cloud per User (6 Bulan & 1 Tahun)
CREATE TABLE IF NOT EXISTS public.user_licenses (
  user_id UUID PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  email TEXT,
  plan TEXT NOT NULL DEFAULT 'yearly' CHECK (plan IN ('6_months', 'yearly')),
  license_code TEXT,
  starts_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  expires_at TIMESTAMPTZ NOT NULL,
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

ALTER TABLE public.user_licenses DROP CONSTRAINT IF EXISTS user_licenses_plan_check;
ALTER TABLE public.user_licenses ADD CONSTRAINT user_licenses_plan_check CHECK (plan IN ('6_months', 'yearly'));

-- Indexes
CREATE INDEX IF NOT EXISTS idx_license_keys_plan_created ON public.license_keys (plan, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_license_keys_code ON public.license_keys (code);
CREATE INDEX IF NOT EXISTS idx_user_licenses_expires ON public.user_licenses (expires_at DESC);

-- Helper function: cek apakah user saat ini adalah admin
CREATE OR REPLACE FUNCTION public.is_app_admin()
RETURNS BOOLEAN
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT EXISTS (
    SELECT 1
    FROM public.app_admins a
    WHERE lower(a.email) = lower(coalesce(auth.jwt() ->> 'email', ''))
  );
$$;

-- Aktifkan RLS pada semua tabel lisensi
ALTER TABLE public.app_admins ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.license_keys ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.user_licenses ENABLE ROW LEVEL SECURITY;

-- Policies app_admins
DROP POLICY IF EXISTS "Admins read app_admins" ON public.app_admins;
CREATE POLICY "Admins read app_admins"
  ON public.app_admins
  FOR SELECT
  USING (public.is_app_admin());

-- Policies license_keys (hanya admin yang dapat melihat & mengelola langsung)
DROP POLICY IF EXISTS "Admins manage license_keys" ON public.license_keys;
CREATE POLICY "Admins manage license_keys"
  ON public.license_keys
  FOR ALL
  USING (public.is_app_admin())
  WITH CHECK (public.is_app_admin());

-- Policies user_licenses (user membaca miliknya sendiri, admin dapat membaca semua)
DROP POLICY IF EXISTS "Users read own license" ON public.user_licenses;
CREATE POLICY "Users read own license"
  ON public.user_licenses
  FOR SELECT
  USING (auth.uid() = user_id OR public.is_app_admin());

-- RPC: Redeem Lisensi Cloud (6 Bulan / 1 Tahun, butuh login)
-- Jika masih aktif, masa berlaku diperpanjang 180 hari (6_months) atau 365 hari (yearly).
CREATE OR REPLACE FUNCTION public.redeem_cloud_license(p_code TEXT)
RETURNS JSONB
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_uid UUID := auth.uid();
  v_email TEXT := coalesce(auth.jwt() ->> 'email', '');
  v_clean_code TEXT := upper(trim(coalesce(p_code, '')));
  v_key public.license_keys%ROWTYPE;
  v_existing public.user_licenses%ROWTYPE;
  v_duration INTERVAL;
  v_new_expiry TIMESTAMPTZ;
BEGIN
  IF v_uid IS NULL THEN
    RETURN jsonb_build_object('ok', false, 'error', 'Silakan masuk akun email terlebih dahulu untuk mengaktifkan lisensi Cloud.');
  END IF;

  IF v_clean_code = '' THEN
    RETURN jsonb_build_object('ok', false, 'error', 'Kode lisensi tidak boleh kosong.');
  END IF;

  SELECT * INTO v_key
  FROM public.license_keys
  WHERE upper(code) = v_clean_code
  FOR UPDATE;

  IF NOT FOUND THEN
    RETURN jsonb_build_object('ok', false, 'error', 'Kode lisensi tidak ditemukan.');
  END IF;

  IF v_key.plan NOT IN ('6_months', 'yearly') THEN
    RETURN jsonb_build_object('ok', false, 'error', 'Kode lisensi ini tidak valid untuk paket Cloud.');
  END IF;

  IF v_key.is_used THEN
    RETURN jsonb_build_object('ok', false, 'error', 'Kode lisensi ini sudah pernah digunakan.');
  END IF;

  v_duration := CASE WHEN v_key.plan = '6_months' THEN INTERVAL '180 days' ELSE INTERVAL '365 days' END;

  SELECT * INTO v_existing
  FROM public.user_licenses
  WHERE user_id = v_uid
  FOR UPDATE;

  IF FOUND AND v_existing.expires_at > NOW() THEN
    v_new_expiry := v_existing.expires_at + v_duration;
  ELSE
    v_new_expiry := NOW() + v_duration;
  END IF;

  INSERT INTO public.user_licenses (user_id, email, plan, license_code, starts_at, expires_at, updated_at)
  VALUES (v_uid, v_email, v_key.plan, v_clean_code, NOW(), v_new_expiry, NOW())
  ON CONFLICT (user_id) DO UPDATE
  SET
    email = EXCLUDED.email,
    plan = EXCLUDED.plan,
    license_code = EXCLUDED.license_code,
    expires_at = EXCLUDED.expires_at,
    updated_at = NOW();

  UPDATE public.license_keys
  SET
    is_used = TRUE,
    used_email = v_email,
    used_by = v_uid
  WHERE id = v_key.id;

  RETURN jsonb_build_object(
    'ok', true,
    'plan', v_key.plan,
    'expires_at', v_new_expiry
  );
END;
$$;

-- RPC: Admin Generate Bulk License Keys (LIFE-6M-XXXXXXXX / LIFE-YR-XXXXXXXX)
CREATE OR REPLACE FUNCTION public.admin_generate_license_keys(
  p_plan TEXT,
  p_count INTEGER DEFAULT 1,
  p_notes TEXT DEFAULT ''
)
RETURNS SETOF public.license_keys
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_prefix TEXT;
  v_i INTEGER;
  v_code TEXT;
  v_inserted public.license_keys%ROWTYPE;
  v_safe_count INTEGER := greatest(1, least(coalesce(p_count, 1), 100));
BEGIN
  IF NOT public.is_app_admin() THEN
    RAISE EXCEPTION 'Akses ditolak: hanya admin yang dapat membuat kode lisensi.';
  END IF;

  IF p_plan NOT IN ('6_months', 'yearly') THEN
    RAISE EXCEPTION 'Plan tidak valid. Gunakan 6_months atau yearly.';
  END IF;

  v_prefix := CASE WHEN p_plan = '6_months' THEN 'LIFE-6M-' ELSE 'LIFE-YR-' END;

  FOR v_i IN 1..v_safe_count LOOP
    LOOP
      v_code := v_prefix || upper(substring(replace(gen_random_uuid()::text, '-', '') from 1 for 8));
      EXIT WHEN NOT EXISTS (SELECT 1 FROM public.license_keys WHERE code = v_code);
    END LOOP;

    INSERT INTO public.license_keys (code, plan, notes)
    VALUES (
      v_code,
      p_plan,
      coalesce(p_notes, '')
    )
    RETURNING * INTO v_inserted;

    RETURN NEXT v_inserted;
  END LOOP;
END;
$$;

-- Mandatory GRANTs
GRANT USAGE ON SCHEMA public TO anon, authenticated;
GRANT SELECT ON TABLE public.app_admins TO authenticated;
GRANT ALL ON TABLE public.license_keys TO authenticated;
GRANT SELECT ON TABLE public.user_licenses TO authenticated;

GRANT EXECUTE ON FUNCTION public.is_app_admin() TO anon, authenticated;
GRANT EXECUTE ON FUNCTION public.redeem_cloud_license(TEXT) TO authenticated;
GRANT EXECUTE ON FUNCTION public.admin_generate_license_keys(TEXT, INTEGER, TEXT) TO authenticated;

-- Daftarkan email admin kamu di bawah ini (hapus tanda komentar lalu jalankan):
-- INSERT INTO public.app_admins (email) VALUES ('admin@teknotemu.com') ON CONFLICT (email) DO NOTHING;
