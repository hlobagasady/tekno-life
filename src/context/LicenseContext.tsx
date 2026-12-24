import React, { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import { useAuth } from './AuthContext';
import { supabase } from '../lib/supabase';
import {
  APP_CODE_PREFIX,
  TRIAL_DAYS,
  TRIAL_MAX_GOALS,
  TRIAL_MAX_HABITS,
  TRIAL_MAX_TODOS,
  YEARLY_WARN_DAYS,
  addDaysIso,
  clearLocalLifetimeLicense,
  daysBetweenNow,
  getOrCreateDeviceId,
  getOrInitTrialStartedAt,
  loadLocalLifetimeLicense,
  saveLocalLifetimeLicense,
  type LicensePlan,
  type LicenseStatus,
  type LocalLifetimeLicense,
  type UserCloudLicenseRow,
} from '../lib/license';

interface RedeemResult {
  ok: boolean;
  error?: string;
  plan?: 'yearly' | 'lifetime';
}

interface LicenseContextValue {
  plan: LicensePlan;
  status: LicenseStatus;
  daysRemaining: number | null;
  expiresAt: string | null;
  licenseCode: string | null;
  isLifetimeLocal: boolean;
  isReadOnly: boolean;
  isExpiringSoon: boolean;
  isAdmin: boolean;
  canExport: boolean;
  deviceId: string;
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
  const deviceId = useMemo(() => getOrCreateDeviceId(), []);
  const [cloudLicense, setCloudLicense] = useState<UserCloudLicenseRow | null>(null);
  const [localLifetime, setLocalLifetime] = useState<LocalLifetimeLicense | null>(() =>
    loadLocalLifetimeLicense()
  );
  const [isAdmin, setIsAdmin] = useState(false);
  const [loadingLicense, setLoadingLicense] = useState(false);
  const [modalOpen, setModalOpen] = useState(false);
  const [modalReason, setModalReason] = useState<string | null>(null);

  const trialStartedAt = useMemo(
    () => getOrInitTrialStartedAt(user?.created_at ?? null),
    [user?.created_at]
  );

  const refreshLicense = useCallback(async () => {
    const localStored = loadLocalLifetimeLicense();
    setLocalLifetime(localStored);

    if (!supabase) {
      setCloudLicense(null);
      setIsAdmin(false);
      return;
    }

    setLoadingLicense(true);
    try {
      // 1. Jika ada user login, cek user_licenses & status admin
      if (user) {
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
      } else {
        setCloudLicense(null);
        setIsAdmin(false);
      }

      // 2. Verifikasi ringan jika ada lisensi Lifetime Lokal di perangkat ini
      if (localStored) {
        const { data: verifyData, error: verifyErr } = await supabase.rpc(
          'verify_lifetime_device',
          {
            p_code: localStored.code,
            p_device_id: deviceId,
          }
        );

        if (!verifyErr && verifyData && typeof verifyData === 'object') {
          const result = verifyData as { valid?: boolean; reason?: string };
          if (result.valid === false && result.reason === 'device_reset') {
            clearLocalLifetimeLicense();
            setLocalLifetime(null);
          }
        }
      }
    } catch {
      // Tetap graceful saat offline
    } finally {
      setLoadingLicense(false);
    }
  }, [user, deviceId]);

  useEffect(() => {
    void refreshLicense();
  }, [refreshLicense]);

  // Prioritas: Yearly Cloud -> Lifetime Lokal -> Trial 7 Hari
  const derived = useMemo(() => {
    if (cloudLicense && cloudLicense.expires_at) {
      const remaining = daysBetweenNow(cloudLicense.expires_at);
      const expired = remaining <= 0;
      const expiringSoon = !expired && remaining <= YEARLY_WARN_DAYS;
      const status: LicenseStatus = expired
        ? 'expired'
        : expiringSoon
        ? 'expiring_soon'
        : 'active';

      return {
        plan: 'yearly' as LicensePlan,
        status,
        daysRemaining: Math.max(0, remaining),
        expiresAt: cloudLicense.expires_at,
        licenseCode: cloudLicense.license_code,
        isLifetimeLocal: false,
        isReadOnly: expired,
        isExpiringSoon: expiringSoon,
        canExport: !expired,
      };
    }

    if (localLifetime) {
      return {
        plan: 'lifetime' as LicensePlan,
        status: 'active' as LicenseStatus,
        daysRemaining: null,
        expiresAt: null,
        licenseCode: localLifetime.code,
        isLifetimeLocal: true,
        isReadOnly: false,
        isExpiringSoon: false,
        canExport: true,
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
      isLifetimeLocal: false,
      isReadOnly: expired,
      isExpiringSoon: false,
      canExport: false,
    };
  }, [cloudLicense, localLifetime, trialStartedAt]);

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
        derived.plan === 'yearly'
          ? `Lisensi 1 Tahun kamu sudah berakhir. Perpanjang untuk ${actionLabel || 'menyimpan perubahan'}.`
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
          `Batas Trial tercapai (maks. ${TRIAL_MAX_TODOS} tugas). Upgrade ke 1 Tahun atau Lifetime untuk tugas tanpa batas.`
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
          `Batas Trial tercapai (maks. ${TRIAL_MAX_HABITS} habit). Upgrade ke 1 Tahun atau Lifetime untuk habit tanpa batas.`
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
          `Batas Trial tercapai (maks. ${TRIAL_MAX_GOALS} target hidup). Upgrade ke 1 Tahun atau Lifetime untuk target tanpa batas.`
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

      const isLifetimePrefix = code.startsWith(`${APP_CODE_PREFIX}-LT-`);
      const isYearlyPrefix = code.startsWith(`${APP_CODE_PREFIX}-YR-`);

      if (!isLifetimePrefix && !isYearlyPrefix) {
        return {
          ok: false,
          error: `Format kode tidak dikenali. Gunakan format ${APP_CODE_PREFIX}-YR-XXXXXXXX atau ${APP_CODE_PREFIX}-LT-XXXXXXXX.`,
        };
      }

      if (isLifetimePrefix) {
        const { data, error } = await supabase.rpc('redeem_lifetime_license', {
          p_code: code,
          p_device_id: deviceId,
        });

        if (error) {
          return { ok: false, error: error.message };
        }

        const res = data as { ok?: boolean; error?: string; code?: string } | null;
        if (!res?.ok) {
          return { ok: false, error: res?.error || 'Gagal mengaktifkan kode Lifetime.' };
        }

        const saved: LocalLifetimeLicense = {
          code: res.code || code,
          deviceId,
          activatedAt: new Date().toISOString(),
        };
        saveLocalLifetimeLicense(saved);
        setLocalLifetime(saved);
        await refreshLicense();
        return { ok: true, plan: 'lifetime' };
      }

      // Yearly Cloud
      if (!user) {
        return {
          ok: false,
          error: 'Kode 1 Tahun (Cloud) memerlukan login akun email terlebih dahulu.',
        };
      }

      const { data, error } = await supabase.rpc('redeem_yearly_license', {
        p_code: code,
      });

      if (error) {
        return { ok: false, error: error.message };
      }

      const res = data as { ok?: boolean; error?: string } | null;
      if (!res?.ok) {
        return { ok: false, error: res?.error || 'Gagal mengaktifkan kode 1 Tahun.' };
      }

      await refreshLicense();
      return { ok: true, plan: 'yearly' };
    },
    [deviceId, user, refreshLicense]
  );

  return (
    <LicenseContext.Provider
      value={{
        ...derived,
        isAdmin,
        deviceId,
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
