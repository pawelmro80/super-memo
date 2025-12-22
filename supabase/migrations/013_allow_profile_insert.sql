
-- Migration: Allow Users to Insert/Upsert their own Profile
-- Description: Enables users to create their profile if it's missing (self-healing), allowing UPSERT logic.

CREATE POLICY "Users can insert their own profile"
ON public.profiles FOR INSERT
WITH CHECK (auth.uid() = id);

-- Ensure Update policy includes check
DROP POLICY IF EXISTS "Users can update their own profile" ON public.profiles;

CREATE POLICY "Users can update their own profile"
ON public.profiles FOR UPDATE
USING (auth.uid() = id)
WITH CHECK (auth.uid() = id);
