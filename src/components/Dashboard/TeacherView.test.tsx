import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import TeacherView from './TeacherView';


// Helper to mock Supabase responses
const mockSelect = vi.fn();
const mockInsert = vi.fn();
const mockRPC = vi.fn();

vi.mock('../../lib/supabase', () => ({
    supabase: {
        from: (table: string) => {
            if (table === 'classes') {
                return {
                    select: mockSelect,
                    insert: mockInsert
                };
            }
            if (table === 'organization_members') {
                return {
                    select: () => ({
                        in: () => ({
                            eq: () => ({
                                limit: () => Promise.resolve({ data: [{ organization_id: 'org-1' }] })
                            })
                        })
                    })
                };
            }
            return {
                select: vi.fn(() => ({ catch: vi.fn(), then: vi.fn() }))
            };
        },
        rpc: (func: string, args: any) => mockRPC(func, args)
    }
}));

// Mock Recharts to avoid resizing issues in JSDOM
vi.mock('recharts', () => ({
    ResponsiveContainer: ({ children }: any) => <div>{children}</div>,
    BarChart: () => <div>Bar Chart Mock</div>,
    XAxis: () => null,
    YAxis: () => null,
    Tooltip: () => null,
    Bar: () => null,
    Cell: () => null,
}));

describe('TeacherView', () => {
    beforeEach(() => {
        vi.clearAllMocks();
    });

    it('renders empty state when no classes found', async () => {
        mockSelect.mockReturnValue({
            order: vi.fn().mockResolvedValue({ data: [], error: null })
        });

        render(<TeacherView userId="teacher-1" />);

        await waitFor(() => {
            expect(screen.getByText(/No classes active/i)).toBeInTheDocument();
        });
    });

    it('renders classes list and allows selecting stats', async () => {
        mockSelect.mockReturnValue({
            order: vi.fn().mockResolvedValue({
                data: [{ id: 'c1', name: 'Science 101', organization_id: 'org1', teacher_id: 't1' }],
                error: null
            })
        });
        mockRPC.mockResolvedValue({
            data: [{ username: 'Student A', xp_total: 100, streak_current: 5 }],
            error: null
        });

        const user = userEvent.setup();
        render(<TeacherView userId="teacher-1" />);

        await waitFor(() => {
            expect(screen.getByText('Science 101')).toBeInTheDocument();
            expect(screen.getByText(/View Stats/i)).toBeInTheDocument();
        });

        // Click View Stats
        await user.click(screen.getByText('Science 101'));

        await waitFor(() => {
            expect(mockRPC).toHaveBeenCalledWith('get_class_progress', { p_class_id: 'c1' });
            expect(screen.getByText('Class Performance')).toBeInTheDocument();
            // Since we mocked the chart, we check for its presence or content
            // or assume if get_class_progress was called and state updated, it renders.
        });
    });
});
