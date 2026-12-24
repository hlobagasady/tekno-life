import { useEffect, useRef, useState } from 'react';
import {
  AlertCircle,
  BarChart3,
  CalendarCheck2,
  Cloud,
  CloudOff,
  Crown,
  Download,
  Flame,
  Home,
  Lock,
  LogOut,
  Moon,
  Plus,
  RefreshCw,
  RotateCcw,
  Shield,
  Sun,
  Target,
  Timer,
  Upload,
  Zap,
} from 'lucide-react';
import { AuthProvider, useAuth } from './context/AuthContext';
import { LicenseProvider, useLicense } from './context/LicenseContext';
import { LifeDataProvider, useLifeData } from './context/LifeDataContext';
import { AuthPage } from './components/AuthPage';
import { AdminDashboard } from './components/AdminDashboard';
import { InstallPromptModal } from './components/InstallPromptModal';
import { LicenseModal } from './components/LicenseModal';
import { PomodoroController } from './components/PomodoroModal';
import { HomeView } from './components/HomeView';
import { TasksCalendarView } from './components/TasksCalendarView';
import { HabitTrackerView } from './components/HabitTrackerView';
import { GoalsView } from './components/GoalsView';
import { ProductivityReviewView } from './components/ProductivityReviewView';
import type { NavTab } from './types';

const THEME_KEY = 'teknolife_theme';

