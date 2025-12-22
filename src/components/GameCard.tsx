import ReactMarkdown from 'react-markdown';
import { resolveCoverUrl } from '../lib/image';
import { AudioButton } from './AudioButton';

interface GameCardProps {
    card: {
        id: string;
        front: { text?: string; imageUrl?: string | null; audioUrl?: string | null; };
        back: { text?: string; imageUrl?: string | null; audioUrl?: string | null; };
    };
    index: number;
    isFlipped: boolean;
    onFlip: () => void;
}

export function GameCard({ card, index, isFlipped, onFlip }: GameCardProps) {
    const isTop = index === 0;

    return (
        <div
            className="absolute w-full h-full"
            style={{
                transform: `scale(${1 - index * 0.05}) translateY(${index * 10}px)`,
                zIndex: 100 - index,
                opacity: index > 2 ? 0 : 1,
                transition: 'transform 0.3s ease, opacity 0.3s ease'
            }}
        >
            {/* Simple conditional rendering instead of 3D transform */}
            {!isFlipped ? (
                // FRONT
                <div
                    className="w-full h-full rounded-3xl overflow-hidden bg-gradient-to-br from-purple-900/40 to-blue-900/40 border-2 border-white/20 shadow-2xl backdrop-blur-sm cursor-pointer relative group"
                    onClick={isTop ? onFlip : undefined}
                >
                    <div className="relative z-10 w-full h-full flex flex-col items-center justify-center p-8 text-center">
                        <span className="text-sm uppercase tracking-widest text-primary/80 mb-4 font-bold">Question</span>

                        {card.front.imageUrl && (
                            <img
                                src={resolveCoverUrl(card.front.imageUrl)}
                                alt="Question Visual"
                                className="w-full max-h-48 object-contain rounded-lg mb-6 shadow-md bg-black/20"
                            />
                        )}

                        <div className="text-3xl font-bold text-white leading-tight prose prose-invert prose-lg max-w-none">
                            <ReactMarkdown>
                                {card.front.text || "Image Question"}
                            </ReactMarkdown>
                        </div>

                        {card.front.audioUrl && (
                            <div onClick={e => e.stopPropagation()} className="mt-8">
                                <AudioButton url={resolveCoverUrl(card.front.audioUrl)} />
                            </div>
                        )}

                        {isTop && (
                            <p className="text-xs text-gray-400 animate-pulse mt-auto pt-6">Tap to reveal answer</p>
                        )}
                    </div>
                </div>
            ) : (
                // BACK
                <div
                    className="w-full h-full rounded-3xl overflow-hidden bg-gradient-to-br from-green-900/40 to-emerald-900/40 border-2 border-secondary/30 shadow-2xl backdrop-blur-sm relative"
                >
                    <div className="relative z-10 w-full h-full flex flex-col items-center justify-center p-8 text-center">
                        <span className="text-sm uppercase tracking-widest text-secondary mb-4 font-bold">Answer</span>

                        {card.back.imageUrl && (
                            <img
                                src={resolveCoverUrl(card.back.imageUrl)}
                                alt="Answer Visual"
                                className="w-full max-h-48 object-contain rounded-lg mb-6 shadow-md"
                            />
                        )}

                        <div className="text-3xl font-bold text-white leading-tight mb-8 prose prose-invert prose-lg max-w-none">
                            <ReactMarkdown>
                                {card.back.text || ''}
                            </ReactMarkdown>
                        </div>

                        {card.back.audioUrl && (
                            <div onClick={e => e.stopPropagation()} className="mb-8">
                                <AudioButton url={resolveCoverUrl(card.back.audioUrl)} color="emerald" />
                            </div>
                        )}

                        <div className="mt-auto w-full pt-4 border-t border-white/10">
                            <p className="text-xs text-gray-400">How well did you know this?</p>
                        </div>
                    </div>
                </div>
            )}
        </div>
    );
}
