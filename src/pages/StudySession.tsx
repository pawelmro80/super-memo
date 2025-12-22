import { useState, useMemo } from 'react';
import { useParams, useNavigate, useSearchParams } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { X, ArrowRight } from 'lucide-react';
import { GameCard } from '../components/GameCard';
import { useStudySession } from '../hooks/useStudySession';
import { supabase } from '../lib/supabase';
import { useEffect } from 'react';

// Use strict type mapping from the hook
// type StudyCard = ReturnType<typeof useStudySession>['queue'][0];

export default function StudySession() {
    const { t } = useTranslation();
    const { deckId } = useParams<{ deckId: string }>();
    const navigate = useNavigate();
    const [userId, setUserId] = useState<string | undefined>(undefined);

    // Auth Check
    useEffect(() => {
        supabase.auth.getUser().then(({ data }) => {
            if (data.user) setUserId(data.user.id);
            else navigate('/login');
        });
    }, [navigate]);

    // URL Params
    const [searchParams] = useSearchParams();
    const mode = searchParams.get('mode') === 'cram' ? 'cram' : 'normal';

    // Use Hook
    const { loading, queue, submitGrade, nextCard, isSessionComplete } = useStudySession(userId, deckId, mode);

    // Local UI State
    const [isFlipped, setIsFlipped] = useState(false);
    const [sessionXP, setSessionXP] = useState(0);
    const [swipeAction, setSwipeAction] = useState<'left' | 'right' | null>(null);

    // Since hook handles queue, current card is always queue[0]
    // const currentCard = queue.length > 0 ? queue[0] : null;

    // Derived Logic
    const handleRate = async (grade: number) => {
        const direction = grade >= 3 ? 'right' : 'left';
        if (direction === 'right') {
            setSessionXP(prev => prev + 10 + (grade * 2));
        }
        setSwipeAction(direction);

        // Anim delay
        setTimeout(async () => {
            setIsFlipped(false); // Reset flip BEFORE changing card content
            await submitGrade(grade); // Swaps queue to next card
            setSwipeAction(null);
        }, 800);
    };

    const handleNext = () => {
        setSwipeAction('right'); // visual feedback
        setTimeout(() => {
            setIsFlipped(false);
            nextCard();
            setSwipeAction(null);
        }, 300);
    };

    const visibleCards = useMemo(() => {
        // Show top 3 cards from queue
        return queue.slice(0, 3);
    }, [queue]);

    // -- Renders --

    if (loading) return <div className="min-h-screen bg-background text-white flex items-center justify-center">{t('Loading...')}</div>;

    if (isSessionComplete) {
        return (
            <div className="min-h-screen bg-background flex flex-col items-center justify-center p-8 relative overflow-hidden">
                <div className="text-center z-10">
                    <div className="text-6xl mb-4">🏆</div>
                    <h1 className="text-4xl font-extrabold text-white mb-2">{t('Mission Complete!')}</h1>
                    <p className="text-gray-400 mb-8 text-xl">{t('You earned')} {sessionXP} XP</p>
                    <button
                        onClick={() => navigate('/dashboard')}
                        className="bg-primary hover:bg-primary/80 text-white font-bold py-4 px-8 rounded-full shadow-neon transition-all hover:scale-105"
                    >
                        {t('Return to Base')}
                    </button>
                </div>
            </div>
        );
    }

    return (
        <div className="min-h-screen bg-background overflow-hidden flex flex-col relative">
            <header className="px-6 py-4 flex justify-between items-center z-50">
                <button onClick={() => navigate('/dashboard')} className="p-2 rounded-full bg-white/5 hover:bg-white/10 text-white transition-colors">
                    <X size={24} />
                </button>
                <div className="flex flex-col items-center">
                    <div className="text-xs text-gray-400 font-bold tracking-widest uppercase mb-1">{t('Session XP')}</div>
                    <div className="text-xl font-black text-secondary drop-shadow-[0_0_10px_rgba(44,182,125,0.5)]">
                        +{sessionXP}
                    </div>
                </div>
                <div className="w-10" />
            </header>

            <div className="absolute top-0 left-0 w-full flex gap-1 p-2 z-50">
                {/* Simplified Progress Bar (just shows remaining count visual or similar?) 
                    Actually, with a dynamic queue, a progress bar is tricky. 
                    Let's just show a few bars for "cards left" concept or standard static count if we tracked initial size.
                    For MVP, let's just make it purely decorative or count-based.
                */}
                <div className="text-white/50 text-xs w-full text-center">
                    {queue.length} {t('cards remaining')}
                </div>
            </div>

            <main className="flex-1 relative flex items-center justify-center p-4 max-w-sm mx-auto w-full mb-12">
                {visibleCards.map((card, i) => (
                    <GameCard
                        key={card.id}
                        index={i}
                        card={{
                            id: card.id,
                            front: card.content_front as any,
                            back: card.content_back as any,
                            audioUrl: card.audio_url
                        }}
                        isFlipped={i === 0 ? isFlipped : false}
                        onFlip={() => {
                            if (i === 0 && !isFlipped) setIsFlipped(true);
                        }}
                    />
                ))}
            </main>

            <div className="pb-8 px-4 flex justify-center items-end h-32 z-40">
                {isFlipped && !swipeAction && mode !== 'cram' && (
                    <div className="grid grid-cols-6 gap-2 w-full max-w-md">
                        <GradeButton label="0" color="bg-red-500/20 text-red-500 border-red-500/50" onClick={() => handleRate(0)} />
                        <GradeButton label="1" color="bg-orange-500/20 text-orange-500 border-orange-500/50" onClick={() => handleRate(1)} />
                        <GradeButton label="2" color="bg-yellow-500/20 text-yellow-500 border-yellow-500/50" onClick={() => handleRate(2)} />
                        <GradeButton label="3" color="bg-green-500/20 text-green-500 border-green-500/50" onClick={() => handleRate(3)} />
                        <GradeButton label="4" color="bg-emerald-500/20 text-emerald-500 border-emerald-500/50" onClick={() => handleRate(4)} />
                        <GradeButton label="5" color="bg-blue-500/20 text-blue-500 border-blue-500/50" onClick={() => handleRate(5)} />
                    </div>
                )}
                {isFlipped && !swipeAction && mode === 'cram' && (
                    <button
                        onClick={handleNext}
                        className="w-full max-w-sm bg-primary hover:bg-primary/80 text-white font-bold py-4 rounded-xl shadow-lg flex items-center justify-center gap-2 transform active:scale-95 transition-all"
                    >
                        {t('Next Card')} <ArrowRight size={20} />
                    </button>
                )}
                {!isFlipped && !swipeAction && (
                    <div className="text-gray-500 text-sm font-mono animate-pulse">
                        {t('TAP CARD TO REVEAL ANSWER')}
                    </div>
                )}
            </div>
        </div>
    );
}

function GradeButton({ label, color, onClick }: { label: string, color: string, onClick: () => void }) {
    return (
        <button
            onClick={onClick}
            className={`flex flex-col items-center justify-center h-14 rounded-xl border-b-4 ${color} active:border-b-0 active:translate-y-1 transition-all shadow-lg active:shadow-none hover:brightness-110 bg-background`}
        >
            <span className="text-xl font-bold">{label}</span>
        </button>
    );
}
