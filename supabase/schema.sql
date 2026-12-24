-- TeknoLife — Supabase PostgreSQL Schema with Row Level Security (RLS)
-- Jalankan script ini di Supabase SQL Editor.

CREATE EXTENSION IF NOT EXISTS "uuid-ossp";

-- 1. Tabel To-Do & Kalender
CREATE TABLE IF NOT EXISTS public.todos (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  title TEXT NOT NULL,
  notes TEXT DEFAULT '',
  due_date DATE NOT NULL,
  due_time TEXT DEFAULT '',
  priority TEXT NOT NULL DEFAULT 'medium' CHECK (priority IN ('high', 'medium', 'low')),
  category TEXT NOT NULL DEFAULT 'pribadi' CHECK (category IN ('kerja', 'belajar', 'kesehatan', 'pribadi')),
  completed BOOLEAN NOT NULL DEFAULT FALSE,
  completed_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 2. Tabel Habit Tracker
CREATE TABLE IF NOT EXISTS public.habits (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  name TEXT NOT NULL,
  emoji TEXT NOT NULL DEFAULT '🔥',
  color TEXT NOT NULL DEFAULT 'coral',
  target_days_per_week INTEGER NOT NULL DEFAULT 7 CHECK (target_days_per_week BETWEEN 1 AND 7),
  completed_dates JSONB NOT NULL DEFAULT '[]'::jsonb,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 3. Tabel Target Hidup (Jangka Pendek & Panjang)
CREATE TABLE IF NOT EXISTS public.goals (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  title TEXT NOT NULL,
  horizon TEXT NOT NULL DEFAULT 'short' CHECK (horizon IN ('short', 'long')),
  category TEXT NOT NULL DEFAULT 'pribadi' CHECK (category IN ('karier', 'keuangan', 'kesehatan', 'belajar', 'pribadi')),
  motivation TEXT DEFAULT '',
  target_date DATE NOT NULL,
  milestones JSONB NOT NULL DEFAULT '[]'::jsonb,
  progress INTEGER NOT NULL DEFAULT 0 CHECK (progress BETWEEN 0 AND 100),
  status TEXT NOT NULL DEFAULT 'active' CHECK (status IN ('active', 'completed')),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 4. Tabel Evaluasi Mingguan & Bulanan
CREATE TABLE IF NOT EXISTS public.reviews (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  period_type TEXT NOT NULL DEFAULT 'weekly' CHECK (period_type IN ('weekly', 'monthly')),
  period_label TEXT NOT NULL,
  period_key TEXT NOT NULL,
  mood_score INTEGER NOT NULL DEFAULT 4 CHECK (mood_score BETWEEN 1 AND 5),
  energy_score INTEGER NOT NULL DEFAULT 4 CHECK (energy_score BETWEEN 1 AND 5),
  wins TEXT DEFAULT '',
  challenges TEXT DEFAULT '',
  next_focus TEXT DEFAULT '',
  completed_todos_count INTEGER NOT NULL DEFAULT 0,
  habit_checkins_count INTEGER NOT NULL DEFAULT 0,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- Indexes untuk performa query per user
CREATE INDEX IF NOT EXISTS idx_todos_user_date ON public.todos (user_id, due_date);
CREATE INDEX IF NOT EXISTS idx_habits_user ON public.habits (user_id);
CREATE INDEX IF NOT EXISTS idx_goals_user_horizon ON public.goals (user_id, horizon);
CREATE INDEX IF NOT EXISTS idx_reviews_user_period ON public.reviews (user_id, period_type, created_at DESC);

-- Aktifkan Row Level Security (RLS)
ALTER TABLE public.todos ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.habits ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.goals ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.reviews ENABLE ROW LEVEL SECURITY;

-- Kebijakan RLS: pengguna hanya dapat mengelola data miliknya sendiri
DROP POLICY IF EXISTS "Users manage own todos" ON public.todos;
CREATE POLICY "Users manage own todos"
  ON public.todos
  FOR ALL
  USING (auth.uid() = user_id)
  WITH CHECK (auth.uid() = user_id);

DROP POLICY IF EXISTS "Users manage own habits" ON public.habits;
CREATE POLICY "Users manage own habits"
  ON public.habits
  FOR ALL
  USING (auth.uid() = user_id)
  WITH CHECK (auth.uid() = user_id);

DROP POLICY IF EXISTS "Users manage own goals" ON public.goals;
CREATE POLICY "Users manage own goals"
  ON public.goals
  FOR ALL
  USING (auth.uid() = user_id)
  WITH CHECK (auth.uid() = user_id);

DROP POLICY IF EXISTS "Users manage own reviews" ON public.reviews;
CREATE POLICY "Users manage own reviews"
  ON public.reviews
  FOR ALL
  USING (auth.uid() = user_id)
  WITH CHECK (auth.uid() = user_id);

-- Wajib: berikan izin akses schema dan tabel ke role authenticated
GRANT USAGE ON SCHEMA public TO anon, authenticated;
GRANT ALL ON TABLE public.todos, public.habits, public.goals, public.reviews TO authenticated;
