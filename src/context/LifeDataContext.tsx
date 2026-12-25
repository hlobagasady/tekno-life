import React, { createContext, useCallback, useContext, useEffect, useRef, useState } from 'react';
import { useAuth } from './AuthContext';
import { useLicense } from './LicenseContext';
import { createSeedData } from '../lib/seedData';
import {
  deleteCloudRecord,
  fetchAllCloudData,
  upsertAllCloudData,
  upsertCloudGoal,
  upsertCloudHabit,
  upsertCloudReview,
  upsertCloudTodo,
} from '../lib/cloudSync';
import type {
  GoalItem,
  GoalMilestone,
  HabitItem,
  ReviewItem,
  SyncStatus,
  TeknoLifeState,
  TodoItem,
} from '../types';

const LOCAL_DATA_KEY = 'teknolife_data_v1';

function readLocalData(): TeknoLifeState {
  try {
    const raw = localStorage.getItem(LOCAL_DATA_KEY);
    if (!raw) {
      const seed = createSeedData();
      localStorage.setItem(LOCAL_DATA_KEY, JSON.stringify(seed));
      return seed;
    }
    const parsed = JSON.parse(raw) as Partial<TeknoLifeState>;
    return {
      todos: Array.isArray(parsed.todos) ? parsed.todos : [],
      habits: Array.isArray(parsed.habits) ? parsed.habits : [],
      goals: Array.isArray(parsed.goals) ? parsed.goals : [],
      reviews: Array.isArray(parsed.reviews) ? parsed.reviews : [],
    };
  } catch {
    return createSeedData();
  }
}

function saveLocalData(state: TeknoLifeState) {
  try {
    localStorage.setItem(LOCAL_DATA_KEY, JSON.stringify(state));
  } catch {
    // ignore storage quota issues
  }
}

interface LifeDataContextValue {
  todos: TodoItem[];
  habits: HabitItem[];
  goals: GoalItem[];
  reviews: ReviewItem[];
  syncStatus: SyncStatus;
  syncError: string | null;
  lastSyncedAt: string | null;
  forceSync: () => Promise<void>;
  addTodo: (input: Omit<TodoItem, 'id' | 'completed' | 'completedAt' | 'createdAt'>) => void;
  updateTodo: (todo: TodoItem) => void;
  toggleTodo: (id: string) => void;
  deleteTodo: (id: string) => void;
  addHabit: (input: Omit<HabitItem, 'id' | 'completedDates' | 'createdAt'>) => void;
  toggleHabitDate: (id: string, dateKey: string) => void;
  deleteHabit: (id: string) => void;
  addGoal: (input: Omit<GoalItem, 'id' | 'progress' | 'status' | 'createdAt'>) => void;
  toggleGoalMilestone: (goalId: string, milestoneId: string) => void;
  addGoalMilestone: (goalId: string, title: string) => void;
  updateGoalProgress: (goalId: string, progress: number) => void;
  deleteGoal: (id: string) => void;
  addReview: (input: Omit<ReviewItem, 'id' | 'createdAt'>) => void;
  deleteReview: (id: string) => void;
  resetDemoData: () => void;
  exportBackupJson: () => void;
  restoreBackupJson: (rawJson: string) => { ok: boolean; error?: string };
}

const LifeDataContext = createContext<LifeDataContextValue | undefined>(undefined);

