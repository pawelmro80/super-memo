-- =============================================
-- Super Memo - Initial Database Schema
-- =============================================
-- This migration creates all the necessary tables for the Super Memo app
-- Run this in Supabase SQL Editor after creating your project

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
    INSERT INTO public.profiles (id, username)
    VALUES (NEW.id, NEW.email);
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

-- =============================================
-- SUCCESS MESSAGE
-- =============================================
DO $$
BEGIN
    RAISE NOTICE '✅ Super Memo database schema created successfully!';
    RAISE NOTICE '📊 Created tables: profiles, decks, cards, study_progress, review_logs';
    RAISE NOTICE '🔒 Row Level Security enabled on all tables';
END $$;
