import { motion } from 'framer-motion';
import { supabase } from '../lib/supabase';
import { useState, useEffect } from 'react';

interface AvatarProps {
    size?: 'sm' | 'md' | 'lg' | 'xl';
    level?: number;
    className?: string;
    url?: string;
    onClick?: () => void;
}

export function Avatar({ size = 'md', level = 1, className, url, onClick }: AvatarProps) {
    const [avatarUrl, setAvatarUrl] = useState<string | null>(null);

    useEffect(() => {
        if (url) {
            setAvatarUrl(url);
            return;
        }

        // Fetch if not provided
        supabase.auth.getUser().then(({ data }) => {
            if (data.user) {
                supabase
                    .from('profiles')
                    .select('avatar_url')
                    .eq('id', data.user.id)
                    .single()
                    .then(({ data: profile }) => {
                        if (profile) {
                            const p = profile as any;
                            if (p.avatar_url) {
                                setAvatarUrl(p.avatar_url);
                            }
                        }
                    });
            }
        });
    }, [url]);

    const sizeClasses = {
        sm: "w-8 h-8",
        md: "w-12 h-12",
        lg: "w-16 h-16",
        xl: "w-24 h-24",
    };

    // Default Fallback
    const displayUrl = avatarUrl || `https://api.dicebear.com/9.x/adventurer/svg?seed=Felix&backgroundColor=b6e3f4`;

    return (
        <div className={`relative ${className}`} onClick={onClick}>
            <motion.div
                whileHover={{ scale: 1.1, rotate: 5 }}
                whileTap={{ scale: 0.95 }}
                className={`relative rounded-full overflow-hidden border-2 border-white/20 bg-gradient-to-br from-purple-500 to-indigo-600 ${sizeClasses[size]} shadow-neon cursor-pointer`}
            >
                <img
                    src={displayUrl}
                    alt="User Avatar"
                    className="w-full h-full object-cover"
                />
            </motion.div>

            {/* Level Badge */}
            {level > 0 && (
                <div className="absolute -bottom-1 -right-1 bg-secondary text-white text-[10px] font-bold px-1.5 py-0.5 rounded-full border border-background shadow-sm pointer-events-none">
                    LVL {level}
                </div>
            )}
        </div>
    );
}
