import { X } from 'lucide-react';
import { useState } from 'react';
import { supabase } from '../lib/supabase';
import type { Database } from '../lib/database.types';
import { LANG_MAP } from '../lib/languages';

interface CreateDeckModalProps {
    onClose: () => void;
    onDeckCreated: () => void;
    userId: string;
}

export default function CreateDeckModal({ onClose, onDeckCreated, userId }: CreateDeckModalProps) {
    const [title, setTitle] = useState('');
    const [frontLang, setFrontLang] = useState('English');
    const [backLang, setBackLang] = useState('German');
    const [loading, setLoading] = useState(false);



    // ... imports

    async function handleSubmit(e: React.FormEvent) {
        e.preventDefault();
        setLoading(true);

        const newDeck: Database['public']['Tables']['decks']['Insert'] = {
            title,
            owner_id: userId,
            is_public: false,
            settings: { frontLang, backLang }
        };

        const { error } = await (supabase.from('decks') as any).insert(newDeck);

        setLoading(false);

        if (error) {
            console.error('Error creating deck:', error);
            alert('Fehler beim Erstellen des Decks');
        } else {
            onDeckCreated();
            onClose();
        }
    }

    return (
        <div className="fixed inset-0 bg-black/50 backdrop-blur-sm flex items-center justify-center p-4 z-50">
            <div className="bg-slate-900 rounded-2xl border border-white/10 w-full max-w-md overflow-hidden shadow-2xl">
                <div className="flex justify-between items-center p-6 border-b border-white/10">
                    <h2 className="text-xl font-semibold text-white">Neues Deck erstellen</h2>
                    <button onClick={onClose} className="text-gray-400 hover:text-white transition-colors">
                        <X size={24} />
                    </button>
                </div>

                <form onSubmit={handleSubmit} className="p-6">
                    <div className="mb-6">
                        <label htmlFor="title" className="block text-sm font-medium text-gray-300 mb-2">
                            Titel deines Decks
                        </label>
                        <input
                            type="text"
                            id="title"
                            value={title}
                            onChange={(e) => setTitle(e.target.value)}
                            placeholder="z.B. Spanisch Verben"
                            className="w-full px-4 py-3 bg-white/5 border border-white/10 rounded-lg text-white placeholder-gray-500 focus:outline-none focus:ring-2 focus:ring-purple-500 focus:border-transparent transition-all"
                            autoFocus
                            required
                        />
                    </div>

                    <div className="grid grid-cols-2 gap-4 mb-6">
                        <div>
                            <label htmlFor="frontLang" className="block text-sm font-medium text-gray-300 mb-2">
                                Frage Sprache
                            </label>
                            <select
                                id="frontLang"
                                value={frontLang}
                                onChange={e => setFrontLang(e.target.value)}
                                className="w-full px-4 py-3 bg-white/5 border border-white/10 rounded-lg text-white focus:outline-none focus:ring-2 focus:ring-purple-500"
                            >
                                {Object.values(LANG_MAP).map(lang => (
                                    <option key={lang} value={lang}>{lang}</option>
                                ))}
                            </select>
                        </div>
                        <div>
                            <label htmlFor="backLang" className="block text-sm font-medium text-gray-300 mb-2">
                                Antwort Sprache
                            </label>
                            <select
                                id="backLang"
                                value={backLang}
                                onChange={e => setBackLang(e.target.value)}
                                className="w-full px-4 py-3 bg-white/5 border border-white/10 rounded-lg text-white focus:outline-none focus:ring-2 focus:ring-purple-500"
                            >
                                {Object.values(LANG_MAP).map(lang => (
                                    <option key={lang} value={lang}>{lang}</option>
                                ))}
                            </select>
                        </div>
                    </div>

                    <div className="flex justify-end gap-3">
                        <button
                            type="button"
                            onClick={onClose}
                            className="px-4 py-2 rounded-lg text-gray-300 hover:text-white hover:bg-white/5 transition-colors font-medium"
                        >
                            Abbrechen
                        </button>
                        <button
                            type="submit"
                            disabled={loading}
                            className="bg-gradient-to-r from-purple-500 to-pink-500 hover:from-purple-600 hover:to-pink-600 text-white px-6 py-2 rounded-lg font-medium transition-all duration-200 shadow-lg hover:shadow-xl disabled:opacity-50 disabled:cursor-not-allowed"
                        >
                            {loading ? 'Erstelle...' : 'Deck erstellen'}
                        </button>
                    </div>
                </form>
            </div>
        </div>
    );
}
