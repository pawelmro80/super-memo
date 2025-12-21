import { describe, it, expect, vi, beforeEach } from 'vitest';
import { SyncManager } from './sync';
import { supabase } from './supabase';

// Mock Supabase
vi.mock('./supabase', () => ({
    supabase: {
        from: vi.fn(),
    }
}));

describe('SyncManager', () => {
    beforeEach(() => {
        // Clear localStorage
        localStorage.clear();
        vi.clearAllMocks();
    });

    it('adds items to outbox when offline', () => {
        const log = { user_id: 'u1', card_id: 'c1', grade: 5, reviewed_at: new Date().toISOString() };

        SyncManager.addToOutbox('review_logs', log);

        const outbox = JSON.parse(localStorage.getItem('outbox') || '[]');
        expect(outbox).toHaveLength(1);
        expect(outbox[0].payload).toEqual(log);
        expect(outbox[0].table).toBe('review_logs');
    });

    it('syncs items when processOutbox is called', async () => {
        const log = { user_id: 'u1', card_id: 'c1', grade: 5, reviewed_at: new Date().toISOString() };
        SyncManager.addToOutbox('review_logs', log);

        // Mock Supabase insert success
        const mockInsert = vi.fn().mockResolvedValue({ error: null });
        (supabase.from as any).mockReturnValue({ insert: mockInsert });

        await SyncManager.processOutbox();

        expect(mockInsert).toHaveBeenCalledWith(log);
        // Outbox should be empty
        expect(JSON.parse(localStorage.getItem('outbox') || '[]')).toHaveLength(0);
    });

    it('keeps items in outbox if sync fails', async () => {
        const log = { user_id: 'u1', card_id: 'c1', grade: 5, reviewed_at: new Date().toISOString() };
        SyncManager.addToOutbox('review_logs', log);

        // Mock Supabase insert failure
        const mockInsert = vi.fn().mockResolvedValue({ error: { message: 'Network Error' } });
        (supabase.from as any).mockReturnValue({ insert: mockInsert });

        await SyncManager.processOutbox();

        expect(mockInsert).toHaveBeenCalled();
        // Outbox should still have the item
        expect(JSON.parse(localStorage.getItem('outbox') || '[]')).toHaveLength(1);
    });
});
