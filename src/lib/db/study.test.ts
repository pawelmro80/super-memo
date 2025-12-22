import { describe, it, expect, vi, beforeEach } from 'vitest';
import { fetchDueCards, upsertStudyProgress, insertReviewLog } from './study';
import type { SM2Output } from '../sm2';

// Mock Supabase
const mockSelect = vi.fn();
const mockEq = vi.fn();
const mockLte = vi.fn();
const mockUpsert = vi.fn();
const mockInsert = vi.fn();
const mockSingle = vi.fn();

vi.mock('../supabase', () => ({
    supabase: {
        from: (table: string) => {
            if (table === 'cards') return {
                select: mockSelect.mockReturnThis(),
                eq: mockEq.mockReturnThis(),
                lte: mockLte.mockReturnThis(),
            };
            if (table === 'study_progress') return {
                upsert: mockUpsert.mockReturnThis(),
                select: mockSelect.mockReturnThis(),
                single: mockSingle.mockReturnThis(),
            };
            if (table === 'review_logs') return {
                insert: mockInsert.mockReturnThis(),
            };
            return {};
        }
    }
}));

describe('Study Data Layer', () => {
    beforeEach(() => {
        vi.clearAllMocks();
    });

    it('fetchDueCards should query cards and filter in memory', async () => {
        const now = new Date();
        const pastDate = new Date(now.getTime() - 100000).toISOString();
        const futureDate = new Date(now.getTime() + 100000).toISOString();

        const mockAllCards = [
            { id: '1', study_progress: [{ next_review_at: pastDate }] }, // Due
            { id: '2', study_progress: [{ next_review_at: futureDate }] }, // Not due
            { id: '3', study_progress: [] } // New (Due)
        ];

        // select -> (optional eq) -> Promise resolution
        // We mock the response of the base query
        mockSelect.mockResolvedValueOnce({ data: mockAllCards, error: null });

        const userId = 'user123';
        const result = await fetchDueCards(userId);

        // Expect the select to include the join
        expect(mockSelect).toHaveBeenCalledWith(expect.stringContaining('study_progress'));

        // Should NOT call database level filtering for dates anymore
        expect(mockLte).not.toHaveBeenCalled();

        // 3 cards total: 1 due (past), 1 new (due), 1 filtered out (future) -> 2 filtered results
        expect(result).toHaveLength(2);
        expect(result.find(c => c.id === '1')).toBeDefined();
        expect(result.find(c => c.id === '3')).toBeDefined();
        expect(result.find(c => c.id === '2')).toBeUndefined();
    });

    it('upsertStudyProgress should call upsert with correct payload', async () => {
        const userId = 'user1';
        const cardId = 'card1';
        const sm2Out: SM2Output = {
            interval: 5,
            repetition: 2,
            easeFactor: 2.6,
            nextReviewDate: new Date('2025-01-01T12:00:00Z')
        };

        mockSingle.mockResolvedValueOnce({ data: { id: 'progress1' }, error: null });

        await upsertStudyProgress(userId, cardId, sm2Out);

        expect(mockUpsert).toHaveBeenCalledWith(expect.objectContaining({
            user_id: userId,
            card_id: cardId,
            interval: 5,
            ease_factor: 2.6,
            repetition_count: 2,
            next_review_at: '2025-01-01T12:00:00.000Z'
        }));
    });

    it('insertReviewLog should call insert with correct payload', async () => {
        const userId = 'user1';
        const cardId = 'card1';
        const grade = 5;

        mockInsert.mockResolvedValueOnce({ error: null });

        await insertReviewLog(userId, cardId, grade, 1000);

        expect(mockInsert).toHaveBeenCalledWith(expect.objectContaining({
            user_id: userId,
            card_id: cardId,
            grade: 5,
            time_taken_ms: 1000
        }));
    });
});
