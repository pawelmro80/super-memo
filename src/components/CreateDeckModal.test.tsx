import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import CreateDeckModal from './CreateDeckModal';

// Mock Supabase
const mockInsert = vi.fn();
vi.mock('../lib/supabase', () => ({
    supabase: {
        from: () => ({
            insert: mockInsert
        })
    }
}));

describe('CreateDeckModal', () => {
    beforeEach(() => {
        vi.clearAllMocks();
        mockInsert.mockResolvedValue({ error: null });
    });

    it('should save deck with selected languages', async () => {
        const user = userEvent.setup();
        const onClose = vi.fn();
        const onDeckCreated = vi.fn();

        render(<CreateDeckModal userId="u1" onClose={onClose} onDeckCreated={onDeckCreated} />);

        // Type Title
        await user.type(screen.getByLabelText(/Titel/i), 'New Polyglot Deck');

        // Select Languages (assuming standard combobox logic or direct select)
        // The label is "Frage Sprache" and "Antwort Sprache"

        // Select Question Language -> Polish
        await user.selectOptions(screen.getByLabelText('Frage Sprache'), 'Polish');

        // Select Answer Language -> French
        await user.selectOptions(screen.getByLabelText('Antwort Sprache'), 'French');

        // Submit
        await user.click(screen.getByRole('button', { name: /Deck erstellen/i }));

        await waitFor(() => {
            expect(mockInsert).toHaveBeenCalledWith(expect.objectContaining({
                title: 'New Polyglot Deck',
                owner_id: 'u1',
                settings: {
                    frontLang: 'Polish',
                    backLang: 'French'
                }
            }));
        });

        expect(onDeckCreated).toHaveBeenCalled();
        expect(onClose).toHaveBeenCalled();
    });
});
