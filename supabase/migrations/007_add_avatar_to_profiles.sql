
-- Migration: Add missing avatar_url column to Profiles
-- Description: Ensures the avatar_url column exists in the profiles table.

ALTER TABLE public.profiles 
ADD COLUMN IF NOT EXISTS avatar_url TEXT;
