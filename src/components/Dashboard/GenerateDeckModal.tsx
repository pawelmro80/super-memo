import { useState } from 'react';
import { X, Sparkles, Loader2, Upload, FileText, Image as ImageIcon } from 'lucide-react';
import { AIService } from '../../lib/ai';
import { parseFile } from '../../lib/fileParser';
import { supabase } from '../../lib/supabase';
import { useTranslation } from 'react-i18next';

import { LANG_MAP } from '../../lib/languages';

interface GenerateDeckModalProps {
    userId: string;
    onClose: () => void;
    onSuccess: () => void;
}

export default function GenerateDeckModal({ userId, onClose, onSuccess }: GenerateDeckModalProps) {
    const { t, i18n } = useTranslation();
    const [topic, setTopic] = useState('');
    const [count, setCount] = useState(5);
    const [frontLang, setFrontLang] = useState(LANG_MAP[i18n.language] || 'English');
    const [backLang, setBackLang] = useState('English');
    const [loading, setLoading] = useState(false);
    const [status, setStatus] = useState<string>('');
    const [selectedFile, setSelectedFile] = useState<File | null>(null);
    const [isParsing, setIsParsing] = useState(false);

    const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
        if (e.target.files && e.target.files[0]) {
            const file = e.target.files[0];
            setSelectedFile(file);
            // Auto-set topic if empty
            if (!topic) {
                const name = file.name.split('.')[0];
                setTopic(name.charAt(0).toUpperCase() + name.slice(1));
            }
        }
    };

    const handleGenerate = async (e: React.FormEvent) => {
        e.preventDefault();
        setLoading(true);
        setStatus('Asking AI to dream up cards...');

        try {
            let contextText = undefined;
            let contextImages = undefined;

            if (selectedFile) {
                setStatus(t('Reading file content...'));
                const content = await parseFile(selectedFile);
                contextText = content.text;
                contextImages = content.images;

                if (!contextText && (!contextImages || contextImages.length === 0)) {
                    throw new Error("Could not extract any content from the file.");
                }
            }
            setStatus(t('Asking AI to dream up cards...'));

            // 1. Generate Content
            const generatedDeck = await AIService.generateDeck({
                topic,
                cardCount: count,
                frontLanguage: frontLang,
                backLanguage: backLang,
                contextText,
                images: contextImages
            });

            if (generatedDeck.isMock) {
                setStatus('Note: Using Mock AI (No API Key found). Saving...');
                // We keep going, but user will see the "Mock" title
            } else {
                setStatus('AI Success! Saving deck to database...');
            }

            // 2. Save Deck
            const { data: deck, error: deckError } = await (supabase
                .from('decks')
                .insert({
                    owner_id: userId,
                    title: generatedDeck.title || topic,
                    description: generatedDeck.description || `Generated deck about ${topic}`,
                    is_public: false,
                    settings: {
                        prompt: topic,
                        model: 'gemini-1.5-flash',
                        frontLang,
                        backLang
                    } as any
                } as any) as any)
                .select()
                .single();

            if (deckError || !deck) throw deckError || new Error("Failed to save deck");

            if (!generatedDeck.cards || !Array.isArray(generatedDeck.cards)) {
                throw new Error("AI failed to generate cards. Please try a different topic or file.");
            }

            // 3. Save Cards
            const cardsToInsert = generatedDeck.cards.map(c => ({
                deck_id: deck.id,
                content_front: { text: c.front } as any,
                content_back: { text: c.back } as any,
                type: 'text' as const
            }));

            const { error: cardsError } = await (supabase
                .from('cards')
                .insert(cardsToInsert as any) as any);

            if (cardsError) throw cardsError;

            if (generatedDeck.isMock) {
                alert("Deck created with MOCK data.\nTo use real AI, please add a valid Gemini or OpenAI API Key in Settings.");
            }

            onSuccess();
            onClose();

        } catch (err: any) {
            console.error(err);
            setStatus('Error: ' + (err.message || 'Unknown error'));
            setLoading(false); // Only stop loading on error, success closes modal
        }
    };

    return (
        <div className="fixed inset-0 bg-black/80 flex items-center justify-center z-50 p-4">
            <div className="bg-slate-900 border border-purple-500/30 rounded-2xl w-full max-w-md overflow-hidden relative shadow-2xl shadow-purple-900/20">

                {/* Header */}
                <div className="bg-gradient-to-r from-purple-900/50 to-slate-900 p-6 border-b border-white/10 flex justify-between items-center">
                    <h2 className="text-xl font-bold text-white flex items-center gap-2">
                        <Sparkles className="text-purple-400" /> {t('AI Magic Deck')}
                    </h2>
                    <button onClick={onClose} className="text-gray-400 hover:text-white transition-colors">
                        <X size={24} />
                    </button>
                </div>

                <div className="p-6">
                    {loading ? (
                        <div className="flex flex-col items-center justify-center py-8 text-center space-y-4">
                            <Loader2 size={48} className="text-purple-500 animate-spin" />
                            <p className="text-purple-200 animate-pulse">{status}</p>
                        </div>
                    ) : (
                        <form onSubmit={handleGenerate} className="space-y-6">
                            {status.startsWith('Error') && (
                                <div className="bg-red-500/10 border border-red-500/50 text-red-200 p-4 rounded-xl text-sm mb-4">
                                    {status}
                                </div>
                            )}

                            {/* File Upload Area */}
                            <div>
                                <label className="block text-sm font-medium text-purple-200 mb-2">
                                    {t('Upload Material (Optional)')}
                                </label>
                                <div className="relative group">
                                    <input
                                        type="file"
                                        id="file-upload"
                                        onChange={handleFileChange}
                                        className="hidden"
                                        accept=".pdf,.txt,.md,.csv,.xls,.xlsx,image/*"
                                    />
                                    <label
                                        htmlFor="file-upload"
                                        className={`flex flex-col items-center justify-center w-full h-32 border-2 border-dashed rounded-xl cursor-pointer transition-all ${selectedFile
                                            ? 'border-green-500/50 bg-green-500/10'
                                            : 'border-purple-500/30 bg-black/20 hover:bg-black/40 hover:border-purple-500/50'
                                            }`}
                                    >
                                        {selectedFile ? (
                                            <div className="flex flex-col items-center text-green-400">
                                                <div className="bg-green-500/20 p-2 rounded-full mb-2">
                                                    {selectedFile.type.startsWith('image/') ? <ImageIcon size={24} /> : <FileText size={24} />}
                                                </div>
                                                <span className="font-medium text-sm truncate max-w-[200px]">{selectedFile.name}</span>
                                                <span className="text-xs opacity-70 mt-1">{t('Click to change')}</span>
                                            </div>
                                        ) : (
                                            <div className="flex flex-col items-center text-purple-300/70 group-hover:text-purple-300">
                                                <Upload size={24} className="mb-2" />
                                                <span className="text-sm font-medium">{t('Click to upload PDF, Image, or Text')}</span>
                                                <span className="text-xs opacity-50 mt-1">{t('AI will generate cards from this file')}</span>
                                            </div>
                                        )}
                                    </label>
                                    {selectedFile && (
                                        <button
                                            type="button"
                                            onClick={(e) => {
                                                e.preventDefault();
                                                setSelectedFile(null);
                                            }}
                                            className="absolute top-2 right-2 p-1 bg-black/50 hover:bg-red-500/80 rounded-full text-white/70 hover:text-white transition-colors"
                                        >
                                            <X size={14} />
                                        </button>
                                    )}
                                </div>
                            </div>

                            <div>
                                <label className="block text-sm font-medium text-purple-200 mb-2">
                                    {t('What is the topic?')}
                                </label>
                                <input
                                    autoFocus
                                    className="w-full bg-black/40 border border-purple-500/30 rounded-xl p-4 text-white placeholder-purple-400/50 focus:outline-none focus:ring-2 focus:ring-purple-500 transition-all font-medium"
                                    placeholder="e.g. Photosynthesis, Italian Basics, Quantum Physics..."
                                    value={topic}
                                    onChange={e => setTopic(e.target.value)}
                                    required
                                />
                            </div>

                            <div>
                                <label className="block text-sm font-medium text-purple-200 mb-2">
                                    {t('Number of Cards')}: {count}
                                </label>
                                <input
                                    type="range"
                                    min="3"
                                    max="50"
                                    value={count}
                                    onChange={e => setCount(Number(e.target.value))}
                                    className="w-full accent-purple-500 h-2 bg-white/10 rounded-lg appearance-none cursor-pointer"
                                />
                                <div className="flex justify-between text-xs text-gray-400 mt-1">
                                    <span>3 cards</span>
                                    <span>50 cards</span>
                                </div>
                            </div>

                            <div className="grid grid-cols-2 gap-4">
                                <div>
                                    <label className="block text-sm font-medium text-purple-200 mb-2">
                                        {t('Question Language')}
                                    </label>
                                    <select
                                        value={frontLang}
                                        onChange={e => setFrontLang(e.target.value)}
                                        className="w-full bg-black/40 border border-purple-500/30 rounded-xl p-3 text-white focus:outline-none focus:ring-2 focus:ring-purple-500 transition-all font-medium"
                                    >
                                        {Object.values(LANG_MAP).map(lang => (
                                            <option key={lang} value={lang}>{lang}</option>
                                        ))}
                                    </select>
                                </div>
                                <div>
                                    <label className="block text-sm font-medium text-purple-200 mb-2">
                                        {t('Answer Language')}
                                    </label>
                                    <select
                                        value={backLang}
                                        onChange={e => setBackLang(e.target.value)}
                                        className="w-full bg-black/40 border border-purple-500/30 rounded-xl p-3 text-white focus:outline-none focus:ring-2 focus:ring-purple-500 transition-all font-medium"
                                    >
                                        {Object.values(LANG_MAP).map(lang => (
                                            <option key={lang} value={lang}>{lang}</option>
                                        ))}
                                    </select>
                                </div>
                            </div>

                            <button
                                type="submit"
                                disabled={!topic.trim()}
                                className="w-full bg-gradient-to-r from-purple-600 to-indigo-600 hover:from-purple-500 hover:to-indigo-500 text-white font-bold py-4 rounded-xl shadow-lg shadow-purple-900/40 transition-all transform hover:scale-[1.02] active:scale-95 disabled:opacity-50 disabled:cursor-not-allowed"
                            >
                                {t('Generate Magic Deck')}
                            </button>
                        </form>
                    )}
                </div>
            </div>
        </div>
    );
}
