import { renderHook, act, waitFor } from '@testing-library/react';
import { describe, it, expect, vi, beforeEach } from 'vitest';
import { useStudySession } from './useStudySession';
import * as db from '../lib/db/study';
// import * as sm2 from '../lib/sm2'; // We might want to spy on this too, or just trust it works since it's unit tested.

// Mock authentication context if needed (hooks usually rely on it)
// But for this hook, we might pass userId or assume it comes from a context we mock.
// Let's assume the hook expects userId as an argument for now to keep it pure-ish.

vi.mock('../lib/db/study', () => ({
    fetchDueCards: vi.fn(),
    upsertStudyProgress: vi.fn(),
    insertReviewLog: vi.fn(),
}));

// Mock SM2 to have predictable output
vi.mock('../lib/sm2', () => ({
    calculateSM2: vi.fn().mockReturnValue({
        interval: 1,
        repetition: 1,
        easeFactor: 2.5,
        nextReviewDate: new Date('2024-01-02')
    })
}));

describe('useStudySession Hook', () => {
    const mockCards = [
        { id: 'c1', content_front: { text: 'Front 1' }, content_back: { text: 'Back 1' } },
        { id: 'c2', content_front: { text: 'Front 2' }, content_back: { text: 'Back 2' } }
    ];

    beforeEach(() => {
        vi.clearAllMocks();
    });

    it('should fetch due cards on mount', async () => {
        (db.fetchDueCards as any).mockResolvedValue(mockCards);

        const { result } = renderHook(() => useStudySession('user1', 'deck1'));

        expect(result.current.loading).toBe(true);
        expect(result.current.currentCard).toBeNull();

        await waitFor(() => expect(result.current.loading).toBe(false));

        expect(db.fetchDueCards).toHaveBeenCalledWith('user1', 'deck1');
        expect(result.current.queue).toHaveLength(2);
        expect(result.current.currentCard).toEqual(mockCards[0]);
    });

    it('should handle empty queue (session complete)', async () => {
        (db.fetchDueCards as any).mockResolvedValue([]);

        const { result } = renderHook(() => useStudySession('user1', 'deck1'));

        await waitFor(() => expect(result.current.loading).toBe(false));

        expect(result.current.queue).toHaveLength(0);
        expect(result.current.currentCard).toBeNull();
        expect(result.current.isSessionComplete).toBe(true);
    });

    it('submitGrade should advance to next card and persist data', async () => {
        (db.fetchDueCards as any).mockResolvedValue([...mockCards]);
        (db.upsertStudyProgress as any).mockResolvedValue({});
        (db.insertReviewLog as any).mockResolvedValue({});

        const { result } = renderHook(() => useStudySession('user1', 'deck1'));

        await waitFor(() => expect(result.current.loading).toBe(false));

        // Submit grade for first card
        await act(async () => {
            await result.current.submitGrade(5);
        });

        // Should now be on card 2
        expect(result.current.currentCard?.id).toBe('c2');
        expect(result.current.queue).toHaveLength(1); // One left

        // DB calls
        expect(db.upsertStudyProgress).toHaveBeenCalledWith('user1', 'c1', expect.anything());
        expect(db.insertReviewLog).toHaveBeenCalledWith('user1', 'c1', 5, expect.any(Number));
    });

    it('submitGrade with failing grade (<3) should re-queue card', async () => {
        (db.fetchDueCards as any).mockResolvedValue([mockCards[0]]);

        const { result } = renderHook(() => useStudySession('user1'));

        await waitFor(() => expect(result.current.loading).toBe(false));

        // Fail the card
        await act(async () => {
            await result.current.submitGrade(2);
        });

        // Should still be in queue? Or moved to end?
        // Standard behavior: Re-queue at the end of the session or show again soon.
        // For MVP: Let's re-queue at the end.

        // Wait, calculateSM2 (mocked) returns updated state.
        // If we want to test queue behavior, we assume the hook handles the re-queueing logic.

        // Current requirement: Failure means it stays in the "learning" session until passed?
        // Let's assume re-queue at end of array.

        expect(result.current.queue).toHaveLength(1); // Still 1 because it was re-added
        expect(result.current.currentCard?.id).toBe('c1'); // It's the only one, so it reappears
        // Or if we had 2 cards:
        // [c1, c2] -> fail c1 -> [c2, c1]
    });
});
