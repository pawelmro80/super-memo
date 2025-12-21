import { create } from 'zustand';
import { persist } from 'zustand/middleware';

type Quality = 'low' | 'medium' | 'high';

interface GraphicsState {
    quality: Quality;
    setQuality: (q: Quality) => void;
    autoDetect: () => void;
}

export const useGraphicsStore = create<GraphicsState>()(
    persist(
        (set) => ({
            quality: 'high', // Default to high, let user downgrade or auto-detect
            setQuality: (q) => set({ quality: q }),
            autoDetect: () => {
                // Simple heuristic: if mobile user agent, defaulting to medium
                // Real logic would check FPS or hardware concurrency
                const isMobile = /iPhone|iPad|iPod|Android/i.test(navigator.userAgent);
                set({ quality: isMobile ? 'medium' : 'high' });
            },
        }),
        {
            name: 'graphics-settings',
        }
    )
);
