export type Priority = 'high' | 'medium' | 'low';
export type TodoCategory = 'kerja' | 'belajar' | 'kesehatan' | 'pribadi';
export type HabitColor = 'coral' | 'amber' | 'teal' | 'violet' | 'emerald';
export type GoalHorizon = 'short' | 'long';
export type GoalCategory = 'karier' | 'keuangan' | 'kesehatan' | 'belajar' | 'pribadi';
export type ReviewPeriodType = 'weekly' | 'monthly';

export type NavTab = 'home' | 'tasks' | 'habits' | 'goals' | 'insights';

export interface TodoItem {
  id: string;
  title: string;
  notes?: string;
  dueDate: string; // YYYY-MM-DD
  dueTime?: string; // HH:mm
  priority: Priority;
  category: TodoCategory;
  completed: boolean;
  completedAt?: string | null;
  createdAt: string;
}

export interface HabitItem {
  id: string;
  name: string;
  emoji: string;
  color: HabitColor;
  targetDaysPerWeek: number;
  completedDates: string[]; // YYYY-MM-DD[]
  createdAt: string;
}

export interface GoalMilestone {
  id: string;
  title: string;
  done: boolean;
}

export interface GoalItem {
  id: string;
  title: string;
  horizon: GoalHorizon;
  category: GoalCategory;
  motivation: string;
  targetDate: string; // YYYY-MM-DD
  milestones: GoalMilestone[];
  progress: number; // 0 - 100
  status: 'active' | 'completed';
  createdAt: string;
}

export interface ReviewItem {
  id: string;
  periodType: ReviewPeriodType;
  periodLabel: string;
  periodKey: string;
  moodScore: number; // 1 - 5
  energyScore: number; // 1 - 5
  wins: string;
  challenges: string;
  nextFocus: string;
  completedTodosCount: number;
  habitCheckinsCount: number;
  createdAt: string;
}

export type SyncStatus = 'idle' | 'syncing' | 'synced' | 'error';

export interface TeknoLifeState {
  todos: TodoItem[];
  habits: HabitItem[];
  goals: GoalItem[];
  reviews: ReviewItem[];
}
