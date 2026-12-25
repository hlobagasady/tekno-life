import React, { useState } from 'react';
import { createPortal } from 'react-dom';
import { Check, Flame, Info, Plus, Trash2, Trophy, X } from 'lucide-react';
import { useLifeData } from '../context/LifeDataContext';
import { calculateHabitStreak, getLastNDays, getShortDayLabel, toDateKey } from '../lib/date';
import type { HabitColor } from '../types';

const EMOJI_OPTIONS = ['💧', '📚', '⚡', '🏃', '🧘', '✨', '🥗', '💻', '🎯', '🌅'];

const COLOR_STYLES: Record<HabitColor, { active: string; soft: string; badge: string }> = {
  coral: {
    active: 'bg-rose-400 text-white shadow-rose-400/30',
    soft: 'bg-[#FFE8EC] dark:bg-rose-500/15 text-rose-600 dark:text-rose-300',
    badge: 'bg-rose-100 text-rose-700 dark:bg-rose-500/20 dark:text-rose-300',
  },
  amber: {
    active: 'bg-sky-500 text-white shadow-sky-500/30',
    soft: 'bg-[#DDF2FE] dark:bg-sky-500/15 text-sky-600 dark:text-sky-300',
    badge: 'bg-sky-100 text-sky-700 dark:bg-sky-500/20 dark:text-sky-300',
  },
  teal: {
    active: 'bg-teal-500 text-white shadow-teal-500/30',
    soft: 'bg-[#D7F5EA] dark:bg-teal-500/15 text-teal-600 dark:text-teal-300',
    badge: 'bg-teal-100 text-teal-700 dark:bg-teal-500/20 dark:text-teal-300',
  },
  violet: {
    active: 'bg-violet-600 text-white shadow-violet-500/30',
    soft: 'bg-[#EFE2FE] dark:bg-violet-500/15 text-violet-600 dark:text-violet-300',
    badge: 'bg-violet-100 text-violet-700 dark:bg-violet-500/20 dark:text-violet-300',
  },
  emerald: {
    active: 'bg-emerald-500 text-white shadow-emerald-500/30',
    soft: 'bg-[#DCF6E7] dark:bg-emerald-500/15 text-emerald-600 dark:text-emerald-300',
    badge: 'bg-emerald-100 text-emerald-700 dark:bg-emerald-500/20 dark:text-emerald-300',
  },
};

