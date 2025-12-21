import { useEffect } from 'react';
import { useGraphicsStore } from '../lib/graphicsStore';
import { motion, useMotionValue, useSpring } from 'framer-motion';

export function InteractiveBackground() {
    const quality = useGraphicsStore((state) => state.quality);
    const mouseX = useMotionValue(0);
    const mouseY = useMotionValue(0);

    // Smooth out mouse movement for high quality
    const springConfig = { damping: 25, stiffness: 700 };
    const smoothX = useSpring(mouseX, springConfig);
    const smoothY = useSpring(mouseY, springConfig);

    useEffect(() => {
        if (quality === 'low') return;

        const handleMove = (e: MouseEvent) => {
            mouseX.set(e.clientX);
            mouseY.set(e.clientY);
        };

        window.addEventListener('mousemove', handleMove);
        return () => window.removeEventListener('mousemove', handleMove);
    }, [quality, mouseX, mouseY]);

    // Low Quality: Static Gradient
    if (quality === 'low') {
        return (
            <div className="fixed inset-0 -z-50 bg-background">
                <div className="absolute inset-0 bg-gradient-to-br from-primary/10 to-transparent opacity-50" />
            </div>
        );
    }

    // Secondary Orb setup
    const initialX = typeof window !== 'undefined' ? window.innerWidth : 1000;
    const initialY = typeof window !== 'undefined' ? window.innerHeight : 1000;
    const secondaryX = useMotionValue(initialX);
    const secondaryY = useMotionValue(initialY);
    const smoothSecondaryX = useSpring(secondaryX, springConfig);
    const smoothSecondaryY = useSpring(secondaryY, springConfig);

    // Medium/High Quality: Interactive blobs
    return (
        <div className="fixed inset-0 -z-50 bg-background overflow-hidden">
            {/* Base Nebula */}
            <div className="absolute inset-0 bg-[radial-gradient(circle_at_50%_50%,rgba(127,90,240,0.15),transparent_50%)]" />

            {/* Interactive Orb 1 */}
            <motion.div
                style={{ x: smoothX, y: smoothY }}
                className="absolute w-[500px] h-[500px] rounded-full bg-primary/20 blur-[100px] -translate-x-1/2 -translate-y-1/2"
            />

            {/* Secondary Orb (Counter-movement) */}
            <motion.div
                style={{ x: smoothSecondaryX, y: smoothSecondaryY }}
                className="absolute right-0 bottom-0 w-[400px] h-[400px] rounded-full bg-secondary/10 blur-[80px]"
            />

            {/* Noise Overlay for texture */}
            <div className="absolute inset-0 opacity-[0.03] bg-[url('https://grainy-gradients.vercel.app/noise.svg')]" />
        </div>
    );
}
