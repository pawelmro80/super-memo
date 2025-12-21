import { motion } from 'framer-motion';
import { Play, Trophy, Trash2 } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { GlassCard } from './GlassCard';
import { ActionButton } from './ActionButton';
import type { Database } from '../lib/database.types';

type Deck = Database['public']['Tables']['decks']['Row'] & { cardCount?: number };

interface MissionCardProps {
    deck: Deck;
    onPlay: (id: string) => void;
    onClick: (id: string) => void;
    onDelete?: (id: string) => void;
    index: number;
}

export function MissionCard({ deck, onPlay, onClick, onDelete, index }: MissionCardProps) {
    const { t } = useTranslation();
    return (
        <motion.div
            initial={{ opacity: 0, scale: 0.9 }}
            animate={{ opacity: 1, scale: 1 }}
            transition={{ delay: index * 0.1 }}
            onClick={() => onClick(deck.id)}
            className="cursor-pointer"
        >
            <GlassCard className="group relative overflow-hidden hover:border-primary/50 transition-colors">
                {/* Background Decorative Element */}
                <div className="absolute -right-10 -top-10 w-32 h-32 bg-primary/10 rounded-full blur-2xl group-hover:bg-primary/20 transition-all" />

                <div className="relative z-10 flex flex-col h-full">
                    <div className="flex justify-between items-start mb-4">
                        <div className="p-3 rounded-2xl bg-white/5 border border-white/10 text-primary">
                            <Trophy size={24} />
                        </div>
                        <div className="px-3 py-1 rounded-full bg-black/30 text-xs text-gray-400 font-mono border border-white/5">
                            {deck.cardCount || 0} {t('CARDS')}
                        </div>
                    </div>

                    <h3 className="text-xl font-bold text-white mb-2 leading-tight">{deck.title}</h3>

                    <div className="mt-auto pt-4 flex gap-3 items-center justify-between">
                        {/* Play Button */}
                        <ActionButton
                            size="sm"
                            onClick={(e) => {
                                e.stopPropagation();
                                onPlay(deck.id);
                            }}
                            className="px-6 rounded-full"
                        >
                            <Play size={16} fill="currentColor" /> {t('Play')}
                        </ActionButton>

                        {/* Delete Button */}
                        {onDelete && (
                            <button
                                onClick={(e) => {
                                    e.stopPropagation();
                                    onDelete(deck.id);
                                }}
                                className="p-2 rounded-full text-gray-400 hover:text-red-400 hover:bg-white/10 transition-colors"
                                title={t('Delete Deck')}
                            >
                                <Trash2 size={18} />
                            </button>
                        )}
                    </div>
                </div>
            </GlassCard>
        </motion.div>
    );
}