export function HabitTrackerView() {
  const { habits, addHabit, toggleHabitDate, deleteHabit } = useLifeData();
  const today = toDateKey();
  const last7Days = getLastNDays(7, today);

  const [showModal, setShowModal] = useState(false);
  const [showInfo, setShowInfo] = useState(false);
  const [name, setName] = useState('');
  const [emoji, setEmoji] = useState('🔥');
  const [color, setColor] = useState<HabitColor>('coral');
  const [targetDays, setTargetDays] = useState(7);

  const doneToday = habits.filter((h) => h.completedDates.includes(today)).length;
  const topStreak = habits.reduce((max, h) => {
    const s = calculateHabitStreak(h.completedDates, today).best;
    return s > max ? s : max;
  }, 0);

  const handleAdd = (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim()) return;
    addHabit({
      name: name.trim(),
      emoji,
      color,
      targetDaysPerWeek: targetDays,
    });
    setName('');
    setEmoji('⚡');
    setColor('coral');
    setTargetDays(7);
    setShowModal(false);
  };

  return (
    <div className="space-y-4 pb-4 animate-pop-in">
      {/* Header */}
      <div className="flex items-center justify-between gap-2">
        <div className="flex items-center gap-1.5 min-w-0">
          <h2 className="text-lg font-extrabold text-slate-900 dark:text-white truncate">
            Habit Tracker
          </h2>
          <button
            type="button"
            onClick={() => setShowInfo((v) => !v)}
            className="w-6 h-6 rounded-full text-slate-400 hover:text-violet-600 hover:bg-violet-50 dark:hover:bg-slate-800 flex items-center justify-center transition shrink-0 cursor-pointer"
            aria-label="Info Habit Tracker"
            title="Info"
          >
            <Info className="w-4 h-4" />
          </button>
        </div>
        <button
          type="button"
          onClick={() => setShowModal(true)}
          className="px-3.5 py-2 rounded-2xl sky-action-gradient text-white text-xs font-bold shadow-md shadow-sky-500/25 inline-flex items-center gap-1.5 whitespace-nowrap shrink-0 active:scale-95 transition cursor-pointer"
        >
          <Plus className="w-4 h-4" /> Habit
        </button>
      </div>

      {showInfo && (
        <div className="rounded-2xl bg-violet-50/80 dark:bg-violet-950/40 border border-violet-200/70 dark:border-violet-800/60 px-3.5 py-2.5 text-xs text-violet-900 dark:text-violet-200 animate-pop-in">
          Bangun kebiasaan positif, jaga api streak-mu tetap menyala!
        </div>
      )}

      {/* Streak Banner */}
      <section className="grid grid-cols-2 gap-2.5">
        <div className="rounded-2xl bg-[#E1F3FE] dark:bg-slate-900 p-4 border border-sky-200/70 dark:border-slate-800 shadow-sm flex items-center gap-3">
          <div className="w-10 h-10 rounded-2xl bg-white/90 dark:bg-sky-500/20 text-sky-600 dark:text-sky-400 flex items-center justify-center shrink-0">
            <Flame className="w-5 h-5" />
          </div>
          <div>
            <p className="text-lg font-extrabold text-slate-900 dark:text-white leading-none">
              {doneToday}/{habits.length}
            </p>
            <p className="text-[11px] font-semibold text-slate-600 dark:text-slate-400 mt-1">
              Tuntas Hari Ini
            </p>
          </div>
        </div>

        <div className="rounded-2xl bg-[#EFE2FE] dark:bg-slate-900 p-4 border border-violet-200/70 dark:border-slate-800 shadow-sm flex items-center gap-3">
          <div className="w-10 h-10 rounded-2xl bg-white/90 dark:bg-violet-500/20 text-violet-600 dark:text-violet-400 flex items-center justify-center shrink-0">
            <Trophy className="w-5 h-5" />
          </div>
          <div>
            <p className="text-lg font-extrabold text-slate-900 dark:text-white leading-none">
              {topStreak} Hari
            </p>
            <p className="text-[11px] font-semibold text-slate-600 dark:text-slate-400 mt-1">
              Rekor Terbaik
            </p>
          </div>
        </div>
      </section>

      {/* Habits List */}
      <section className="space-y-3">
        {habits.length === 0 ? (
          <div className="rounded-3xl bg-white dark:bg-slate-900 border border-dashed border-slate-200 dark:border-slate-800 p-7 text-center">
            <p className="text-sm font-bold text-slate-700 dark:text-slate-200">
              Belum ada kebiasaan yang dilacak
            </p>
            <p className="text-xs text-slate-400 mt-1">
              Mulai dari 1 kebiasaan kecil seperti minum air putih atau membaca 10 menit.
            </p>
          </div>
        ) : (
          habits.map((habit) => {
            const theme = COLOR_STYLES[habit.color] ?? COLOR_STYLES.coral;
            const { current, best } = calculateHabitStreak(habit.completedDates, today);
            const weekCount = last7Days.filter((d) => habit.completedDates.includes(d)).length;
            const doneTodayItem = habit.completedDates.includes(today);

            return (
              <div
                key={habit.id}
                className="rounded-3xl bg-white dark:bg-slate-900 p-4 border border-slate-100 dark:border-slate-800 shadow-sm"
              >
                <div className="flex items-center justify-between gap-2.5">
                  <div className="flex items-center gap-3 min-w-0 flex-1">
                    <div
                      className={`w-11 h-11 rounded-2xl flex items-center justify-center text-xl shrink-0 ${theme.soft}`}
                    >
                      {habit.emoji}
                    </div>
                    <div className="min-w-0 flex-1">
                      <h3 className="text-sm font-extrabold text-slate-900 dark:text-white truncate">
                        {habit.name}
                      </h3>
                      <p className="text-[11px] font-semibold text-slate-400 mt-0.5">
                        Target {habit.targetDaysPerWeek} hari / minggu
                      </p>
                    </div>
                  </div>

                  <div className="flex items-center gap-1.5 shrink-0">
                    <button
                      type="button"
                      onClick={() => toggleHabitDate(habit.id, today)}
                      className={`px-3.5 py-2 rounded-xl text-xs font-bold whitespace-nowrap transition active:scale-95 cursor-pointer ${
                        doneTodayItem
                          ? `${theme.active} shadow-md`
                          : 'bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-200 hover:bg-violet-100'
                      }`}
                    >
                      {doneTodayItem ? 'Selesai ✓' : 'Check-in'}
                    </button>
                    <button
                      type="button"
                      onClick={() => deleteHabit(habit.id)}
                      className="p-2 rounded-xl text-slate-400 hover:text-rose-500 hover:bg-rose-50 dark:hover:bg-rose-950/40 transition cursor-pointer"
                      aria-label="Hapus habit"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                </div>

                {/* Clean Full-Width Stats Row */}
                <div className="flex flex-wrap items-center justify-between gap-2 mt-3 pt-3 border-t border-slate-100 dark:border-slate-800/80">
                  <div className="flex items-center gap-2">
                    <span className={`text-[11px] font-bold px-2.5 py-1 rounded-full whitespace-nowrap ${theme.badge}`}>
                      🔥 {current} hari • Terbaik {best}
                    </span>
                  </div>
                  <span className="text-[11px] font-bold text-slate-500 dark:text-slate-400 whitespace-nowrap">
                    {weekCount}/{habit.targetDaysPerWeek} mgg ini
                  </span>
                </div>

                {/* 7-Day Interactive Strip */}
                <div className="grid grid-cols-7 gap-1.5 mt-4">
                  {last7Days.map((dateKey) => {
                    const checked = habit.completedDates.includes(dateKey);
                    const isTodayCell = dateKey === today;
                    const dayNum = Number(dateKey.split('-')[2]);

                    return (
                      <button
                        key={dateKey}
                        type="button"
                        onClick={() => toggleHabitDate(habit.id, dateKey)}
                        className={`flex flex-col items-center py-2 rounded-2xl border transition active:scale-95 cursor-pointer ${
                          checked
                            ? `${theme.active} border-transparent shadow-sm`
                            : isTodayCell
                            ? 'bg-violet-50/80 dark:bg-slate-800 border-violet-300 dark:border-violet-500/40 text-slate-700 dark:text-slate-200'
                            : 'bg-slate-50 dark:bg-slate-800/50 border-slate-100 dark:border-slate-800 text-slate-400'
                        }`}
                      >
                        <span className="text-[9px] font-bold uppercase opacity-80">
                          {getShortDayLabel(dateKey)}
                        </span>
                        <span className="mt-1 flex items-center justify-center w-5 h-5 rounded-full text-[11px] font-extrabold">
                          {checked ? <Check className="w-3.5 h-3.5 stroke-[3]" /> : dayNum}
                        </span>
                      </button>
                    );
                  })}
                </div>
              </div>
            );
          })
        )}
      </section>

      {/* Add Habit Modal */}
      {showModal &&
        createPortal(
          <div className="fixed inset-0 z-50 bg-slate-950/60 backdrop-blur-xs flex items-center justify-center p-4">
            <div className="w-full max-w-md max-h-[88dvh] overflow-y-auto rounded-3xl bg-white dark:bg-slate-900 p-5 shadow-2xl border border-slate-100 dark:border-slate-800 animate-pop-in">
            <div className="flex items-center justify-between mb-4">
              <h3 className="text-base font-extrabold text-slate-900 dark:text-white">Buat Habit Baru</h3>
              <button
                type="button"
                onClick={() => setShowModal(false)}
                className="w-8 h-8 rounded-full bg-slate-100 dark:bg-slate-800 flex items-center justify-center text-slate-500 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handleAdd} className="space-y-4">
              <div>
                <label className="text-xs font-bold text-slate-600 dark:text-slate-300">Nama Kebiasaan</label>
                <input
                  type="text"
                  required
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="Contoh: Meditasi 10 Menit"
                  className="mt-1 w-full px-3.5 py-2.5 rounded-2xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-sm focus:outline-none focus:ring-2 focus:ring-teal-500/40"
                />
              </div>

              <div>
                <label className="text-xs font-bold text-slate-600 dark:text-slate-300">Pilih Ikon</label>
                <div className="grid grid-cols-5 gap-2 mt-1.5">
                  {EMOJI_OPTIONS.map((em) => (
                    <button
                      key={em}
                      type="button"
                      onClick={() => setEmoji(em)}
                      className={`h-10 rounded-xl text-lg flex items-center justify-center border transition cursor-pointer ${
                        emoji === em
                          ? 'border-teal-500 bg-teal-50 dark:bg-teal-500/20 scale-105'
                          : 'border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800'
                      }`}
                    >
                      {em}
                    </button>
                  ))}
                </div>
              </div>

              <div>
                <label className="text-xs font-bold text-slate-600 dark:text-slate-300">Warna Energi</label>
                <div className="flex items-center gap-2.5 mt-1.5">
                  {(['coral', 'amber', 'teal', 'violet', 'emerald'] as HabitColor[]).map((c) => (
                    <button
                      key={c}
                      type="button"
                      onClick={() => setColor(c)}
                      className={`w-8 h-8 rounded-full transition cursor-pointer ${COLOR_STYLES[c].active} ${
                        color === c ? 'ring-2 ring-offset-2 ring-slate-900 dark:ring-white scale-110' : 'opacity-70'
                      }`}
                      aria-label={c}
                    />
                  ))}
                </div>
              </div>

              <div>
                <label className="text-xs font-bold text-slate-600 dark:text-slate-300">
                  Target per Minggu: <span className="text-teal-600 dark:text-teal-400">{targetDays} hari</span>
                </label>
                <input
                  type="range"
                  min={1}
                  max={7}
                  value={targetDays}
                  onChange={(e) => setTargetDays(Number(e.target.value))}
                  className="mt-1.5 w-full accent-teal-500"
                />
              </div>

              <button
                type="submit"
                className="w-full py-3 rounded-2xl sky-action-gradient text-white font-bold text-sm shadow-lg shadow-sky-500/25 active:scale-[0.98] transition cursor-pointer"
              >
                Mulai Habit Ini
              </button>
            </form>
          </div>
        </div>,
          document.body
        )}
    </div>
  );
}
