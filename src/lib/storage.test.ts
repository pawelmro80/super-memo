import { describe, it, expect, vi, beforeEach } from 'vitest';
import { uploadMedia } from './storage';

// Mock Supabase
const mockUpload = vi.fn();
const mockGetPublicUrl = vi.fn();

vi.mock('./supabase', () => ({
    supabase: {
        storage: {
            from: (bucket: string) => {
                if (bucket === 'card-assets') return {
                    upload: mockUpload,
                    getPublicUrl: mockGetPublicUrl
                };
                return {};
            }
        }
    }
}));

describe('Storage Utility', () => {
    beforeEach(() => {
        vi.clearAllMocks();
    });

    it('should upload a file and return the path', async () => {
        const file = new File(['dummy content'], 'test.png', { type: 'image/png' });
        const path = 'deckId/cardId/test.png';
        // const expectedReturnPath = `public/card-assets/${path}`;

        // Mock successful upload
        mockUpload.mockResolvedValue({
            data: { path: path },
            error: null
        });

        const result = await uploadMedia(file, 'deckId', 'cardId');

        expect(mockUpload).toHaveBeenCalledWith(
            expect.stringContaining('deckId/cardId/'), // It should generate a path
            file,
            expect.any(Object)
        );
        expect(result).toBe(path); // Function returns the relative path for strict DB storage
    });

    it('should throw error on upload failure', async () => {
        const file = new File(['dummy content'], 'test.png', { type: 'image/png' });

        mockUpload.mockResolvedValue({
            data: null,
            error: { message: 'Upload failed' }
        });

        await expect(uploadMedia(file, 'd1', 'c1'))
            .rejects
            .toThrow('Upload failed');
    });

    it('should validate file type (optional but good practice)', async () => {
        // This depends on if we implement validation in the utility.
        // Let's assume we want to restrict to images and audio.
        const file = new File(['virus'], 'virus.exe', { type: 'application/x-msdownload' });

        await expect(uploadMedia(file, 'd1', 'c1'))
            .rejects
            .toThrow('Unsupported file type');
    });
});
