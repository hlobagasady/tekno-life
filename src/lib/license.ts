export const APP_CODE_PREFIX = 'LIFE';
export const TRIAL_DAYS = 7;
export const YEARLY_WARN_DAYS = 14;

export const TRIAL_MAX_TODOS = 5;
export const TRIAL_MAX_HABITS = 3;
export const TRIAL_MAX_GOALS = 2;

export const YEARLY_NORMAL_PRICE = 'Rp199.000';
export const YEARLY_PROMO_PRICE = 'Rp99.000';
export const YEARLY_DISCOUNT_LABEL = 'HEMAT 50%';

export const LIFETIME_NORMAL_PRICE = 'Rp399.000';
export const LIFETIME_PROMO_PRICE = 'Rp179.000';
export const LIFETIME_DISCOUNT_LABEL = 'HEMAT 55%';

const DEVICE_ID_KEY = 'teknolife_device_id_v1';
const TRIAL_START_KEY = 'teknolife_trial_started_at_v1';
const LIFETIME_LOCAL_KEY = 'teknolife_lifetime_license_v1';

export type LicensePlan = 'trial' | 'yearly' | 'lifetime';
export type LicenseStatus = 'active' | 'expiring_soon' | 'expired';

export interface LocalLifetimeLicense {
  code: string;
  deviceId: string;
  activatedAt: string;
}

export interface UserCloudLicenseRow {
  user_id: string;
  email: string | null;
  plan: 'yearly';
  license_code: string | null;
  starts_at: string;
  expires_at: string;
  updated_at: string;
}

export interface LicenseKeyRow {
  id: string;
  code: string;
  plan: 'yearly' | 'lifetime';
  max_devices: number;
  activated_devices: string[];
  is_used: boolean;
  used_email: string | null;
  used_by: string | null;
  notes: string;
  created_at: string;
}

export function getOrCreateDeviceId(): string {
  try {
    const existing = localStorage.getItem(DEVICE_ID_KEY);
    if (existing && existing.trim().length >= 8) return existing;
    const generated =
      typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function'
        ? crypto.randomUUID()
        : `dev-${Date.now()}-${Math.random().toString(36).slice(2, 10)}`;
    localStorage.setItem(DEVICE_ID_KEY, generated);
    return generated;
  } catch {
    return `dev-fallback-${Date.now()}`;
  }
}

export function getOrInitTrialStartedAt(fallbackIso?: string | null): string {
  try {
    const existing = localStorage.getItem(TRIAL_START_KEY);
    if (existing) {
      const parsed = Date.parse(existing);
      if (!Number.isNaN(parsed)) return existing;
    }
    const initial = fallbackIso && !Number.isNaN(Date.parse(fallbackIso))
      ? fallbackIso
      : new Date().toISOString();
    localStorage.setItem(TRIAL_START_KEY, initial);
    return initial;
  } catch {
    return fallbackIso || new Date().toISOString();
  }
}

export function loadLocalLifetimeLicense(): LocalLifetimeLicense | null {
  try {
    const raw = localStorage.getItem(LIFETIME_LOCAL_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as Partial<LocalLifetimeLicense>;
    if (!parsed.code || !parsed.deviceId) return null;
    return {
      code: String(parsed.code).toUpperCase(),
      deviceId: String(parsed.deviceId),
      activatedAt: parsed.activatedAt || new Date().toISOString(),
    };
  } catch {
    return null;
  }
}

export function saveLocalLifetimeLicense(data: LocalLifetimeLicense): void {
  try {
    localStorage.setItem(LIFETIME_LOCAL_KEY, JSON.stringify(data));
  } catch {
    // ignore storage errors
  }
}

export function clearLocalLifetimeLicense(): void {
  try {
    localStorage.removeItem(LIFETIME_LOCAL_KEY);
  } catch {
    // ignore
  }
}

export function daysBetweenNow(targetIso: string): number {
  const diffMs = Date.parse(targetIso) - Date.now();
  return Math.ceil(diffMs / (1000 * 60 * 60 * 24));
}

export function addDaysIso(startIso: string, days: number): string {
  const ms = Date.parse(startIso) + days * 24 * 60 * 60 * 1000;
  return new Date(ms).toISOString();
}

export function formatLicenseDate(iso: string | null): string {
  if (!iso) return '-';
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return '-';
  return d.toLocaleDateString('id-ID', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
  });
}

export function getPurchaseLinks() {
  const yearlyCheckoutUrl = (import.meta.env.VITE_YEARLY_CHECKOUT_URL as string | undefined)?.trim() || '';
  const lifetimeCheckoutUrl = (import.meta.env.VITE_LIFETIME_CHECKOUT_URL as string | undefined)?.trim() || '';
  const rawWa = (import.meta.env.VITE_PURCHASE_WHATSAPP as string | undefined)?.trim() || '';
  const whatsappNumber = rawWa.replace(/[^\d]/g, '');

  return {
    yearlyCheckoutUrl,
    lifetimeCheckoutUrl,
    whatsappNumber,
  };
}

export function buildLicenseWaUrl(plan: 'yearly' | 'lifetime', userEmail?: string | null): string | null {
  const { whatsappNumber } = getPurchaseLinks();
  if (!whatsappNumber) return null;

  const planLabel =
    plan === 'yearly'
      ? `Lisensi 1 Tahun Cloud (${YEARLY_PROMO_PRICE})`
      : `Lisensi Lifetime Lokal (${LIFETIME_PROMO_PRICE})`;

  const emailNote = userEmail ? ` untuk akun ${userEmail}` : '';
  const text = `Halo admin TeknoLife, saya ingin pesan ${planLabel}${emailNote}. Mohon info pembayarannya.`;
  return `https://wa.me/${whatsappNumber}?text=${encodeURIComponent(text)}`;
}
