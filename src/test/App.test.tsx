import { describe, it, expect, vi } from 'vitest';
import { render } from '@testing-library/react';
import App from '../App';

// Mock Supabase to avoid network calls
vi.mock('../lib/supabase', () => ({
    supabase: {
        auth: {
            getUser: vi.fn().mockResolvedValue({ data: { user: null }, error: null }),
            onAuthStateChange: vi.fn().mockReturnValue({ data: { subscription: { unsubscribe: vi.fn() } } }),
        },
        from: vi.fn().mockReturnValue({
            select: vi.fn().mockReturnThis(),
            eq: vi.fn().mockReturnThis(),
            single: vi.fn().mockResolvedValue({ data: null, error: null }),
        }),
    },
}));

// Mock pages to isolate App testing
vi.mock('../pages/Dashboard', () => ({ default: () => <div data-testid="dashboard">Dashboard Mock</div> }));
vi.mock('../pages/DeckDetail', () => ({ default: () => <div>DeckDetail Mock</div> }));
vi.mock('../pages/StudySession', () => ({ default: () => <div>StudySession Mock</div> }));
vi.mock('../pages/Settings', () => ({ default: () => <div>Settings Mock</div> }));
vi.mock('../pages/Login', () => ({ default: () => <div data-testid="login">Login Mock</div> }));

describe('App', () => {
    it('renders without crashing', () => {
        render(<App />);
        // It redirects to login because user is null
        const container = document.querySelector('.min-h-screen');
        expect(container).toBeInTheDocument();
    });
});
