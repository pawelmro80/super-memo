import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import ParentView from './ParentView';

// Helper to mock Supabase responses
const mockSelect = vi.fn();
const mockInsert = vi.fn();
const mockSingle = vi.fn();

vi.mock('../../lib/supabase', () => ({
    supabase: {
        from: (table: string) => {
            if (table === 'family_members') {
                return {
                    select: () => ({
                        eq: mockSelect
                    }),
                    insert: mockInsert
                };
            }
            if (table === 'profiles') {
                return {
                    select: () => ({
                        eq: () => ({
                            single: mockSingle
                        })
                    })
                };
            }
            return {};
        }
    }
}));

describe('ParentView', () => {
    beforeEach(() => {
        vi.clearAllMocks();
    });

    it('renders empty state when no children found', async () => {
        mockSelect.mockResolvedValue({ data: [], error: null });

        render(<ParentView userId="parent-1" />);

        await waitFor(() => {
            expect(screen.getByText(/No children connected/i)).toBeInTheDocument();
        });
    });

    it('renders children list', async () => {
        mockSelect.mockResolvedValue({
            data: [{
                child_id: 'c1',
                status: 'active',
                profiles: {
                    username: 'Kiddo',
                    xp_total: 1000,
                    streak_current: 5
                }
            }],
            error: null
        });

        render(<ParentView userId="parent-1" />);

        await waitFor(() => {
            expect(screen.getByText('Kiddo')).toBeInTheDocument();
            expect(screen.getByText('1000 XP')).toBeInTheDocument();
        });
    });

    it('allows adding a child', async () => {
        const user = userEvent.setup();

        mockSelect.mockResolvedValue({ data: [], error: null });
        mockSingle.mockResolvedValue({ data: { id: 'child-id-123' }, error: null });
        mockInsert.mockResolvedValue({ error: null });

        render(<ParentView userId="parent-1" />);

        // Open Modal
        await user.click(screen.getByText(/Add Child/i));

        // Type Username
        const input = screen.getByPlaceholderText(/Username/i);
        await user.type(input, 'MyChild');

        // Submit
        await user.click(screen.getByText(/^Send Invite$/));

        await waitFor(() => {
            expect(mockSingle).toHaveBeenCalled(); // Should search for user
            expect(mockInsert).toHaveBeenCalledWith({
                parent_id: 'parent-1',
                child_id: 'child-id-123',
                status: 'pending'
            });
        });
    });
});
