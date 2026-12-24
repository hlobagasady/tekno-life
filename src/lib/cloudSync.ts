import { supabase } from './supabase';
import type { GoalItem, HabitItem, ReviewItem, TeknoLifeState, TodoItem } from '../types';

type TableName = 'todos' | 'habits' | 'goals' | 'reviews';

function mapTodoFromDb(row: Record<string, unknown>): TodoItem {
  return {
    id: String(row.id),
    title: String(row.title ?? ''),
    notes: row.notes ? String(row.notes) : '',
    dueDate: String(row.due_date ?? ''),
    dueTime: row.due_time ? String(row.due_time) : '',
    priority: (row.priority as TodoItem['priority']) ?? 'medium',
    category: (row.category as TodoItem['category']) ?? 'pribadi',
    completed: Boolean(row.completed),
    completedAt: row.completed_at ? String(row.completed_at) : null,
    createdAt: String(row.created_at ?? new Date().toISOString()),
  };
}

function mapTodoToDb(todo: TodoItem, userId: string) {
  return {
    id: todo.id,
    user_id: userId,
    title: todo.title,
    notes: todo.notes ?? '',
    due_date: todo.dueDate,
    due_time: todo.dueTime ?? '',
    priority: todo.priority,
    category: todo.category,
    completed: todo.completed,
    completed_at: todo.completedAt ?? null,
    created_at: todo.createdAt,
    updated_at: new Date().toISOString(),
  };
}

function mapHabitFromDb(row: Record<string, unknown>): HabitItem {
  return {
    id: String(row.id),
    name: String(row.name ?? ''),
    emoji: String(row.emoji ?? '🔥'),
    color: (row.color as HabitItem['color']) ?? 'coral',
    targetDaysPerWeek: Number(row.target_days_per_week ?? 7),
    completedDates: Array.isArray(row.completed_dates) ? (row.completed_dates as string[]) : [],
    createdAt: String(row.created_at ?? new Date().toISOString()),
  };
}

function mapHabitToDb(habit: HabitItem, userId: string) {
  return {
    id: habit.id,
    user_id: userId,
    name: habit.name,
    emoji: habit.emoji,
    color: habit.color,
    target_days_per_week: habit.targetDaysPerWeek,
    completed_dates: habit.completedDates,
    created_at: habit.createdAt,
    updated_at: new Date().toISOString(),
  };
}

function mapGoalFromDb(row: Record<string, unknown>): GoalItem {
  return {
    id: String(row.id),
    title: String(row.title ?? ''),
    horizon: (row.horizon as GoalItem['horizon']) ?? 'short',
    category: (row.category as GoalItem['category']) ?? 'pribadi',
    motivation: row.motivation ? String(row.motivation) : '',
    targetDate: String(row.target_date ?? ''),
    milestones: Array.isArray(row.milestones) ? (row.milestones as GoalItem['milestones']) : [],
    progress: Number(row.progress ?? 0),
    status: (row.status as GoalItem['status']) ?? 'active',
    createdAt: String(row.created_at ?? new Date().toISOString()),
  };
}

function mapGoalToDb(goal: GoalItem, userId: string) {
  return {
    id: goal.id,
    user_id: userId,
    title: goal.title,
    horizon: goal.horizon,
    category: goal.category,
    motivation: goal.motivation,
    target_date: goal.targetDate,
    milestones: goal.milestones,
    progress: goal.progress,
    status: goal.status,
    created_at: goal.createdAt,
    updated_at: new Date().toISOString(),
  };
}

function mapReviewFromDb(row: Record<string, unknown>): ReviewItem {
  return {
    id: String(row.id),
    periodType: (row.period_type as ReviewItem['periodType']) ?? 'weekly',
    periodLabel: String(row.period_label ?? ''),
    periodKey: String(row.period_key ?? ''),
    moodScore: Number(row.mood_score ?? 4),
    energyScore: Number(row.energy_score ?? 4),
    wins: row.wins ? String(row.wins) : '',
    challenges: row.challenges ? String(row.challenges) : '',
    nextFocus: row.next_focus ? String(row.next_focus) : '',
    completedTodosCount: Number(row.completed_todos_count ?? 0),
    habitCheckinsCount: Number(row.habit_checkins_count ?? 0),
    createdAt: String(row.created_at ?? new Date().toISOString()),
  };
}

