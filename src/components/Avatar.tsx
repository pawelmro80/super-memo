import { motion } from 'framer-motion';

interface AvatarProps {
    size?: 'sm' | 'md' | 'lg' | 'xl';
    level?: number;
    className?: string;
}

export function Avatar({ size = 'md', level = 1, className }: AvatarProps) {
    const sizeClasses = {
        sm: "w-8 h-8",
        md: "w-12 h-12",
        lg: "w-16 h-16",
        xl: "w-24 h-24",
    };

    return (
        <div className={`relative ${className}`}>
            <motion.div
                whileHover={{ scale: 1.1, rotate: 5 }}
                className={`relative rounded-full overflow-hidden border-2 border-white/20 bg-gradient-to-br from-purple-500 to-indigo-600 ${sizeClasses[size]} shadow-neon`}
            >
                <img
                    src={`https://api.dicebear.com/7.x/avataaars/svg?seed=Felix`} // Using DiceBear for dynamic avatars
                    alt="User Avatar"
                    className="w-full h-full object-cover"
                />
            </motion.div>

            {/* Level Badge */}
            {level > 0 && (
                <div className="absolute -bottom-1 -right-1 bg-secondary text-white text-[10px] font-bold px-1.5 py-0.5 rounded-full border border-background shadow-sm">
                    LVL {level}
                </div>
            )}
        </div>
    );
}
