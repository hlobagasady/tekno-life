import React, { useState } from 'react';
import { createPortal } from 'react-dom';
import {
  CheckCircle2,
  Circle,
  Compass,
  Flag,
  Info,
  Plus,
  Rocket,
  Sparkles,
  Trash2,
  X,
} from 'lucide-react';
import { useLifeData } from '../context/LifeDataContext';
import { addDays, formatIndonesianDate, toDateKey } from '../lib/date';
import type { GoalCategory, GoalHorizon } from '../types';

const GOAL_CATEGORY_LABELS: Record<GoalCategory, string> = {
  karier: 'Karier',
  keuangan: 'Keuangan',
  kesehatan: 'Kesehatan',
  belajar: 'Belajar',
  pribadi: 'Pribadi',
};

export function GoalsView() {
  const { goals, addGoal, toggleGoalMilestone, addGoalMilestone, updateGoalProgress, deleteGoal } =
    useLifeData();

  const [horizon, setHorizon] = useState<GoalHorizon>('short');
  const [showModal, setShowModal] = useState(false);
  const [showInfo, setShowInfo] = useState(false);
  const [milestoneInputs, setMilestoneInputs] = useState<Record<string, string>>({});

  // Add goal form state
  const [title, setTitle] = useState('');
  const [formHorizon, setFormHorizon] = useState<GoalHorizon>('short');
  const [category, setCategory] = useState<GoalCategory>('karier');
  const [motivation, setMotivation] = useState('');
  const [targetDate, setTargetDate] = useState(addDays(toDateKey(), 60));
  const [rawMilestones, setRawMilestones] = useState('');

  const filteredGoals = goals.filter((g) => g.horizon === horizon);
  const shortCount = goals.filter((g) => g.horizon === 'short').length;
  const longCount = goals.filter((g) => g.horizon === 'long').length;

  const handleCreateGoal = (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim()) return;

    const milestones = rawMilestones
      .split('\n')
      .map((line) => line.trim())
      .filter(Boolean)
      .map((line) => ({
        id: crypto.randomUUID(),
        title: line,
        done: false,
      }));

    addGoal({
      title: title.trim(),
      horizon: formHorizon,
      category,
      motivation: motivation.trim(),
      targetDate,
      milestones,
    });

    setHorizon(formHorizon);
    setTitle('');
    setMotivation('');
    setRawMilestones('');
    setShowModal(false);
  };

  const handleAddInlineMilestone = (goalId: string) => {
    const val = (milestoneInputs[goalId] ?? '').trim();
    if (!val) return;
    addGoalMilestone(goalId, val);
    setMilestoneInputs((prev) => ({ ...prev, [goalId]: '' }));
  };

  return (
    <div className="space-y-4 pb-4 animate-pop-in">
      {/* Header */}
      <div className="flex items-center justify-between gap-2">
        <div className="flex items-center gap-1.5 min-w-0">
          <h2 className="text-lg font-extrabold text-slate-900 dark:text-white truncate">
            Target Hidup
          </h2>
          <button
            type="button"
            onClick={() => setShowInfo((v) => !v)}
            className="w-6 h-6 rounded-full text-slate-400 hover:text-violet-600 hover:bg-violet-50 dark:hover:bg-slate-800 flex items-center justify-center transition shrink-0 cursor-pointer"
            aria-label="Info Target Hidup"
            title="Info"
          >
            <Info className="w-4 h-4" />
          </button>
        </div>
        <button
          type="button"
          onClick={() => {
            setFormHorizon(horizon);
            setTargetDate(addDays(toDateKey(), horizon === 'short' ? 60 : 300));
            setShowModal(true);
          }}
          className="px-3.5 py-2 rounded-2xl sky-action-gradient text-white text-xs font-bold shadow-md shadow-sky-500/25 inline-flex items-center gap-1.5 whitespace-nowrap shrink-0 active:scale-95 transition cursor-pointer"
        >
          <Plus className="w-4 h-4" /> Target
        </button>
      </div>

      {showInfo && (
        <div className="rounded-2xl bg-violet-50/80 dark:bg-violet-950/40 border border-violet-200/70 dark:border-violet-800/60 px-3.5 py-2.5 text-xs text-violet-900 dark:text-violet-200 animate-pop-in">
          Pecah impian besar jadi langkah kecil yang bisa dicapai.
        </div>
      )}

      {/* Horizon Switch */}
      <div className="grid grid-cols-2 gap-2 p-1.5 rounded-2xl bg-white dark:bg-slate-900 border border-slate-100 dark:border-slate-800 shadow-sm">
        <button
          type="button"
          onClick={() => setHorizon('short')}
          className={`py-2.5 px-3 rounded-xl text-xs font-extrabold transition flex items-center justify-center gap-1.5 cursor-pointer ${
            horizon === 'short'
              ? 'sky-action-gradient text-white shadow-md shadow-sky-500/25'
              : 'text-slate-500 dark:text-slate-400 hover:text-slate-800'
          }`}
        >
          <Rocket className="w-3.5 h-3.5" />
          Jangka Pendek ({shortCount})
        </button>
        <button
          type="button"
          onClick={() => setHorizon('long')}
          className={`py-2.5 px-3 rounded-xl text-xs font-extrabold transition flex items-center justify-center gap-1.5 cursor-pointer ${
            horizon === 'long'
              ? 'energy-gradient-violet text-white shadow-md shadow-violet-500/20'
              : 'text-slate-500 dark:text-slate-400 hover:text-slate-800'
          }`}
        >
          <Compass className="w-3.5 h-3.5" />
          Jangka Panjang ({longCount})
        </button>
      </div>

      {/* Goals List */}
      <section className="space-y-3.5">
        {filteredGoals.length === 0 ? (
          <div className="rounded-3xl bg-white dark:bg-slate-900 border border-dashed border-slate-200 dark:border-slate-800 p-7 text-center">
            <p className="text-sm font-bold text-slate-700 dark:text-slate-200">
              Belum ada target {horizon === 'short' ? 'jangka pendek' : 'jangka panjang'}
            </p>
            <p className="text-xs text-slate-400 mt-1">
              Tulis satu target yang membuatmu bersemangat bangun setiap pagi!
            </p>
          </div>
        ) : (
          filteredGoals.map((goal) => (
            <article
              key={goal.id}
              className="rounded-3xl bg-white dark:bg-slate-900 p-4 border border-slate-100 dark:border-slate-800 shadow-sm space-y-3"
            >
              <div className="flex items-start justify-between gap-2">
                <div className="min-w-0">
                  <div className="flex items-center gap-1.5 flex-wrap">
                    <span className="text-[10px] font-bold px-2.5 py-0.5 rounded-full bg-violet-100 dark:bg-violet-500/20 text-violet-700 dark:text-violet-300">
                      {GOAL_CATEGORY_LABELS[goal.category]}
                    </span>
                    <span className="text-[10px] font-semibold text-slate-400 inline-flex items-center gap-1">
                      <Flag className="w-3 h-3" /> Target {formatIndonesianDate(goal.targetDate, { year: true })}
                    </span>
                  </div>
                  <h3 className="text-base font-extrabold text-slate-900 dark:text-white mt-1.5 leading-snug">
                    {goal.title}
                  </h3>
                </div>
                <button
                  type="button"
                  onClick={() => deleteGoal(goal.id)}
                  className="p-1.5 rounded-xl text-slate-400 hover:text-rose-500 hover:bg-rose-50 dark:hover:bg-rose-950/40 transition cursor-pointer"
                  aria-label="Hapus target"
                >
                  <Trash2 className="w-4 h-4" />
                </button>
              </div>

              {goal.motivation && (
                <div className="rounded-2xl bg-[#F4EEFF] dark:bg-violet-950/30 border border-violet-100 dark:border-violet-900/40 px-3 py-2 flex items-start gap-2">
                  <Sparkles className="w-3.5 h-3.5 text-violet-500 shrink-0 mt-0.5" />
                  <p className="text-[11px] font-medium text-violet-900 dark:text-violet-200 leading-relaxed">
                    {goal.motivation}
                  </p>
                </div>
              )}

              {/* Progress Bar */}
              <div>
                <div className="flex items-center justify-between text-xs mb-1.5">
                  <span className="font-bold text-slate-600 dark:text-slate-300">
                    {goal.progress === 100 ? 'Target Tercapai! 🎉' : 'Progres Pencapaian'}
                  </span>
                  <span className="font-extrabold text-violet-600 dark:text-violet-400">
                    {goal.progress}%
                  </span>
                </div>
                <div className="w-full h-2.5 rounded-full bg-slate-100 dark:bg-slate-800 overflow-hidden">
                  <div
                    className={`h-full rounded-full transition-all duration-500 ${
                      goal.horizon === 'short' ? 'sky-action-gradient' : 'energy-gradient-violet'
                    }`}
                    style={{ width: `${goal.progress}%` }}
                  />
                </div>
                {goal.milestones.length === 0 && (
                  <input
                    type="range"
                    min={0}
                    max={100}
                    step={5}
                    value={goal.progress}
                    onChange={(e) => updateGoalProgress(goal.id, Number(e.target.value))}
                    className="w-full mt-2 accent-violet-600"
                  />
                )}
              </div>

              {/* Milestones Checklist */}
              <div className="space-y-1.5 pt-1">
                {goal.milestones.map((ms) => (
                  <button
                    key={ms.id}
                    type="button"
                    onClick={() => toggleGoalMilestone(goal.id, ms.id)}
                    className="w-full flex items-center gap-2.5 p-2 rounded-xl hover:bg-slate-50 dark:hover:bg-slate-800/60 text-left transition cursor-pointer"
                  >
                    {ms.done ? (
                      <CheckCircle2 className="w-4 h-4 text-emerald-500 shrink-0" />
                    ) : (
                      <Circle className="w-4 h-4 text-slate-300 dark:text-slate-600 shrink-0" />
                    )}
                    <span
                      className={`text-xs font-medium ${
                        ms.done
                          ? 'line-through text-slate-400'
                          : 'text-slate-700 dark:text-slate-200'
                      }`}
                    >
                      {ms.title}
                    </span>
                  </button>
                ))}

                {/* Inline Add Milestone */}
                <div className="flex items-center gap-1.5 pt-1">
                  <input
                    type="text"
                    value={milestoneInputs[goal.id] ?? ''}
                    onChange={(e) =>
                      setMilestoneInputs((prev) => ({ ...prev, [goal.id]: e.target.value }))
                    }
                    onKeyDown={(e) => {
                      if (e.key === 'Enter') {
                        e.preventDefault();
                        handleAddInlineMilestone(goal.id);
                      }
                    }}
                    placeholder="+ Tambah langkah kecil (milestone)..."
                    className="flex-1 px-3 py-2 rounded-xl bg-slate-50 dark:bg-slate-800/70 border border-slate-200 dark:border-slate-700 text-xs focus:outline-none focus:ring-2 focus:ring-violet-500/30"
                  />
                  <button
                    type="button"
                    onClick={() => handleAddInlineMilestone(goal.id)}
                    className="px-3 py-2 rounded-xl bg-slate-900 dark:bg-white text-white dark:text-slate-900 text-xs font-bold cursor-pointer"
                  >
                    Tambah
                  </button>
                </div>
              </div>
            </article>
          ))
        )}
      </section>

      {/* Add Goal Modal */}
      {showModal &&
        createPortal(
          <div className="fixed inset-0 z-50 bg-slate-950/60 backdrop-blur-xs flex items-center justify-center p-4">
            <div className="w-full max-w-md max-h-[88dvh] overflow-y-auto rounded-3xl bg-white dark:bg-slate-900 p-5 shadow-2xl border border-slate-100 dark:border-slate-800 animate-pop-in">
            <div className="flex items-center justify-between mb-4">
              <h3 className="text-base font-extrabold text-slate-900 dark:text-white">
                Target Hidup Baru
              </h3>
              <button
                type="button"
                onClick={() => setShowModal(false)}
                className="w-8 h-8 rounded-full bg-slate-100 dark:bg-slate-800 flex items-center justify-center text-slate-500 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handleCreateGoal} className="space-y-3.5">
              <div>
                <label className="text-xs font-bold text-slate-600 dark:text-slate-300">Nama Target</label>
                <input
                  type="text"
                  required
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  placeholder="Contoh: Lulus sertifikasi & naik gaji"
                  className="mt-1 w-full px-3.5 py-2.5 rounded-2xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-sm focus:outline-none focus:ring-2 focus:ring-violet-500/40"
                />
              </div>

              <div className="grid grid-cols-2 gap-2.5">
                <div>
                  <label className="text-xs font-bold text-slate-600 dark:text-slate-300">Jangka Waktu</label>
                  <select
                    value={formHorizon}
                    onChange={(e) => setFormHorizon(e.target.value as GoalHorizon)}
                    className="mt-1 w-full px-3 py-2.5 rounded-2xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-xs font-semibold"
                  >
                    <option value="short">Jangka Pendek (1–3 bln)</option>
                    <option value="long">Jangka Panjang (6–12+ bln)</option>
                  </select>
                </div>
                <div>
                  <label className="text-xs font-bold text-slate-600 dark:text-slate-300">Kategori</label>
                  <select
                    value={category}
                    onChange={(e) => setCategory(e.target.value as GoalCategory)}
                    className="mt-1 w-full px-3 py-2.5 rounded-2xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-xs font-semibold"
                  >
                    <option value="karier">Karier</option>
                    <option value="keuangan">Keuangan</option>
                    <option value="kesehatan">Kesehatan</option>
                    <option value="belajar">Belajar</option>
                    <option value="pribadi">Pribadi</option>
                  </select>
                </div>
              </div>

              <div>
                <label className="text-xs font-bold text-slate-600 dark:text-slate-300">Tanggal Target</label>
                <input
                  type="date"
                  required
                  value={targetDate}
                  onChange={(e) => setTargetDate(e.target.value)}
                  className="mt-1 w-full px-3.5 py-2.5 rounded-2xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-xs font-semibold"
                />
              </div>

              <div>
                <label className="text-xs font-bold text-slate-600 dark:text-slate-300">
                  Alasan Kuat (Why)
                </label>
                <input
                  type="text"
                  value={motivation}
                  onChange={(e) => setMotivation(e.target.value)}
                  placeholder="Kenapa target ini penting banget buat kamu?"
                  className="mt-1 w-full px-3.5 py-2.5 rounded-2xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-sm focus:outline-none focus:ring-2 focus:ring-violet-500/40"
                />
              </div>

              <div>
                <label className="text-xs font-bold text-slate-600 dark:text-slate-300">
                  Langkah Milestone (1 baris = 1 langkah)
                </label>
                <textarea
                  rows={3}
                  value={rawMilestones}
                  onChange={(e) => setRawMilestones(e.target.value)}
                  placeholder={'Selesaikan kursus dasar\nBuat 2 proyek latihan\nDaftar ujian sertifikasi'}
                  className="mt-1 w-full px-3.5 py-2.5 rounded-2xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-xs leading-relaxed focus:outline-none focus:ring-2 focus:ring-violet-500/40"
                />
              </div>

              <button
                type="submit"
                className="w-full py-3 rounded-2xl sky-action-gradient text-white font-bold text-sm shadow-lg shadow-sky-500/25 active:scale-[0.98] transition cursor-pointer"
              >
                Simpan Target Hidup
              </button>
            </form>
          </div>
        </div>,
          document.body
        )}
    </div>
  );
}
