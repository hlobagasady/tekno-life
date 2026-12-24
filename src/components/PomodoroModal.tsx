import { useEffect, useMemo, useRef, useState } from 'react';
import {
  CheckCircle2,
  Coffee,
  Flame,
  Pause,
  Play,
  RotateCcw,
  SkipForward,
  Timer,
  Volume2,
  VolumeX,
  X,
} from 'lucide-react';
import { useLifeData } from '../context/LifeDataContext';
import { toDateKey } from '../lib/date';

type PomodoroMode = 'focus' | 'short_break' | 'long_break';

const MODE_CONFIG: Record<
  PomodoroMode,
  { label: string; minutes: number; accent: string; ringColor: string }
> = {
  focus: {
    label: 'Fokus',
    minutes: 25,
    accent: 'sunrise-gradient',
    ringColor: '#7C5CFA',
  },
  short_break: {
    label: 'Istirahat',
    minutes: 5,
    accent: 'sky-action-gradient',
    ringColor: '#1EA3E8',
  },
  long_break: {
    label: 'Rehat Panjang',
    minutes: 15,
    accent: 'energy-gradient-teal',
    ringColor: '#10B981',
  },
};

const STATS_KEY = 'teknolife_pomodoro_stats_v1';

interface PomodoroStats {
  date: string;
  completedFocus: number;
}

function loadTodayStats(): number {
  const today = toDateKey();
  try {
    const raw = localStorage.getItem(STATS_KEY);
    if (!raw) return 0;
    const parsed = JSON.parse(raw) as Partial<PomodoroStats>;
    return parsed.date === today ? Number(parsed.completedFocus || 0) : 0;
  } catch {
    return 0;
  }
}

function saveTodayStats(count: number) {
  try {
    localStorage.setItem(
      STATS_KEY,
      JSON.stringify({ date: toDateKey(), completedFocus: count })
    );
  } catch {
    // ignore
  }
}

function playChime() {
  try {
    const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
    if (!AudioCtx) return;
    const ctx = new AudioCtx();
    const notes = [523.25, 659.25, 783.99]; // C5, E5, G5
    notes.forEach((freq, idx) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.value = freq;
      const start = ctx.currentTime + idx * 0.14;
      gain.gain.setValueAtTime(0.001, start);
      gain.gain.exponentialRampToValueAtTime(0.18, start + 0.03);
      gain.gain.exponentialRampToValueAtTime(0.001, start + 0.35);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(start);
      osc.stop(start + 0.36);
    });
  } catch {
    // ignore audio errors
  }
}

interface PomodoroControllerProps {
  open: boolean;
  onOpen: () => void;
  onClose: () => void;
}

