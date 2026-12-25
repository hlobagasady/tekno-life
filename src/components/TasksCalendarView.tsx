import React, { useMemo, useState } from 'react';
import { createPortal } from 'react-dom';
import {
  Calendar as CalendarIcon,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Circle,
  Clock,
  Info,
  Plus,
  Trash2,
  X,
} from 'lucide-react';
import { useLifeData } from '../context/LifeDataContext';
import { formatIndonesianDate, formatMonthYear, toDateKey } from '../lib/date';
import type { Priority, TodoCategory } from '../types';

interface TasksCalendarViewProps {
  externalOpenAdd?: boolean;
  onCloseExternalAdd?: () => void;
}

const CATEGORY_LABELS: Record<TodoCategory, string> = {
  kerja: 'Kerja',
  belajar: 'Belajar',
  kesehatan: 'Kesehatan',
  pribadi: 'Pribadi',
};

const PRIORITY_STYLES: Record<Priority, { label: string; cls: string }> = {
  high: { label: 'Tinggi', cls: 'bg-rose-100 text-rose-600 dark:bg-rose-500/20 dark:text-rose-300' },
  medium: { label: 'Sedang', cls: 'bg-violet-100 text-violet-700 dark:bg-violet-500/20 dark:text-violet-300' },
  low: { label: 'Rendah', cls: 'bg-sky-100 text-sky-700 dark:bg-sky-500/20 dark:text-sky-300' },
};

