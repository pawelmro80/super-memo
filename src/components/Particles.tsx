import { motion, AnimatePresence } from 'framer-motion';
import { useEffect, useState, forwardRef, useImperativeHandle } from 'react';
import { useGraphicsStore } from '../lib/graphicsStore';

export interface ParticlesRef {
    explode: (x: number, y: number) => void;
}

export const Particles = forwardRef<ParticlesRef>((_, ref) => {
    const [particles, setParticles] = useState<{ id: number; x: number; y: number; color: string }[]>([]);
    const quality = useGraphicsStore((state) => state.quality);

    // Clean up particles
    useEffect(() => {
        if (particles.length > 0) {
            const timer = setTimeout(() => {
                setParticles((prev) => prev.slice(10)); // clear chunks
            }, 2000);
            return () => clearTimeout(timer);
        }
    }, [particles]);

    useImperativeHandle(ref, () => ({
        explode: (x, y) => {
            if (quality === 'low') return; // No particles on low mode

            const count = quality === 'high' ? 30 : 10;
            const colors = ['#7F5AF0', '#2CB67D', '#FF0080', '#FFFFFE'];

            const newParticles = Array.from({ length: count }).map((_, i) => ({
                id: Date.now() + i,
                x,
                y,
                color: colors[Math.floor(Math.random() * colors.length)],
            }));

            setParticles((prev) => [...prev, ...newParticles]);
        }
    }));

    return (
        <div className="fixed inset-0 pointer-events-none z-50 overflow-hidden">
            <AnimatePresence>
                {particles.map((p) => (
                    <motion.div
                        key={p.id}
                        initial={{ x: p.x, y: p.y, scale: 0 }}
                        animate={{
                            x: p.x + (Math.random() - 0.5) * 400,
                            y: p.y + (Math.random() - 0.5) * 400,
                            scale: 0,
                            rotate: Math.random() * 360,
                        }}
                        transition={{ duration: 1, ease: "easeOut" }}
                        className="absolute w-3 h-3 rounded-full"
                        style={{ backgroundColor: p.color }}
                    />
                ))}
            </AnimatePresence>
        </div>
    );
});

Particles.displayName = 'Particles';
