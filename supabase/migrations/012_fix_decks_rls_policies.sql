-- Migration: 012_fix_decks_rls_policies
-- Description: Fixes conflicting RLS policies on decks table caused by migration 003
-- 
-- Problem: Migration 003_multi_tenancy.sql tried to drop old policies with wrong names:
--   - Tried to drop: "Users can CRUD their own decks" (doesn't exist)
--   - Actual policies: "Users can view/create/update/delete their own decks" (still exist)
--   - Result: Old AND new policies both active, causing conflicts
--
-- Solution: Properly drop the original policies and ensure clean RLS setup

-- 1. Drop the OLD policies from 001_initial_schema.sql (the correct names)
DROP POLICY IF EXISTS "Users can view their own decks" ON decks;
DROP POLICY IF EXISTS "Users can create their own decks" ON decks;
DROP POLICY IF EXISTS "Users can update their own decks" ON decks;
DROP POLICY IF EXISTS "Users can delete their own decks" ON decks;

-- 2. Drop the NEW policies from 003_multi_tenancy.sql (to recreate them cleanly)
DROP POLICY IF EXISTS "Decks Access" ON decks;
DROP POLICY IF EXISTS "Decks Modify" ON decks;

-- 3. Recreate the policies correctly with explicit command types
-- READ policy (SELECT only)
CREATE POLICY "Decks Access" ON decks
  FOR SELECT USING (
    is_public = true
    OR owner_id = auth.uid()
    OR (
      org_id IS NOT NULL AND EXISTS (
        SELECT 1 FROM organization_members om
        WHERE om.organization_id = decks.org_id
        AND om.user_id = auth.uid()
      )
    )
  );

-- WRITE policies (INSERT, UPDATE, DELETE) - separate for clarity
CREATE POLICY "Decks Insert" ON decks
  FOR INSERT WITH CHECK (
    owner_id = auth.uid()
  );

CREATE POLICY "Decks Update" ON decks
  FOR UPDATE USING (
    owner_id = auth.uid()
    OR (
      org_id IS NOT NULL AND EXISTS (
        SELECT 1 FROM organization_members om
        WHERE om.organization_id = decks.org_id
        AND om.user_id = auth.uid()
        AND om.role IN ('owner', 'admin', 'teacher')
      )
    )
  );

CREATE POLICY "Decks Delete" ON decks
  FOR DELETE USING (
    owner_id = auth.uid()
    OR (
      org_id IS NOT NULL AND EXISTS (
        SELECT 1 FROM organization_members om
        WHERE om.organization_id = decks.org_id
        AND om.user_id = auth.uid()
        AND om.role IN ('owner', 'admin')
      )
    )
  );

-- Verification: Log successful migration
DO $$
BEGIN
  RAISE NOTICE '✅ Decks RLS policies fixed - conflicting policies removed and recreated';
END $$;