export function LifeDataProvider({ children }: { children: React.ReactNode }) {
  const { user } = useAuth();
  const { canExport, canAddTodo, canAddHabit, canAddGoal, requireWritable, openLicenseModal } =
    useLicense();
  const [state, setState] = useState<TeknoLifeState>(() => readLocalData());
  const [syncStatus, setSyncStatus] = useState<SyncStatus>('idle');
  const [syncError, setSyncError] = useState<string | null>(null);
  const [lastSyncedAt, setLastSyncedAt] = useState<string | null>(null);
  const stateRef = useRef(state);
  stateRef.current = state;

  // Persist locally whenever state changes
  useEffect(() => {
    saveLocalData(state);
  }, [state]);

  const runCloudOp = useCallback(
    async (op: () => Promise<void>) => {
      if (!user) return;
      setSyncStatus('syncing');
      setSyncError(null);
      try {
        await op();
        setSyncStatus('synced');
        setLastSyncedAt(new Date().toISOString());
      } catch (err) {
        setSyncStatus('error');
        setSyncError(err instanceof Error ? err.message : 'Gagal sinkronisasi ke Supabase');
      }
    },
    [user]
  );

  // Initial cloud hydration when user logs in
  const syncWithCloud = useCallback(async () => {
    if (!user) return;
    setSyncStatus('syncing');
    setSyncError(null);
    try {
      const cloud = await fetchAllCloudData(user.id);
      const isCloudEmpty =
        cloud.todos.length === 0 &&
        cloud.habits.length === 0 &&
        cloud.goals.length === 0 &&
        cloud.reviews.length === 0;

      if (isCloudEmpty) {
        const currentLocal = stateRef.current;
        const hasLocal =
          currentLocal.todos.length > 0 ||
          currentLocal.habits.length > 0 ||
          currentLocal.goals.length > 0 ||
          currentLocal.reviews.length > 0;

        if (hasLocal) {
          // Re-key semua ID dengan UUID baru agar tidak bentrok dengan akun lain di browser yang sama
          const rekeyed: TeknoLifeState = {
            todos: currentLocal.todos.map((t) => ({ ...t, id: crypto.randomUUID() })),
            habits: currentLocal.habits.map((h) => ({ ...h, id: crypto.randomUUID() })),
            goals: currentLocal.goals.map((g) => ({ ...g, id: crypto.randomUUID() })),
            reviews: currentLocal.reviews.map((r) => ({ ...r, id: crypto.randomUUID() })),
          };
          setState(rekeyed);
          await upsertAllCloudData(user.id, rekeyed);
        }
      } else {
        setState(cloud);
      }

      setSyncStatus('synced');
      setLastSyncedAt(new Date().toISOString());
    } catch (err) {
      setSyncStatus('error');
      setSyncError(err instanceof Error ? err.message : 'Gagal mengambil data dari Supabase');
    }
  }, [user]);

  useEffect(() => {
    if (user) {
      syncWithCloud();
    } else {
      setSyncStatus('idle');
      setSyncError(null);
    }
  }, [user, syncWithCloud]);

  // --- TODO CRUD ---
  const addTodo = useCallback(
    (input: Omit<TodoItem, 'id' | 'completed' | 'completedAt' | 'createdAt'>) => {
      if (!canAddTodo(stateRef.current.todos.length)) return;
      const next: TodoItem = {
        ...input,
        id: crypto.randomUUID(),
        completed: false,
        completedAt: null,
        createdAt: new Date().toISOString(),
      };
      setState((prev) => ({ ...prev, todos: [next, ...prev.todos] }));
      if (user) {
        void runCloudOp(() => upsertCloudTodo(user.id, next));
      }
    },
    [user, runCloudOp, canAddTodo]
  );

  const updateTodo = useCallback(
    (todo: TodoItem) => {
      if (!requireWritable('mengubah tugas')) return;
      setState((prev) => ({
        ...prev,
        todos: prev.todos.map((t) => (t.id === todo.id ? todo : t)),
      }));
      if (user) {
        void runCloudOp(() => upsertCloudTodo(user.id, todo));
      }
    },
    [user, runCloudOp, requireWritable]
  );

  const toggleTodo = useCallback(
    (id: string) => {
      if (!requireWritable('mengubah status tugas')) return;
      let updatedItem: TodoItem | null = null;
      setState((prev) => ({
        ...prev,
        todos: prev.todos.map((t) => {
          if (t.id !== id) return t;
          const completed = !t.completed;
          updatedItem = {
            ...t,
            completed,
            completedAt: completed ? new Date().toISOString() : null,
          };
          return updatedItem;
        }),
      }));
      if (user && updatedItem) {
        const itemToSync = updatedItem;
        void runCloudOp(() => upsertCloudTodo(user.id, itemToSync));
      }
    },
    [user, runCloudOp, requireWritable]
  );

  const deleteTodo = useCallback(
    (id: string) => {
      if (!requireWritable('menghapus tugas')) return;
      setState((prev) => ({
        ...prev,
        todos: prev.todos.filter((t) => t.id !== id),
      }));
      if (user) {
        void runCloudOp(() => deleteCloudRecord('todos', id, user.id));
      }
    },
    [user, runCloudOp, requireWritable]
  );

  // --- HABIT CRUD ---
  const addHabit = useCallback(
    (input: Omit<HabitItem, 'id' | 'completedDates' | 'createdAt'>) => {
      if (!canAddHabit(stateRef.current.habits.length)) return;
      const next: HabitItem = {
        ...input,
        id: crypto.randomUUID(),
        completedDates: [],
        createdAt: new Date().toISOString(),
      };
      setState((prev) => ({ ...prev, habits: [...prev.habits, next] }));
      if (user) {
        void runCloudOp(() => upsertCloudHabit(user.id, next));
      }
    },
    [user, runCloudOp, canAddHabit]
  );

  const toggleHabitDate = useCallback(
    (id: string, dateKey: string) => {
      if (!requireWritable('mencatat habit')) return;
      let updatedHabit: HabitItem | null = null;
      setState((prev) => ({
        ...prev,
        habits: prev.habits.map((h) => {
          if (h.id !== id) return h;
          const exists = h.completedDates.includes(dateKey);
          const completedDates = exists
            ? h.completedDates.filter((d) => d !== dateKey)
            : [...h.completedDates, dateKey].sort();
          updatedHabit = { ...h, completedDates };
          return updatedHabit;
        }),
      }));
      if (user && updatedHabit) {
        const habitToSync = updatedHabit;
        void runCloudOp(() => upsertCloudHabit(user.id, habitToSync));
      }
    },
    [user, runCloudOp, requireWritable]
  );

  const deleteHabit = useCallback(
    (id: string) => {
      if (!requireWritable('menghapus habit')) return;
      setState((prev) => ({
        ...prev,
        habits: prev.habits.filter((h) => h.id !== id),
      }));
      if (user) {
        void runCloudOp(() => deleteCloudRecord('habits', id, user.id));
      }
    },
    [user, runCloudOp, requireWritable]
  );

  // --- GOAL CRUD ---
  const computeGoalProgress = (milestones: GoalMilestone[], fallback: number) => {
    if (milestones.length === 0) return fallback;
    const done = milestones.filter((m) => m.done).length;
    return Math.round((done / milestones.length) * 100);
  };

  const addGoal = useCallback(
    (input: Omit<GoalItem, 'id' | 'progress' | 'status' | 'createdAt'>) => {
      if (!canAddGoal(stateRef.current.goals.length)) return;
      const progress = computeGoalProgress(input.milestones, 0);
      const next: GoalItem = {
        ...input,
        id: crypto.randomUUID(),
        progress,
        status: progress === 100 ? 'completed' : 'active',
        createdAt: new Date().toISOString(),
      };
      setState((prev) => ({ ...prev, goals: [next, ...prev.goals] }));
      if (user) {
        void runCloudOp(() => upsertCloudGoal(user.id, next));
      }
    },
    [user, runCloudOp, canAddGoal]
  );

  const toggleGoalMilestone = useCallback(
    (goalId: string, milestoneId: string) => {
      if (!requireWritable('mengubah milestone target')) return;
      let updatedGoal: GoalItem | null = null;
      setState((prev) => ({
        ...prev,
        goals: prev.goals.map((g) => {
          if (g.id !== goalId) return g;
          const milestones = g.milestones.map((m) =>
            m.id === milestoneId ? { ...m, done: !m.done } : m
          );
          const progress = computeGoalProgress(milestones, g.progress);
          updatedGoal = {
            ...g,
            milestones,
            progress,
            status: progress === 100 ? 'completed' : 'active',
          };
          return updatedGoal;
        }),
      }));
      if (user && updatedGoal) {
        const goalToSync = updatedGoal;
        void runCloudOp(() => upsertCloudGoal(user.id, goalToSync));
      }
    },
    [user, runCloudOp, requireWritable]
  );

  const addGoalMilestone = useCallback(
    (goalId: string, title: string) => {
      if (!requireWritable('menambah milestone')) return;
      if (!title.trim()) return;
      let updatedGoal: GoalItem | null = null;
      setState((prev) => ({
        ...prev,
        goals: prev.goals.map((g) => {
          if (g.id !== goalId) return g;
          const milestones = [
            ...g.milestones,
            { id: crypto.randomUUID(), title: title.trim(), done: false },
          ];
          const progress = computeGoalProgress(milestones, g.progress);
          updatedGoal = {
            ...g,
            milestones,
            progress,
            status: progress === 100 ? 'completed' : 'active',
          };
          return updatedGoal;
        }),
      }));
      if (user && updatedGoal) {
        const goalToSync = updatedGoal;
        void runCloudOp(() => upsertCloudGoal(user.id, goalToSync));
      }
    },
    [user, runCloudOp, requireWritable]
  );

  const updateGoalProgress = useCallback(
    (goalId: string, progress: number) => {
      if (!requireWritable('mengubah progres target')) return;
      const clamped = Math.max(0, Math.min(100, Math.round(progress)));
      let updatedGoal: GoalItem | null = null;
      setState((prev) => ({
        ...prev,
        goals: prev.goals.map((g) => {
          if (g.id !== goalId) return g;
          updatedGoal = {
            ...g,
            progress: clamped,
            status: clamped === 100 ? 'completed' : 'active',
          };
          return updatedGoal;
        }),
      }));
      if (user && updatedGoal) {
        const goalToSync = updatedGoal;
        void runCloudOp(() => upsertCloudGoal(user.id, goalToSync));
      }
    },
    [user, runCloudOp, requireWritable]
  );

  const deleteGoal = useCallback(
    (id: string) => {
      if (!requireWritable('menghapus target')) return;
      setState((prev) => ({
        ...prev,
        goals: prev.goals.filter((g) => g.id !== id),
      }));
      if (user) {
        void runCloudOp(() => deleteCloudRecord('goals', id, user.id));
      }
    },
    [user, runCloudOp, requireWritable]
  );

  // --- REVIEW CRUD ---
  const addReview = useCallback(
    (input: Omit<ReviewItem, 'id' | 'createdAt'>) => {
      if (!requireWritable('menyimpan evaluasi')) return;
      const next: ReviewItem = {
        ...input,
        id: crypto.randomUUID(),
        createdAt: new Date().toISOString(),
      };
      setState((prev) => ({ ...prev, reviews: [next, ...prev.reviews] }));
      if (user) {
        void runCloudOp(() => upsertCloudReview(user.id, next));
      }
    },
    [user, runCloudOp, requireWritable]
  );

  const deleteReview = useCallback(
    (id: string) => {
      if (!requireWritable('menghapus evaluasi')) return;
      setState((prev) => ({
        ...prev,
        reviews: prev.reviews.filter((r) => r.id !== id),
      }));
      if (user) {
        void runCloudOp(() => deleteCloudRecord('reviews', id, user.id));
      }
    },
    [user, runCloudOp, requireWritable]
  );

  const resetDemoData = useCallback(() => {
    if (!requireWritable('memuat ulang data demo')) return;
    const fresh = createSeedData();
    setState(fresh);
    if (user) {
      void runCloudOp(() => upsertAllCloudData(user.id, fresh));
    }
  }, [user, runCloudOp, requireWritable]);

  const exportBackupJson = useCallback(() => {
    if (!canExport) {
      openLicenseModal(
        'Export & Backup JSON terkunci pada mode Trial. Aktifkan Lisensi 1 Tahun atau Lifetime untuk mencadangkan data.'
      );
      return;
    }
    const payload = {
      app: 'TeknoLife',
      exportedAt: new Date().toISOString(),
      data: stateRef.current,
    };
    const blob = new Blob([JSON.stringify(payload, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `teknolife-backup-${new Date().toISOString().slice(0, 10)}.json`;
    a.click();
    URL.revokeObjectURL(url);
  }, [canExport, openLicenseModal]);

  const restoreBackupJson = useCallback(
    (rawJson: string): { ok: boolean; error?: string } => {
      if (!canExport) {
        openLicenseModal(
          'Restore JSON terkunci pada mode Trial. Aktifkan Lisensi 1 Tahun atau Lifetime untuk memulihkan data.'
        );
        return { ok: false, error: 'Terkunci pada mode Trial.' };
      }
      try {
        const parsed = JSON.parse(rawJson) as { data?: Partial<TeknoLifeState> } & Partial<TeknoLifeState>;
        const source = parsed.data ?? parsed;
        const restored: TeknoLifeState = {
          todos: Array.isArray(source.todos) ? source.todos : [],
          habits: Array.isArray(source.habits) ? source.habits : [],
          goals: Array.isArray(source.goals) ? source.goals : [],
          reviews: Array.isArray(source.reviews) ? source.reviews : [],
        };
        setState(restored);
        if (user) {
          void runCloudOp(() => upsertAllCloudData(user.id, restored));
        }
        return { ok: true };
      } catch {
        return { ok: false, error: 'File JSON backup tidak valid.' };
      }
    },
    [canExport, openLicenseModal, user, runCloudOp]
  );

  return (
    <LifeDataContext.Provider
      value={{
        todos: state.todos,
        habits: state.habits,
        goals: state.goals,
        reviews: state.reviews,
        syncStatus,
        syncError,
        lastSyncedAt,
        forceSync: syncWithCloud,
        addTodo,
        updateTodo,
        toggleTodo,
        deleteTodo,
        addHabit,
        toggleHabitDate,
        deleteHabit,
        addGoal,
        toggleGoalMilestone,
        addGoalMilestone,
        updateGoalProgress,
        deleteGoal,
        addReview,
        deleteReview,
        resetDemoData,
        exportBackupJson,
        restoreBackupJson,
      }}
    >
      {children}
    </LifeDataContext.Provider>
  );
}

export function useLifeData() {
  const ctx = useContext(LifeDataContext);
  if (!ctx) throw new Error('useLifeData must be used inside LifeDataProvider');
  return ctx;
}
