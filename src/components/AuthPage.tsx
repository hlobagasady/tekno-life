import React, { useState } from 'react';
import {
  ArrowRight,
  Flame,
  Lock,
  Mail,
  Sparkles,
  User,
  WifiOff,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import {
  TRIAL_DAYS,
  TRIAL_MAX_GOALS,
  TRIAL_MAX_HABITS,
  TRIAL_MAX_TODOS,
} from '../lib/license';
import { HeroBackdropVines } from './AnimatedHeroArt';

export function AuthPage() {
  const { signInWithEmail, signUpWithEmail, continueAsGuest, isSupabaseReady } = useAuth();

  const [mode, setMode] = useState<'login' | 'register'>('login');
  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [info, setInfo] = useState<string | null>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setInfo(null);
    setSubmitting(true);

    if (mode === 'login') {
      const res = await signInWithEmail(email.trim(), password);
      if (res.error) setError(res.error);
    } else {
      const res = await signUpWithEmail(email.trim(), password, fullName);
      if (res.error) {
        setError(res.error);
      } else if (res.needsConfirmation) {
        setInfo(
          'Pendaftaran berhasil! Cek email kamu untuk konfirmasi, atau matikan "Confirm email" di Supabase Auth untuk testing cepat.'
        );
      }
    }

    setSubmitting(false);
  };

  return (
    <div className="min-h-dvh flex items-center justify-center bg-[#F6F2FF] dark:bg-[#0D0B1A] p-4">
      <div className="w-full max-w-md rounded-3xl bg-white dark:bg-slate-900 shadow-2xl shadow-violet-500/15 border border-violet-100/80 dark:border-slate-800 overflow-hidden animate-pop-in">
        {/* Hero Header */}
        <div className="sunrise-gradient p-7 text-white relative overflow-hidden">
          <HeroBackdropVines />

          <div className="relative z-10 flex items-center gap-3 mb-4">
            <div className="w-12 h-12 rounded-2xl bg-white/20 backdrop-blur-md flex items-center justify-center border border-white/30 shadow-lg">
              <Flame className="w-7 h-7 text-white fill-white/30" />
            </div>
            <div>
              <h1 className="text-2xl font-extrabold tracking-tight leading-none">TeknoLife</h1>
              <p className="text-xs font-medium text-violet-100/90 mt-1">Personal Life Manager</p>
            </div>
          </div>

          <h2 className="relative z-10 text-xl font-bold leading-snug">
            Ubah rencana jadi aksi nyata, setiap hari penuh semangat! 🚀
          </h2>
          <p className="relative z-10 text-xs text-violet-100/90 mt-2 leading-relaxed">
            Kelola to-do & kalender, bangun habit konsisten, capai target hidup, dan pantau produktivitasmu dalam satu genggaman.
          </p>
        </div>

        {/* Form Area */}
        <div className="p-6">
          {!isSupabaseReady && (
            <div className="mb-4 rounded-2xl bg-sky-50 dark:bg-sky-950/40 border border-sky-200 dark:border-sky-800/60 p-3.5 flex items-start gap-2.5 text-xs text-sky-900 dark:text-sky-200">
              <WifiOff className="w-4 h-4 shrink-0 mt-0.5 text-sky-600 dark:text-sky-400" />
              <div>
                <p className="font-semibold">Cloud Supabase belum terhubung</p>
                <p className="mt-0.5 opacity-90">
                  Kamu tetap bisa langsung memakai <strong>TeknoLife Mode Lokal</strong>. Tambahkan{' '}
                  <code className="font-mono">.env.local</code> kapan saja untuk sync cloud & aktivasi lisensi.
                </p>
              </div>
            </div>
          )}

          {/* 1. Primary CTA: Coba Gratis 7 Hari */}
          <button
            type="button"
            onClick={continueAsGuest}
            className="w-full py-3.5 px-4 rounded-2xl sky-action-gradient text-white font-bold text-sm shadow-lg shadow-sky-500/25 hover:brightness-105 active:scale-[0.98] transition flex items-center justify-center gap-2 cursor-pointer"
          >
            <Sparkles className="w-4 h-4" />
            Coba Gratis {TRIAL_DAYS} Hari (Mode Lokal)
            <ArrowRight className="w-4 h-4" />
          </button>

          <p className="mt-2 text-center text-[11px] text-slate-500 dark:text-slate-400">
            Trial gratis {TRIAL_DAYS} hari: maks. {TRIAL_MAX_TODOS} tugas, {TRIAL_MAX_HABITS} habit, {TRIAL_MAX_GOALS} target (Export terkunci).
          </p>

          {/* 2. Divider: Lisensi 6 Bulan & 1 Tahun (Cloud) */}
          <div className="relative my-5 flex items-center">
            <div className="flex-grow border-t border-slate-200 dark:border-slate-800" />
            <span className="mx-3 text-[11px] font-semibold uppercase tracking-wider text-slate-400">
              Lisensi 6 Bulan & 1 Tahun (Cloud)
            </span>
            <div className="flex-grow border-t border-slate-200 dark:border-slate-800" />
          </div>

          {/* Tabs */}
          <div className="grid grid-cols-2 gap-1.5 p-1 rounded-2xl bg-slate-100 dark:bg-slate-800/80 mb-4">
            <button
              type="button"
              onClick={() => {
                setMode('login');
                setError(null);
              }}
              className={`py-2 rounded-xl text-xs font-bold transition cursor-pointer ${
                mode === 'login'
                  ? 'bg-white dark:bg-slate-900 text-violet-600 dark:text-violet-400 shadow-sm'
                  : 'text-slate-500 dark:text-slate-400'
              }`}
            >
              Masuk Akun
            </button>
            <button
              type="button"
              onClick={() => {
                setMode('register');
                setError(null);
              }}
              className={`py-2 rounded-xl text-xs font-bold transition cursor-pointer ${
                mode === 'register'
                  ? 'bg-white dark:bg-slate-900 text-violet-600 dark:text-violet-400 shadow-sm'
                  : 'text-slate-500 dark:text-slate-400'
              }`}
            >
              Daftar Baru
            </button>
          </div>

          <form onSubmit={handleSubmit} className="space-y-3">
            {mode === 'register' && (
              <div className="relative">
                <User className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  required
                  value={fullName}
                  onChange={(e) => setFullName(e.target.value)}
                  placeholder="Nama panggilanmu"
                  className="w-full pl-10 pr-4 py-3 rounded-2xl bg-slate-50 dark:bg-slate-800/70 border border-slate-200 dark:border-slate-700 text-sm focus:outline-none focus:ring-2 focus:ring-violet-500/40 focus:border-violet-500"
                />
              </div>
            )}

            <div className="relative">
              <Mail className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
              <input
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="Email aktif"
                className="w-full pl-10 pr-4 py-3 rounded-2xl bg-slate-50 dark:bg-slate-800/70 border border-slate-200 dark:border-slate-700 text-sm focus:outline-none focus:ring-2 focus:ring-violet-500/40 focus:border-violet-500"
              />
            </div>

            <div className="relative">
              <Lock className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
              <input
                type="password"
                required
                minLength={6}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="Kata sandi (min. 6 karakter)"
                className="w-full pl-10 pr-4 py-3 rounded-2xl bg-slate-50 dark:bg-slate-800/70 border border-slate-200 dark:border-slate-700 text-sm focus:outline-none focus:ring-2 focus:ring-violet-500/40 focus:border-violet-500"
              />
            </div>

            {error && (
              <div className="rounded-xl bg-rose-50 dark:bg-rose-950/40 border border-rose-200 dark:border-rose-800 px-3.5 py-2.5 text-xs text-rose-700 dark:text-rose-300 font-medium">
                {error}
              </div>
            )}

            {info && (
              <div className="rounded-xl bg-emerald-50 dark:bg-emerald-950/40 border border-emerald-200 dark:border-emerald-800 px-3.5 py-2.5 text-xs text-emerald-700 dark:text-emerald-300 font-medium">
                {info}
              </div>
            )}

            <button
              type="submit"
              disabled={submitting || !isSupabaseReady}
              className="w-full py-3 rounded-2xl bg-slate-900 dark:bg-white text-white dark:text-slate-900 font-bold text-sm hover:opacity-95 disabled:opacity-50 transition cursor-pointer"
            >
              {submitting ? 'Memproses...' : mode === 'login' ? 'Masuk dengan Email' : 'Buat Akun TeknoLife'}
            </button>
          </form>
        </div>
      </div>
    </div>
  );
}
