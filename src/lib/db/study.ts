import { supabase } from '../supabase';
import type { Database } from '../database.types';
import type { SM2Output } from '../sm2';

type Card = Database['public']['Tables']['cards']['Row'];
type StudyProgress = Database['public']['Tables']['study_progress']['Row'];

export interface DueCard extends Card {
    progress?: StudyProgress; // Optional, might be new
}

export async function fetchDueCards(userId: string, deckId?: string): Promise<DueCard[]> {
    const now = new Date();

    // 1. Fetch All Cards (potentially scoped to deck)
    // We use standard join, NOT inner join, so we get cards even if progress is null
    let query = supabase
        .from('cards')
        .select(`
            *,
            study_progress (
                *
            )
        `);

    if (deckId) {
        query = query.eq('deck_id', deckId);
    }

    const { data: allCards, error } = await query;

    if (error) throw error;

    // 2. Filter in Memory
    // We want cards that are either NEW (no progress) OR DUE (next_review_at <= now)
    const dueCards = (allCards || []).filter((card: any) => {
        // RLS ensures we ONLY see our own progress
        const myProgress = card.study_progress?.[0];

        // If I have no progress, it's a NEW card.
        if (!myProgress) return true;

        // If I have progress, check if it is due.
        if (myProgress.next_review_at && new Date(myProgress.next_review_at) <= now) {
            return true;
        }

        return false;
    });

    // 3. Format Return
    return dueCards.map((card: any) => ({
        ...card,
        progress: card.study_progress?.[0] || undefined
    }));
}

export async function fetchCramCards(userId: string, deckId?: string): Promise<DueCard[]> {
    let query = supabase
        .from('cards')
        .select(`
            *,
            study_progress (
                *
            )
        `);

    if (deckId) {
        query = query.eq('deck_id', deckId);
    }

    const { data: allCards, error } = await query;

    if (error) throw error;

    return (allCards || []).map((card: any) => ({
        ...card,
        progress: card.study_progress?.[0] || undefined
    }));
}

export async function upsertStudyProgress(
    userId: string,
    cardId: string,
    output: SM2Output
): Promise<StudyProgress | null> {
    const payload = {
        user_id: userId,
        card_id: cardId,
        interval: output.interval,
        ease_factor: output.easeFactor,
        repetition_count: output.repetition,
        next_review_at: output.nextReviewDate.toISOString(),
        last_reviewed_at: new Date().toISOString(),
        state: output.repetition > 0 ? 'review' : 'learning' // simplified state
    };

    const { data, error } = await supabase
        .from('study_progress')
        .upsert(payload as any) // limiting type check for now due to complexity
        .select()
        .single();

    if (error) throw error;
    return data;
}

import { SyncManager } from '../sync';

export async function insertReviewLog(
    userId: string,
    cardId: string,
    grade: number,
    timeTakenMs?: number
): Promise<void> {
    const payload = {
        user_id: userId,
        card_id: cardId,
        grade,
        time_taken_ms: timeTakenMs,
        reviewed_at: new Date().toISOString()
    };

    const { error } = await supabase
        .from('review_logs')
        .insert(payload as any);

    if (error) {
        console.warn("Offline or Sync Error: Queuing review log.", error);
        SyncManager.addToOutbox('review_logs', payload);
    }
}
