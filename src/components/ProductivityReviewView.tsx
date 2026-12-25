import React, { useMemo, useState } from 'react';
import {
  Activity,
  Award,
  BarChart3,
  BookOpenCheck,
  CheckCircle2,
  Flame,
  Info,
  Sparkles,
  Trash2,
  Zap,
} from 'lucide-react';
import { useLifeData } from '../context/LifeDataContext';
import {
  getISOWeekInfo,
  getLastNDays,
  getMonthInfo,
  getShortDayLabel,
  toDateKey,
} from '../lib/date';
import type { ReviewPeriodType, TodoCategory } from '../types';
import { HeroBackdropVines } from './AnimatedHeroArt';

const MOOD_EMOJIS = ['😫', '😕', '🙂', '😄', '🤩'];

const CATEGORY_META: Record<TodoCategory, { label: string; color: string }> = {
  kerja: { label: 'Kerja', color: 'bg-violet-500' },
  belajar: { label: 'Belajar', color: 'bg-sky-500' },
  kesehatan: { label: 'Kesehatan', color: 'bg-emerald-500' },
  pribadi: { label: 'Pribadi', color: 'bg-rose-400' },
};

export function ProductivityReviewView() {
  const { todos, habits, goals, reviews, addReview, deleteReview } = useLifeData();
  const [section, setSection] = useState<'productivity' | 'review'>('productivity');
  const [showInfo, setShowInfo] = useState(false);

  // Review form state
  const [periodType, setPeriodType] = useState<ReviewPeriodType>('weekly');
  const [moodScore, setMoodScore] = useState(4);
  const [energyScore, setEnergyScore] = useState(4);
  const [wins, setWins] = useState('');
  const [challenges, setChallenges] = useState('');
  const [nextFocus, setNextFocus] = useState('');
  const [savedToast, setSavedToast] = useState(false);

  const today = toDateKey();
  const last7Days = useMemo(() => getLastNDays(7, today), [today]);

  // Productivity calculations
  const totalTodos = todos.length;
  const completedTodos = todos.filter((t) => t.completed).length;
  const todoCompletionRate = totalTodos > 0 ? Math.round((completedTodos / totalTodos) * 100) : 0;

  const weeklyHabitCheckins = useMemo(() => {
    const daySet = new Set(last7Days);
    return habits.reduce(
      (sum, h) => sum + h.completedDates.filter((d) => daySet.has(d)).length,
      0
    );
  }, [habits, last7Days]);

  const weeklyHabitTarget = useMemo(
    () => habits.reduce((sum, h) => sum + h.targetDaysPerWeek, 0),
    [habits]
  );

  const habitConsistencyRate =
    weeklyHabitTarget > 0
      ? Math.min(100, Math.round((weeklyHabitCheckins / weeklyHabitTarget) * 100))
      : 0;

  const avgGoalProgress =
    goals.length > 0
      ? Math.round(goals.reduce((sum, g) => sum + g.progress, 0) / goals.length)
      : 0;

  const productivityScore = Math.round(
    todoCompletionRate * 0.4 + habitConsistencyRate * 0.4 + avgGoalProgress * 0.2
  );

  // 7-day bar chart data
  const dailyActivity = useMemo(() => {
    return last7Days.map((dateKey) => {
      const todosDone = todos.filter(
        (t) => t.completed && (t.completedAt?.slice(0, 10) === dateKey || t.dueDate === dateKey)
      ).length;
      const habitsDone = habits.filter((h) => h.completedDates.includes(dateKey)).length;
      return {
        dateKey,
        label: getShortDayLabel(dateKey),
        total: todosDone + habitsDone,
        todosDone,
        habitsDone,
      };
    });
  }, [last7Days, todos, habits]);

  const maxDailyTotal = Math.max(4, ...dailyActivity.map((d) => d.total));

  // Category breakdown
  const categoryStats = useMemo(() => {
    return (Object.keys(CATEGORY_META) as TodoCategory[]).map((cat) => {
      const items = todos.filter((t) => t.category === cat);
      const done = items.filter((t) => t.completed).length;
      const pct = items.length > 0 ? Math.round((done / items.length) * 100) : 0;
      return { cat, total: items.length, done, pct, ...CATEGORY_META[cat] };
    });
  }, [todos]);

  // Period info for reviews
  const currentPeriodInfo = periodType === 'weekly' ? getISOWeekInfo() : getMonthInfo();
  const filteredReviews = reviews.filter((r) => r.periodType === periodType);

  const handleSaveReview = (e: React.FormEvent) => {
    e.preventDefault();
    if (!wins.trim() && !nextFocus.trim()) return;

    addReview({
      periodType,
      periodLabel: currentPeriodInfo.label,
      periodKey: currentPeriodInfo.key,
      moodScore,
      energyScore,
      wins: wins.trim(),
      challenges: challenges.trim(),
      nextFocus: nextFocus.trim(),
      completedTodosCount: completedTodos,
      habitCheckinsCount: weeklyHabitCheckins,
    });

    setWins('');
    setChallenges('');
    setNextFocus('');
    setSavedToast(true);
    setTimeout(() => setSavedToast(false), 2600);
  };

  return (
    <div className="space-y-4 pb-4 animate-pop-in">
      {/* Header */}
      <div className="flex items-center gap-1.5">
        <h2 className="text-lg font-extrabold text-slate-900 dark:text-white">
          Produktivitas & Evaluasi
        </h2>
        <button
          type="button"
          onClick={() => setShowInfo((v) => !v)}
          className="w-6 h-6 rounded-full text-slate-400 hover:text-violet-600 hover:bg-violet-50 dark:hover:bg-slate-800 flex items-center justify-center transition shrink-0 cursor-pointer"
          aria-label="Info Produktivitas & Evaluasi"
          title="Info"
        >
          <Info className="w-4 h-4" />
        </button>
      </div>

      {showInfo && (
        <div className="rounded-2xl bg-violet-50/80 dark:bg-violet-950/40 border border-violet-200/70 dark:border-violet-800/60 px-3.5 py-2.5 text-xs text-violet-900 dark:text-violet-200 animate-pop-in">
          Pantau performa dan refleksikan progres mingguan serta bulananmu.
        </div>
      )}

      {/* Main Switch */}
      <div className="grid grid-cols-2 gap-2 p-1.5 rounded-2xl bg-white dark:bg-slate-900 border border-slate-100 dark:border-slate-800 shadow-sm">
        <button
          type="button"
          onClick={() => setSection('productivity')}
          className={`py-2.5 rounded-xl text-xs font-extrabold transition flex items-center justify-center gap-1.5 cursor-pointer ${
            section === 'productivity'
              ? 'sunrise-gradient text-white shadow-md shadow-violet-500/25'
              : 'text-slate-500 dark:text-slate-400'
          }`}
        >
          <BarChart3 className="w-3.5 h-3.5" />
          Produktivitas
        </button>
        <button
          type="button"
          onClick={() => setSection('review')}
          className={`py-2.5 rounded-xl text-xs font-extrabold transition flex items-center justify-center gap-1.5 cursor-pointer ${
            section === 'review'
              ? 'sky-action-gradient text-white shadow-md shadow-sky-500/25'
              : 'text-slate-500 dark:text-slate-400'
          }`}
        >
          <BookOpenCheck className="w-3.5 h-3.5" />
          Evaluasi ({reviews.length})
        </button>
      </div>

      {section === 'productivity' ? (
        <div className="space-y-4">
          {/* Score Hero */}
          <section className="sunrise-gradient rounded-3xl p-5 text-white shadow-lg shadow-violet-500/25 flex items-center justify-between gap-4 relative overflow-hidden">
            <HeroBackdropVines />
            <div className="relative z-10">
              <span className="inline-flex items-center gap-1 text-[10px] font-bold uppercase tracking-wider bg-white/20 px-2.5 py-1 rounded-full">
                <Activity className="w-3 h-3" /> Skor Produktivitas
              </span>
              <p className="text-4xl font-extrabold mt-2 leading-none">
                {productivityScore}
                <span className="text-base font-bold opacity-80">/100</span>
              </p>
              <p className="text-xs text-violet-100/95 mt-2 leading-relaxed">
                {productivityScore >= 75
                  ? 'Luar biasa! Ritme kerjamu sangat tajam minggu ini 🔥'
                  : productivityScore >= 45
                  ? 'Progres bagus! Sedikit lagi konsistensi untuk tembus level puncak 💪'
                  : 'Yuk mulai dari satu tugas & satu habit kecil hari ini! 🚀'}
              </p>
            </div>
            <div className="relative z-10 w-16 h-16 rounded-2xl bg-white/20 backdrop-blur-sm border border-white/25 flex items-center justify-center shrink-0 animate-float-slow">
              <Award className="w-9 h-9 text-white" />
            </div>
          </section>

          {/* 3 Metric Cards */}
          <section className="grid grid-cols-3 gap-2.5">
            <div className="rounded-2xl bg-[#E1F3FE] dark:bg-slate-900 p-3.5 border border-sky-200/70 dark:border-slate-800 shadow-sm">
              <p className="text-[10px] font-bold uppercase text-slate-500 dark:text-slate-400">Tugas Tuntas</p>
              <p className="text-lg font-extrabold text-sky-600 dark:text-sky-400 mt-1">
                {todoCompletionRate}%
              </p>
              <p className="text-[10px] text-slate-500 dark:text-slate-400 mt-0.5">
                {completedTodos}/{totalTodos} selesai
              </p>
            </div>
            <div className="rounded-2xl bg-[#DCF6E7] dark:bg-slate-900 p-3.5 border border-emerald-200/70 dark:border-slate-800 shadow-sm">
              <p className="text-[10px] font-bold uppercase text-slate-500 dark:text-slate-400">Konsistensi</p>
              <p className="text-lg font-extrabold text-emerald-600 dark:text-emerald-400 mt-1">
                {habitConsistencyRate}%
              </p>
              <p className="text-[10px] text-slate-500 dark:text-slate-400 mt-0.5">{weeklyHabitCheckins} check-in</p>
            </div>
            <div className="rounded-2xl bg-[#EFE2FE] dark:bg-slate-900 p-3.5 border border-violet-200/70 dark:border-slate-800 shadow-sm">
              <p className="text-[10px] font-bold uppercase text-slate-500 dark:text-slate-400">Target Hidup</p>
              <p className="text-lg font-extrabold text-violet-600 dark:text-violet-400 mt-1">
                {avgGoalProgress}%
              </p>
              <p className="text-[10px] text-slate-500 dark:text-slate-400 mt-0.5">{goals.length} target</p>
            </div>
          </section>

          {/* 7-Day Activity Chart */}
          <section className="rounded-3xl bg-white dark:bg-slate-900 p-4 border border-slate-100 dark:border-slate-800 shadow-sm">
            <div className="flex items-center justify-between mb-4">
              <div>
                <h3 className="text-sm font-extrabold text-slate-900 dark:text-white">
                  Aktivitas 7 Hari Terakhir
                </h3>
                <p className="text-[11px] text-slate-400">Gabungan tugas selesai + habit check-in</p>
              </div>
              <Zap className="w-4 h-4 text-violet-500" />
            </div>

            <div className="grid grid-cols-7 gap-2 items-end h-36 pt-2">
              {dailyActivity.map((day) => {
                const heightPct = Math.max(10, Math.round((day.total / maxDailyTotal) * 100));
                const isTodayBar = day.dateKey === today;
                return (
                  <div key={day.dateKey} className="flex flex-col items-center h-full justify-end">
                    <span className="text-[10px] font-bold text-slate-500 dark:text-slate-400 mb-1">
                      {day.total}
                    </span>
                    <div className="w-full max-w-[28px] h-24 rounded-xl bg-slate-100 dark:bg-slate-800 flex items-end overflow-hidden p-0.5">
                      <div
                        className={`w-full rounded-lg transition-all duration-500 ${
                          isTodayBar
                            ? 'sunrise-gradient'
                            : 'bg-sky-400/90 dark:bg-sky-500/80'
                        }`}
                        style={{ height: `${heightPct}%` }}
                      />
                    </div>
                    <span
                      className={`text-[10px] font-bold mt-1.5 ${
                        isTodayBar ? 'text-violet-600 dark:text-violet-400' : 'text-slate-400'
                      }`}
                    >
                      {day.label}
                    </span>
                  </div>
                );
              })}
            </div>
          </section>

          {/* Category Breakdown */}
          <section className="rounded-3xl bg-white dark:bg-slate-900 p-4 border border-slate-100 dark:border-slate-800 shadow-sm space-y-3">
            <h3 className="text-sm font-extrabold text-slate-900 dark:text-white">
              Distribusi Tugas per Kategori
            </h3>
            {categoryStats.map((item) => (
              <div key={item.cat}>
                <div className="flex items-center justify-between text-xs mb-1">
                  <span className="font-bold text-slate-700 dark:text-slate-200">{item.label}</span>
                  <span className="text-[11px] font-semibold text-slate-400">
                    {item.done}/{item.total} ({item.pct}%)
                  </span>
                </div>
                <div className="w-full h-2 rounded-full bg-slate-100 dark:bg-slate-800 overflow-hidden">
                  <div
                    className={`h-full rounded-full ${item.color} transition-all duration-500`}
                    style={{ width: `${item.pct}%` }}
                  />
                </div>
              </div>
            ))}
          </section>
        </div>
      ) : (
        <div className="space-y-4">
          {/* Weekly / Monthly Sub-toggle */}
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => setPeriodType('weekly')}
              className={`px-4 py-2 rounded-full text-xs font-bold transition cursor-pointer ${
                periodType === 'weekly'
                  ? 'bg-slate-900 dark:bg-white text-white dark:text-slate-900'
                  : 'bg-white dark:bg-slate-900 text-slate-500 border border-slate-200 dark:border-slate-800'
              }`}
            >
              Evaluasi Mingguan
            </button>
            <button
              type="button"
              onClick={() => setPeriodType('monthly')}
              className={`px-4 py-2 rounded-full text-xs font-bold transition cursor-pointer ${
                periodType === 'monthly'
                  ? 'bg-slate-900 dark:bg-white text-white dark:text-slate-900'
                  : 'bg-white dark:bg-slate-900 text-slate-500 border border-slate-200 dark:border-slate-800'
              }`}
            >
              Evaluasi Bulanan
            </button>
          </div>

          {/* Reflection Form Card */}
          <form
            onSubmit={handleSaveReview}
            className="rounded-3xl bg-white dark:bg-slate-900 p-4 border border-violet-100 dark:border-slate-800 shadow-sm space-y-3.5"
          >
            <div className="flex items-center justify-between">
              <div>
                <span className="text-[10px] font-bold uppercase tracking-wider text-violet-600 dark:text-violet-400">
                  Refleksi {periodType === 'weekly' ? 'Mingguan' : 'Bulanan'}
                </span>
                <h3 className="text-sm font-extrabold text-slate-900 dark:text-white">
                  {currentPeriodInfo.label}
                </h3>
              </div>
              <div className="flex items-center gap-1.5 text-[11px] font-bold text-slate-500 bg-slate-100 dark:bg-slate-800 px-2.5 py-1 rounded-full">
                <CheckCircle2 className="w-3.5 h-3.5 text-emerald-500" />
                {completedTodos} tugas • {weeklyHabitCheckins} habit
              </div>
            </div>

            {/* Mood & Energy Selectors */}
            <div className="grid grid-cols-2 gap-3">
              <div className="rounded-2xl bg-slate-50 dark:bg-slate-800/60 p-3">
                <p className="text-[11px] font-bold text-slate-600 dark:text-slate-300 mb-2">
                  Mood Periode Ini
                </p>
                <div className="flex items-center justify-between">
                  {MOOD_EMOJIS.map((em, idx) => {
                    const score = idx + 1;
                    return (
                      <button
                        key={em}
                        type="button"
                        onClick={() => setMoodScore(score)}
                        className={`w-7 h-7 rounded-full text-base flex items-center justify-center transition cursor-pointer ${
                          moodScore === score
                            ? 'bg-violet-100 dark:bg-violet-500/30 scale-125'
                            : 'opacity-45 hover:opacity-80'
                        }`}
                      >
                        {em}
                      </button>
                    );
                  })}
                </div>
              </div>

              <div className="rounded-2xl bg-slate-50 dark:bg-slate-800/60 p-3">
                <p className="text-[11px] font-bold text-slate-600 dark:text-slate-300 mb-2">
                  Level Energi ({energyScore}/5)
                </p>
                <div className="flex items-center justify-between">
                  {[1, 2, 3, 4, 5].map((lv) => (
                    <button
                      key={lv}
                      type="button"
                      onClick={() => setEnergyScore(lv)}
                      className={`w-7 h-7 rounded-full flex items-center justify-center transition cursor-pointer ${
                        lv <= energyScore
                          ? 'text-sky-500 bg-sky-100 dark:bg-sky-500/20'
                          : 'text-slate-300 dark:text-slate-600'
                      }`}
                    >
                      <Flame className="w-4 h-4 fill-current" />
                    </button>
                  ))}
                </div>
              </div>
            </div>

            <div>
              <label className="text-xs font-bold text-slate-600 dark:text-slate-300">
                🏆 Pencapaian Terbaik (Wins)
              </label>
              <textarea
                rows={2}
                required
                value={wins}
                onChange={(e) => setWins(e.target.value)}
                placeholder="Apa hal paling membanggakan yang berhasil kamu selesaikan?"
                className="mt-1 w-full px-3.5 py-2.5 rounded-2xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-xs leading-relaxed focus:outline-none focus:ring-2 focus:ring-teal-500/40"
              />
            </div>

            <div>
              <label className="text-xs font-bold text-slate-600 dark:text-slate-300">
                💡 Tantangan & Pelajaran
              </label>
              <textarea
                rows={2}
                value={challenges}
                onChange={(e) => setChallenges(e.target.value)}
                placeholder="Apa hambatan utama dan pelajaran yang bisa diambil?"
                className="mt-1 w-full px-3.5 py-2.5 rounded-2xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-xs leading-relaxed focus:outline-none focus:ring-2 focus:ring-teal-500/40"
              />
            </div>

            <div>
              <label className="text-xs font-bold text-slate-600 dark:text-slate-300">
                🎯 Fokus Periode Berikutnya
              </label>
              <textarea
                rows={2}
                required
                value={nextFocus}
                onChange={(e) => setNextFocus(e.target.value)}
                placeholder="Satu perubahan nyata agar periode depan jauh lebih mantap!"
                className="mt-1 w-full px-3.5 py-2.5 rounded-2xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-xs leading-relaxed focus:outline-none focus:ring-2 focus:ring-teal-500/40"
              />
            </div>

            <button
              type="submit"
              className="w-full py-3 rounded-2xl sky-action-gradient text-white font-bold text-sm shadow-lg shadow-sky-500/25 active:scale-[0.98] transition flex items-center justify-center gap-1.5 cursor-pointer"
            >
              <Sparkles className="w-4 h-4" />
              Simpan Evaluasi {periodType === 'weekly' ? 'Mingguan' : 'Bulanan'}
            </button>

            {savedToast && (
              <p className="text-center text-xs font-bold text-emerald-600 dark:text-emerald-400">
                ✓ Evaluasi tersimpan! Terus bertumbuh lebih baik setiap periode.
              </p>
            )}
          </form>

          {/* Saved History */}
          <section className="space-y-2.5">
            <h3 className="text-sm font-extrabold text-slate-900 dark:text-white px-1">
              Riwayat Evaluasi {periodType === 'weekly' ? 'Mingguan' : 'Bulanan'}
            </h3>
            {filteredReviews.length === 0 ? (
              <div className="rounded-3xl bg-white dark:bg-slate-900 border border-dashed border-slate-200 dark:border-slate-800 p-6 text-center text-xs text-slate-400">
                Belum ada catatan evaluasi {periodType === 'weekly' ? 'mingguan' : 'bulanan'}.
              </div>
            ) : (
              filteredReviews.map((rev) => (
                <article
                  key={rev.id}
                  className="rounded-3xl bg-white dark:bg-slate-900 p-4 border border-slate-100 dark:border-slate-800 shadow-sm space-y-2.5"
                >
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-2">
                      <span className="text-lg">{MOOD_EMOJIS[Math.max(0, rev.moodScore - 1)]}</span>
                      <div>
                        <p className="text-xs font-extrabold text-slate-900 dark:text-white">
                          {rev.periodLabel}
                        </p>
                        <p className="text-[10px] text-slate-400">
                          Energi {rev.energyScore}/5 • {rev.completedTodosCount} tugas •{' '}
                          {rev.habitCheckinsCount} habit
                        </p>
                      </div>
                    </div>
                    <button
                      type="button"
                      onClick={() => deleteReview(rev.id)}
                      className="p-1.5 rounded-xl text-slate-400 hover:text-rose-500 transition cursor-pointer"
                      aria-label="Hapus evaluasi"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>

                  {rev.wins && (
                    <div className="text-xs text-slate-700 dark:text-slate-200 bg-emerald-50/70 dark:bg-emerald-950/25 rounded-2xl p-2.5">
                      <span className="font-bold text-emerald-700 dark:text-emerald-300">Wins: </span>
                      {rev.wins}
                    </div>
                  )}
                  {rev.challenges && (
                    <div className="text-xs text-slate-700 dark:text-slate-200 bg-amber-50/70 dark:bg-amber-950/25 rounded-2xl p-2.5">
                      <span className="font-bold text-amber-700 dark:text-amber-300">Pelajaran: </span>
                      {rev.challenges}
                    </div>
                  )}
                  {rev.nextFocus && (
                    <div className="text-xs text-slate-700 dark:text-slate-200 bg-violet-50/80 dark:bg-violet-950/25 rounded-2xl p-2.5">
                      <span className="font-bold text-violet-700 dark:text-violet-300">Fokus Depan: </span>
                      {rev.nextFocus}
                    </div>
                  )}
                </article>
              ))
            )}
          </section>
        </div>
      )}
    </div>
  );
}
