import { useEffect, useState, useCallback } from 'react';
import { useTranslation } from 'react-i18next';
import ReactMarkdown from 'react-markdown';
import { useParams, useNavigate } from 'react-router-dom';
import { supabase } from '../lib/supabase';
import type { Database } from '../lib/database.types';
import { ArrowLeft, Plus, Play, Image as ImageIcon, X, Save, Loader2, Repeat, Sparkles } from 'lucide-react';
import CreateCardModal from '../components/CreateCardModal';
import ConfirmModal from '../components/ConfirmModal';
import { resolveCoverUrl } from '../lib/image';
import { uploadMedia } from '../lib/storage';
import { fetchDueCards } from '../lib/db/study';
import { AIService } from '../lib/ai';
import { LANG_MAP } from '../lib/languages';
import { AudioButton } from '../components/AudioButton';

type Deck = Database['public']['Tables']['decks']['Row'];
type Card = Database['public']['Tables']['cards']['Row'];

export default function DeckDetail() {
    const { id } = useParams<{ id: string }>();
    const { t } = useTranslation();
    const navigate = useNavigate();
    const [deck, setDeck] = useState<Deck | null>(null);
    const [cards, setCards] = useState<Card[]>([]);
    const [loading, setLoading] = useState(true);
    const [isModalOpen, setIsModalOpen] = useState(false);

    // Confirm Modal State
    const [confirmState, setConfirmState] = useState<{
        isOpen: boolean;
        title: string;
        message: string;
        onConfirm: () => void;
        type: 'danger' | 'info';
        confirmText?: string;
    }>({
        isOpen: false,
        title: '',
        message: '',
        onConfirm: () => { },
        type: 'info'
    });

    // Edit States
    const [editingDeckTitle, setEditingDeckTitle] = useState(false);
    const [titleInput, setTitleInput] = useState('');
    const [editingCardId, setEditingCardId] = useState<string | null>(null);
    const [editFront, setEditFront] = useState('');
    const [editBack, setEditBack] = useState('');
    const [editImageUrl, setEditImageUrl] = useState<string | null>(null);

    // Audio Edit States
    const [editFrontAudio, setEditFrontAudio] = useState<string | null>(null);
    const [editBackAudio, setEditBackAudio] = useState<string | null>(null);
    const [isGeneratingAudio, setIsGeneratingAudio] = useState<'front' | 'back' | null>(null);

    const [newImageFile, setNewImageFile] = useState<File | null>(null);
    const [isSaving, setIsSaving] = useState(false);
    const [isSavingLanguage, setIsSavingLanguage] = useState(false);

    // Local state for dropdowns to ensure immediate responsiveness
    const [localFrontLang, setLocalFrontLang] = useState('English');
    const [localBackLang, setLocalBackLang] = useState('English');

    const [dueCount, setDueCount] = useState<number>(0);
    const [userId, setUserId] = useState<string | null>(null);
    const [isAuthLoading, setIsAuthLoading] = useState(true);

    // Batch State
    const [isBatchGenerating, setIsBatchGenerating] = useState<'front' | 'back' | null>(null);
    const [isTranslating, setIsTranslating] = useState<boolean>(false);
    const [translationProgress, setTranslationProgress] = useState<{ current: number; total: number } | null>(null);

    // Sparks State
    const [userSparks, setUserSparks] = useState<number | null>(null);
    const [showSparksWarning, setShowSparksWarning] = useState(false);

    useEffect(() => {
        supabase.auth.getUser().then(({ data }) => {
            setUserId(data.user?.id || null);
            setIsAuthLoading(false);

            // Fetch user's Sparks
            if (data.user) {
                supabase
                    .from('profiles')
                    .select('ai_credits')
                    .eq('id', data.user.id)
                    .single()
                    .then(({ data: profile }) => {
                        if (profile) {
                            const sparks = (profile as any).ai_credits || 0;
                            setUserSparks(sparks);
                            // Show warning if low
                            if (sparks < 50 && sparks > 0) {
                                setShowSparksWarning(true);
                            }
                        }
                    });
            }
        });
    }, []);

    const fetchCardsOnly = useCallback(async () => {
        if (!id) return;
        const cardsRes = await (supabase
            .from('cards') as any)
            .select('*')
            .eq('deck_id', id)
            .order('created_at', { ascending: false });

        if (cardsRes.data) {
            setCards(cardsRes.data);
        }
    }, [id]);

    const fetchDeckData = useCallback(async () => {
        if (!id || isAuthLoading) return;

        // Fetch Deck Info
        console.log("fetchDeckData: Fetching for ID:", id);
        const deckRes = await (supabase.from('decks') as any).select('*').eq('id', id).single();
        if (deckRes.error) {
            console.error('Error fetching deck:', deckRes.error);
            navigate('/dashboard'); // Fallback
            return;
        }
        console.log("fetchDeckData: Got deck data:", deckRes.data);
        console.log("fetchDeckData: Settings from DB:", deckRes.data.settings);

        console.log("fetchDeckData: Got deck data:", deckRes.data);
        console.log("fetchDeckData: Settings from DB:", deckRes.data.settings);
        if (userId && deckRes.data.owner_id !== userId) {
            console.warn("fetchDeckData: USER IS NOT OWNER", { owner: deckRes.data.owner_id, user: userId });
        }

        setDeck(deckRes.data);
        // Initialize local state from DB
        setLocalFrontLang((deckRes.data.settings as any)?.frontLang || 'English');
        setLocalBackLang((deckRes.data.settings as any)?.backLang || 'English');

        setTitleInput(deckRes.data.title);

        // Fetch Cards
        await fetchCardsOnly();

        if (userId) {
            try {
                const due = await fetchDueCards(userId, id);
                setDueCount(due.length);
            } catch (e) {
                console.error("Error fetching due cards:", e);
            }
        }

        setLoading(false);
    }, [id, navigate, userId, isAuthLoading, fetchCardsOnly]);

    useEffect(() => {
        fetchDeckData();
    }, [fetchDeckData]);

    const handleUpdateDeckTitle = async () => {
        if (!titleInput.trim() || !id) return;

        const { error } = await (supabase
            .from('decks') as any)
            .update({ title: titleInput })
            .eq('id', id);

        if (!error) {
            setDeck(prev => prev ? { ...prev, title: titleInput } : null);
            setEditingDeckTitle(false);
        }
    };

    const runBatchTranslation = async (side: 'front' | 'back', newSettings: any) => {
        setIsTranslating(true);
        setTranslationProgress({ current: 0, total: cards.length });
        let successCount = 0;

        // No forced save here anymore - we assume settings are already saved by the robust handleLanguageChange
        // But for safety, we log what we are working with
        console.log("runBatchTranslation: Starting with settings:", newSettings);

        for (let i = 0; i < cards.length; i++) {
            const card = cards[i];
            setTranslationProgress({ current: i + 1, total: cards.length });

            try {
                const currentFront = (card.content_front as any)?.text || '';
                const currentBack = (card.content_back as any)?.text || '';

                const result = await AIService.validateCard(
                    currentFront,
                    currentBack,
                    newSettings.frontLang || 'English',
                    newSettings.backLang || 'English',
                    'en'
                );

                if (result.correctedFront || result.correctedBack) {
                    // Update content
                    // CRITICAL: Strict audio clearing policy.
                    // If text changed, audio MUST be nuked for that side.

                    const newFront = {
                        ...(card.content_front as any),
                        text: result.correctedFront || currentFront,
                        audioUrl: (side === 'front' && result.correctedFront) ? null : (card.content_front as any).audioUrl
                    };
                    const newBack = {
                        ...(card.content_back as any),
                        text: result.correctedBack || currentBack,
                        audioUrl: (side === 'back' && result.correctedBack) ? null : (card.content_back as any).audioUrl
                    };

                    await (supabase.from('cards') as any).update({
                        content_front: newFront,
                        content_back: newBack
                    }).eq('id', card.id);
                    successCount++;
                }
            } catch (e) {
                console.error("Translation failed for card", card.id, e);
            }
        }
        setIsTranslating(false);
        setTranslationProgress(null);
        alert(t(`Translation complete! Updated ${successCount} cards. Audio cleared for updated cards.`));

        // Refresh cards to show new text
        await fetchCardsOnly();
    };

    const handleLanguageChange = async (side: 'front' | 'back', newLang: string) => {
        console.log("Language Change Input:", side, newLang);

        if (!deck || !id) return;

        // 1. Immediate Local Update (The "Standard Input" behavior)
        if (side === 'front') setLocalFrontLang(newLang);
        else setLocalBackLang(newLang);

        setIsSavingLanguage(true);

        const oldSettings = (deck.settings as any) || {};
        const newSettings = { ...oldSettings, [side === 'front' ? 'frontLang' : 'backLang']: newLang };

        // 2. Async Persist
        try {
            const { data: updatedRows, error } = await (supabase.from('decks') as any)
                .update({ settings: newSettings })
                .eq('id', id)
                .select();

            console.log("handleLanguageChange: DB response", { error, updatedRows });

            if (error) {
                console.error("Save failed with error:", error);
                alert("Failed to save language choice. Reverting.");
                // Revert local state
                setLocalFrontLang(oldSettings.frontLang || 'English');
                setLocalBackLang(oldSettings.backLang || 'English');
            } else if (!updatedRows || updatedRows.length === 0) {
                console.warn("No rows updated - possible RLS issue");
                alert("Failed to save language choice (no permission?). Reverting.");
                // Revert local state
                setLocalFrontLang(oldSettings.frontLang || 'English');
                setLocalBackLang(oldSettings.backLang || 'English');
            } else {
                console.log("Save success:", updatedRows[0]);
                // Update full deck state to match DB
                setDeck(updatedRows[0]);

                // Prompt for translation only on success
                if (cards.length > 0) {
                    setConfirmState({
                        isOpen: true,
                        title: t('Translate Cards?'),
                        message: t(`Language changed to ${newLang}. Do you want AI to translate/regenerate all cards to match?`),
                        type: 'info',
                        confirmText: t('Yes, Translate'),
                        onConfirm: () => runBatchTranslation(side, newSettings)
                    });
                }
            }
        } catch (err) {
            console.error("Unexpected error saving language:", err);
            // Revert
            setLocalFrontLang(oldSettings.frontLang || 'English');
            setLocalBackLang(oldSettings.backLang || 'English');
        } finally {
            setIsSavingLanguage(false);
        }
    };

    const runBatchAudio = async (type: 'front' | 'back', cardsToProcess: Card[]) => {
        setIsBatchGenerating(type);

        let successCount = 0;
        let failCount = 0;

        for (const card of cardsToProcess) {
            try {
                const text = type === 'front' ? (card.content_front as any)?.text : (card.content_back as any)?.text;
                if (!text) continue;

                const plainText = text.replace(/<[^>]*>/g, '');
                if (!plainText.trim()) continue;

                const audioBlob = await AIService.generateAudio(plainText);
                if (!audioBlob) throw new Error("No audio blob");

                if (!id) throw new Error("No ID");

                const filePath = await uploadMedia(audioBlob, id, card.id);
                const { resolveCoverUrl } = await import('../lib/image');
                const publicUrl = resolveCoverUrl(filePath);

                const oldContent = type === 'front' ? card.content_front : card.content_back;
                const newContent = { ...(oldContent as any), audioUrl: publicUrl };

                const updatePayload = type === 'front'
                    ? { content_front: newContent }
                    : { content_back: newContent };

                await (supabase.from('cards') as any).update(updatePayload).eq('id', card.id);
                successCount++;

            } catch (e) {
                console.error(`Failed to gen audio for card ${card.id}`, e);
                failCount++;
            }
        }

        setIsBatchGenerating(null);
        alert(t(`Batch complete! Success: ${successCount}, Failed: ${failCount}`));
        fetchDeckData();
    };


    const handleBatchGenerateAudio = async (type: 'front' | 'back') => {
        if (!deck || !id || !userId || isTranslating) return;

        const cardsToProcess = cards.filter(c => {
            const content = type === 'front' ? c.content_front : c.content_back;
            // Only generate if missing
            return !(content as any)?.audioUrl;
        });

        if (cardsToProcess.length === 0) {
            alert(t('All cards already have audio for this side!'));
            return;
        }

        const cost = cardsToProcess.length * 5;
        setConfirmState({
            isOpen: true,
            title: t('Generate Audio?'),
            message: t(`Generate audio for ${cardsToProcess.length} cards? This will cost ~${cost} credits.`),
            type: 'info',
            confirmText: t('Generate'),
            onConfirm: () => runBatchAudio(type, cardsToProcess)
        });
    };

    const handleSingleGenerateAudio = async (type: 'front' | 'back') => {
        const text = type === 'front' ? editFront : editBack;
        const plainText = text.replace(/<[^>]*>/g, '');
        if (!plainText.trim()) return;

        setIsGeneratingAudio(type);
        try {
            // 1. Generate
            const audioBlob = await AIService.generateAudio(plainText);
            if (!audioBlob) throw new Error("Failed");

            // 2. Upload
            // Use "temp" or real ID if we have it? We have editingCardId!
            if (!editingCardId || !id) throw new Error("Missing ID");

            const path = await uploadMedia(audioBlob, id, editingCardId);

            const { resolveCoverUrl } = await import('../lib/image');
            const publicUrl = resolveCoverUrl(path);

            if (type === 'front') setEditFrontAudio(publicUrl || null);
            else setEditBackAudio(publicUrl || null);

        } catch (e: any) {
            alert("Audio Gen Error: " + e.message);
        } finally {
            setIsGeneratingAudio(null);
        }
    };

    const handleExpandDeck = async (difficulty: 'easier' | 'similar' | 'harder') => {
        if (!deck || !id || !userId) return;
        setIsTranslating(true); // Re-use spinner state to block UI

        try {
            // 1. Gather Context (Existing cards)
            // Limit to last 50 cards to save tokens but give good context
            const contextCards = cards.slice(0, 50).map(c =>
                `${(c.content_front as any)?.text} = ${(c.content_back as any)?.text}`
            ).join('\n');

            // 2. Call AI
            const { cards: newCards } = await AIService.expandDeck({
                topic: deck.title,
                difficulty,
                currentCardsContext: contextCards,
                frontLang: (deck.settings as any)?.frontLang,
                backLang: (deck.settings as any)?.backLang
            });

            if (!newCards || newCards.length === 0) {
                throw new Error("AI returned no cards.");
            }

            // 3. Insert into DB
            const cardsToInsert = newCards.map(nc => ({
                deck_id: id,
                content_front: { text: nc.front, type: 'text' },
                content_back: { text: nc.back, type: 'text' },
                type: 'text'
            }));

            const { error } = await (supabase.from('cards') as any).insert(cardsToInsert);
            if (error) throw error;

            alert(t(`Success! Added ${newCards.length} ${difficulty} cards.`));
            fetchDeckData();

        } catch (e: any) {
            console.error("Expand Deck Error:", e);
            alert(`Failed to expand deck: ${e.message}`);
        } finally {
            setIsTranslating(false);
        }
    };

    const startEditingCard = (card: Card) => {
        setEditingCardId(card.id);
        const front = (card.content_front as any)?.text || '';
        const back = (card.content_back as any)?.text || '';
        const imageUrl = (card.content_front as any)?.imageUrl || null;
        const frontAudio = (card.content_front as any)?.audioUrl || null;
        const backAudio = (card.content_back as any)?.audioUrl || null;

        setEditFront(front);
        setEditBack(back);
        setEditImageUrl(imageUrl);
        setEditFrontAudio(frontAudio);
        setEditBackAudio(backAudio);
        setNewImageFile(null);
    };

    const saveCard = async () => {
        if (!editingCardId) return;
        setIsSaving(true);

        try {
            let finalImageUrl = editImageUrl;

            if (newImageFile && id) {
                const path = await uploadMedia(newImageFile, id, editingCardId);
                finalImageUrl = resolveCoverUrl(path) || null;
            }

            const { error } = await (supabase
                .from('cards') as any)
                .update({
                    content_front: {
                        text: editFront,
                        imageUrl: finalImageUrl,
                        audioUrl: editFrontAudio
                    },
                    content_back: {
                        text: editBack,
                        audioUrl: editBackAudio
                    },
                    type: finalImageUrl ? 'image_mix' : 'text'
                } as any)
                .eq('id', editingCardId);

            if (!error) {
                fetchDeckData();
                setEditingCardId(null);
                setNewImageFile(null);
                setEditImageUrl(null);
            }
        } catch (err) {
            console.error("Error updating card:", err);
            alert("Failed to update card");
        } finally {
            setIsSaving(false);
        }
    };

    const confirmDeleteCard = async (cardToDelete: string) => {
        await (supabase.from('cards') as any).delete().eq('id', cardToDelete);
        setCards(prev => prev.filter(c => c.id !== cardToDelete));
    };

    const handleDeleteClick = (cardId: string) => {
        setConfirmState({
            isOpen: true,
            title: t('Delete Card'),
            message: t('Are you sure you want to delete this card? This action cannot be undone.'),
            type: 'danger',
            confirmText: t('Delete'),
            onConfirm: () => confirmDeleteCard(cardId)
        });
    };

    if (loading) {
        return <div className="min-h-screen bg-slate-900 flex items-center justify-center text-white">{t('Loading...')}</div>;
    }

    if (!deck) return null;

    return (
        <div className="container mx-auto px-4 py-8 relative">
            {/* Header */}
            <header className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4 mb-6 md:mb-8">
                <div className="w-full md:w-auto">
                    {editingDeckTitle ? (
                        <div className="flex items-center gap-2">
                            <input
                                className="bg-transparent text-2xl md:text-3xl font-bold text-white border-b border-purple-500 focus:outline-none w-full"
                                value={titleInput}
                                onChange={(e) => setTitleInput(e.target.value)}
                                autoFocus
                                onBlur={handleUpdateDeckTitle}
                                onKeyDown={(e) => e.key === 'Enter' && handleUpdateDeckTitle()}
                            />
                        </div>
                    ) : (
                        <h1
                            className="text-2xl md:text-3xl font-bold text-white mb-1 cursor-pointer hover:text-purple-300 transition-colors flex items-center gap-2 group break-words"
                            onClick={() => setEditingDeckTitle(true)}
                            title={t('Click to edit title')}
                        >
                            <span className="break-all">{deck.title}</span>
                            <span className="opacity-0 group-hover:opacity-50 text-sm font-normal">✎</span>
                        </h1>
                    )}
                    <p className="text-purple-300">{cards.length} {t('CARDS')}</p>
                </div>

                <div className="flex gap-2 w-full md:w-auto overflow-x-auto pb-1 md:pb-0 hide-scrollbar">
                    {dueCount > 0 ? (
                        <button
                            onClick={() => navigate(`/study/${id}`)}
                            className="flex-1 md:flex-none justify-center bg-gradient-to-r from-green-500 to-emerald-600 hover:from-green-600 hover:to-emerald-700 text-white px-4 md:px-6 py-2 rounded-lg font-bold transition-all shadow-lg flex items-center hover:scale-105 active:scale-95 whitespace-nowrap"
                        >
                            <Play size={20} className="mr-2 fill-current" />
                            {t('Study')} ({dueCount})
                        </button>
                    ) : (
                        <button
                            onClick={() => navigate(`/study/${id}?mode=cram`)}
                            className="flex-1 md:flex-none justify-center bg-gradient-to-r from-orange-500 to-red-600 hover:from-orange-600 hover:to-red-700 text-white px-4 md:px-6 py-2 rounded-lg font-bold transition-all shadow-lg flex items-center hover:scale-105 active:scale-95 whitespace-nowrap"
                            disabled={cards.length === 0}
                        >
                            <Repeat size={20} className="mr-2" />
                            {t('Review All')}
                        </button>
                    )}
                    <button
                        onClick={() => setIsModalOpen(true)}
                        className="bg-white/10 hover:bg-white/20 text-white px-4 py-2 rounded-lg font-medium transition-all shadow-lg flex items-center border border-white/10 whitespace-nowrap"
                    >
                        <Plus size={20} className="mr-2 md:mr-0" />
                        <span className="md:hidden lg:inline">{t('Add Card')}</span>
                    </button>
                </div>
            </header>

            {/* Sparks Warning Banners */}
            {userSparks !== null && userSparks === 0 && (
                <div className="bg-red-500/20 border-2 border-red-500 rounded-xl p-4 mb-6 animate-pulse">
                    <div className="flex items-start gap-3">
                        <span className="text-2xl">⚫</span>
                        <div className="flex-1">
                            <h4 className="text-white font-bold text-lg mb-1">Keine Sparks mehr! ✨</h4>
                            <p className="text-gray-300 text-sm mb-3">
                                Du hast alle Sparks verbraucht. AI-Features sind deaktiviert.
                            </p>
                            <div className="flex flex-wrap gap-2">
                                <button
                                    onClick={() => navigate('/settings')}
                                    className="bg-gradient-to-r from-yellow-500 to-orange-500 hover:from-yellow-400 hover:to-orange-400 text-white font-bold px-4 py-2 rounded-lg transition-all shadow-lg hover:shadow-xl"
                                >
                                    🚀 Sparks kaufen
                                </button>
                                <span className="text-gray-400 text-xs py-2">
                                    oder warte bis zum 1. des Monats
                                </span>
                            </div>
                        </div>
                    </div>
                </div>
            )}
            {userSparks !== null && userSparks > 0 && userSparks < 10 && (
                <div className="bg-red-500/10 border border-red-500/50 rounded-xl p-4 mb-6">
                    <div className="flex items-start gap-3">
                        <span className="text-xl">🔴</span>
                        <div className="flex-1">
                            <h4 className="text-white font-bold mb-1">Kritisch wenig Sparks!</h4>
                            <p className="text-gray-300 text-sm">
                                Nur noch <strong className="text-red-400">{userSparks} Sparks</strong> übrig.
                            </p>
                        </div>
                        <button
                            onClick={() => setShowSparksWarning(false)}
                            className="text-gray-400 hover:text-white transition-colors"
                        >
                            ✕
                        </button>
                    </div>
                </div>
            )}
            {userSparks !== null && userSparks >= 10 && userSparks < 50 && showSparksWarning && (
                <div className="bg-yellow-500/10 border border-yellow-500/50 rounded-xl p-4 mb-6">
                    <div className="flex items-start gap-3">
                        <span className="text-xl">🟡</span>
                        <div className="flex-1">
                            <h4 className="text-white font-bold mb-1">Sparks werden knapp</h4>
                            <p className="text-gray-300 text-sm">
                                Noch <strong className="text-yellow-400">{userSparks} Sparks</strong> verfügbar.
                            </p>
                        </div>
                        <button
                            onClick={() => setShowSparksWarning(false)}
                            className="text-gray-400 hover:text-white transition-colors"
                        >
                            ✕
                        </button>
                    </div>
                </div>
            )}

            {/* Deck Languages & Actions */}
            <div className="bg-white/5 border border-white/10 rounded-xl p-3 md:p-4 mb-8 flex flex-col md:flex-row items-start md:items-center justify-between gap-4">
                <div className="flex flex-col sm:flex-row items-start sm:items-center gap-3 sm:gap-6 text-sm w-full md:w-auto">
                    <div className="flex items-center gap-2 w-full sm:w-auto justify-between sm:justify-start">
                        <span className="text-gray-400">{t('Question')}:</span>
                        <div className="relative group flex-1 sm:flex-none">
                            <select
                                className="w-full sm:w-auto appearance-none bg-black/30 pl-3 pr-8 py-1.5 rounded-lg border border-white/5 text-white font-medium focus:outline-none focus:ring-1 focus:ring-purple-500 cursor-pointer hover:bg-black/50 transition-colors disabled:opacity-50"
                                value={localFrontLang}
                                onChange={(e) => handleLanguageChange('front', e.target.value)}
                                disabled={isTranslating}
                            >
                                {Object.values(LANG_MAP).map(lang => (
                                    <option key={lang} value={lang}>{lang === 'German' ? '🇩🇪 German' : lang === 'English' ? '🇬🇧 English' : lang === 'Polish' ? '🇵🇱 Polish' : lang === 'Spanish' ? '🇪🇸 Spanish' : lang === 'French' ? '🇫🇷 French' : lang}</option>
                                ))}
                            </select>
                            {isSavingLanguage ? (
                                <Loader2 size={12} className="absolute right-2 top-2 animate-spin text-purple-400" />
                            ) : (
                                <span className="absolute right-2 top-1.5 pointer-events-none text-gray-500 text-xs">▼</span>
                            )}
                        </div>
                    </div>

                    <div className="hidden sm:block text-gray-600">→</div>

                    <div className="flex items-center gap-2 w-full sm:w-auto justify-between sm:justify-start">
                        <span className="text-gray-400">{t('Answer')}:</span>
                        <div className="relative group flex-1 sm:flex-none">
                            <select
                                className="w-full sm:w-auto appearance-none bg-black/30 pl-3 pr-8 py-1.5 rounded-lg border border-white/5 text-white font-medium focus:outline-none focus:ring-1 focus:ring-purple-500 cursor-pointer hover:bg-black/50 transition-colors disabled:opacity-50"
                                value={localBackLang}
                                onChange={(e) => handleLanguageChange('back', e.target.value)}
                                disabled={isTranslating}
                            >
                                {Object.values(LANG_MAP).map(lang => (
                                    <option key={lang} value={lang}>{lang === 'German' ? '🇩🇪 German' : lang === 'English' ? '🇬🇧 English' : lang === 'Polish' ? '🇵🇱 Polish' : lang === 'Spanish' ? '🇪🇸 Spanish' : lang === 'French' ? '🇫🇷 French' : lang}</option>
                                ))}
                            </select>
                            {isSavingLanguage ? (
                                <Loader2 size={12} className="absolute right-2 top-2 animate-spin text-purple-400" />
                            ) : (
                                <span className="absolute right-2 top-1.5 pointer-events-none text-gray-500 text-xs">▼</span>
                            )}
                        </div>
                    </div>

                    {isTranslating && (
                        <div className="w-full sm:w-auto flex items-center justify-center sm:justify-start gap-3 text-purple-400 bg-purple-500/10 px-3 py-1.5 rounded-lg border border-purple-500/20">
                            <Loader2 size={16} className="animate-spin" />
                            <span className="text-sm font-medium">
                                {t('Translating...')} {translationProgress ? `(${translationProgress.current}/${translationProgress.total})` : ''}
                            </span>
                        </div>
                    )}
                </div>

                <div className="flex gap-2 w-full md:w-auto">
                    <button
                        onClick={() => handleBatchGenerateAudio('front')}
                        disabled={userSparks === 0 || isBatchGenerating === 'front' || isBatchGenerating === 'back' || isTranslating}
                        className="flex-1 md:flex-none justify-center text-xs bg-purple-500/10 hover:bg-purple-500/20 text-purple-300 border border-purple-500/30 px-3 py-2 rounded-lg transition-all flex items-center gap-2 disabled:opacity-30 disabled:cursor-not-allowed"
                        title={userSparks === 0 ? "❌ Keine Sparks! Kaufe Sparks oder warte bis zum nächsten Monat" : "Generate audio for all questions without audio (Cost: 5 Sparks/card)"}
                    >
                        {isBatchGenerating === 'front' ? <Loader2 size={14} className="animate-spin" /> : <Sparkles size={14} />}
                        {t('Audio Q')}
                    </button>
                    <button
                        onClick={() => handleBatchGenerateAudio('back')}
                        disabled={userSparks === 0 || isBatchGenerating === 'back' || isBatchGenerating === 'front' || isTranslating}
                        className="flex-1 md:flex-none justify-center text-xs bg-pink-500/10 hover:bg-pink-500/20 text-pink-300 border border-pink-500/30 px-3 py-2 rounded-lg transition-all flex items-center gap-2 disabled:opacity-30 disabled:cursor-not-allowed"
                        title={userSparks === 0 ? "❌ Keine Sparks! Kaufe Sparks oder warte bis zum nächsten Monat" : "Generate audio for all answers without audio (Cost: 5 Sparks/card)"}
                    >
                        {isBatchGenerating === 'back' ? <Loader2 size={14} className="animate-spin" /> : <Sparkles size={14} />}
                        {t('Audio A')}
                    </button>
                </div>
            </div>

            {/* Expand Deck Section */}
            <div className="bg-white/5 border border-white/10 rounded-xl p-4 mb-8">
                <h3 className="text-white font-bold mb-3 flex items-center gap-2">
                    <Sparkles size={16} className="text-yellow-400" />
                    {t('Expand with AI')} (10 Cards = 10 Sparks)
                </h3>
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                    <button
                        onClick={() => handleExpandDeck('easier')}
                        disabled={userSparks === 0 || isTranslating}
                        className="bg-green-500/10 hover:bg-green-500/20 text-green-300 border border-green-500/30 px-4 py-3 rounded-lg transition-all flex items-center justify-center gap-2 disabled:opacity-30 disabled:cursor-not-allowed"
                        title={userSparks === 0 ? "❌ Keine Sparks! Upgrade benötigt" : "Add 10 easier cards (10 Sparks)"}
                    >
                        {isTranslating ? <Loader2 size={16} className="animate-spin" /> : <span>🌱</span>}
                        {t('Add 10 Easier')}
                    </button>
                    <button
                        onClick={() => handleExpandDeck('similar')}
                        disabled={userSparks === 0 || isTranslating}
                        className="bg-blue-500/10 hover:bg-blue-500/20 text-blue-300 border border-blue-500/30 px-4 py-3 rounded-lg transition-all flex items-center justify-center gap-2 disabled:opacity-30 disabled:cursor-not-allowed"
                        title={userSparks === 0 ? "❌ Keine Sparks! Upgrade benötigt" : "Add 10 similar cards (10 Sparks)"}
                    >
                        {isTranslating ? <Loader2 size={16} className="animate-spin" /> : <span>⚖️</span>}
                        {t('Add 10 Similar')}
                    </button>
                    <button
                        onClick={() => handleExpandDeck('harder')}
                        disabled={userSparks === 0 || isTranslating}
                        className="bg-red-500/10 hover:bg-red-500/20 text-red-300 border border-red-500/30 px-4 py-3 rounded-lg transition-all flex items-center justify-center gap-2 disabled:opacity-30 disabled:cursor-not-allowed"
                        title={userSparks === 0 ? "❌ Keine Sparks! Upgrade benötigt" : "Add 10 harder cards (10 Sparks)"}
                    >
                        {isTranslating ? <Loader2 size={16} className="animate-spin" /> : <span>🔥</span>}
                        {t('Add 10 Harder')}
                    </button>
                </div>
            </div>

            {/* Cards List */}
            {
                cards.length === 0 ? (
                    <div className="bg-white/5 backdrop-blur-sm rounded-xl p-12 text-center border border-white/10">
                        <div className="text-5xl mb-4">📇</div>
                        <h3 className="text-xl font-semibold text-white mb-2">{t('This deck is empty')}</h3>
                        <p className="text-gray-400 mb-6">{t('Add your first cards!')}</p>
                        <button
                            onClick={() => setIsModalOpen(true)}
                            className="text-purple-400 hover:text-purple-300 font-medium hover:underline"
                        >
                            {t('Create Card Now')}
                        </button>
                    </div>
                ) : (
                    <div className="grid gap-4">
                        {cards.map((card) => (
                            <div key={card.id} className="bg-white/5 p-4 rounded-lg border border-white/10 flex justify-between items-center hover:bg-white/10 transition-colors group">
                                {editingCardId === card.id ? (
                                    <div className="flex-1 space-y-2">
                                        <div className="relative mb-2">
                                            <input
                                                className="w-full bg-black/30 border border-purple-500/50 rounded px-2 py-1 text-white pr-24"
                                                value={editFront}
                                                onChange={e => setEditFront(e.target.value)}
                                                placeholder={t('Question')}
                                            />
                                            <div className="absolute right-1 top-0.5 flex items-center gap-1">
                                                <label className="cursor-pointer text-gray-400 hover:text-purple-400 p-1">
                                                    <input
                                                        type="file"
                                                        className="hidden"
                                                        accept="image/*"
                                                        onChange={(e) => {
                                                            const file = e.target.files?.[0];
                                                            if (file) {
                                                                setNewImageFile(file);
                                                                setEditImageUrl(URL.createObjectURL(file));
                                                            }
                                                        }}
                                                    />
                                                    <ImageIcon size={16} />
                                                </label>
                                                {editFrontAudio && <AudioButton url={editFrontAudio} size="sm" color="emerald" />}
                                                <button
                                                    onClick={() => handleSingleGenerateAudio('front')}
                                                    disabled={isGeneratingAudio === 'front' || !editFront}
                                                    className={`p-1 rounded hover:bg-white/10 ${editFrontAudio ? 'text-green-400' : 'text-purple-400'}`}
                                                    title="Generate Audio"
                                                >
                                                    {isGeneratingAudio === 'front' ? <Loader2 size={16} className="animate-spin" /> : <Sparkles size={16} />}
                                                </button>
                                            </div>
                                        </div>

                                        {/* Image Preview Area */}
                                        {editImageUrl && (
                                            <div className="relative w-full h-32 bg-black/40 rounded-lg overflow-hidden border border-white/10 group/preview mb-2">
                                                <img
                                                    src={editImageUrl}
                                                    alt="Preview"
                                                    className="w-full h-full object-contain"
                                                />
                                                <button
                                                    onClick={() => {
                                                        setEditImageUrl(null);
                                                        setNewImageFile(null);
                                                    }}
                                                    className="absolute top-2 right-2 bg-black/60 p-1.5 rounded-full text-white opacity-0 group-hover/preview:opacity-100 transition-opacity hover:bg-red-500/80"
                                                >
                                                    <X size={14} />
                                                </button>
                                            </div>
                                        )}

                                        <div className="relative">
                                            <input
                                                className="w-full bg-black/30 border border-purple-500/50 rounded px-2 py-1 text-white pr-16"
                                                value={editBack}
                                                onChange={e => setEditBack(e.target.value)}
                                                placeholder={t('Answer')}
                                            />
                                            <div className="absolute right-1 top-0.5 flex items-center gap-1">
                                                {editBackAudio && <AudioButton url={editBackAudio} size="sm" color="emerald" />}
                                                <button
                                                    onClick={() => handleSingleGenerateAudio('back')}
                                                    disabled={isGeneratingAudio === 'back' || !editBack}
                                                    className={`p-1 rounded hover:bg-white/10 ${editBackAudio ? 'text-green-400' : 'text-purple-400'}`}
                                                    title="Generate Audio"
                                                >
                                                    {isGeneratingAudio === 'back' ? <Loader2 size={16} className="animate-spin" /> : <Sparkles size={16} />}
                                                </button>
                                            </div>
                                        </div>

                                        <div className="flex gap-2 justify-end mt-2">
                                            <button onClick={() => setEditingCardId(null)} className="text-xs text-gray-400 hover:text-white">{t('Cancel')}</button>
                                            <button
                                                onClick={saveCard}
                                                disabled={isSaving}
                                                className="text-xs bg-purple-600 px-3 py-1 rounded hover:bg-purple-500 disabled:opacity-50 flex items-center gap-1"
                                            >
                                                {isSaving ? <Loader2 size={12} className="animate-spin" /> : <Save size={12} />}
                                                {t('Save')}
                                            </button>
                                        </div>
                                    </div>
                                ) : (
                                    <>
                                        <div className="flex-1 cursor-pointer" onClick={() => startEditingCard(card)}>
                                            <div className="text-white font-medium mb-1 border-b border-white/5 pb-2 flex items-center justify-between">
                                                <div className="flex items-center">
                                                    <span className="text-purple-400 text-xs uppercase tracking-wider mr-2">F:</span>
                                                    {(card.content_front as any)?.imageUrl && (
                                                        <img
                                                            src={resolveCoverUrl((card.content_front as any)?.imageUrl)}
                                                            alt="Front"
                                                            className="h-8 w-8 object-cover rounded mr-2 inline-block border border-white/20"
                                                        />
                                                    )}
                                                    <div className="prose prose-invert prose-sm inline-block">
                                                        <ReactMarkdown>
                                                            {(card.content_front as any)?.text || (card.audio_url ? '🎵 Audio Card' : t('Image Only'))}
                                                        </ReactMarkdown>
                                                    </div>
                                                </div>
                                                {(card.content_front as any)?.audioUrl && (
                                                    <div onClick={e => e.stopPropagation()}>
                                                        <AudioButton url={resolveCoverUrl((card.content_front as any)?.audioUrl)} size="sm" color="purple" />
                                                    </div>
                                                )}
                                                {card.audio_url && !((card.content_front as any)?.audioUrl) && (
                                                    <div onClick={e => e.stopPropagation()}>
                                                        <AudioButton url={resolveCoverUrl(card.audio_url)} size="sm" color="gray" />
                                                    </div>
                                                )}
                                            </div>
                                            <div className="text-gray-300 text-sm pt-1 flex items-center justify-between">
                                                <div>
                                                    <span className="text-pink-400 text-xs uppercase tracking-wider mr-2">A:</span>
                                                    <div className="prose prose-invert prose-sm inline-block">
                                                        <ReactMarkdown>
                                                            {(card.content_back as any)?.text || '...'}
                                                        </ReactMarkdown>
                                                    </div>
                                                </div>
                                                {(card.content_back as any)?.audioUrl && (
                                                    <div onClick={e => e.stopPropagation()}>
                                                        <AudioButton url={resolveCoverUrl((card.content_back as any)?.audioUrl)} size="sm" color="purple" />
                                                    </div>
                                                )}
                                            </div>
                                        </div>
                                        <button
                                            onClick={() => handleDeleteClick(card.id)}
                                            className="p-2 opacity-0 group-hover:opacity-100 text-gray-500 hover:text-red-400 transition-all ml-2"
                                        >
                                            ✕
                                        </button>
                                    </>
                                )}
                            </div>
                        ))}
                    </div>
                )
            }

            {
                isModalOpen && (
                    <CreateCardModal
                        deckId={id!}
                        deckSettings={deck.settings}
                        onClose={() => setIsModalOpen(false)}
                        onCardCreated={async () => {
                            await new Promise(resolve => setTimeout(resolve, 100));
                            fetchDeckData();
                        }}
                    />
                )
            }

            <ConfirmModal
                isOpen={confirmState.isOpen}
                onClose={() => setConfirmState(prev => ({ ...prev, isOpen: false }))}
                onConfirm={confirmState.onConfirm}
                title={confirmState.title}
                message={confirmState.message}
                confirmText={confirmState.confirmText}
                type={confirmState.type}
            />
        </div >
    );
}