export function PomodoroController({ open, onOpen, onClose }: PomodoroControllerProps) {
  const { todos } = useLifeData();
  const [mode, setMode] = useState<PomodoroMode>('focus');
  const [secondsLeft, setSecondsLeft] = useState(MODE_CONFIG.focus.minutes * 60);
  const [running, setRunning] = useState(false);
  const [soundOn, setSoundOn] = useState(true);
  const [completedToday, setCompletedToday] = useState<number>(() => loadTodayStats());
  const [selectedTodoId, setSelectedTodoId] = useState<string>('');
  const soundOnRef = useRef(soundOn);
  soundOnRef.current = soundOn;

  const pendingTodos = useMemo(
    () => todos.filter((t) => !t.completed).slice(0, 8),
    [todos]
  );

  const totalSeconds = MODE_CONFIG[mode].minutes * 60;
  const progress = Math.max(0, Math.min(1, (totalSeconds - secondsLeft) / totalSeconds));
  const radius = 78;
  const circumference = 2 * Math.PI * radius;
  const strokeDashoffset = circumference - progress * circumference;

  const switchMode = (nextMode: PomodoroMode, autoStart = false) => {
    setMode(nextMode);
    setSecondsLeft(MODE_CONFIG[nextMode].minutes * 60);
    setRunning(autoStart);
  };

  useEffect(() => {
    if (!running) return;

    const interval = setInterval(() => {
      setSecondsLeft((prev) => {
        if (prev <= 1) {
          if (soundOnRef.current) {
            playChime();
          }

          if (mode === 'focus') {
            setCompletedToday((c) => {
              const next = c + 1;
              saveTodayStats(next);
              const nextBreak: PomodoroMode = next % 4 === 0 ? 'long_break' : 'short_break';
              setMode(nextBreak);
              setSecondsLeft(MODE_CONFIG[nextBreak].minutes * 60);
              return next;
            });
          } else {
            setMode('focus');
            setSecondsLeft(MODE_CONFIG.focus.minutes * 60);
          }
          setRunning(false);
          return 0;
        }
        return prev - 1;
      });
    }, 1000);

    return () => clearInterval(interval);
  }, [running, mode]);

  const mins = String(Math.floor(secondsLeft / 60)).padStart(2, '0');
  const secs = String(secondsLeft % 60).padStart(2, '0');
  const formattedTime = `${mins}:${secs}`;

  const activeTodo = pendingTodos.find((t) => t.id === selectedTodoId);

  return (
    <>
      {/* Floating Mini Pill when running & modal is closed */}
      {!open && running && (
        <button
          type="button"
          onClick={onOpen}
          className="fixed bottom-20 left-4 sm:left-[calc(50%-204px)] z-30 px-3.5 py-2 rounded-full sunrise-gradient text-white shadow-xl shadow-violet-500/35 flex items-center gap-2 text-xs font-extrabold animate-pop-in cursor-pointer"
        >
          <Timer className="w-4 h-4 animate-pulse" />
          <span className="font-mono tabular-nums">{formattedTime}</span>
          <span className="text-[10px] opacity-90">{MODE_CONFIG[mode].label}</span>
        </button>
      )}

      {/* Modal */}
      {open && (
        <div className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-slate-950/60 backdrop-blur-xs p-0 sm:p-4">
          <div className="w-full max-w-md rounded-t-3xl sm:rounded-3xl bg-white dark:bg-slate-900 border border-violet-100 dark:border-slate-800 shadow-2xl p-5 space-y-5 animate-pop-in">
            {/* Header */}
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2.5">
                <div className={`w-9 h-9 rounded-2xl ${MODE_CONFIG[mode].accent} text-white flex items-center justify-center shadow-sm`}>
                  {mode === 'focus' ? <Flame className="w-4.5 h-4.5" /> : <Coffee className="w-4.5 h-4.5" />}
                </div>
                <div>
                  <h2 className="text-sm font-extrabold text-slate-900 dark:text-white leading-none">
                    Pomodoro Timer
                  </h2>
                  <p className="text-[11px] text-slate-500 dark:text-slate-400 mt-1">
                    Selesai hari ini: <strong>{completedToday} sesi</strong>
                  </p>
                </div>
              </div>

              <div className="flex items-center gap-1.5">
                <button
                  type="button"
                  onClick={() => setSoundOn((s) => !s)}
                  className="w-8 h-8 rounded-xl bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 flex items-center justify-center cursor-pointer"
                  aria-label="Toggle suara"
                  title={soundOn ? 'Matikan suara' : 'Nyalakan suara'}
                >
                  {soundOn ? <Volume2 className="w-4 h-4" /> : <VolumeX className="w-4 h-4" />}
                </button>
                <button
                  type="button"
                  onClick={onClose}
                  className="w-8 h-8 rounded-xl bg-slate-100 dark:bg-slate-800 text-slate-500 hover:text-slate-800 dark:hover:text-white flex items-center justify-center cursor-pointer"
                  aria-label="Tutup Pomodoro"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
            </div>

            {/* Mode Switcher */}
            <div className="grid grid-cols-3 gap-1.5 p-1 rounded-2xl bg-slate-100 dark:bg-slate-800/80">
              {(['focus', 'short_break', 'long_break'] as PomodoroMode[]).map((m) => (
                <button
                  key={m}
                  type="button"
                  onClick={() => switchMode(m)}
                  className={`py-2 rounded-xl text-xs font-bold transition cursor-pointer ${
                    mode === m
                      ? 'bg-white dark:bg-slate-900 text-violet-600 dark:text-violet-400 shadow-xs'
                      : 'text-slate-500 dark:text-slate-400'
                  }`}
                >
                  {MODE_CONFIG[m].label}
                </button>
              ))}
            </div>

            {/* Circular Timer Ring */}
            <div className="flex flex-col items-center justify-center py-2">
              <div className="relative w-48 h-48 flex items-center justify-center">
                <svg className="w-48 h-48 -rotate-90" viewBox="0 0 180 180">
                  <circle
                    cx="90"
                    cy="90"
                    r={radius}
                    stroke="currentColor"
                    className="text-slate-100 dark:text-slate-800"
                    strokeWidth="10"
                    fill="none"
                  />
                  <circle
                    cx="90"
                    cy="90"
                    r={radius}
                    stroke={MODE_CONFIG[mode].ringColor}
                    strokeWidth="10"
                    strokeLinecap="round"
                    fill="none"
                    strokeDasharray={circumference}
                    strokeDashoffset={strokeDashoffset}
                    className="transition-all duration-500 ease-out"
                  />
                </svg>
                <div className="absolute inset-0 flex flex-col items-center justify-center">
                  <span className="text-4xl font-extrabold font-mono tabular-nums tracking-tight text-slate-900 dark:text-white">
                    {formattedTime}
                  </span>
                  <span className="text-[11px] font-bold uppercase tracking-wider text-slate-400 mt-1">
                    {MODE_CONFIG[mode].label}
                  </span>
                </div>
              </div>
            </div>

            {/* Optional Focus Task Picker */}
            {mode === 'focus' && pendingTodos.length > 0 && (
              <div className="rounded-2xl bg-slate-50 dark:bg-slate-800/60 border border-slate-100 dark:border-slate-700/60 p-3">
                <label className="block text-[10px] font-bold uppercase tracking-wider text-slate-400 mb-1">
                  Fokus Pada Tugas (Opsional)
                </label>
                <select
                  value={selectedTodoId}
                  onChange={(e) => setSelectedTodoId(e.target.value)}
                  className="w-full bg-transparent text-xs font-bold text-slate-800 dark:text-slate-100 focus:outline-none"
                >
                  <option value="">— Bebas / Tanpa tugas spesifik —</option>
                  {pendingTodos.map((t) => (
                    <option key={t.id} value={t.id}>
                      {t.title}
                    </option>
                  ))}
                </select>
                {activeTodo && (
                  <p className="mt-1.5 text-[11px] text-emerald-600 dark:text-emerald-400 font-semibold flex items-center gap-1">
                    <CheckCircle2 className="w-3.5 h-3.5 shrink-0" />
                    Sedang fokus: {activeTodo.title}
                  </p>
                )}
              </div>
            )}

            {/* Controls */}
            <div className="flex items-center justify-center gap-3 pb-2">
              <button
                type="button"
                onClick={() => {
                  setRunning(false);
                  setSecondsLeft(MODE_CONFIG[mode].minutes * 60);
                }}
                className="w-11 h-11 rounded-2xl bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 flex items-center justify-center hover:bg-slate-200 dark:hover:bg-slate-700 transition cursor-pointer"
                aria-label="Reset timer"
                title="Reset"
              >
                <RotateCcw className="w-4.5 h-4.5" />
              </button>

              <button
                type="button"
                onClick={() => setRunning((r) => !r)}
                className={`flex-1 py-3.5 px-6 rounded-2xl ${MODE_CONFIG[mode].accent} text-white font-extrabold text-sm shadow-lg flex items-center justify-center gap-2 hover:brightness-105 active:scale-[0.98] transition cursor-pointer`}
              >
                {running ? (
                  <>
                    <Pause className="w-4.5 h-4.5" />
                    Jeda
                  </>
                ) : (
                  <>
                    <Play className="w-4.5 h-4.5 fill-white" />
                    Mulai {MODE_CONFIG[mode].label}
                  </>
                )}
              </button>

              <button
                type="button"
                onClick={() => {
                  const next: PomodoroMode = mode === 'focus' ? 'short_break' : 'focus';
                  switchMode(next, false);
                }}
                className="w-11 h-11 rounded-2xl bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 flex items-center justify-center hover:bg-slate-200 dark:hover:bg-slate-700 transition cursor-pointer"
                aria-label="Lewati sesi"
                title="Pindah sesi"
              >
                <SkipForward className="w-4.5 h-4.5" />
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  );
}