function TeknoLifeShell() {
  const { user, isGuest, loading, signOut } = useAuth();
  const {
    plan,
    daysRemaining,
    isReadOnly,
    isExpiringSoon,
    isAdmin,
    canExport,
    openLicenseModal,
  } = useLicense();
  const {
    syncStatus,
    syncError,
    forceSync,
    resetDemoData,
    exportBackupJson,
    restoreBackupJson,
  } = useLifeData();

  const [activeTab, setActiveTab] = useState<NavTab>('home');
  const [openAddTodo, setOpenAddTodo] = useState(false);
  const [menuOpen, setMenuOpen] = useState(false);
  const [pomodoroOpen, setPomodoroOpen] = useState(false);
  const [forceAppView, setForceAppView] = useState(false);
  const restoreInputRef = useRef<HTMLInputElement | null>(null);
  const [darkMode, setDarkMode] = useState<boolean>(() => {
    try {
      return localStorage.getItem(THEME_KEY) === 'dark';
    } catch {
      return false;
    }
  });

  useEffect(() => {
    const root = document.documentElement;
    if (darkMode) {
      root.classList.add('dark');
    } else {
      root.classList.remove('dark');
    }
    try {
      localStorage.setItem(THEME_KEY, darkMode ? 'dark' : 'light');
    } catch {
      // ignore
    }
  }, [darkMode]);

  if (loading) {
    return (
      <div className="min-h-dvh flex flex-col items-center justify-center bg-[#F6F2FF] dark:bg-[#0D0B1A]">
        <div className="w-14 h-14 rounded-3xl sunrise-gradient flex items-center justify-center shadow-lg shadow-violet-500/30 animate-bounce">
          <Flame className="w-8 h-8 text-white" />
        </div>
        <p className="mt-4 text-sm font-extrabold text-slate-700 dark:text-slate-200">
          Menyiapkan TeknoLife...
        </p>
      </div>
    );
  }

  if (!user && !isGuest) {
    return <AuthPage />;
  }

  if (user && isAdmin && !forceAppView) {
    return <AdminDashboard onOpenApp={() => setForceAppView(true)} />;
  }

  const displayName =
    (user?.user_metadata?.full_name as string | undefined) ||
    user?.email?.split('@')[0] ||
    'Mode Lokal';

  const planLabel =
    plan === 'lifetime'
      ? 'Lifetime'
      : plan === 'yearly'
      ? '1 Tahun'
      : isReadOnly
      ? 'Trial Habis'
      : `Trial ${daysRemaining ?? 0}h`;

  const handleQuickAddTodo = () => {
    setActiveTab('tasks');
    setOpenAddTodo(true);
  };

  return (
    <div className="min-h-dvh bg-[#F6F2FF] dark:bg-[#0D0B1A] text-slate-900 dark:text-slate-100 flex justify-center">
      <div className="w-full max-w-md min-h-dvh flex flex-col relative bg-[#F6F2FF] dark:bg-[#0D0B1A] sm:border-x sm:border-violet-100/80 sm:dark:border-slate-800/80 sm:shadow-2xl sm:shadow-violet-950/10">
        {/* Top App Bar */}
        <header className="sticky top-0 z-30 bg-[#F6F2FF]/90 dark:bg-[#0D0B1A]/90 backdrop-blur-md px-4 py-3 border-b border-violet-100/80 dark:border-slate-800/80 flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-2xl sunrise-gradient flex items-center justify-center shadow-md shadow-violet-500/25">
              <Flame className="w-5 h-5 text-white fill-white/25" />
            </div>
            <div>
              <h1 className="text-base font-extrabold tracking-tight leading-none text-slate-900 dark:text-white">
                TeknoLife
              </h1>
              <p className="text-[10px] font-semibold text-slate-500 dark:text-slate-400 mt-0.5 truncate max-w-[130px]">
                {displayName}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-1.5">
            {/* Sync Status Pill */}
            {user ? (
              <button
                type="button"
                onClick={() => void forceSync()}
                title="Klik untuk sinkronisasi ulang"
                className={`px-2.5 py-1.5 rounded-full text-[10px] font-bold inline-flex items-center gap-1 border transition cursor-pointer ${
                  syncStatus === 'error'
                    ? 'bg-rose-50 dark:bg-rose-950/40 text-rose-600 dark:text-rose-300 border-rose-200 dark:border-rose-800'
                    : syncStatus === 'syncing'
                    ? 'bg-amber-50 dark:bg-amber-950/40 text-amber-700 dark:text-amber-300 border-amber-200 dark:border-amber-800'
                    : 'bg-emerald-50 dark:bg-emerald-950/40 text-emerald-700 dark:text-emerald-300 border-emerald-200 dark:border-emerald-800'
                }`}
              >
                {syncStatus === 'syncing' ? (
                  <RefreshCw className="w-3 h-3 animate-spin" />
                ) : syncStatus === 'error' ? (
                  <AlertCircle className="w-3 h-3" />
                ) : (
                  <Cloud className="w-3 h-3" />
                )}
                {syncStatus === 'syncing'
                  ? 'Sync...'
                  : syncStatus === 'error'
                  ? 'Gagal'
                  : 'Cloud'}
              </button>
            ) : (
              <span className="px-2.5 py-1.5 rounded-full text-[10px] font-bold inline-flex items-center gap-1 bg-slate-100 dark:bg-slate-800 text-slate-500 dark:text-slate-400">
                <CloudOff className="w-3 h-3" /> Lokal
              </span>
            )}

            {/* Pomodoro Timer Button */}
            <button
              type="button"
              onClick={() => setPomodoroOpen(true)}
              className="w-9 h-9 rounded-xl bg-white dark:bg-slate-900 border border-violet-100 dark:border-slate-800 flex items-center justify-center text-rose-500 dark:text-rose-400 hover:border-violet-300 transition cursor-pointer"
              aria-label="Buka Pomodoro Timer"
              title="Pomodoro Timer"
            >
              <Timer className="w-4 h-4" />
            </button>

            {/* Theme Toggle */}
            <button
              type="button"
              onClick={() => setDarkMode((d) => !d)}
              className="w-9 h-9 rounded-xl bg-white dark:bg-slate-900 border border-violet-100 dark:border-slate-800 flex items-center justify-center text-violet-600 dark:text-sky-300 hover:border-violet-300 transition cursor-pointer"
              aria-label="Ubah tema"
            >
              {darkMode ? <Sun className="w-4 h-4" /> : <Moon className="w-4 h-4" />}
            </button>

            {/* Account / Options Menu */}
            <div className="relative">
              <button
                type="button"
                onClick={() => setMenuOpen((o) => !o)}
                className="w-9 h-9 rounded-xl bg-slate-900 dark:bg-white text-white dark:text-slate-900 text-xs font-extrabold flex items-center justify-center cursor-pointer"
                aria-label="Menu akun"
              >
                {displayName.slice(0, 1).toUpperCase()}
              </button>

              {menuOpen && (
                <>
                  <div className="fixed inset-0 z-40" onClick={() => setMenuOpen(false)} />
                  <div className="absolute right-0 mt-2 w-52 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-xl p-2 z-50 animate-pop-in">
                    <div className="px-2.5 py-2 border-b border-slate-100 dark:border-slate-800">
                      <p className="text-xs font-extrabold text-slate-900 dark:text-white truncate">
                        {displayName}
                      </p>
                      <p className="text-[10px] text-slate-400 truncate">
                        {user?.email || 'Penyimpanan offline perangkat'}
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() => {
                        setMenuOpen(false);
                        openLicenseModal();
                      }}
                      className="w-full mt-1 px-2.5 py-2 rounded-xl text-left text-xs font-bold text-violet-700 dark:text-violet-300 bg-violet-50/70 dark:bg-violet-950/40 hover:bg-violet-100 dark:hover:bg-violet-900/50 flex items-center justify-between gap-2 cursor-pointer"
                    >
                      <span className="inline-flex items-center gap-2">
                        <Crown className="w-3.5 h-3.5" />
                        Paket & Lisensi
                      </span>
                      <span className="text-[10px] font-extrabold px-1.5 py-0.5 rounded-md bg-white dark:bg-slate-900">
                        {planLabel}
                      </span>
                    </button>
                    {isAdmin && (
                      <button
                        type="button"
                        onClick={() => {
                          setMenuOpen(false);
                          setForceAppView(false);
                        }}
                        className="w-full mt-1 px-2.5 py-2 rounded-xl text-left text-xs font-semibold text-sky-700 dark:text-sky-300 hover:bg-sky-50 dark:hover:bg-sky-950/40 flex items-center gap-2 cursor-pointer"
                      >
                        <Shield className="w-3.5 h-3.5" />
                        Panel Admin Lisensi
                      </button>
                    )}
                    {user && (
                      <button
                        type="button"
                        onClick={() => {
                          setMenuOpen(false);
                          void forceSync();
                        }}
                        className="w-full mt-1 px-2.5 py-2 rounded-xl text-left text-xs font-semibold text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 flex items-center gap-2 cursor-pointer"
                      >
                        <RefreshCw className="w-3.5 h-3.5 text-teal-500" />
                        Sinkronkan Cloud
                      </button>
                    )}
                    <button
                      type="button"
                      onClick={() => {
                        setMenuOpen(false);
                        exportBackupJson();
                      }}
                      className="w-full mt-0.5 px-2.5 py-2 rounded-xl text-left text-xs font-semibold text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 flex items-center justify-between gap-2 cursor-pointer"
                    >
                      <span className="inline-flex items-center gap-2">
                        <Download className="w-3.5 h-3.5 text-emerald-500" />
                        Export Backup JSON
                      </span>
                      {!canExport && <Lock className="w-3 h-3 text-amber-500" />}
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setMenuOpen(false);
                        if (!canExport) {
                          openLicenseModal('Restore JSON terkunci pada mode Trial.');
                          return;
                        }
                        restoreInputRef.current?.click();
                      }}
                      className="w-full mt-0.5 px-2.5 py-2 rounded-xl text-left text-xs font-semibold text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 flex items-center justify-between gap-2 cursor-pointer"
                    >
                      <span className="inline-flex items-center gap-2">
                        <Upload className="w-3.5 h-3.5 text-sky-500" />
                        Restore Backup JSON
                      </span>
                      {!canExport && <Lock className="w-3 h-3 text-amber-500" />}
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setMenuOpen(false);
                        resetDemoData();
                      }}
                      className="w-full mt-0.5 px-2.5 py-2 rounded-xl text-left text-xs font-semibold text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 flex items-center gap-2 cursor-pointer"
                    >
                      <RotateCcw className="w-3.5 h-3.5 text-amber-500" />
                      Muat Ulang Data Demo
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setMenuOpen(false);
                        void signOut();
                      }}
                      className="w-full mt-0.5 px-2.5 py-2 rounded-xl text-left text-xs font-semibold text-rose-600 dark:text-rose-400 hover:bg-rose-50 dark:hover:bg-rose-950/40 flex items-center gap-2 cursor-pointer"
                    >
                      <LogOut className="w-3.5 h-3.5" />
                      {user ? 'Keluar Akun' : 'Kembali ke Login'}
                    </button>
                  </div>
                </>
              )}
            </div>
          </div>
        </header>

        {/* Hidden Restore File Input */}
        <input
          ref={restoreInputRef}
          type="file"
          accept="application/json,.json"
          className="hidden"
          onChange={(e) => {
            const file = e.target.files?.[0];
            if (!file) return;
            const reader = new FileReader();
            reader.onload = () => {
              if (typeof reader.result === 'string') {
                restoreBackupJson(reader.result);
              }
            };
            reader.readAsText(file);
            e.target.value = '';
          }}
        />

        {/* License Status Banner */}
        {(isReadOnly || isExpiringSoon || plan === 'trial') && (
          <div
            className={`mx-4 mt-3 rounded-2xl px-3.5 py-2.5 flex items-center justify-between gap-2 text-xs border ${
              isReadOnly
                ? 'bg-rose-50 dark:bg-rose-950/50 border-rose-200 dark:border-rose-800 text-rose-800 dark:text-rose-200'
                : isExpiringSoon
                ? 'bg-amber-50 dark:bg-amber-950/50 border-amber-200 dark:border-amber-800 text-amber-800 dark:text-amber-200'
                : 'bg-violet-50 dark:bg-violet-950/40 border-violet-200/80 dark:border-violet-800/60 text-violet-900 dark:text-violet-200'
            }`}
          >
            <span className="font-semibold leading-snug">
              {isReadOnly
                ? 'Mode Baca-Saja: masa aktif berakhir. Data tetap aman.'
                : isExpiringSoon
                ? `Lisensi 1 Tahun berakhir dalam ${daysRemaining ?? 0} hari.`
                : `Trial Gratis: sisa ${daysRemaining ?? 0} hari (Export terkunci).`}
            </span>
            <button
              type="button"
              onClick={() => openLicenseModal()}
              className={`px-2.5 py-1 rounded-lg text-white font-bold text-[10px] shrink-0 cursor-pointer ${
                isReadOnly ? 'bg-rose-600' : isExpiringSoon ? 'bg-amber-600' : 'sunrise-gradient'
              }`}
            >
              {isExpiringSoon ? 'Perpanjang' : 'Upgrade'}
            </button>
          </div>
        )}

        {/* Visible Sync Error Banner */}
        {syncError && (
          <div className="mx-4 mt-3 rounded-2xl bg-rose-50 dark:bg-rose-950/50 border border-rose-200 dark:border-rose-800 px-3.5 py-2.5 flex items-center justify-between gap-2 text-xs text-rose-700 dark:text-rose-200">
            <span className="font-medium leading-snug">Sync error: {syncError}</span>
            <button
              type="button"
              onClick={() => void forceSync()}
              className="px-2.5 py-1 rounded-lg bg-rose-600 text-white font-bold text-[10px] shrink-0 cursor-pointer"
            >
              Coba Lagi
            </button>
          </div>
        )}

        {/* Main Scrollable Content */}
        <main className="flex-1 px-4 pt-4 pb-24 overflow-y-auto">
          {activeTab === 'home' && (
            <HomeView onNavigate={setActiveTab} onQuickAddTodo={handleQuickAddTodo} />
          )}
          {activeTab === 'tasks' && (
            <TasksCalendarView
              externalOpenAdd={openAddTodo}
              onCloseExternalAdd={() => setOpenAddTodo(false)}
            />
          )}
          {activeTab === 'habits' && <HabitTrackerView />}
          {activeTab === 'goals' && <GoalsView />}
          {activeTab === 'insights' && <ProductivityReviewView />}
        </main>

        {/* Quick-Action FAB on Beranda (Sky Blue circle/rounded matching reference) */}
        {activeTab === 'home' && (
          <button
            type="button"
            onClick={handleQuickAddTodo}
            className="fixed bottom-20 right-4 sm:right-[calc(50%-204px)] z-30 w-13 h-13 rounded-full sky-action-gradient text-white shadow-xl shadow-sky-500/35 flex items-center justify-center hover:brightness-105 active:scale-95 transition cursor-pointer"
            aria-label="Tambah tugas cepat"
          >
            <Plus className="w-6 h-6 stroke-[2.5]" />
          </button>
        )}

        {/* Mobile-First Bottom Navigation */}
        <nav className="fixed bottom-0 left-1/2 -translate-x-1/2 w-full max-w-md z-30 bg-white/95 dark:bg-slate-900/95 backdrop-blur-lg border-t border-violet-100/80 dark:border-slate-800 px-2 pt-2 pb-[max(0.6rem,env(safe-area-inset-bottom))]">
          <div className="grid grid-cols-5 gap-1">
            {[
              { id: 'home', label: 'Beranda', icon: Home },
              { id: 'tasks', label: 'Tugas', icon: CalendarCheck2 },
              { id: 'habits', label: 'Habit', icon: Zap },
              { id: 'goals', label: 'Target', icon: Target },
              { id: 'insights', label: 'Evaluasi', icon: BarChart3 },
            ].map((item) => {
              const Icon = item.icon;
              const active = activeTab === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => setActiveTab(item.id as NavTab)}
                  className={`flex flex-col items-center justify-center py-1.5 rounded-2xl transition cursor-pointer ${
                    active
                      ? 'text-violet-600 dark:text-violet-400 bg-violet-50/90 dark:bg-violet-500/15'
                      : 'text-slate-400 dark:text-slate-500 hover:text-slate-700 dark:hover:text-slate-300'
                  }`}
                >
                  <Icon className={`w-5 h-5 ${active ? 'stroke-[2.5]' : 'stroke-[2]'}`} />
                  <span className="text-[10px] font-bold mt-1 leading-none">{item.label}</span>
                </button>
              );
            })}
          </div>
        </nav>
      </div>
      <PomodoroController
        open={pomodoroOpen}
        onOpen={() => setPomodoroOpen(true)}
        onClose={() => setPomodoroOpen(false)}
      />
      <LicenseModal />
    </div>
  );
}

export default function App() {
  return (
    <AuthProvider>
      <LicenseProvider>
        <LifeDataProvider>
          <TeknoLifeShell />
          <InstallPromptModal />
        </LifeDataProvider>
      </LicenseProvider>
    </AuthProvider>
  );
}
