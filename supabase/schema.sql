-- ============================================================
-- Familienplaner – Supabase Schema
-- Run this in the Supabase SQL Editor (Dashboard → SQL Editor)
-- ============================================================

-- Each table stores ONE json blob per family (family_id = auth.uid()).
-- This keeps the schema simple and mirrors the localStorage structure
-- without requiring a full relational migration.

-- Helper: enforce RLS so users can only see their own family's data
-- Enable the "Row Level Security" extension first (it's on by default).

-- ── family_members ──────────────────────────────────────────
CREATE TABLE IF NOT EXISTS public.family_members (
  id          TEXT NOT NULL DEFAULT 'singleton',
  family_id   UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  data        JSONB,
  updated_at  TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  PRIMARY KEY (id, family_id)
);
ALTER TABLE public.family_members ENABLE ROW LEVEL SECURITY;
CREATE POLICY "family_members: own family only"
  ON public.family_members
  USING (family_id = auth.uid());

-- ── family_settings ─────────────────────────────────────────
CREATE TABLE IF NOT EXISTS public.family_settings (
  id          TEXT NOT NULL DEFAULT 'singleton',
  family_id   UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  data        JSONB,
  updated_at  TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  PRIMARY KEY (id, family_id)
);
ALTER TABLE public.family_settings ENABLE ROW LEVEL SECURITY;
CREATE POLICY "family_settings: own family only"
  ON public.family_settings
  USING (family_id = auth.uid());

-- ── events ──────────────────────────────────────────────────
CREATE TABLE IF NOT EXISTS public.events (
  id          TEXT NOT NULL DEFAULT 'singleton',
  family_id   UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  data        JSONB,
  updated_at  TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  PRIMARY KEY (id, family_id)
);
ALTER TABLE public.events ENABLE ROW LEVEL SECURITY;
CREATE POLICY "events: own family only"
  ON public.events
  USING (family_id = auth.uid());

-- ── routines ────────────────────────────────────────────────
CREATE TABLE IF NOT EXISTS public.routines (
  id          TEXT NOT NULL DEFAULT 'singleton',
  family_id   UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  data        JSONB,
  updated_at  TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  PRIMARY KEY (id, family_id)
);
ALTER TABLE public.routines ENABLE ROW LEVEL SECURITY;
CREATE POLICY "routines: own family only"
  ON public.routines
  USING (family_id = auth.uid());

-- ── shopping_items ──────────────────────────────────────────
CREATE TABLE IF NOT EXISTS public.shopping_items (
  id          TEXT NOT NULL DEFAULT 'singleton',
  family_id   UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  data        JSONB,
  updated_at  TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  PRIMARY KEY (id, family_id)
);
ALTER TABLE public.shopping_items ENABLE ROW LEVEL SECURITY;
CREATE POLICY "shopping_items: own family only"
  ON public.shopping_items
  USING (family_id = auth.uid());

-- ── meals ───────────────────────────────────────────────────
CREATE TABLE IF NOT EXISTS public.meals (
  id          TEXT NOT NULL DEFAULT 'singleton',
  family_id   UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  data        JSONB,
  updated_at  TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  PRIMARY KEY (id, family_id)
);
ALTER TABLE public.meals ENABLE ROW LEVEL SECURITY;
CREATE POLICY "meals: own family only"
  ON public.meals
  USING (family_id = auth.uid());

-- ── child_tasks ─────────────────────────────────────────────
CREATE TABLE IF NOT EXISTS public.child_tasks (
  id          TEXT NOT NULL DEFAULT 'singleton',
  family_id   UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  data        JSONB,
  updated_at  TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  PRIMARY KEY (id, family_id)
);
ALTER TABLE public.child_tasks ENABLE ROW LEVEL SECURITY;
CREATE POLICY "child_tasks: own family only"
  ON public.child_tasks
  USING (family_id = auth.uid());

-- ── star_history ────────────────────────────────────────────
CREATE TABLE IF NOT EXISTS public.star_history (
  id          TEXT NOT NULL DEFAULT 'singleton',
  family_id   UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  data        JSONB,
  updated_at  TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  PRIMARY KEY (id, family_id)
);
ALTER TABLE public.star_history ENABLE ROW LEVEL SECURITY;
CREATE POLICY "star_history: own family only"
  ON public.star_history
  USING (family_id = auth.uid());

-- ── rewards ─────────────────────────────────────────────────
CREATE TABLE IF NOT EXISTS public.rewards (
  id          TEXT NOT NULL DEFAULT 'singleton',
  family_id   UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  data        JSONB,
  updated_at  TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  PRIMARY KEY (id, family_id)
);
ALTER TABLE public.rewards ENABLE ROW LEVEL SECURITY;
CREATE POLICY "rewards: own family only"
  ON public.rewards
  USING (family_id = auth.uid());

-- ── redemptions ─────────────────────────────────────────────
CREATE TABLE IF NOT EXISTS public.redemptions (
  id          TEXT NOT NULL DEFAULT 'singleton',
  family_id   UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  data        JSONB,
  updated_at  TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  PRIMARY KEY (id, family_id)
);
ALTER TABLE public.redemptions ENABLE ROW LEVEL SECURITY;
CREATE POLICY "redemptions: own family only"
  ON public.redemptions
  USING (family_id = auth.uid());

-- ── sticky_notes ────────────────────────────────────────────
CREATE TABLE IF NOT EXISTS public.sticky_notes (
  id          TEXT NOT NULL DEFAULT 'singleton',
  family_id   UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  data        JSONB,
  updated_at  TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  PRIMARY KEY (id, family_id)
);
ALTER TABLE public.sticky_notes ENABLE ROW LEVEL SECURITY;
CREATE POLICY "sticky_notes: own family only"
  ON public.sticky_notes
  USING (family_id = auth.uid());

-- ── routine_reset ────────────────────────────────────────────
-- Stores the last daily reset date per family
CREATE TABLE IF NOT EXISTS public.routine_reset (
  id          TEXT NOT NULL DEFAULT 'singleton',
  family_id   UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  data        JSONB,
  updated_at  TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  PRIMARY KEY (id, family_id)
);
ALTER TABLE public.routine_reset ENABLE ROW LEVEL SECURITY;
CREATE POLICY "routine_reset: own family only"
  ON public.routine_reset
  USING (family_id = auth.uid());

-- ── Realtime: enable for all tables ─────────────────────────
-- Run each line individually if needed
ALTER PUBLICATION supabase_realtime ADD TABLE public.family_members;
ALTER PUBLICATION supabase_realtime ADD TABLE public.family_settings;
ALTER PUBLICATION supabase_realtime ADD TABLE public.events;
ALTER PUBLICATION supabase_realtime ADD TABLE public.routines;
ALTER PUBLICATION supabase_realtime ADD TABLE public.shopping_items;
ALTER PUBLICATION supabase_realtime ADD TABLE public.meals;
ALTER PUBLICATION supabase_realtime ADD TABLE public.child_tasks;
ALTER PUBLICATION supabase_realtime ADD TABLE public.star_history;
ALTER PUBLICATION supabase_realtime ADD TABLE public.rewards;
ALTER PUBLICATION supabase_realtime ADD TABLE public.redemptions;
ALTER PUBLICATION supabase_realtime ADD TABLE public.sticky_notes;
ALTER PUBLICATION supabase_realtime ADD TABLE public.routine_reset;
