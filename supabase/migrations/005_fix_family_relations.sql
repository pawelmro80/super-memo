
-- Migration: Fix Family Members Relationship and Profiles RLS
-- Description: 
-- 1. Updates family_members foreign keys to reference profiles(id) instead of auth.users(id) to enable PostgREST resource embedding (Joins).
-- 2. Updates 'profiles' RLS policy to allow public read access (needed for family/class views).

-- 1. Update Foreign Keys in family_members
ALTER TABLE family_members
    DROP CONSTRAINT IF EXISTS family_members_parent_id_fkey,
    DROP CONSTRAINT IF EXISTS family_members_child_id_fkey;

ALTER TABLE family_members
    ADD CONSTRAINT family_members_parent_id_fkey 
    FOREIGN KEY (parent_id) 
    REFERENCES profiles(id) 
    ON DELETE CASCADE;

ALTER TABLE family_members
    ADD CONSTRAINT family_members_child_id_fkey 
    FOREIGN KEY (child_id) 
    REFERENCES profiles(id) 
    ON DELETE CASCADE;

-- 2. Update RLS for profiles to be viewable by everyone (authenticated)
-- Current policy "Users can view their own profile" only allows viewing self.
-- We need parents to see children, teachers to see students.
-- Simplest approach for MVP: Allow authenticated users to view basic profile info.

DROP POLICY IF EXISTS "Users can view their own profile" ON profiles;

CREATE POLICY "Profiles are viewable by everyone" 
ON profiles FOR SELECT 
TO authenticated 
USING (true);

-- Re-apply the update policy (it might have been dropped or needs to stay)
-- Ensure users can still ONLY update their own profile
DROP POLICY IF EXISTS "Users can update their own profile" ON profiles;
CREATE POLICY "Users can update their own profile" 
ON profiles FOR UPDATE 
TO authenticated 
USING (auth.uid() = id);

-- 3. Also fix Organization Members if needed (same pattern)
ALTER TABLE organization_members
    DROP CONSTRAINT IF EXISTS organization_members_user_id_fkey;

ALTER TABLE organization_members
    ADD CONSTRAINT organization_members_user_id_fkey 
    FOREIGN KEY (user_id) 
    REFERENCES profiles(id) 
    ON DELETE CASCADE;
