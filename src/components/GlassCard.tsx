import { cn } from '../lib/utils';
import { motion, type HTMLMotionProps } from 'framer-motion';

interface GlassCardProps extends HTMLMotionProps<"div"> {
    children: React.ReactNode;
    className?: string;
    variant?: 'default' | 'neon' | 'dark';
}

export function GlassCard({ children, className, variant = 'default', ...props }: GlassCardProps) {
    const variants = {
        default: "bg-white/5 border border-white/10 shadow-lg backdrop-blur-md",
        neon: "bg-primary/10 border border-primary/30 shadow-neon backdrop-blur-md",
        dark: "bg-black/40 border border-white/5 backdrop-blur-xl",
    };

    return (
        <motion.div
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -10 }}
            className={cn(
                "rounded-2xl p-6 transition-all duration-300",
                variants[variant],
                className
            )}
            {...props}
        >
            {children}
        </motion.div>
    );
}
