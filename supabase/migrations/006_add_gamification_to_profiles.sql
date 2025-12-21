
-- Migration: Add Gamification Columns to Profiles
-- Description: Adds xp_total and streak_current columns to the profiles table to support Family Hub and Dashboard stats.

ALTER TABLE public.profiles 
ADD COLUMN IF NOT EXISTS xp_total INTEGER DEFAULT 0,
ADD COLUMN IF NOT EXISTS streak_current INTEGER DEFAULT 0;

-- Update existing profiles to have 0 instead of NULL
UPDATE public.profiles SET xp_total = 0 WHERE xp_total IS NULL;
UPDATE public.profiles SET streak_current = 0 WHERE streak_current IS NULL;
