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

    it('fetchDueCards should query cards with due study_progress', async () => {
        const mockCards = [
            { id: '1', study_progress: [{ next_review_at: '2023-01-01' }] }
        ];

        // Mock chain resolution
        // select -> eq -> lte -> Promise resolution
        mockLte.mockResolvedValueOnce({ data: mockCards, error: null });

        const userId = 'user123';
        const result = await fetchDueCards(userId);

        expect(mockSelect).toHaveBeenCalledWith(expect.stringContaining('study_progress!inner'));
        expect(mockEq).toHaveBeenCalledWith('study_progress.user_id', userId);
        expect(mockLte).toHaveBeenCalled();
        expect(result).toHaveLength(1);
        expect(result[0].progress).toBeDefined();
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
