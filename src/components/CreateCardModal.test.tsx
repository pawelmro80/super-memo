import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import CreateCardModal from './CreateCardModal';
import * as storage from '../lib/storage';

// Mock Supabase only for DB insert part
const mockInsert = vi.fn();
vi.mock('../lib/supabase', () => ({
    supabase: {
        from: () => ({
            insert: mockInsert
        }),
        storage: {
            from: () => ({
                getPublicUrl: () => ({ data: { publicUrl: 'http://foo.bar/img.png' } })
            })
        }
    }
}));

// Mock Upload Helper
vi.mock('../lib/storage', () => ({
    uploadMedia: vi.fn()
}));

describe('CreateCardModal', () => {
    beforeEach(() => {
        vi.clearAllMocks();
        mockInsert.mockResolvedValue({ error: null });
    });

    it('should upload image if selected', async () => {
        const user = userEvent.setup();
        const onClose = vi.fn();
        const onCardCreated = vi.fn();

        (storage.uploadMedia as any).mockResolvedValue('path/to/image.png');

        render(<CreateCardModal deckId="d1" onClose={onClose} onCardCreated={onCardCreated} />);

        // Fill Text
        await user.type(screen.getByPlaceholderText('Was bedeutet...'), 'Question');
        await user.type(screen.getByPlaceholderText('Die Antwort ist...'), 'Answer');

        // Allow file upload
        const file = new File(['(⌐□_□)'], 'chucknorris.png', { type: 'image/png' });
        const input = screen.getByLabelText(/Bild hinzufügen/i); // Matches "Bild hinzufügen" or "Bild ändern"

        // fireEvent.change is safer for file inputs in RTL than userEvent.upload sometimes, but userEvent is standard
        await user.upload(input, file);

        // Submit
        await user.click(screen.getByRole('button', { name: /Speichern/i }));

        await waitFor(() => {
            expect(storage.uploadMedia).toHaveBeenCalledWith(file, 'd1', expect.any(String)); // file, deckId, cardId?
            // Actually `uploadMedia` sig is (file, deckId, cardId).
            // But `CreateCardModal` generates the ID? Or does `uploadMedia` handle unique logic?
            // In my `storage.ts` implementation: `uploadMedia(file, deckId, cardId)`.
            // The modal doesn't have `cardId` yet? It's creating a NEW card.
            // Ah, usually we generate ID first or use a placeholder/timestamp. 
            // The current modal code generates `fileName = ...`.
            // Let's see how I implement the refactor. 
            // I might need to generate an ID or pass a placeholder. 
            // Let's assume the modal passes 'new' or a timestamp or something.
        });
    });
});
