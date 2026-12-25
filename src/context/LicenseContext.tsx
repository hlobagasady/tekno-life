import React, { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import { useAuth } from './AuthContext';
import { supabase } from '../lib/supabase';
import {
  APP_CODE_PREFIX,
  LICENSE_WARN_DAYS,
  TRIAL_DAYS,
  TRIAL_MAX_GOALS,
  TRIAL_MAX_HABITS,
  TRIAL_MAX_TODOS,
  addDaysIso,
  daysBetweenNow,
  getOrInitTrialStartedAt,
  type LicensePlan,
  type LicenseStatus,
  type UserCloudLicenseRow,
} from '../lib/license';

interface RedeemResult {
  ok: boolean;
  error?: string;
  plan?: '6_months' | 'yearly';
}

interface LicenseContextValue {
  plan: LicensePlan;
  status: LicenseStatus;
  daysRemaining: number | null;
  expiresAt: string | null;
  licenseCode: string | null;
  isReadOnly: boolean;
  isExpiringSoon: boolean;
  isAdmin: boolean;
  canExport: boolean;
  loadingLicense: boolean;
  modalOpen: boolean;
  modalReason: string | null;
  openLicenseModal: (reason?: string) => void;
  closeLicenseModal: () => void;
  requireWritable: (actionLabel?: string) => boolean;
  canAddTodo: (currentCount: number) => boolean;
  canAddHabit: (currentCount: number) => boolean;
  canAddGoal: (currentCount: number) => boolean;
  redeemLicenseCode: (code: string) => Promise<RedeemResult>;
  refreshLicense: () => Promise<void>;
}

const LicenseContext = createContext<LicenseContextValue | undefined>(undefined);

export function LicenseProvider({ children }: { children: React.ReactNode }) {
  const { user } = useAuth();
  const [cloudLicense, setCloudLicense] = useState<UserCloudLicenseRow | null>(null);
  const [isAdmin, setIsAdmin] = useState(false);
  const [loadingLicense, setLoadingLicense] = useState(false);
  const [modalOpen, setModalOpen] = useState(false);
  const [modalReason, setModalReason] = useState<string | null>(null);

  const trialStartedAt = useMemo(
    () => getOrInitTrialStartedAt(user?.created_at ?? null),
    [user?.created_at]
  );

  const refreshLicense = useCallback(async () => {
    if (!supabase || !user) {
      setCloudLicense(null);
      setIsAdmin(false);
      return;
    }

    setLoadingLicense(true);
    try {
      const [{ data: licRow }, { data: adminFlag }] = await Promise.all([
        supabase
          .from('user_licenses')
          .select('*')
          .eq('user_id', user.id)
          .maybeSingle(),
        supabase.rpc('is_app_admin'),
      ]);

      setCloudLicense((licRow as UserCloudLicenseRow | null) ?? null);
      setIsAdmin(Boolean(adminFlag));
    } catch {
      // Tetap graceful saat offline
    } finally {
      setLoadingLicense(false);
    }
  }, [user]);

  useEffect(() => {
    void refreshLicense();
  }, [refreshLicense]);

  // Prioritas: Cloud License (6 Bulan / 1 Tahun) -> Trial 7 Hari
  const derived = useMemo(() => {
    if (cloudLicense && cloudLicense.expires_at) {
      const remaining = daysBetweenNow(cloudLicense.expires_at);
      const expired = remaining <= 0;
      const expiringSoon = !expired && remaining <= LICENSE_WARN_DAYS;
      const status: LicenseStatus = expired
        ? 'expired'
        : expiringSoon
        ? 'expiring_soon'
        : 'active';

      return {
        plan: (cloudLicense.plan === '6_months' ? '6_months' : 'yearly') as LicensePlan,
        status,
        daysRemaining: Math.max(0, remaining),
        expiresAt: cloudLicense.expires_at,
        licenseCode: cloudLicense.license_code,
        isReadOnly: expired,
        isExpiringSoon: expiringSoon,
        canExport: !expired,
      };
    }

    const trialEndsAt = addDaysIso(trialStartedAt, TRIAL_DAYS);
    const remaining = daysBetweenNow(trialEndsAt);
    const expired = remaining <= 0;

    return {
      plan: 'trial' as LicensePlan,
      status: (expired ? 'expired' : 'active') as LicenseStatus,
      daysRemaining: Math.max(0, remaining),
      expiresAt: trialEndsAt,
      licenseCode: null,
      isReadOnly: expired,
      isExpiringSoon: false,
      canExport: false,
    };
  }, [cloudLicense, trialStartedAt]);

  const openLicenseModal = useCallback((reason?: string) => {
    setModalReason(reason ?? null);
    setModalOpen(true);
  }, []);

  const closeLicenseModal = useCallback(() => {
    setModalOpen(false);
    setModalReason(null);
  }, []);

  const requireWritable = useCallback(
    (actionLabel?: string) => {
      if (!derived.isReadOnly) return true;
      const msg =
        derived.plan !== 'trial'
          ? `Masa aktif lisensi ${derived.plan === '6_months' ? '6 Bulan' : '1 Tahun'} kamu sudah berakhir. Perpanjang untuk ${actionLabel || 'menyimpan perubahan'}.`
          : `Masa Trial 7 Hari telah berakhir (Mode Baca-Saja). Aktifkan lisensi untuk ${actionLabel || 'melanjutkan'}.`;
      openLicenseModal(msg);
      return false;
    },
    [derived.isReadOnly, derived.plan, openLicenseModal]
  );

  const canAddTodo = useCallback(
    (currentCount: number) => {
      if (!requireWritable('menambah tugas')) return false;
      if (derived.plan === 'trial' && currentCount >= TRIAL_MAX_TODOS) {
        openLicenseModal(
          `Batas Trial tercapai (maks. ${TRIAL_MAX_TODOS} tugas). Upgrade ke paket 6 Bulan atau 1 Tahun untuk tugas tanpa batas.`
        );
        return false;
      }
      return true;
    },
    [derived.plan, requireWritable, openLicenseModal]
  );

  const canAddHabit = useCallback(
    (currentCount: number) => {
      if (!requireWritable('menambah habit')) return false;
      if (derived.plan === 'trial' && currentCount >= TRIAL_MAX_HABITS) {
        openLicenseModal(
          `Batas Trial tercapai (maks. ${TRIAL_MAX_HABITS} habit). Upgrade ke paket 6 Bulan atau 1 Tahun untuk habit tanpa batas.`
        );
        return false;
      }
      return true;
    },
    [derived.plan, requireWritable, openLicenseModal]
  );

  const canAddGoal = useCallback(
    (currentCount: number) => {
      if (!requireWritable('menambah target hidup')) return false;
      if (derived.plan === 'trial' && currentCount >= TRIAL_MAX_GOALS) {
        openLicenseModal(
          `Batas Trial tercapai (maks. ${TRIAL_MAX_GOALS} target hidup). Upgrade ke paket 6 Bulan atau 1 Tahun untuk target tanpa batas.`
        );
        return false;
      }
      return true;
    },
    [derived.plan, requireWritable, openLicenseModal]
  );

  const redeemLicenseCode = useCallback(
    async (rawCode: string): Promise<RedeemResult> => {
      const code = rawCode.trim().toUpperCase();
      if (!code) {
        return { ok: false, error: 'Masukkan kode lisensi terlebih dahulu.' };
      }

      if (!supabase) {
        return {
          ok: false,
          error: 'Supabase belum terkonfigurasi. Hubungkan Supabase untuk memvalidasi kode lisensi.',
        };
      }

      const isSixMonthsPrefix = code.startsWith(`${APP_CODE_PREFIX}-6M-`);
      const isYearlyPrefix = code.startsWith(`${APP_CODE_PREFIX}-YR-`);

      if (!isSixMonthsPrefix && !isYearlyPrefix) {
        return {
          ok: false,
          error: `Format kode tidak dikenali. Gunakan format ${APP_CODE_PREFIX}-6M-XXXXXXXX atau ${APP_CODE_PREFIX}-YR-XXXXXXXX.`,
        };
      }

      if (!user) {
        return {
          ok: false,
          error: 'Silakan login atau daftar akun email terlebih dahulu untuk mengaktifkan lisensi Cloud.',
        };
      }

      const { data, error } = await supabase.rpc('redeem_cloud_license', {
        p_code: code,
      });

      if (error) {
        return { ok: false, error: error.message };
      }

      const res = data as { ok?: boolean; error?: string; plan?: '6_months' | 'yearly' } | null;
      if (!res?.ok) {
        return { ok: false, error: res?.error || 'Gagal mengaktifkan kode lisensi.' };
      }

      await refreshLicense();
      return { ok: true, plan: res.plan };
    },
    [user, refreshLicense]
  );

  return (
    <LicenseContext.Provider
      value={{
        ...derived,
        isAdmin,
        loadingLicense,
        modalOpen,
        modalReason,
        openLicenseModal,
        closeLicenseModal,
        requireWritable,
        canAddTodo,
        canAddHabit,
        canAddGoal,
        redeemLicenseCode,
        refreshLicense,
      }}
    >
      {children}
    </LicenseContext.Provider>
  );
}

export function useLicense() {
  const ctx = useContext(LicenseContext);
  if (!ctx) throw new Error('useLicense must be used inside LicenseProvider');
  return ctx;
}
