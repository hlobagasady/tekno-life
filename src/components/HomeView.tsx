import { useState } from 'react';
import {
  CheckCircle2,
  Circle,
  Flame,
  Info,
  Sparkles,
  Target,
  ArrowRight,
  Zap,
  CalendarClock,
} from 'lucide-react';
import { useLifeData } from '../context/LifeDataContext';
import {
  calculateHabitStreak,
  formatIndonesianDate,
  getDailyQuote,
  getGreeting,
  toDateKey,
} from '../lib/date';
import type { NavTab } from '../types';
import { HeroBackdropVines, HeroCharacterIllustration } from './AnimatedHeroArt';

interface HomeViewProps {
  onNavigate: (tab: NavTab) => void;
  onQuickAddTodo: () => void;
}

export function HomeView({ onNavigate, onQuickAddTodo }: HomeViewProps) {
  const { todos, habits, goals, toggleTodo, toggleHabitDate } = useLifeData();
  const [showFocusInfo, setShowFocusInfo] = useState(false);
  const today = toDateKey();
  const greeting = getGreeting();
  const quote = getDailyQuote(today);

  const todayTodos = todos.filter((t) => t.dueDate === today);
  const completedTodayTodos = todayTodos.filter((t) => t.completed).length;
  const completedTodayHabits = habits.filter((h) => h.completedDates.includes(today)).length;

  const totalActions = todayTodos.length + habits.length;
  const doneActions = completedTodayTodos + completedTodayHabits;
  const energyScore = totalActions > 0 ? Math.round((doneActions / totalActions) * 100) : 100;

  const bestStreak = habits.reduce((max, h) => {
    const s = calculateHabitStreak(h.completedDates, today).current;
    return s > max ? s : max;
  }, 0);

  const activeGoals = goals.filter((g) => g.status === 'active').slice(0, 2);

  // SVG Ring math (compact 54px ring like reference 80% badge)
  const radius = 21;
  const circumference = 2 * Math.PI * radius;
  const strokeDashoffset = circumference - (energyScore / 100) * circumference;

  return (
    <div className="space-y-5 pb-4 animate-pop-in">
      {/* Energizing Hero Momentum Card with Animated Illustration */}
      <section className="sunrise-gradient rounded-3xl p-5 text-white shadow-xl shadow-violet-500/25 relative overflow-hidden">
        <HeroBackdropVines />

        <div className="relative z-10 flex items-center justify-between gap-2">
          <div className="min-w-0 flex-1">
            <div className="flex items-center gap-2.5">
              {/* Compact Animated Energy Ring (like reference 80% badge) */}
              <div className="relative w-13 h-13 shrink-0 flex items-center justify-center bg-white/10 rounded-full backdrop-blur-xs">
                <svg className="w-13 h-13 -rotate-90" viewBox="0 0 52 52">
                  <circle
                    cx="26"
                    cy="26"
                    r={radius}
                    stroke="rgba(255,255,255,0.25)"
                    strokeWidth="4.5"
                    fill="none"
                  />
                  <circle
                    cx="26"
                    cy="26"
                    r={radius}
                    stroke="#38BDF8"
                    strokeWidth="4.5"
                    strokeLinecap="round"
                    fill="none"
                    strokeDasharray={circumference}
                    strokeDashoffset={strokeDashoffset}
                    className="transition-all duration-700 ease-out"
                  />
                </svg>
                <span className="absolute text-[11px] font-extrabold leading-none">{energyScore}%</span>
              </div>

              <span className="inline-flex items-center gap-1 text-[10px] font-bold uppercase tracking-wider bg-white/20 backdrop-blur-sm px-2.5 py-1 rounded-full">
                <Sparkles className="w-3 h-3" />
                {formatIndonesianDate(today, { weekday: true })}
              </span>
            </div>

            <h2 className="text-xl font-extrabold mt-3 leading-tight">{greeting.text}</h2>
            <p className="text-xs text-violet-100/95 mt-1 leading-relaxed">{greeting.sub}</p>
          </div>

          {/* Animated Character & Lifestyle Illustration */}
          <HeroCharacterIllustration />
        </div>

        {/* Motivational Quote Pill */}
        <div className="relative z-10 mt-3.5 rounded-2xl bg-black/15 backdrop-blur-sm px-3.5 py-2.5 border border-white/15">
          <p className="text-[11px] font-medium leading-relaxed text-white/95">“{quote}”</p>
        </div>
      </section>

      {/* Quick Energy Metrics — Pastel Sky, Lavender, Mint */}
      <section className="grid grid-cols-3 gap-2.5">
        <button
          type="button"
          onClick={() => onNavigate('tasks')}
          className="rounded-2xl bg-[#E1F3FE] dark:bg-slate-900 p-3.5 border border-sky-200/70 dark:border-slate-800 shadow-sm text-left hover:border-sky-400 transition cursor-pointer"
        >
          <div className="w-8 h-8 rounded-xl bg-white/90 dark:bg-sky-500/20 text-sky-600 dark:text-sky-400 flex items-center justify-center mb-2 shadow-xs">
            <CalendarClock className="w-4 h-4" />
          </div>
          <p className="text-lg font-extrabold text-slate-900 dark:text-white leading-none">
            {completedTodayTodos}/{todayTodos.length}
          </p>
          <p className="text-[11px] font-semibold text-slate-600 dark:text-slate-400 mt-1">Tugas Hari Ini</p>
        </button>

        <button
          type="button"
          onClick={() => onNavigate('habits')}
          className="rounded-2xl bg-[#EFE2FE] dark:bg-slate-900 p-3.5 border border-violet-200/70 dark:border-slate-800 shadow-sm text-left hover:border-violet-400 transition cursor-pointer"
        >
          <div className="w-8 h-8 rounded-xl bg-white/90 dark:bg-violet-500/20 text-violet-600 dark:text-violet-400 flex items-center justify-center mb-2 shadow-xs">
            <Zap className="w-4 h-4" />
          </div>
          <p className="text-lg font-extrabold text-slate-900 dark:text-white leading-none">
            {completedTodayHabits}/{habits.length}
          </p>
          <p className="text-[11px] font-semibold text-slate-600 dark:text-slate-400 mt-1">Habit Selesai</p>
        </button>

        <button
          type="button"
          onClick={() => onNavigate('habits')}
          className="rounded-2xl bg-[#DCF6E7] dark:bg-slate-900 p-3.5 border border-emerald-200/70 dark:border-slate-800 shadow-sm text-left hover:border-emerald-400 transition cursor-pointer"
        >
          <div className="w-8 h-8 rounded-xl bg-white/90 dark:bg-emerald-500/20 text-emerald-600 dark:text-emerald-400 flex items-center justify-center mb-2 shadow-xs">
            <Flame className="w-4 h-4" />
          </div>
          <p className="text-lg font-extrabold text-slate-900 dark:text-white leading-none">
            {bestStreak} <span className="text-xs font-bold">hr</span>
          </p>
          <p className="text-[11px] font-semibold text-slate-600 dark:text-slate-400 mt-1">Streak Aktif</p>
        </button>
      </section>

      {/* Today's Focus Tasks */}
      <section className="rounded-3xl bg-white dark:bg-slate-900 p-4 border border-slate-100 dark:border-slate-800 shadow-sm">
        <div className="flex items-center justify-between gap-2 mb-3">
          <div className="flex items-center gap-1.5 min-w-0">
            <h3 className="text-sm font-extrabold text-slate-900 dark:text-white truncate">
              Fokus Hari Ini
            </h3>
            <button
              type="button"
              onClick={() => setShowFocusInfo((v) => !v)}
              className="w-5 h-5 rounded-full text-slate-400 hover:text-violet-600 hover:bg-violet-50 dark:hover:bg-slate-800 flex items-center justify-center transition shrink-0 cursor-pointer"
              aria-label="Info Fokus Hari Ini"
              title="Info"
            >
              <Info className="w-3.5 h-3.5" />
            </button>
          </div>
          <button
            type="button"
            onClick={() => onNavigate('tasks')}
            className="text-xs font-bold text-violet-600 dark:text-violet-400 inline-flex items-center gap-1 whitespace-nowrap shrink-0 hover:underline cursor-pointer"
          >
            Lihat semua <ArrowRight className="w-3.5 h-3.5" />
          </button>
        </div>

        {showFocusInfo && (
          <div className="mb-3 rounded-xl bg-violet-50/80 dark:bg-violet-950/40 border border-violet-200/70 dark:border-violet-800/60 px-3 py-2 text-[11px] text-violet-900 dark:text-violet-200 animate-pop-in">
            Centang tugasmu untuk naikkan skor energi harian.
          </div>
        )}

        {todayTodos.length === 0 ? (
          <div className="rounded-2xl bg-violet-50/70 dark:bg-slate-800/60 p-4 text-center">
            <p className="text-xs font-semibold text-slate-700 dark:text-slate-200">
              Belum ada tugas untuk hari ini!
            </p>
            <button
              type="button"
              onClick={onQuickAddTodo}
              className="mt-2.5 inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl sky-action-gradient text-white text-xs font-bold shadow-sm cursor-pointer"
            >
              + Tambah Tugas Pertama
            </button>
          </div>
        ) : (
          <div className="space-y-2">
            {todayTodos.slice(0, 4).map((todo) => (
              <button
                key={todo.id}
                type="button"
                onClick={() => toggleTodo(todo.id)}
                className={`w-full flex items-center gap-3 p-3 rounded-2xl border text-left transition cursor-pointer ${
                  todo.completed
                    ? 'bg-emerald-50/60 dark:bg-emerald-950/20 border-emerald-200/70 dark:border-emerald-900/50'
                    : 'bg-slate-50/70 dark:bg-slate-800/60 border-slate-100 dark:border-slate-700/60 hover:border-violet-200'
                }`}
              >
                {todo.completed ? (
                  <CheckCircle2 className="w-5 h-5 text-emerald-500 shrink-0" />
                ) : (
                  <Circle className="w-5 h-5 text-slate-300 dark:text-slate-600 shrink-0" />
                )}
                <div className="min-w-0 flex-1">
                  <p
                    className={`text-xs font-bold truncate ${
                      todo.completed
                        ? 'line-through text-slate-400 dark:text-slate-500'
                        : 'text-slate-800 dark:text-slate-100'
                    }`}
                  >
                    {todo.title}
                  </p>
                  {todo.dueTime && (
                    <p className="text-[10px] font-medium text-slate-400 mt-0.5">Pukul {todo.dueTime}</p>
                  )}
                </div>
                <span
                  className={`text-[10px] font-bold px-2 py-0.5 rounded-full capitalize ${
                    todo.priority === 'high'
                      ? 'bg-rose-100 text-rose-600 dark:bg-rose-500/20 dark:text-rose-300'
                      : todo.priority === 'medium'
                      ? 'bg-violet-100 text-violet-700 dark:bg-violet-500/20 dark:text-violet-300'
                      : 'bg-sky-100 text-sky-700 dark:bg-sky-500/20 dark:text-sky-300'
                  }`}
                >
                  {todo.priority === 'high' ? 'Tinggi' : todo.priority === 'medium' ? 'Sedang' : 'Rendah'}
                </span>
              </button>
            ))}
          </div>
        )}
      </section>

      {/* Quick Habit Check-in Strip */}
      <section>
        <div className="flex items-center justify-between mb-2.5 px-1">
          <h3 className="text-sm font-extrabold text-slate-900 dark:text-white">Check-in Habit Cepat</h3>
          <button
            type="button"
            onClick={() => onNavigate('habits')}
            className="text-xs font-bold text-sky-600 dark:text-sky-400 inline-flex items-center gap-1 hover:underline cursor-pointer"
          >
            Kelola <ArrowRight className="w-3.5 h-3.5" />
          </button>
        </div>

        <div className="flex gap-2.5 overflow-x-auto no-scrollbar pb-1">
          {habits.map((habit) => {
            const done = habit.completedDates.includes(today);
            const streak = calculateHabitStreak(habit.completedDates, today).current;
            return (
              <button
                key={habit.id}
                type="button"
                onClick={() => toggleHabitDate(habit.id, today)}
                className={`min-w-[136px] rounded-2xl p-3.5 border text-left transition active:scale-95 cursor-pointer ${
                  done
                    ? 'sky-action-gradient text-white border-transparent shadow-md shadow-sky-500/25'
                    : 'bg-white dark:bg-slate-900 border-violet-100 dark:border-slate-800 text-slate-800 dark:text-slate-100 shadow-sm'
                }`}
              >
                <div className="flex items-center justify-between">
                  <span className="text-xl">{habit.emoji}</span>
                  <span
                    className={`text-[10px] font-bold px-2 py-0.5 rounded-full ${
                      done ? 'bg-white/25 text-white' : 'bg-violet-50 dark:bg-slate-800 text-violet-600 dark:text-violet-400'
                    }`}
                  >
                    🔥 {streak}
                  </span>
                </div>
                <p className="text-xs font-bold mt-2.5 line-clamp-1">{habit.name}</p>
                <p className={`text-[10px] mt-0.5 ${done ? 'text-sky-50' : 'text-slate-400'}`}>
                  {done ? 'Tuntas hari ini!' : 'Ketuk untuk centang'}
                </p>
              </button>
            );
          })}
        </div>
      </section>

      {/* Active Goals Preview */}
      {activeGoals.length > 0 && (
        <section className="rounded-3xl bg-white dark:bg-slate-900 p-4 border border-slate-100 dark:border-slate-800 shadow-sm">
          <div className="flex items-center justify-between mb-3">
            <div className="flex items-center gap-2">
              <Target className="w-4 h-4 text-violet-500" />
              <h3 className="text-sm font-extrabold text-slate-900 dark:text-white">Target Hidup Aktif</h3>
            </div>
            <button
              type="button"
              onClick={() => onNavigate('goals')}
              className="text-xs font-bold text-violet-600 dark:text-violet-400 inline-flex items-center gap-1 hover:underline cursor-pointer"
            >
              Semua <ArrowRight className="w-3.5 h-3.5" />
            </button>
          </div>
          <div className="space-y-3">
            {activeGoals.map((goal) => (
              <div
                key={goal.id}
                onClick={() => onNavigate('goals')}
                className="p-3 rounded-2xl bg-slate-50/80 dark:bg-slate-800/60 border border-slate-100 dark:border-slate-700/60 cursor-pointer"
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="text-xs font-bold text-slate-800 dark:text-slate-100 truncate">
                    {goal.title}
                  </span>
                  <span className="text-xs font-extrabold text-violet-600 dark:text-violet-400 shrink-0">
                    {goal.progress}%
                  </span>
                </div>
                <div className="w-full h-2 rounded-full bg-slate-200 dark:bg-slate-700 mt-2 overflow-hidden">
                  <div
                    className="h-full rounded-full sunrise-gradient transition-all duration-500"
                    style={{ width: `${goal.progress}%` }}
                  />
                </div>
              </div>
            ))}
          </div>
        </section>
      )}
    </div>
  );
}
