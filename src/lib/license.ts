export const APP_CODE_PREFIX = 'LIFE';
export const TRIAL_DAYS = 7;
export const LICENSE_WARN_DAYS = 14;

export const TRIAL_MAX_TODOS = 5;
export const TRIAL_MAX_HABITS = 3;
export const TRIAL_MAX_GOALS = 2;

export const SIX_MONTHS_NORMAL_PRICE = 'Rp129.000';
export const SIX_MONTHS_PROMO_PRICE = 'Rp59.000';
export const SIX_MONTHS_DISCOUNT_LABEL = 'HEMAT 54%';

export const YEARLY_NORMAL_PRICE = 'Rp199.000';
export const YEARLY_PROMO_PRICE = 'Rp99.000';
export const YEARLY_DISCOUNT_LABEL = 'HEMAT 50%';

const TRIAL_START_KEY = 'teknolife_trial_started_at_v1';

export type LicensePlan = 'trial' | '6_months' | 'yearly';
export type LicenseStatus = 'active' | 'expiring_soon' | 'expired';

export interface UserCloudLicenseRow {
  user_id: string;
  email: string | null;
  plan: '6_months' | 'yearly';
  license_code: string | null;
  starts_at: string;
  expires_at: string;
  updated_at: string;
}

export interface LicenseKeyRow {
  id: string;
  code: string;
  plan: '6_months' | 'yearly';
  is_used: boolean;
  used_email: string | null;
  used_by: string | null;
  notes: string;
  created_at: string;
}

export function getOrInitTrialStartedAt(fallbackIso?: string | null): string {
  try {
    const existing = localStorage.getItem(TRIAL_START_KEY);
    if (existing) {
      const parsed = Date.parse(existing);
      if (!Number.isNaN(parsed)) return existing;
    }
    const initial =
      fallbackIso && !Number.isNaN(Date.parse(fallbackIso))
        ? fallbackIso
        : new Date().toISOString();
    localStorage.setItem(TRIAL_START_KEY, initial);
    return initial;
  } catch {
    return fallbackIso || new Date().toISOString();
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
  const sixMonthsCheckoutUrl =
    (import.meta.env.VITE_SIX_MONTHS_CHECKOUT_URL as string | undefined)?.trim() || '';
  const yearlyCheckoutUrl =
    (import.meta.env.VITE_YEARLY_CHECKOUT_URL as string | undefined)?.trim() || '';
  const rawWa = (import.meta.env.VITE_PURCHASE_WHATSAPP as string | undefined)?.trim() || '';
  const whatsappNumber = rawWa.replace(/[^\d]/g, '');

  return {
    sixMonthsCheckoutUrl,
    yearlyCheckoutUrl,
    whatsappNumber,
  };
}

export function buildLicenseWaUrl(
  plan: '6_months' | 'yearly',
  userEmail?: string | null
): string | null {
  const { whatsappNumber } = getPurchaseLinks();
  if (!whatsappNumber) return null;

  const planLabel =
    plan === '6_months'
      ? `Lisensi 6 Bulan Cloud (${SIX_MONTHS_PROMO_PRICE})`
      : `Lisensi 1 Tahun Cloud (${YEARLY_PROMO_PRICE})`;

  const emailNote = userEmail ? ` untuk akun ${userEmail}` : '';
  const text = `Halo admin TeknoLife, saya ingin pesan ${planLabel}${emailNote}. Mohon info pembayarannya.`;
  return `https://wa.me/${whatsappNumber}?text=${encodeURIComponent(text)}`;
}
