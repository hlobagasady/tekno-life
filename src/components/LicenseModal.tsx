import React, { useState } from 'react';
import {
  AlertTriangle,
  CheckCircle2,
  Cloud,
  Crown,
  ExternalLink,
  KeyRound,
  MessageCircle,
  ShieldCheck,
  Sparkles,
  X,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useLicense } from '../context/LicenseContext';
import {
  APP_CODE_PREFIX,
  SIX_MONTHS_DISCOUNT_LABEL,
  SIX_MONTHS_NORMAL_PRICE,
  SIX_MONTHS_PROMO_PRICE,
  TRIAL_MAX_GOALS,
  TRIAL_MAX_HABITS,
  TRIAL_MAX_TODOS,
  YEARLY_DISCOUNT_LABEL,
  YEARLY_NORMAL_PRICE,
  YEARLY_PROMO_PRICE,
  buildLicenseWaUrl,
  formatLicenseDate,
  getPurchaseLinks,
} from '../lib/license';

export function LicenseModal() {
  const { user } = useAuth();
  const {
    plan,
    status,
    daysRemaining,
    expiresAt,
    licenseCode,
    modalOpen,
    modalReason,
    closeLicenseModal,
    redeemLicenseCode,
  } = useLicense();

  const [codeInput, setCodeInput] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [feedback, setFeedback] = useState<{ type: 'ok' | 'err'; text: string } | null>(null);

  if (!modalOpen) return null;

  const { sixMonthsCheckoutUrl, yearlyCheckoutUrl } = getPurchaseLinks();
  const sixMonthsWaUrl = buildLicenseWaUrl('6_months', user?.email);
  const yearlyWaUrl = buildLicenseWaUrl('yearly', user?.email);

  const handleRedeem = async (e: React.FormEvent) => {
    e.preventDefault();
    setFeedback(null);
    setSubmitting(true);
    const res = await redeemLicenseCode(codeInput);
    setSubmitting(false);

    if (!res.ok) {
      setFeedback({ type: 'err', text: res.error || 'Gagal mengaktifkan kode lisensi.' });
      return;
    }

    setCodeInput('');
    setFeedback({
      type: 'ok',
      text:
        res.plan === '6_months'
          ? 'Lisensi 6 Bulan (Cloud) aktif! Cloud sync & semua fitur tanpa batas sudah terbuka.'
          : 'Lisensi 1 Tahun (Cloud) aktif! Cloud sync & semua fitur tanpa batas sudah terbuka.',
    });
  };

  const planBadge =
    plan === '6_months'
      ? {
          label: status === 'expired' ? '6 Bulan (Berakhir)' : 'Lisensi 6 Bulan (Cloud)',
          cls:
            status === 'expired'
              ? 'bg-rose-100 text-rose-700 dark:bg-rose-950/60 dark:text-rose-300'
              : 'bg-sky-100 text-sky-700 dark:bg-sky-950/60 dark:text-sky-300',
        }
      : plan === 'yearly'
      ? {
          label: status === 'expired' ? '1 Tahun (Berakhir)' : 'Lisensi 1 Tahun (Cloud)',
          cls:
            status === 'expired'
              ? 'bg-rose-100 text-rose-700 dark:bg-rose-950/60 dark:text-rose-300'
              : 'bg-violet-100 text-violet-700 dark:bg-violet-950/60 dark:text-violet-300',
        }
      : {
          label: status === 'expired' ? 'Trial 7 Hari (Berakhir)' : `Trial Gratis (${daysRemaining ?? 0} hari lagi)`,
          cls:
            status === 'expired'
              ? 'bg-rose-100 text-rose-700 dark:bg-rose-950/60 dark:text-rose-300'
              : 'bg-amber-100 text-amber-800 dark:bg-amber-950/60 dark:text-amber-300',
        };

  return (
    <div className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-slate-950/60 backdrop-blur-xs p-0 sm:p-4">
      <div className="w-full max-w-md max-h-[92dvh] overflow-y-auto rounded-t-3xl sm:rounded-3xl bg-white dark:bg-slate-900 border border-violet-100 dark:border-slate-800 shadow-2xl animate-pop-in">
        {/* Header */}
        <div className="sticky top-0 z-10 bg-white/95 dark:bg-slate-900/95 backdrop-blur-md px-5 py-4 border-b border-slate-100 dark:border-slate-800 flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-2xl sunrise-gradient text-white flex items-center justify-center shadow-sm">
              <Crown className="w-4.5 h-4.5" />
            </div>
            <div>
              <h2 className="text-sm font-extrabold text-slate-900 dark:text-white leading-none">
                Paket & Lisensi TeknoLife
              </h2>
              <span className={`inline-block mt-1 px-2 py-0.5 rounded-full text-[10px] font-bold ${planBadge.cls}`}>
                {planBadge.label}
              </span>
            </div>
          </div>
          <button
            type="button"
            onClick={closeLicenseModal}
            className="w-8 h-8 rounded-xl bg-slate-100 dark:bg-slate-800 text-slate-500 hover:text-slate-800 dark:hover:text-white flex items-center justify-center cursor-pointer"
            aria-label="Tutup modal lisensi"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="p-5 space-y-4">
          {/* Trigger Reason Alert */}
          {modalReason && (
            <div className="rounded-2xl bg-amber-50 dark:bg-amber-950/40 border border-amber-200 dark:border-amber-800/70 p-3.5 flex items-start gap-2.5 text-xs text-amber-900 dark:text-amber-200">
              <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5 text-amber-600 dark:text-amber-400" />
              <p className="font-semibold leading-relaxed">{modalReason}</p>
            </div>
          )}

          {/* Active License Info */}
          {plan !== 'trial' && (
            <div className="rounded-2xl bg-emerald-50/80 dark:bg-emerald-950/30 border border-emerald-200 dark:border-emerald-800/60 p-3.5 text-xs space-y-1">
              <div className="flex items-center gap-1.5 font-bold text-emerald-800 dark:text-emerald-300">
                <ShieldCheck className="w-4 h-4" />
                Status Lisensi Aktif
              </div>
              {licenseCode && (
                <p className="text-slate-600 dark:text-slate-300">
                  Kode: <span className="font-mono font-bold">{licenseCode}</span>
                </p>
              )}
              {expiresAt && (
                <p className="text-slate-600 dark:text-slate-300">
                  Berlaku hingga: <strong>{formatLicenseDate(expiresAt)}</strong> ({daysRemaining} hari lagi)
                </p>
              )}
            </div>
          )}

          {/* Trial Limit Summary */}
          {plan === 'trial' && (
            <div className="rounded-2xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200/80 dark:border-slate-700/70 p-3.5 text-xs text-slate-600 dark:text-slate-300">
              <p className="font-bold text-slate-800 dark:text-slate-100 mb-1">
                Batasan Mode Trial Gratis (7 Hari):
              </p>
              <ul className="space-y-0.5 list-disc list-inside text-[11px]">
                <li>Maksimal {TRIAL_MAX_TODOS} Tugas, {TRIAL_MAX_HABITS} Habit, dan {TRIAL_MAX_GOALS} Target Hidup</li>
                <li>Export & Backup/Restore JSON terkunci</li>
                <li>Setelah 7 hari berakhir, aplikasi masuk Mode Baca-Saja (data tetap aman)</li>
              </ul>
            </div>
          )}

          {/* Redeem Code Form */}
          <form onSubmit={handleRedeem} className="rounded-2xl border border-violet-200/80 dark:border-violet-800/50 bg-violet-50/50 dark:bg-violet-950/20 p-3.5 space-y-2.5">
            <label className="block text-xs font-extrabold text-slate-800 dark:text-slate-100">
              Sudah Punya Kode Lisensi?
            </label>
            {!user && (
              <p className="text-[11px] text-amber-700 dark:text-amber-300 font-semibold">
                Masuk / daftar akun email terlebih dahulu untuk mengaktifkan kode lisensi Cloud.
              </p>
            )}
            <div className="flex gap-2">
              <div className="relative flex-1">
                <KeyRound className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  value={codeInput}
                  onChange={(e) => setCodeInput(e.target.value.toUpperCase())}
                  placeholder={`${APP_CODE_PREFIX}-6M-... atau ${APP_CODE_PREFIX}-YR-...`}
                  className="w-full pl-8 pr-3 py-2.5 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-xs font-mono uppercase focus:outline-none focus:ring-2 focus:ring-violet-500/40"
                />
              </div>
              <button
                type="submit"
                disabled={submitting || !codeInput.trim()}
                className="px-4 py-2.5 rounded-xl sunrise-gradient text-white text-xs font-bold disabled:opacity-50 cursor-pointer shrink-0"
              >
                {submitting ? 'Cek...' : 'Aktifkan'}
              </button>
            </div>
            {feedback && (
              <div
                className={`rounded-xl px-3 py-2 text-[11px] font-semibold flex items-start gap-1.5 ${
                  feedback.type === 'ok'
                    ? 'bg-emerald-100 text-emerald-800 dark:bg-emerald-950/60 dark:text-emerald-300'
                    : 'bg-rose-100 text-rose-800 dark:bg-rose-950/60 dark:text-rose-300'
                }`}
              >
                {feedback.type === 'ok' && <CheckCircle2 className="w-3.5 h-3.5 shrink-0 mt-0.5" />}
                <span>{feedback.text}</span>
              </div>
            )}
          </form>

          {/* Purchase Options */}
          <div className="space-y-3">
            <p className="text-xs font-extrabold text-slate-800 dark:text-slate-100">
              Pilih Paket Upgrade
            </p>

            {/* 6-Months Cloud */}
            <div className="rounded-2xl border border-sky-200 dark:border-sky-800/60 p-4 bg-sky-50/40 dark:bg-sky-950/20 shadow-xs">
              <div className="flex items-start justify-between gap-2">
                <div>
                  <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-bold bg-sky-100 text-sky-700 dark:bg-sky-950/70 dark:text-sky-300">
                    <Cloud className="w-3 h-3" /> Cloud Sync
                  </span>
                  <h3 className="text-sm font-extrabold text-slate-900 dark:text-white mt-1.5">
                    Lisensi 6 Bulan (Cloud)
                  </h3>
                </div>
                <span className="px-2 py-0.5 rounded-full bg-emerald-100 text-emerald-800 text-[10px] font-extrabold">
                  {SIX_MONTHS_DISCOUNT_LABEL}
                </span>
              </div>

              <div className="mt-2 flex items-baseline gap-2">
                <span className="text-lg font-extrabold text-sky-600 dark:text-sky-400">
                  {SIX_MONTHS_PROMO_PRICE}
                </span>
                <span className="text-xs text-slate-400 line-through">{SIX_MONTHS_NORMAL_PRICE}</span>
                <span className="text-[11px] text-slate-500">/ 6 bulan</span>
              </div>

              <ul className="mt-2.5 space-y-1 text-[11px] text-slate-600 dark:text-slate-300">
                <li>• Unlimited Tugas, Habit, Target & Evaluasi</li>
                <li>• Sinkronisasi Cloud lintas HP, Tablet & Laptop</li>
                <li>• Export & Backup/Restore JSON terbuka</li>
              </ul>

              <div className="mt-3 flex gap-2">
                {sixMonthsCheckoutUrl ? (
                  <a
                    href={sixMonthsCheckoutUrl}
                    target="_blank"
                    rel="noreferrer"
                    className="flex-1 py-2.5 px-3 rounded-xl sky-action-gradient text-white text-xs font-bold inline-flex items-center justify-center gap-1.5"
                  >
                    Beli 6 Bulan <ExternalLink className="w-3.5 h-3.5" />
                  </a>
                ) : sixMonthsWaUrl ? (
                  <a
                    href={sixMonthsWaUrl}
                    target="_blank"
                    rel="noreferrer"
                    className="flex-1 py-2.5 px-3 rounded-xl sky-action-gradient text-white text-xs font-bold inline-flex items-center justify-center gap-1.5"
                  >
                    <MessageCircle className="w-3.5 h-3.5" /> Pesan via WhatsApp
                  </a>
                ) : (
                  <span className="text-[11px] text-slate-400 italic">
                    Hubungi admin untuk mendapatkan kode {APP_CODE_PREFIX}-6M-XXXXXXXX
                  </span>
                )}
              </div>
            </div>

            {/* 1-Year Cloud */}
            <div className="rounded-2xl border-2 border-violet-400/80 dark:border-violet-500/60 p-4 bg-white dark:bg-slate-900 shadow-sm">
              <div className="flex items-start justify-between gap-2">
                <div>
                  <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-bold bg-violet-100 text-violet-700 dark:bg-violet-950/60 dark:text-violet-300">
                    <Cloud className="w-3 h-3" /> Paling Hemat
                  </span>
                  <h3 className="text-sm font-extrabold text-slate-900 dark:text-white mt-1.5 flex items-center gap-1">
                    Lisensi 1 Tahun (Cloud) <Sparkles className="w-3.5 h-3.5 text-violet-500" />
                  </h3>
                </div>
                <span className="px-2 py-0.5 rounded-full bg-amber-100 text-amber-800 text-[10px] font-extrabold">
                  {YEARLY_DISCOUNT_LABEL}
                </span>
              </div>

              <div className="mt-2 flex items-baseline gap-2">
                <span className="text-lg font-extrabold text-violet-600 dark:text-violet-400">
                  {YEARLY_PROMO_PRICE}
                </span>
                <span className="text-xs text-slate-400 line-through">{YEARLY_NORMAL_PRICE}</span>
                <span className="text-[11px] text-slate-500">/ tahun</span>
              </div>

              <ul className="mt-2.5 space-y-1 text-[11px] text-slate-600 dark:text-slate-300">
                <li>• Unlimited Tugas, Habit, Target & Evaluasi</li>
                <li>• Sinkronisasi Cloud lintas HP, Tablet & Laptop</li>
                <li>• Export & Backup/Restore JSON + Pengingat H-14</li>
              </ul>

              <div className="mt-3 flex gap-2">
                {yearlyCheckoutUrl ? (
                  <a
                    href={yearlyCheckoutUrl}
                    target="_blank"
                    rel="noreferrer"
                    className="flex-1 py-2.5 px-3 rounded-xl sunrise-gradient text-white text-xs font-bold inline-flex items-center justify-center gap-1.5"
                  >
                    Beli 1 Tahun <ExternalLink className="w-3.5 h-3.5" />
                  </a>
                ) : yearlyWaUrl ? (
                  <a
                    href={yearlyWaUrl}
                    target="_blank"
                    rel="noreferrer"
                    className="flex-1 py-2.5 px-3 rounded-xl sunrise-gradient text-white text-xs font-bold inline-flex items-center justify-center gap-1.5"
                  >
                    <MessageCircle className="w-3.5 h-3.5" /> Pesan via WhatsApp
                  </a>
                ) : (
                  <span className="text-[11px] text-slate-400 italic">
                    Hubungi admin untuk mendapatkan kode {APP_CODE_PREFIX}-YR-XXXXXXXX
                  </span>
                )}
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
