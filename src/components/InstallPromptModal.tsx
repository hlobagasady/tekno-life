import { useEffect, useState } from 'react';
import { Download, Flame, Maximize2, WifiOff, X, Zap } from 'lucide-react';

const DISMISSED_KEY = 'teknolife_install_prompt_dismissed_v1';

interface BeforeInstallPromptEvent extends Event {
  prompt: () => Promise<void>;
  userChoice: Promise<{ outcome: 'accepted' | 'dismissed'; platform: string }>;
}

export function InstallPromptModal() {
  const [open, setOpen] = useState(false);
  const [deferredPrompt, setDeferredPrompt] = useState<BeforeInstallPromptEvent | null>(null);
  const [manualGuide, setManualGuide] = useState(false);

  useEffect(() => {
    const isStandalone =
      window.matchMedia('(display-mode: standalone)').matches ||
      (window.navigator as Navigator & { standalone?: boolean }).standalone === true;

    if (isStandalone) return;

    try {
      if (localStorage.getItem(DISMISSED_KEY) === 'true') return;
    } catch {
      // ignore storage errors
    }

    const timer = setTimeout(() => {
      setOpen(true);
    }, 600);

    const handleBeforeInstall = (e: Event) => {
      e.preventDefault();
      setDeferredPrompt(e as BeforeInstallPromptEvent);
    };

    window.addEventListener('beforeinstallprompt', handleBeforeInstall);

    return () => {
      clearTimeout(timer);
      window.removeEventListener('beforeinstallprompt', handleBeforeInstall);
    };
  }, []);

  const dismiss = () => {
    setOpen(false);
    try {
      localStorage.setItem(DISMISSED_KEY, 'true');
    } catch {
      // ignore
    }
  };

  const handleInstall = async () => {
    if (deferredPrompt) {
      await deferredPrompt.prompt();
      const choice = await deferredPrompt.userChoice;
      setDeferredPrompt(null);
      if (choice.outcome === 'accepted') {
        dismiss();
      }
      return;
    }

    setManualGuide(true);
  };

  if (!open) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/60 backdrop-blur-xs p-4">
      <div className="w-full max-w-sm rounded-3xl bg-white dark:bg-slate-900 border border-violet-100 dark:border-slate-800 shadow-2xl p-6 relative animate-pop-in">
        {/* Close button */}
        <button
          type="button"
          onClick={dismiss}
          className="absolute top-4 right-4 w-8 h-8 rounded-full text-slate-400 hover:text-slate-700 dark:hover:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 flex items-center justify-center transition cursor-pointer"
          aria-label="Tutup"
        >
          <X className="w-4 h-4" />
        </button>

        {/* App Icon */}
        <div className="flex flex-col items-center text-center">
          <div className="w-16 h-16 rounded-2xl sunrise-gradient shadow-lg shadow-violet-500/25 flex items-center justify-center border-2 border-white dark:border-slate-800">
            <Flame className="w-9 h-9 text-white fill-white/25" />
          </div>

          <span className="mt-4 px-4 py-1 rounded-full bg-amber-300/90 text-slate-900 text-[11px] font-extrabold tracking-wide uppercase">
            APLIKASI WEB TEKNOLIFE
          </span>

          <p className="mt-3 text-xs text-slate-500 dark:text-slate-400 leading-relaxed max-w-[270px]">
            Simpan TeknoLife di layar utama biar lebih praktis atur tugas, habit, & target hidupmu!
          </p>
        </div>

        {/* 3 Feature Cards */}
        <div className="mt-5 space-y-2.5">
          <div className="rounded-2xl bg-slate-50 dark:bg-slate-800/70 border border-slate-100 dark:border-slate-700/60 p-3 flex items-start gap-3">
            <div className="w-9 h-9 rounded-xl sky-action-gradient text-white flex items-center justify-center shrink-0 shadow-xs">
              <Zap className="w-4 h-4" />
            </div>
            <div>
              <h3 className="text-xs font-extrabold text-slate-900 dark:text-white">
                Akses Instan Sekali Tap
              </h3>
              <p className="text-[11px] text-slate-500 dark:text-slate-400 mt-0.5 leading-snug">
                Langsung buka TeknoLife dari homescreen tanpa perlu cari ulang link di browser.
              </p>
            </div>
          </div>

          <div className="rounded-2xl bg-slate-50 dark:bg-slate-800/70 border border-slate-100 dark:border-slate-700/60 p-3 flex items-start gap-3">
            <div className="w-9 h-9 rounded-xl sky-action-gradient text-white flex items-center justify-center shrink-0 shadow-xs">
              <Maximize2 className="w-4 h-4" />
            </div>
            <div>
              <h3 className="text-xs font-extrabold text-slate-900 dark:text-white">
                Tampilan Lega & Nyaman
              </h3>
              <p className="text-[11px] text-slate-500 dark:text-slate-400 mt-0.5 leading-snug">
                Kelola to-do, habit tracker, dan evaluasi mingguan dalam mode layar penuh tanpa gangguan.
              </p>
            </div>
          </div>

          <div className="rounded-2xl bg-slate-50 dark:bg-slate-800/70 border border-slate-100 dark:border-slate-700/60 p-3 flex items-start gap-3">
            <div className="w-9 h-9 rounded-xl sky-action-gradient text-white flex items-center justify-center shrink-0 shadow-xs">
              <WifiOff className="w-4 h-4" />
            </div>
            <div>
              <h3 className="text-xs font-extrabold text-slate-900 dark:text-white">
                Tetap Jalan Saat Offline
              </h3>
              <p className="text-[11px] text-slate-500 dark:text-slate-400 mt-0.5 leading-snug">
                Cek jadwal, centang tugas, dan catat habit kapan saja bahkan tanpa koneksi internet.
              </p>
            </div>
          </div>
        </div>

        {/* Manual guide fallback if browser doesn't fire beforeinstallprompt */}
        {manualGuide && (
          <div className="mt-3 rounded-xl bg-sky-50 dark:bg-sky-950/50 border border-sky-200 dark:border-sky-800 p-2.5 text-[11px] text-sky-900 dark:text-sky-200 leading-relaxed">
            <strong>Cara pasang manual:</strong> Di iPhone/iPad tap ikon <strong>Share</strong> lalu pilih{' '}
            <strong>Add to Home Screen</strong>. Di Chrome/Android tap menu <strong>⋮</strong> lalu pilih{' '}
            <strong>Install app</strong> / <strong>Tambahkan ke layar utama</strong>.
          </div>
        )}

        {/* CTA */}
        <div className="mt-5 flex flex-col items-center gap-2.5">
          <button
            type="button"
            onClick={() => void handleInstall()}
            className="w-full py-3.5 px-4 rounded-2xl sky-action-gradient text-white font-extrabold text-xs shadow-lg shadow-sky-500/25 hover:brightness-105 active:scale-[0.98] transition flex items-center justify-center gap-2 cursor-pointer"
          >
            <Download className="w-4 h-4" />
            Pasang di Layar Utama (Gratis)
          </button>
          <button
            type="button"
            onClick={dismiss}
            className="text-xs font-bold text-slate-400 hover:text-slate-600 dark:hover:text-slate-300 py-1 cursor-pointer"
          >
            Lain Kali Saja
          </button>
        </div>
      </div>
    </div>
  );
}
