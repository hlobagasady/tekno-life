-- TeknoLife — Licensing & Admin RPC Migration
-- Jalankan script ini di Supabase SQL Editor SETELAH supabase/schema.sql.

CREATE EXTENSION IF NOT EXISTS "uuid-ossp";

-- 1. Tabel Admin Aplikasi
CREATE TABLE IF NOT EXISTS public.app_admins (
  email TEXT PRIMARY KEY,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 2. Tabel Kunci Lisensi (Yearly & Lifetime)
CREATE TABLE IF NOT EXISTS public.license_keys (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  code TEXT NOT NULL UNIQUE,
  plan TEXT NOT NULL CHECK (plan IN ('yearly', 'lifetime')),
  max_devices INTEGER NOT NULL DEFAULT 1 CHECK (max_devices >= 1),
  activated_devices JSONB NOT NULL DEFAULT '[]'::jsonb,
  is_used BOOLEAN NOT NULL DEFAULT FALSE,
  used_email TEXT,
  used_by UUID REFERENCES auth.users(id) ON DELETE SET NULL,
  notes TEXT DEFAULT '',
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 3. Tabel Lisensi Cloud per User (Yearly)
CREATE TABLE IF NOT EXISTS public.user_licenses (
  user_id UUID PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  email TEXT,
  plan TEXT NOT NULL DEFAULT 'yearly' CHECK (plan IN ('yearly')),
  license_code TEXT,
  starts_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  expires_at TIMESTAMPTZ NOT NULL,
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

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

-- RPC: Redeem Lisensi 1 Tahun (Cloud, butuh login)
-- Jika masih aktif, masa berlaku diperpanjang 365 hari dari expires_at saat ini.
CREATE OR REPLACE FUNCTION public.redeem_yearly_license(p_code TEXT)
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
  v_new_expiry TIMESTAMPTZ;
BEGIN
  IF v_uid IS NULL THEN
    RETURN jsonb_build_object('ok', false, 'error', 'Silakan masuk akun terlebih dahulu untuk mengaktifkan lisensi 1 Tahun (Cloud).');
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

  IF v_key.plan <> 'yearly' THEN
    RETURN jsonb_build_object('ok', false, 'error', 'Kode ini adalah kode Lifetime (Lokal). Gunakan aktivasi Lifetime tanpa akun.');
  END IF;

  IF v_key.is_used THEN
    RETURN jsonb_build_object('ok', false, 'error', 'Kode lisensi ini sudah pernah digunakan.');
  END IF;

  SELECT * INTO v_existing
  FROM public.user_licenses
  WHERE user_id = v_uid
  FOR UPDATE;

  IF FOUND AND v_existing.expires_at > NOW() THEN
    v_new_expiry := v_existing.expires_at + INTERVAL '365 days';
  ELSE
    v_new_expiry := NOW() + INTERVAL '365 days';
  END IF;

  INSERT INTO public.user_licenses (user_id, email, plan, license_code, starts_at, expires_at, updated_at)
  VALUES (v_uid, v_email, 'yearly', v_clean_code, NOW(), v_new_expiry, NOW())
  ON CONFLICT (user_id) DO UPDATE
  SET
    email = EXCLUDED.email,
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
    'plan', 'yearly',
    'expires_at', v_new_expiry
  );
END;
$$;

-- RPC: Redeem Lisensi Lifetime (Lokal, bisa anon tanpa akun)
CREATE OR REPLACE FUNCTION public.redeem_lifetime_license(p_code TEXT, p_device_id TEXT)
RETURNS JSONB
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_clean_code TEXT := upper(trim(coalesce(p_code, '')));
  v_device TEXT := trim(coalesce(p_device_id, ''));
  v_key public.license_keys%ROWTYPE;
  v_devices JSONB;
  v_count INTEGER;
BEGIN
  IF v_clean_code = '' OR v_device = '' THEN
    RETURN jsonb_build_object('ok', false, 'error', 'Kode lisensi dan ID perangkat wajib diisi.');
  END IF;

  SELECT * INTO v_key
  FROM public.license_keys
  WHERE upper(code) = v_clean_code
  FOR UPDATE;

  IF NOT FOUND THEN
    RETURN jsonb_build_object('ok', false, 'error', 'Kode lisensi tidak ditemukan.');
  END IF;

  IF v_key.plan <> 'lifetime' THEN
    RETURN jsonb_build_object('ok', false, 'error', 'Kode ini adalah kode 1 Tahun (Cloud). Silakan masuk akun untuk mengaktifkannya.');
  END IF;

  v_devices := coalesce(v_key.activated_devices, '[]'::jsonb);

  -- Jika perangkat ini sudah terdaftar, izinkan langsung (re-aktivasi di perangkat sama)
  IF v_devices ? v_device THEN
    RETURN jsonb_build_object(
      'ok', true,
      'plan', 'lifetime',
      'code', v_key.code,
      'max_devices', v_key.max_devices,
      'active_devices', jsonb_array_length(v_devices)
    );
  END IF;

  v_count := jsonb_array_length(v_devices);
  IF v_count >= v_key.max_devices THEN
    RETURN jsonb_build_object(
      'ok', false,
      'error', format('Batas perangkat (%s perangkat) untuk kode ini sudah penuh. Hubungi admin untuk reset perangkat.', v_key.max_devices)
    );
  END IF;

  v_devices := v_devices || jsonb_build_array(v_device);

  UPDATE public.license_keys
  SET
    activated_devices = v_devices,
    is_used = TRUE,
    used_email = coalesce(used_email, auth.jwt() ->> 'email')
  WHERE id = v_key.id;

  RETURN jsonb_build_object(
    'ok', true,
    'plan', 'lifetime',
    'code', v_key.code,
    'max_devices', v_key.max_devices,
    'active_devices', jsonb_array_length(v_devices)
  );
END;
$$;

-- RPC: Verifikasi ringan perangkat Lifetime (untuk mendeteksi jika admin mereset perangkat)
CREATE OR REPLACE FUNCTION public.verify_lifetime_device(p_code TEXT, p_device_id TEXT)
RETURNS JSONB
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_clean_code TEXT := upper(trim(coalesce(p_code, '')));
  v_device TEXT := trim(coalesce(p_device_id, ''));
  v_key public.license_keys%ROWTYPE;
BEGIN
  IF v_clean_code = '' OR v_device = '' THEN
    RETURN jsonb_build_object('valid', false, 'reason', 'missing_params');
  END IF;

  SELECT * INTO v_key
  FROM public.license_keys
  WHERE upper(code) = v_clean_code AND plan = 'lifetime';

  IF NOT FOUND THEN
    RETURN jsonb_build_object('valid', false, 'reason', 'not_found');
  END IF;

  IF coalesce(v_key.activated_devices, '[]'::jsonb) ? v_device THEN
    RETURN jsonb_build_object('valid', true);
  END IF;

  RETURN jsonb_build_object('valid', false, 'reason', 'device_reset');
END;
$$;

-- RPC: Admin Generate Bulk License Keys (LIFE-YR-XXXXXXXX / LIFE-LT-XXXXXXXX)
CREATE OR REPLACE FUNCTION public.admin_generate_license_keys(
  p_plan TEXT,
  p_count INTEGER DEFAULT 1,
  p_max_devices INTEGER DEFAULT 1,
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
  v_safe_devices INTEGER := greatest(1, least(coalesce(p_max_devices, 1), 10));
BEGIN
  IF NOT public.is_app_admin() THEN
    RAISE EXCEPTION 'Akses ditolak: hanya admin yang dapat membuat kode lisensi.';
  END IF;

  IF p_plan NOT IN ('yearly', 'lifetime') THEN
    RAISE EXCEPTION 'Plan tidak valid. Gunakan yearly atau lifetime.';
  END IF;

  v_prefix := CASE WHEN p_plan = 'yearly' THEN 'LIFE-YR-' ELSE 'LIFE-LT-' END;

  FOR v_i IN 1..v_safe_count LOOP
    LOOP
      v_code := v_prefix || upper(substring(replace(uuid_generate_v4()::text, '-', '') from 1 for 8));
      EXIT WHEN NOT EXISTS (SELECT 1 FROM public.license_keys WHERE code = v_code);
    END LOOP;

    INSERT INTO public.license_keys (code, plan, max_devices, notes)
    VALUES (
      v_code,
      p_plan,
      CASE WHEN p_plan = 'yearly' THEN 1 ELSE v_safe_devices END,
      coalesce(p_notes, '')
    )
    RETURNING * INTO v_inserted;

    RETURN NEXT v_inserted;
  END LOOP;
END;
$$;

-- RPC: Admin Reset Activated Devices untuk kode Lifetime
CREATE OR REPLACE FUNCTION public.admin_reset_lifetime_devices(p_key_id UUID)
RETURNS JSONB
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  IF NOT public.is_app_admin() THEN
    RAISE EXCEPTION 'Akses ditolak: hanya admin yang dapat mereset perangkat.';
  END IF;

  UPDATE public.license_keys
  SET
    activated_devices = '[]'::jsonb,
    is_used = FALSE
  WHERE id = p_key_id AND plan = 'lifetime';

  IF NOT FOUND THEN
    RETURN jsonb_build_object('ok', false, 'error', 'Kode Lifetime tidak ditemukan.');
  END IF;

  RETURN jsonb_build_object('ok', true);
END;
$$;

-- Mandatory GRANTs
GRANT USAGE ON SCHEMA public TO anon, authenticated;
GRANT SELECT ON TABLE public.app_admins TO authenticated;
GRANT ALL ON TABLE public.license_keys TO authenticated;
GRANT SELECT ON TABLE public.user_licenses TO authenticated;

GRANT EXECUTE ON FUNCTION public.is_app_admin() TO anon, authenticated;
GRANT EXECUTE ON FUNCTION public.redeem_yearly_license(TEXT) TO authenticated;
GRANT EXECUTE ON FUNCTION public.redeem_lifetime_license(TEXT, TEXT) TO anon, authenticated;
GRANT EXECUTE ON FUNCTION public.verify_lifetime_device(TEXT, TEXT) TO anon, authenticated;
GRANT EXECUTE ON FUNCTION public.admin_generate_license_keys(TEXT, INTEGER, INTEGER, TEXT) TO authenticated;
GRANT EXECUTE ON FUNCTION public.admin_reset_lifetime_devices(UUID) TO authenticated;

-- Daftarkan email admin kamu di bawah ini (hapus tanda komentar lalu jalankan):
-- INSERT INTO public.app_admins (email) VALUES ('admin@teknotemu.com') ON CONFLICT (email) DO NOTHING;