function mapReviewToDb(review: ReviewItem, userId: string) {
  return {
    id: review.id,
    user_id: userId,
    period_type: review.periodType,
    period_label: review.periodLabel,
    period_key: review.periodKey,
    mood_score: review.moodScore,
    energy_score: review.energyScore,
    wins: review.wins,
    challenges: review.challenges,
    next_focus: review.nextFocus,
    completed_todos_count: review.completedTodosCount,
    habit_checkins_count: review.habitCheckinsCount,
    created_at: review.createdAt,
    updated_at: new Date().toISOString(),
  };
}

export async function fetchAllCloudData(userId: string): Promise<TeknoLifeState> {
  if (!supabase) {
    throw new Error('Supabase belum dikonfigurasi.');
  }

  const [todosRes, habitsRes, goalsRes, reviewsRes] = await Promise.all([
    supabase.from('todos').select('*').eq('user_id', userId).order('created_at', { ascending: false }),
    supabase.from('habits').select('*').eq('user_id', userId).order('created_at', { ascending: true }),
    supabase.from('goals').select('*').eq('user_id', userId).order('created_at', { ascending: false }),
    supabase.from('reviews').select('*').eq('user_id', userId).order('created_at', { ascending: false }),
  ]);

  const firstError = todosRes.error || habitsRes.error || goalsRes.error || reviewsRes.error;
  if (firstError) {
    throw new Error(firstError.message);
  }

  return {
    todos: (todosRes.data ?? []).map(mapTodoFromDb),
    habits: (habitsRes.data ?? []).map(mapHabitFromDb),
    goals: (goalsRes.data ?? []).map(mapGoalFromDb),
    reviews: (reviewsRes.data ?? []).map(mapReviewFromDb),
  };
}

export async function upsertAllCloudData(userId: string, data: TeknoLifeState): Promise<void> {
  if (!supabase) return;

  const ops = [];
  if (data.todos.length > 0) {
    ops.push(supabase.from('todos').upsert(data.todos.map((t) => mapTodoToDb(t, userId))));
  }
  if (data.habits.length > 0) {
    ops.push(supabase.from('habits').upsert(data.habits.map((h) => mapHabitToDb(h, userId))));
  }
  if (data.goals.length > 0) {
    ops.push(supabase.from('goals').upsert(data.goals.map((g) => mapGoalToDb(g, userId))));
  }
  if (data.reviews.length > 0) {
    ops.push(supabase.from('reviews').upsert(data.reviews.map((r) => mapReviewToDb(r, userId))));
  }

  const results = await Promise.all(ops);
  const failed = results.find((r) => r.error);
  if (failed?.error) {
    throw new Error(failed.error.message);
  }
}

export async function upsertCloudTodo(userId: string, todo: TodoItem): Promise<void> {
  if (!supabase) return;
  const { error } = await supabase.from('todos').upsert(mapTodoToDb(todo, userId));
  if (error) throw new Error(error.message);
}

export async function upsertCloudHabit(userId: string, habit: HabitItem): Promise<void> {
  if (!supabase) return;
  const { error } = await supabase.from('habits').upsert(mapHabitToDb(habit, userId));
  if (error) throw new Error(error.message);
}

export async function upsertCloudGoal(userId: string, goal: GoalItem): Promise<void> {
  if (!supabase) return;
  const { error } = await supabase.from('goals').upsert(mapGoalToDb(goal, userId));
  if (error) throw new Error(error.message);
}

export async function upsertCloudReview(userId: string, review: ReviewItem): Promise<void> {
  if (!supabase) return;
  const { error } = await supabase.from('reviews').upsert(mapReviewToDb(review, userId));
  if (error) throw new Error(error.message);
}

export async function deleteCloudRecord(table: TableName, id: string, userId: string): Promise<void> {
  if (!supabase) return;
  const { error } = await supabase.from(table).delete().eq('id', id).eq('user_id', userId);
  if (error) throw new Error(error.message);
}
