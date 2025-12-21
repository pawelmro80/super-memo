import { motion, type HTMLMotionProps } from 'framer-motion';
import { cn } from '../lib/utils';

interface ActionButtonProps extends HTMLMotionProps<"button"> {
    variant?: 'primary' | 'secondary' | 'accent' | 'ghost';
    size?: 'sm' | 'md' | 'lg';
    children: React.ReactNode;
}

export function ActionButton({
    variant = 'primary',
    size = 'md',
    className,
    children,
    ...props
}: ActionButtonProps) {

    const baseStyles = "relative font-bold rounded-xl transition-colors flex items-center justify-center gap-2 overflow-hidden";

    const variants = {
        primary: "bg-primary text-white shadow-neon hover:bg-primary/90",
        secondary: "bg-secondary text-white shadow-neon-secondary hover:bg-secondary/90",
        accent: "bg-accent text-white hover:bg-accent/90",
        ghost: "bg-transparent text-gray-300 hover:text-white hover:bg-white/5",
    };

    const sizes = {
        sm: "px-3 py-1.5 text-sm",
        md: "px-6 py-3 text-base",
        lg: "px-8 py-4 text-lg w-full",
    };

    return (
        <motion.button
            whileHover={{ scale: 1.02 }}
            whileTap={{ scale: 0.95 }}
            className={cn(baseStyles, variants[variant], sizes[size], className)}
            {...props}
        >
            {children}
        </motion.button>
    );
}