export function TasksCalendarView({ externalOpenAdd, onCloseExternalAdd }: TasksCalendarViewProps) {
  const { todos, addTodo, toggleTodo, deleteTodo } = useLifeData();
  const todayKey = toDateKey();
  const now = new Date();

  const [selectedDate, setSelectedDate] = useState(todayKey);
  const [viewYear, setViewYear] = useState(now.getFullYear());
  const [viewMonth, setViewMonth] = useState(now.getMonth());
  const [filterMode, setFilterMode] = useState<'date' | 'upcoming' | 'all'>('date');
  const [showModal, setShowModal] = useState(false);
  const [showInfo, setShowInfo] = useState(false);

  // Add form state
  const [title, setTitle] = useState('');
  const [notes, setNotes] = useState('');
  const [dueDate, setDueDate] = useState(todayKey);
  const [dueTime, setDueTime] = useState('');
  const [priority, setPriority] = useState<Priority>('medium');
  const [category, setCategory] = useState<TodoCategory>('kerja');

  const isModalOpen = showModal || Boolean(externalOpenAdd);

  const closeModal = () => {
    setShowModal(false);
    onCloseExternalAdd?.();
  };

  // Calendar grid generation
  const calendarDays = useMemo(() => {
    const firstDayOfMonth = new Date(viewYear, viewMonth, 1);
    const startWeekday = (firstDayOfMonth.getDay() + 6) % 7; // Monday = 0
    const daysInMonth = new Date(viewYear, viewMonth + 1, 0).getDate();

    const cells: Array<{ dateKey: string; day: number; inMonth: boolean }> = [];
    for (let i = 0; i < startWeekday; i++) {
      const prevDate = new Date(viewYear, viewMonth, 1 - (startWeekday - i));
      cells.push({ dateKey: toDateKey(prevDate), day: prevDate.getDate(), inMonth: false });
    }
    for (let d = 1; d <= daysInMonth; d++) {
      const dt = new Date(viewYear, viewMonth, d);
      cells.push({ dateKey: toDateKey(dt), day: d, inMonth: true });
    }
    while (cells.length % 7 !== 0) {
      const nextOffset = cells.length - (startWeekday + daysInMonth) + 1;
      const dt = new Date(viewYear, viewMonth + 1, nextOffset);
      cells.push({ dateKey: toDateKey(dt), day: dt.getDate(), inMonth: false });
    }
    return cells;
  }, [viewYear, viewMonth]);

  const todoDatesMap = useMemo(() => {
    const map = new Map<string, { total: number; pending: number }>();
    for (const t of todos) {
      const curr = map.get(t.dueDate) ?? { total: 0, pending: 0 };
      curr.total++;
      if (!t.completed) curr.pending++;
      map.set(t.dueDate, curr);
    }
    return map;
  }, [todos]);

  const filteredTodos = useMemo(() => {
    let list = [...todos];
    if (filterMode === 'date') {
      list = list.filter((t) => t.dueDate === selectedDate);
    } else if (filterMode === 'upcoming') {
      list = list.filter((t) => t.dueDate >= todayKey && !t.completed);
    }
    return list.sort((a, b) => {
      if (a.completed !== b.completed) return a.completed ? 1 : -1;
      if (a.dueDate !== b.dueDate) return a.dueDate.localeCompare(b.dueDate);
      return (a.dueTime || '99:99').localeCompare(b.dueTime || '99:99');
    });
  }, [todos, filterMode, selectedDate, todayKey]);

  const handlePrevMonth = () => {
    if (viewMonth === 0) {
      setViewYear((y) => y - 1);
      setViewMonth(11);
    } else {
      setViewMonth((m) => m - 1);
    }
  };

  const handleNextMonth = () => {
    if (viewMonth === 11) {
      setViewYear((y) => y + 1);
      setViewMonth(0);
    } else {
      setViewMonth((m) => m + 1);
    }
  };

  const handleAdd = (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim()) return;
    addTodo({
      title: title.trim(),
      notes: notes.trim(),
      dueDate: dueDate || selectedDate,
      dueTime: dueTime.trim(),
      priority,
      category,
    });
    setTitle('');
    setNotes('');
    setDueTime('');
    setPriority('medium');
    closeModal();
  };

  return (
    <div className="space-y-4 pb-4 animate-pop-in">
      {/* Header */}
      <div className="flex items-center justify-between gap-2">
        <div className="flex items-center gap-1.5 min-w-0">
          <h2 className="text-lg font-extrabold text-slate-900 dark:text-white truncate">
            To-Do & Kalender
          </h2>
          <button
            type="button"
            onClick={() => setShowInfo((v) => !v)}
            className="w-6 h-6 rounded-full text-slate-400 hover:text-violet-600 hover:bg-violet-50 dark:hover:bg-slate-800 flex items-center justify-center transition shrink-0 cursor-pointer"
            aria-label="Info To-Do & Kalender"
            title="Info"
          >
            <Info className="w-4 h-4" />
          </button>
        </div>
        <button
          type="button"
          onClick={() => {
            setDueDate(selectedDate);
            setShowModal(true);
          }}
          className="px-3.5 py-2 rounded-2xl sky-action-gradient text-white text-xs font-bold shadow-md shadow-sky-500/25 inline-flex items-center gap-1.5 whitespace-nowrap shrink-0 active:scale-95 transition cursor-pointer"
        >
          <Plus className="w-4 h-4" /> Tugas
        </button>
      </div>

      {showInfo && (
        <div className="rounded-2xl bg-violet-50/80 dark:bg-violet-950/40 border border-violet-200/70 dark:border-violet-800/60 px-3.5 py-2.5 text-xs text-violet-900 dark:text-violet-200 animate-pop-in">
          Rencanakan jadwal harianmu dengan rapi & terukur.
        </div>
      )}

      {/* Interactive Monthly Calendar Card */}
      <section className="rounded-3xl bg-white dark:bg-slate-900 p-4 border border-violet-100/80 dark:border-slate-800 shadow-sm">
        <div className="flex items-center justify-between mb-3">
          <button
            type="button"
            onClick={handlePrevMonth}
            className="w-8 h-8 rounded-xl bg-violet-50 dark:bg-slate-800 flex items-center justify-center text-violet-600 dark:text-slate-300 hover:bg-violet-100 transition cursor-pointer"
            aria-label="Bulan sebelumnya"
          >
            <ChevronLeft className="w-4 h-4" />
          </button>
          <div className="flex items-center gap-2">
            <CalendarIcon className="w-4 h-4 text-violet-600 dark:text-violet-400" />
            <span className="text-sm font-extrabold capitalize text-slate-800 dark:text-slate-100">
              {formatMonthYear(viewYear, viewMonth)}
            </span>
          </div>
          <button
            type="button"
            onClick={handleNextMonth}
            className="w-8 h-8 rounded-xl bg-violet-50 dark:bg-slate-800 flex items-center justify-center text-violet-600 dark:text-slate-300 hover:bg-violet-100 transition cursor-pointer"
            aria-label="Bulan berikutnya"
          >
            <ChevronRight className="w-4 h-4" />
          </button>
        </div>

        {/* Weekday Headers */}
        <div className="grid grid-cols-7 gap-1 text-center mb-1.5">
          {['Sen', 'Sel', 'Rab', 'Kam', 'Jum', 'Sab', 'Min'].map((d) => (
            <span key={d} className="text-[10px] font-bold uppercase text-slate-400 py-1">
              {d}
            </span>
          ))}
        </div>

        {/* Days Grid */}
        <div className="grid grid-cols-7 gap-1">
          {calendarDays.map((cell) => {
            const isSelected = cell.dateKey === selectedDate && filterMode === 'date';
            const isToday = cell.dateKey === todayKey;
            const stats = todoDatesMap.get(cell.dateKey);

            return (
              <button
                key={cell.dateKey}
                type="button"
                onClick={() => {
                  setSelectedDate(cell.dateKey);
                  setFilterMode('date');
                }}
                className={`h-10 rounded-xl flex flex-col items-center justify-center relative transition cursor-pointer ${
                  isSelected
                    ? 'sunrise-gradient text-white font-extrabold shadow-md shadow-violet-500/25'
                    : isToday
                    ? 'bg-sky-100 dark:bg-sky-500/20 text-sky-700 dark:text-sky-300 font-bold'
                    : cell.inMonth
                    ? 'text-slate-700 dark:text-slate-200 hover:bg-violet-50 dark:hover:bg-slate-800 font-semibold'
                    : 'text-slate-300 dark:text-slate-600'
                }`}
              >
                <span className="text-xs leading-none">{cell.day}</span>
                {stats && (
                  <span
                    className={`w-1.5 h-1.5 rounded-full mt-1 ${
                      isSelected
                        ? 'bg-white'
                        : stats.pending > 0
                        ? 'bg-violet-500'
                        : 'bg-emerald-500'
                    }`}
                  />
                )}
              </button>
            );
          })}
        </div>
      </section>

      {/* Filter Pills */}
      <div className="flex items-center gap-2">
        {[
          { id: 'date', label: selectedDate === todayKey ? 'Hari Ini' : formatIndonesianDate(selectedDate) },
          { id: 'upcoming', label: 'Mendatang' },
          { id: 'all', label: 'Semua Tugas' },
        ].map((tab) => (
          <button
            key={tab.id}
            type="button"
            onClick={() => setFilterMode(tab.id as typeof filterMode)}
            className={`px-3.5 py-1.5 rounded-full text-xs font-bold transition cursor-pointer ${
              filterMode === tab.id
                ? 'bg-slate-900 dark:bg-white text-white dark:text-slate-900 shadow-sm'
                : 'bg-white dark:bg-slate-900 text-slate-500 dark:text-slate-400 border border-slate-200 dark:border-slate-800'
            }`}
          >
            {tab.label}
          </button>
        ))}
      </div>

      {/* Todo List */}
      <section className="space-y-2.5">
        {filteredTodos.length === 0 ? (
          <div className="rounded-3xl bg-white dark:bg-slate-900 border border-dashed border-slate-200 dark:border-slate-800 p-7 text-center">
            <p className="text-sm font-bold text-slate-700 dark:text-slate-200">
              Tidak ada tugas di daftar ini 🎉
            </p>
            <p className="text-xs text-slate-400 mt-1">
              Tambahkan rencana baru untuk menjaga ritme produktivitasmu.
            </p>
          </div>
        ) : (
          filteredTodos.map((todo) => (
            <div
              key={todo.id}
              className={`rounded-2xl p-3.5 border transition flex items-start gap-3 ${
                todo.completed
                  ? 'bg-emerald-50/50 dark:bg-emerald-950/20 border-emerald-200/60 dark:border-emerald-900/40'
                  : 'bg-white dark:bg-slate-900 border-slate-100 dark:border-slate-800 shadow-sm'
              }`}
            >
              <button
                type="button"
                onClick={() => toggleTodo(todo.id)}
                className="mt-0.5 shrink-0 cursor-pointer"
                aria-label="Centang tugas"
              >
                {todo.completed ? (
                  <CheckCircle2 className="w-5 h-5 text-emerald-500" />
                ) : (
                  <Circle className="w-5 h-5 text-slate-300 dark:text-slate-600 hover:text-violet-500 transition" />
                )}
              </button>

              <div className="min-w-0 flex-1">
                <p
                  className={`text-sm font-bold leading-snug ${
                    todo.completed
                      ? 'line-through text-slate-400 dark:text-slate-500'
                      : 'text-slate-800 dark:text-slate-100'
                  }`}
                >
                  {todo.title}
                </p>
                {todo.notes && (
                  <p className="text-xs text-slate-500 dark:text-slate-400 mt-1 leading-relaxed">
                    {todo.notes}
                  </p>
                )}

                <div className="flex flex-wrap items-center gap-1.5 mt-2.5">
                  <span className={`text-[10px] font-bold px-2 py-0.5 rounded-full ${PRIORITY_STYLES[todo.priority].cls}`}>
                    {PRIORITY_STYLES[todo.priority].label}
                  </span>
                  <span className="text-[10px] font-semibold px-2 py-0.5 rounded-full bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300">
                    {CATEGORY_LABELS[todo.category]}
                  </span>
                  {filterMode !== 'date' && (
                    <span className="text-[10px] font-medium text-slate-400">
                      • {formatIndonesianDate(todo.dueDate)}
                    </span>
                  )}
                  {todo.dueTime && (
                    <span className="text-[10px] font-semibold text-violet-600 dark:text-violet-400 inline-flex items-center gap-0.5">
                      <Clock className="w-3 h-3" /> {todo.dueTime}
                    </span>
                  )}
                </div>
              </div>

              <button
                type="button"
                onClick={() => deleteTodo(todo.id)}
                className="p-1.5 rounded-xl text-slate-400 hover:text-rose-500 hover:bg-rose-50 dark:hover:bg-rose-950/40 transition cursor-pointer"
                aria-label="Hapus tugas"
              >
                <Trash2 className="w-4 h-4" />
              </button>
            </div>
          ))
        )}
      </section>

      {/* Add Todo Modal */}
      {isModalOpen &&
        createPortal(
          <div className="fixed inset-0 z-50 bg-slate-950/60 backdrop-blur-xs flex items-center justify-center p-4">
            <div className="w-full max-w-md max-h-[88dvh] overflow-y-auto rounded-3xl bg-white dark:bg-slate-900 p-5 shadow-2xl border border-slate-100 dark:border-slate-800 animate-pop-in">
            <div className="flex items-center justify-between mb-4">
              <h3 className="text-base font-extrabold text-slate-900 dark:text-white">Tambah Tugas Baru</h3>
              <button
                type="button"
                onClick={closeModal}
                className="w-8 h-8 rounded-full bg-slate-100 dark:bg-slate-800 flex items-center justify-center text-slate-500 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handleAdd} className="space-y-3.5">
              <div>
                <label className="text-xs font-bold text-slate-600 dark:text-slate-300">Judul Tugas</label>
                <input
                  type="text"
                  required
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  placeholder="Contoh: Selesaikan presentasi proyek"
                  className="mt-1 w-full px-3.5 py-2.5 rounded-2xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-sm focus:outline-none focus:ring-2 focus:ring-violet-500/40"
                />
              </div>

              <div>
                <label className="text-xs font-bold text-slate-600 dark:text-slate-300">Catatan (opsional)</label>
                <textarea
                  rows={2}
                  value={notes}
                  onChange={(e) => setNotes(e.target.value)}
                  placeholder="Langkah detail atau pengingat kecil..."
                  className="mt-1 w-full px-3.5 py-2.5 rounded-2xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-sm focus:outline-none focus:ring-2 focus:ring-violet-500/40"
                />
              </div>

              <div className="grid grid-cols-2 gap-2.5">
                <div>
                  <label className="text-xs font-bold text-slate-600 dark:text-slate-300">Tanggal</label>
                  <input
                    type="date"
                    required
                    value={dueDate}
                    onChange={(e) => setDueDate(e.target.value)}
                    className="mt-1 w-full px-3 py-2.5 rounded-2xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-xs font-semibold"
                  />
                </div>
                <div>
                  <label className="text-xs font-bold text-slate-600 dark:text-slate-300">Jam (opsional)</label>
                  <input
                    type="time"
                    value={dueTime}
                    onChange={(e) => setDueTime(e.target.value)}
                    className="mt-1 w-full px-3 py-2.5 rounded-2xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-xs font-semibold"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-2.5">
                <div>
                  <label className="text-xs font-bold text-slate-600 dark:text-slate-300">Prioritas</label>
                  <select
                    value={priority}
                    onChange={(e) => setPriority(e.target.value as Priority)}
                    className="mt-1 w-full px-3 py-2.5 rounded-2xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-xs font-semibold"
                  >
                    <option value="high">Tinggi</option>
                    <option value="medium">Sedang</option>
                    <option value="low">Rendah</option>
                  </select>
                </div>
                <div>
                  <label className="text-xs font-bold text-slate-600 dark:text-slate-300">Kategori</label>
                  <select
                    value={category}
                    onChange={(e) => setCategory(e.target.value as TodoCategory)}
                    className="mt-1 w-full px-3 py-2.5 rounded-2xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-xs font-semibold"
                  >
                    <option value="kerja">Kerja</option>
                    <option value="belajar">Belajar</option>
                    <option value="kesehatan">Kesehatan</option>
                    <option value="pribadi">Pribadi</option>
                  </select>
                </div>
              </div>

              <button
                type="submit"
                className="w-full py-3 rounded-2xl sky-action-gradient text-white font-bold text-sm shadow-lg shadow-sky-500/25 active:scale-[0.98] transition cursor-pointer"
              >
                Simpan Tugas
              </button>
            </form>
          </div>
        </div>,
          document.body
        )}
    </div>
  );
}
