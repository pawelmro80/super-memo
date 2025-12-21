import { describe, it, expect, vi } from 'vitest';
import { resolveCoverUrl } from './image';

// We mock supabase in setup.ts or here.
// But since image.ts imports 'supabase', we need to mock it.
// The existing setup already mocks supabase?
// Let's check src/test/setup.ts or App.test.tsx usage.
// Actually, for unit testing a lib that depends on a global singleton `supabase` client,
// independent mocking in the test file is safest.

vi.mock('./supabase', () => ({
    supabase: {
        storage: {
            from: (bucket: string) => ({
                getPublicUrl: (path: string) => ({
                    data: {
                        publicUrl: `https://fake-supabase.com/storage/v1/object/public/${bucket}/${path}`
                    }
                })
            })
        }
    }
}));

describe('resolveCoverUrl', () => {
    it('returns undefined for null/undefined input', () => {
        expect(resolveCoverUrl(null)).toBeUndefined();
        expect(resolveCoverUrl(undefined)).toBeUndefined();
    });

    it('returns full URL as is', () => {
        const fullUrl = 'https://example.com/image.jpg';
        expect(resolveCoverUrl(fullUrl)).toBe(fullUrl);
    });

    it('resolves relative path to Supabase storage URL', () => {
        const path = 'folder/image.png';
        const expected = 'https://fake-supabase.com/storage/v1/object/public/card-assets/folder/image.png';
        expect(resolveCoverUrl(path)).toBe(expected);
    });

    it('handles leading slash in path', () => {
        const path = '/folder/image.png';
        const expected = 'https://fake-supabase.com/storage/v1/object/public/card-assets/folder/image.png';
        expect(resolveCoverUrl(path)).toBe(expected);
    });
});
