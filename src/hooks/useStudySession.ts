import { useState, useEffect, useCallback } from 'react';
import { fetchDueCards, fetchCramCards, upsertStudyProgress, insertReviewLog } from '../lib/db/study';
import type { DueCard } from '../lib/db/study';
import { calculateSM2 } from '../lib/sm2';
import type { SM2Input } from '../lib/sm2';

export function useStudySession(userId: string | undefined, deckId?: string, mode: 'normal' | 'cram' = 'normal') {
    const [loading, setLoading] = useState(true);
    const [queue, setQueue] = useState<DueCard[]>([]);
    const [currentCard, setCurrentCard] = useState<DueCard | null>(null);
    const [startTime, setStartTime] = useState<number>(Date.now());
    const [error, setError] = useState<Error | null>(null);

    useEffect(() => {
        if (!userId) return;

        let mounted = true;

        const load = async () => {
            try {
                const fetcher = mode === 'cram' ? fetchCramCards : fetchDueCards;
                const cards = await fetcher(userId, deckId);
                if (mounted) {
                    setQueue(cards);
                    setCurrentCard(cards.length > 0 ? cards[0] : null);
                    setStartTime(Date.now());
                }
            } catch (err: any) {
                if (mounted) setError(err);
            } finally {
                if (mounted) setLoading(false);
            }
        };

        load();

        return () => { mounted = false; };
    }, [userId, deckId]);

    const submitGrade = useCallback(async (grade: number) => {
        if (!currentCard || !userId) return;

        const timeTaken = Date.now() - startTime;
        const cardToUpdate = currentCard; // closure capture

        // 1. Calculate new SM-2 state
        const input: SM2Input = {
            interval: cardToUpdate.progress?.interval || 0,
            repetition: cardToUpdate.progress?.repetition_count || 0,
            easeFactor: cardToUpdate.progress?.ease_factor || 2.5,
            grade
        };

        const output = calculateSM2(input);

        // 2. Optimistic Update (UI)
        // Remove current from head
        const remaining = queue.slice(1);

        // If Failed (grade < 3), Re-queue at end?
        // For MVP, simplistic "learning ahead" mode:
        // If grade < 3, we push it to the end of the current session queue so we see it again.
        let nextQueue = remaining;
        if (grade < 3) {
            nextQueue = [...remaining, cardToUpdate];
        }

        setQueue(nextQueue);
        setCurrentCard(nextQueue.length > 0 ? nextQueue[0] : null);
        setStartTime(Date.now()); // Reset timer for next card

        // 3. Persist (Background)
        try {
            await Promise.all([
                upsertStudyProgress(userId, cardToUpdate.id, output),
                insertReviewLog(userId, cardToUpdate.id, grade, timeTaken)
            ]);
        } catch (err) {
            console.error('Failed to save study progress:', err);
            // In a real app, we might want to rollback or show a toast.
            // For now, simple console error.
        }

    }, [currentCard, userId, queue, startTime]);

    const nextCard = useCallback(() => {
        const nextQueue = queue.slice(1);
        setQueue(nextQueue);
        setCurrentCard(nextQueue.length > 0 ? nextQueue[0] : null);
        setStartTime(Date.now());
    }, [queue]);

    return {
        loading,
        error,
        queue,
        currentCard,
        isSessionComplete: !loading && queue.length === 0,
        submitGrade,
        nextCard
    };
}
