-- =============================================
-- Super Memo -Combined Database Migrations
-- =============================================
-- This file combines all migrations for easy application
-- Apply this in your Supabase SQL Editor

-- =============================================
-- MIGRATION 001: Initial Schema
-- =============================================

-- Enable UUID extension
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";

-- =============================================
-- 1. PROFILES (User Gamification Data)
-- =============================================
CREATE TABLE profiles (
    id UUID PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
    username TEXT UNIQUE,
    avatar_url TEXT,
    xp_total INTEGER DEFAULT 0,
    streak_current INTEGER DEFAULT 0,
    streak_last_updated TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    daily_goal INTEGER DEFAULT 20,
    role TEXT DEFAULT 'student' CHECK (role IN ('student', 'teacher', 'parent', 'admin')),
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Enable Row Level Security
ALTER TABLE profiles ENABLE ROW LEVEL SECURITY;

-- Profiles policies
CREATE POLICY "Users can view their own profile"
    ON profiles FOR SELECT
    USING (auth.uid() = id);

CREATE POLICY "Users can update their own profile"
    ON profiles FOR UPDATE
    USING (auth.uid() = id);

-- Auto-create profile on user signup
CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS TRIGGER AS $$
BEGIN
    INSERT INTO public.profiles (id, username, role)
    VALUES (NEW.id, split_part(NEW.email, '@', 1), 'student');
    RETURN NEW;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

CREATE TRIGGER on_auth_user_created
    AFTER INSERT ON auth.users
    FOR EACH ROW EXECUTE FUNCTION public.handle_new_user();

-- =============================================
-- 2. DECKS (Content Collections)
-- =============================================
CREATE TABLE decks (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    owner_id UUID NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,
    title TEXT NOT NULL,
    description TEXT,
    is_public BOOLEAN DEFAULT FALSE,
    settings JSONB DEFAULT '{"language_pair": {"from": "de", "to": "en"}}'::jsonb,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

ALTER TABLE decks ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users can view their own decks"
    ON decks FOR SELECT
    USING (auth.uid() = owner_id OR is_public = TRUE);

CREATE POLICY "Users can create their own decks"
    ON decks FOR INSERT
    WITH CHECK (auth.uid() = owner_id);

CREATE POLICY "Users can update their own decks"
    ON decks FOR UPDATE
    USING (auth.uid() = owner_id);

CREATE POLICY "Users can delete their own decks"
    ON decks FOR DELETE
    USING (auth.uid() = owner_id);

-- =============================================
-- 3. CARDS (Learning Content)
-- =============================================
CREATE TYPE card_type AS ENUM ('text', 'image_mix', 'audio');

CREATE TABLE cards (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    deck_id UUID NOT NULL REFERENCES decks(id) ON DELETE CASCADE,
    type card_type DEFAULT 'text',
    content_front JSONB NOT NULL,
    content_back JSONB NOT NULL,
    ai_metadata JSONB,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

CREATE INDEX idx_cards_deck_id ON cards(deck_id);

ALTER TABLE cards ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users can view cards from accessible decks"
    ON cards FOR SELECT
    USING (
        EXISTS (
            SELECT 1 FROM decks
            WHERE decks.id = cards.deck_id
            AND (decks.owner_id = auth.uid() OR decks.is_public = TRUE)
        )
    );

CREATE POLICY "Users can create cards in their own decks"
    ON cards FOR INSERT
    WITH CHECK (
        EXISTS (
            SELECT 1 FROM decks
            WHERE decks.id = cards.deck_id
            AND decks.owner_id = auth.uid()
        )
    );

CREATE POLICY "Users can update cards in their own decks"
    ON cards FOR UPDATE
    USING (
        EXISTS (
            SELECT 1 FROM decks
            WHERE decks.id = cards.deck_id
            AND decks.owner_id = auth.uid()
        )
    );

CREATE POLICY "Users can delete cards in their own decks"
    ON cards FOR DELETE
    USING (
        EXISTS (
            SELECT 1 FROM decks
            WHERE decks.id = cards.deck_id
            AND decks.owner_id = auth.uid()
        )
    );

-- =============================================
-- 4. STUDY PROGRESS (SM-2 Algorithm State)
-- =============================================
CREATE TYPE study_state AS ENUM ('new', 'learning', 'review', 'relearning');

CREATE TABLE study_progress (
    user_id UUID NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,
    card_id UUID NOT NULL REFERENCES cards(id) ON DELETE CASCADE,
    state study_state DEFAULT 'new',
    interval INTEGER DEFAULT 0,
    ease_factor REAL DEFAULT 2.5,
    repetition_count INTEGER DEFAULT 0,
    next_review_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    last_reviewed_at TIMESTAMP WITH TIME ZONE,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    PRIMARY KEY (user_id, card_id)
);

CREATE INDEX idx_study_progress_next_review ON study_progress(user_id, next_review_at);
CREATE INDEX idx_study_progress_state ON study_progress(user_id, state);

ALTER TABLE study_progress ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users can view their own progress"
    ON study_progress FOR SELECT
    USING (auth.uid() = user_id);

CREATE POLICY "Users can create their own progress"
    ON study_progress FOR INSERT
    WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users can update their own progress"
    ON study_progress FOR UPDATE
    USING (auth.uid() = user_id);

-- =============================================
-- 5. REVIEW LOGS (Analytics & History)
-- =============================================
CREATE TABLE review_logs (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    user_id UUID NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,
    card_id UUID NOT NULL REFERENCES cards(id) ON DELETE CASCADE,
    grade INTEGER NOT NULL CHECK (grade >= 0 AND grade <= 5),
    reviewed_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    time_taken_ms INTEGER,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

CREATE INDEX idx_review_logs_user_date ON review_logs(user_id, reviewed_at DESC);

ALTER TABLE review_logs ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users can view their own review history"
    ON review_logs FOR SELECT
    USING (auth.uid() = user_id);

CREATE POLICY "Users can create their own review logs"
    ON review_logs FOR INSERT
    WITH CHECK (auth.uid() = user_id);

-- =============================================
-- MIGRATION 003: Multi-Tenancy
-- =============================================

-- 1. Organizations
CREATE TABLE organizations (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  name TEXT NOT NULL,
  owner_id UUID REFERENCES auth.users(id) NOT NULL,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

ALTER TABLE organizations ENABLE ROW LEVEL SECURITY;

-- 2. Organization Members
CREATE TABLE organization_members (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  organization_id UUID REFERENCES organizations(id) ON DELETE CASCADE NOT NULL,
  user_id UUID REFERENCES auth.users(id) ON DELETE CASCADE NOT NULL,
  role TEXT NOT NULL CHECK (role IN ('owner', 'admin', 'teacher', 'student')),
  joined_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  UNIQUE(organization_id, user_id)
);

ALTER TABLE organization_members ENABLE ROW LEVEL SECURITY;

-- 3. Classes
CREATE TABLE classes (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  organization_id UUID REFERENCES organizations(id) ON DELETE CASCADE NOT NULL,
  teacher_id UUID REFERENCES auth.users(id) NOT NULL,
  name TEXT NOT NULL,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

ALTER TABLE classes ENABLE ROW LEVEL SECURITY;

-- 4. Class Members (Students in a class)
CREATE TABLE class_members (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  class_id UUID REFERENCES classes(id) ON DELETE CASCADE NOT NULL,
  user_id UUID REFERENCES auth.users(id) ON DELETE CASCADE NOT NULL,
  joined_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  UNIQUE(class_id, user_id)
);

ALTER TABLE class_members ENABLE ROW LEVEL SECURITY;

-- 5. Assignments (Decks assigned to classes)
CREATE TABLE assignments (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  class_id UUID REFERENCES classes(id) ON DELETE CASCADE NOT NULL,
  deck_id UUID REFERENCES decks(id) ON DELETE CASCADE NOT NULL,
  assigned_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  due_at TIMESTAMP WITH TIME ZONE
);

ALTER TABLE assignments ENABLE ROW LEVEL SECURITY;

-- 6. Family Members (Parent-Child)
CREATE TABLE family_members (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  parent_id UUID REFERENCES auth.users(id) ON DELETE CASCADE NOT NULL,
  child_id UUID REFERENCES auth.users(id) ON DELETE CASCADE NOT NULL,
  status TEXT NOT NULL DEFAULT 'pending' CHECK (status IN ('pending', 'active')),
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  UNIQUE(parent_id, child_id)
);

ALTER TABLE family_members ENABLE ROW LEVEL SECURITY;

-- 7. Modifications to Existing Tables
ALTER TABLE decks ADD COLUMN org_id UUID REFERENCES organizations(id) ON DELETE SET NULL;

-- =============================================
-- RLS POLICIES FOR MULTI-TENANCY
-- =============================================

-- Organizations
CREATE POLICY "Members view org" ON organizations
  FOR SELECT USING (
    EXISTS (SELECT 1 FROM organization_members WHERE organization_id = organizations.id AND user_id = auth.uid())
  );

CREATE POLICY "Owners manage org" ON organizations
  FOR ALL USING (owner_id = auth.uid());

-- Organization Members
CREATE POLICY "View own memberships" ON organization_members
  FOR SELECT USING (user_id = auth.uid());

CREATE POLICY "Org admins view members" ON organization_members
  FOR SELECT USING (
    EXISTS (
      SELECT 1 FROM organization_members om 
      WHERE om.organization_id = organization_members.organization_id 
      AND om.user_id = auth.uid() 
      AND om.role IN ('owner', 'admin', 'teacher')
    )
  );

-- Classes
CREATE POLICY "Org members view classes" ON classes
  FOR SELECT USING (
    EXISTS (SELECT 1 FROM organization_members om WHERE om.organization_id = classes.organization_id AND om.user_id = auth.uid())
  );

CREATE POLICY "Teachers manage classes" ON classes
  FOR ALL USING (
    teacher_id = auth.uid() 
    OR EXISTS (
       SELECT 1 FROM organization_members om 
       WHERE om.organization_id = classes.organization_id 
       AND om.user_id = auth.uid() 
       AND om.role IN ('owner', 'admin')
    )
  );

-- Class Members
CREATE POLICY "View class roster" ON class_members
  FOR SELECT USING (
    user_id = auth.uid()
    OR EXISTS (
      SELECT 1 FROM classes c 
      JOIN organization_members om ON om.organization_id = c.organization_id 
      WHERE c.id = class_members.class_id 
      AND om.user_id = auth.uid() 
      AND (om.role IN ('owner', 'admin', 'teacher') OR c.teacher_id = auth.uid())
    )
  );

-- Family Members
CREATE POLICY "View family" ON family_members
  FOR SELECT USING (parent_id = auth.uid() OR child_id = auth.uid());

CREATE POLICY "Parents manage family" ON family_members
  FOR ALL USING (parent_id = auth.uid());

-- Update Decks RLS
DROP POLICY IF EXISTS "Users can view their own decks" ON decks;
DROP POLICY IF EXISTS "Users can create their own decks" ON decks;
DROP POLICY IF EXISTS "Users can update their own decks" ON decks;
DROP POLICY IF EXISTS "Users can delete their own decks" ON decks;

CREATE POLICY "Decks Access" ON decks
  FOR SELECT USING (
    is_public = TRUE
    OR owner_id = auth.uid()
    OR (
      org_id IS NOT NULL AND EXISTS (
        SELECT 1 FROM organization_members om
        WHERE om.organization_id = decks.org_id
        AND om.user_id = auth.uid()
      )
    )
  );

CREATE POLICY "Decks Modify" ON decks
  FOR ALL USING (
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

-- Update Study Progress for Parents/Teachers
DROP POLICY IF EXISTS "Users can view their own progress" ON study_progress;
DROP POLICY IF EXISTS "Users can create their own progress" ON study_progress;
DROP POLICY IF EXISTS "Users can update their own progress" ON study_progress;

CREATE POLICY "Users manage own progress" ON study_progress
  FOR ALL USING (user_id = auth.uid());

CREATE POLICY "Supervisors view progress" ON study_progress
  FOR SELECT USING (
    EXISTS (
        SELECT 1 FROM class_members cm
        JOIN classes c ON c.id = cm.class_id
        JOIN organization_members om ON om.organization_id = c.organization_id
        WHERE cm.user_id = study_progress.user_id
        AND om.user_id = auth.uid()
        AND om.role IN ('owner', 'admin', 'teacher')
    )
    OR EXISTS (
        SELECT 1 FROM family_members fm
        WHERE fm.child_id = study_progress.user_id
        AND fm.parent_id = auth.uid()
        AND fm.status = 'active'
    )
  );

-- =============================================
-- MIGRATION 004: Analytics RPC
-- =============================================

CREATE OR REPLACE FUNCTION get_class_progress(p_class_id UUID)
RETURNS TABLE (
  user_id UUID,
  username TEXT,
  avatar_url TEXT,
  xp_total BIGINT,
  streak_current INT,
  cards_due_count BIGINT
)
LANGUAGE plpgsql
SECURITY INVOKER
AS $$
BEGIN
  RETURN QUERY
  SELECT 
    p.id AS user_id,
    p.username,
    p.avatar_url,
    p.xp_total,
    p.streak_current,
    (
      SELECT COUNT(*) 
      FROM study_progress sp 
      WHERE sp.user_id = cm.user_id 
      AND sp.next_review_at <= NOW()
    ) AS cards_due_count
  FROM class_members cm
  JOIN profiles p ON p.id = cm.user_id
  WHERE cm.class_id = p_class_id;
END;
$$;

-- =============================================
-- TRIGGERS FOR UPDATED_AT
-- =============================================
CREATE OR REPLACE FUNCTION update_updated_at_column()
RETURNS TRIGGER AS $$
BEGIN
    NEW.updated_at = NOW();
    RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER update_profiles_updated_at BEFORE UPDATE ON profiles
    FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

CREATE TRIGGER update_decks_updated_at BEFORE UPDATE ON decks
    FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

CREATE TRIGGER update_cards_updated_at BEFORE UPDATE ON cards
    FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

CREATE TRIGGER update_study_progress_updated_at BEFORE UPDATE ON study_progress
    FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

CREATE TRIGGER update_organizations_updated_at BEFORE UPDATE ON organizations
    FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

-- =============================================
-- CREATE PROFILE FOR EXISTING TEST USER
-- =============================================
-- This creates a profile for the test user that registered before the trigger was in place
INSERT INTO profiles (id, username, role)
SELECT id, split_part(email, '@', 1), 'student'
FROM auth.users
WHERE NOT EXISTS (SELECT 1 FROM profiles WHERE profiles.id = auth.users.id)
ON CONFLICT (id) DO NOTHING;

-- =============================================
-- SUCCESS MESSAGE
-- =============================================
DO $$
BEGIN
    RAISE NOTICE '✅ Super Memo database schema created successfully!';
    RAISE NOTICE '📊 Created tables: profiles, decks, cards, study_progress, review_logs';
    RAISE NOTICE '🏢 Created tables: organizations, organization_members, classes, family_members';
    RAISE NOTICE '🔒 Row Level Security enabled on all tables';
    RAISE NOTICE '🤖 Profile creation trigger installed';
END $$;
ALTER TABLE profiles 
ADD COLUMN IF NOT EXISTS app_language text DEFAULT 'en';
