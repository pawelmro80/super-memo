import { useEffect, useState, useCallback } from 'react';
import { useTranslation } from 'react-i18next';
import { useParams, useNavigate } from 'react-router-dom';
import { supabase } from '../lib/supabase';
import type { Database } from '../lib/database.types';
import { ArrowLeft, Plus, Play, Image as ImageIcon, X, Save, Loader2, Repeat } from 'lucide-react';
import CreateCardModal from '../components/CreateCardModal';
import DeleteConfirmModal from '../components/DeleteConfirmModal';
import { resolveCoverUrl } from '../lib/image';
import { uploadMedia } from '../lib/storage';
import { fetchDueCards } from '../lib/db/study';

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

    // Delete State
    const [cardToDelete, setCardToDelete] = useState<string | null>(null);

    // Edit States
    const [editingDeckTitle, setEditingDeckTitle] = useState(false);
    const [titleInput, setTitleInput] = useState('');
    const [editingCardId, setEditingCardId] = useState<string | null>(null);
    const [editFront, setEditFront] = useState('');
    const [editBack, setEditBack] = useState('');
    const [editImageUrl, setEditImageUrl] = useState<string | null>(null);
    const [newImageFile, setNewImageFile] = useState<File | null>(null);
    const [isSaving, setIsSaving] = useState(false);
    const [dueCount, setDueCount] = useState<number>(0);
    const [userId, setUserId] = useState<string | null>(null);
    const [isAuthLoading, setIsAuthLoading] = useState(true);

    useEffect(() => {
        supabase.auth.getUser().then(({ data }) => {
            setUserId(data.user?.id || null);
            setIsAuthLoading(false);
        });
    }, []);

    const fetchDeckData = useCallback(async () => {
        if (!id || isAuthLoading) return;

        // Fetch Deck Info
        const deckRes = await (supabase.from('decks') as any).select('*').eq('id', id).single();
        if (deckRes.error) {
            console.error('Error fetching deck:', deckRes.error);
            navigate('/dashboard'); // Fallback
            return;
        }
        setDeck(deckRes.data);
        setTitleInput(deckRes.data.title);

        // Fetch Cards
        const cardsRes = await (supabase
            .from('cards') as any)
            .select('*')
            .eq('deck_id', id)
            .order('created_at', { ascending: false });

        if (cardsRes.data) {
            setCards(cardsRes.data);
        }

        if (userId) {
            try {
                const due = await fetchDueCards(userId, id);
                setDueCount(due.length);
            } catch (e) {
                console.error("Error fetching due cards:", e);
            }
        }

        setLoading(false);
    }, [id, navigate, userId, isAuthLoading]);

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

    const startEditingCard = (card: Card) => {
        setEditingCardId(card.id);
        const front = (card.content_front as any)?.text || '';
        const back = (card.content_back as any)?.text || '';
        const imageUrl = (card.content_front as any)?.imageUrl || null;

        setEditFront(front);
        setEditBack(back);
        setEditImageUrl(imageUrl);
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
                        imageUrl: finalImageUrl
                    },
                    content_back: { text: editBack },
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

    const handleDeleteClick = (cardId: string) => {
        setCardToDelete(cardId);
    };

    const confirmDeleteCard = async () => {
        if (!cardToDelete) return;

        await (supabase.from('cards') as any).delete().eq('id', cardToDelete);
        setCards(prev => prev.filter(c => c.id !== cardToDelete));
        setCardToDelete(null);
    };

    if (loading) {
        return <div className="min-h-screen bg-slate-900 flex items-center justify-center text-white">{t('Loading...')}</div>;
    }

    if (!deck) return null;

    return (
        <div className="container mx-auto px-4 py-8">
            <button
                onClick={() => navigate('/dashboard')}
                className="flex items-center text-gray-400 hover:text-white mb-6 transition-colors"
            >
                <ArrowLeft size={20} className="mr-2" />
                {t('Back to Dashboard')}
            </button>

            <header className="flex justify-between items-center mb-8">
                <div>
                    {editingDeckTitle ? (
                        <div className="flex items-center gap-2">
                            <input
                                className="bg-transparent text-3xl font-bold text-white border-b border-purple-500 focus:outline-none"
                                value={titleInput}
                                onChange={(e) => setTitleInput(e.target.value)}
                                autoFocus
                                onBlur={handleUpdateDeckTitle}
                                onKeyDown={(e) => e.key === 'Enter' && handleUpdateDeckTitle()}
                            />
                        </div>
                    ) : (
                        <h1
                            className="text-3xl font-bold text-white mb-1 cursor-pointer hover:text-purple-300 transition-colors flex items-center gap-2 group"
                            onClick={() => setEditingDeckTitle(true)}
                            title={t('Click to edit title')}
                        >
                            {deck.title}
                            <span className="opacity-0 group-hover:opacity-50 text-sm font-normal">✎</span>
                        </h1>
                    )}
                    <p className="text-purple-300">{cards.length} {t('CARDS')}</p>
                </div>
                <div className="flex gap-3">
                    {dueCount > 0 ? (
                        <button
                            onClick={() => navigate(`/study/${id}`)}
                            className="bg-gradient-to-r from-green-500 to-emerald-600 hover:from-green-600 hover:to-emerald-700 text-white px-6 py-2 rounded-lg font-bold transition-all shadow-lg flex items-center hover:scale-105 active:scale-95"
                        >
                            <Play size={20} className="mr-2 fill-current" />
                            {t('Study')} ({dueCount})
                        </button>
                    ) : (
                        <button
                            onClick={() => navigate(`/study/${id}?mode=cram`)}
                            className="bg-gradient-to-r from-orange-500 to-red-600 hover:from-orange-600 hover:to-red-700 text-white px-6 py-2 rounded-lg font-bold transition-all shadow-lg flex items-center hover:scale-105 active:scale-95"
                            disabled={cards.length === 0}
                        >
                            <Repeat size={20} className="mr-2" />
                            {t('Review All')}
                        </button>
                    )}
                    <button
                        onClick={() => setIsModalOpen(true)}
                        className="bg-white/10 hover:bg-white/20 text-white px-4 py-2 rounded-lg font-medium transition-all shadow-lg flex items-center border border-white/10"
                    >
                        <Plus size={20} className="mr-2" />
                        {t('Add Card')}
                    </button>
                </div>
            </header>

            {/* Cards List */}
            {cards.length === 0 ? (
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
                                    <div className="relative">
                                        <input
                                            className="w-full bg-black/30 border border-purple-500/50 rounded px-2 py-1 text-white pr-8"
                                            value={editFront}
                                            onChange={e => setEditFront(e.target.value)}
                                            placeholder={t('Question')}
                                        />
                                        <label className="absolute right-2 top-1.5 cursor-pointer text-gray-400 hover:text-purple-400">
                                            <input
                                                type="file"
                                                className="hidden"
                                                accept="image/*"
                                                onChange={(e) => {
                                                    const file = e.target.files?.[0];
                                                    if (file) {
                                                        setNewImageFile(file);
                                                        setEditImageUrl(URL.createObjectURL(file)); // Preview immediately
                                                    }
                                                }}
                                            />
                                            <ImageIcon size={16} />
                                        </label>
                                    </div>

                                    {/* Image Preview Area */}
                                    {editImageUrl && (
                                        <div className="relative w-full h-32 bg-black/40 rounded-lg overflow-hidden border border-white/10 group/preview">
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

                                    <input
                                        className="w-full bg-black/30 border border-purple-500/50 rounded px-2 py-1 text-white"
                                        value={editBack}
                                        onChange={e => setEditBack(e.target.value)}
                                        placeholder={t('Answer')}
                                    />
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
                                        <div className="text-white font-medium mb-1 border-b border-white/5 pb-2">
                                            <span className="text-purple-400 text-xs uppercase tracking-wider mr-2">F:</span>
                                            {(card.content_front as any)?.imageUrl && (
                                                <img
                                                    src={resolveCoverUrl((card.content_front as any)?.imageUrl)}
                                                    alt="Front"
                                                    className="h-8 w-8 object-cover rounded mr-2 inline-block border border-white/20"
                                                />
                                            )}
                                            {(card.content_front as any)?.text || t('Image/Audio')}
                                        </div>
                                        <div className="text-gray-300 text-sm pt-1">
                                            <span className="text-pink-400 text-xs uppercase tracking-wider mr-2">A:</span>
                                            {(card.content_back as any)?.imageUrl && (
                                                <img
                                                    src={resolveCoverUrl((card.content_back as any)?.imageUrl)}
                                                    alt="Back"
                                                    className="h-6 w-6 object-cover rounded mr-2 inline-block border border-white/20"
                                                />
                                            )}
                                            {(card.content_back as any)?.text || '...'}
                                        </div>
                                    </div>
                                    <button
                                        onClick={() => handleDeleteClick(card.id)}
                                        className="p-2 opacity-0 group-hover:opacity-100 text-gray-500 hover:text-red-400 transition-all"
                                    >
                                        ✕
                                    </button>
                                </>
                            )}
                        </div>
                    ))}
                </div>
            )}

            {isModalOpen && (
                <CreateCardModal
                    deckId={id!}
                    deckSettings={deck.settings}
                    onClose={() => setIsModalOpen(false)}
                    onCardCreated={async () => {
                        await new Promise(resolve => setTimeout(resolve, 100));
                        fetchDeckData();
                    }}
                />
            )}

            <DeleteConfirmModal
                isOpen={!!cardToDelete}
                onClose={() => setCardToDelete(null)}
                onConfirm={confirmDeleteCard}
                title={t('Delete Card')}
                message={t('Are you sure you want to delete this card? This action cannot be undone.')}
            />
        </div>
    );
}
