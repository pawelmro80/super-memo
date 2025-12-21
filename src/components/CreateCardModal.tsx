import { useState } from 'react';
import { supabase } from '../lib/supabase';
import { X, Save, Sparkles, Image as ImageIcon, Loader2 } from 'lucide-react';
import { AIService } from '../lib/ai';

interface CreateCardModalProps {
    deckId: string;
    deckSettings?: any;
    onClose: () => void;
    onCardCreated: () => void;
}

export default function CreateCardModal({ deckId, deckSettings, onClose, onCardCreated }: CreateCardModalProps) {
    const [front, setFront] = useState('');
    const [back, setBack] = useState('');
    const [imageFile, setImageFile] = useState<File | null>(null);
    const [loading, setLoading] = useState(false);

    // Validation State
    const [validationResult, setValidationResult] = useState<{
        isValid: boolean;
        reason?: string;
        correctedFront?: string;
        correctedBack?: string;
    } | null>(null);

    async function handleInitSave(e: React.FormEvent) {
        e.preventDefault();
        setLoading(true);

        try {
            // Check for AI Validation
            if (deckSettings?.frontLang && deckSettings?.backLang && !imageFile) {
                const result = await AIService.validateCard(front, back, deckSettings.frontLang, deckSettings.backLang);

                if (!result.isValid) {
                    setValidationResult({
                        ...result,
                        correctedFront: result.correctedFront || front,
                        correctedBack: result.correctedBack || back
                    });
                    setLoading(false); // Stop loading, wait for user input
                    return; // EXIT here, do not save yet
                }
            }

            // If valid or no validation needed, proceed immediately
            await handleFinalSave(front, back);

        } catch (error) {
            console.error('Validation error:', error);
            // On error, just save what we have
            await handleFinalSave(front, back);
        }
    }

    async function handleFinalSave(finalFront: string, finalBack: string) {
        setLoading(true);

        try {
            let imageUrl = null;

            if (imageFile) {
                const { uploadMedia } = await import('../lib/storage');
                const { resolveCoverUrl } = await import('../lib/image');
                const path = await uploadMedia(imageFile, deckId, 'draft');
                imageUrl = resolveCoverUrl(path);
            }

            const newCard = {
                deck_id: deckId,
                content_front: {
                    text: finalFront,
                    imageUrl: imageUrl
                },
                content_back: { text: finalBack },
                type: imageFile ? 'image_mix' : 'text'
            };

            const { error } = await (supabase.from('cards') as any).insert(newCard);

            if (error) throw error;

            onCardCreated();
            setFront('');
            setBack('');
            setImageFile(null);
            setValidationResult(null); // Reset validation
            onClose();

        } catch (error) {
            console.error('Error creating card:', error);
            alert('Fehler beim Erstellen der Karte.');
        } finally {
            setLoading(false);
        }
    }

    return (
        <div className="fixed inset-0 bg-black/60 backdrop-blur-sm flex items-center justify-center p-4 z-50">
            <div className="bg-[#1a1a2e] border border-white/10 rounded-2xl w-full max-w-lg shadow-2xl animate-in fade-in zoom-in duration-200 relative overflow-hidden">

                {/* Validation Overlay */}
                {validationResult && (
                    <div className="absolute inset-0 bg-slate-900/95 z-20 flex flex-col items-center justify-center p-8 text-center animate-in fade-in slide-in-from-bottom-5">
                        <div className="bg-yellow-500/20 p-4 rounded-full mb-4">
                            <Sparkles className="text-yellow-400 w-8 h-8" />
                        </div>
                        <h3 className="text-xl font-bold text-white mb-2">Sprache prüfen</h3>
                        <p className="text-gray-300 mb-6 text-sm">{validationResult.reason}</p>

                        <div className="w-full bg-black/40 rounded-xl p-4 mb-6 text-left border border-white/10">
                            <div className="mb-2">
                                <span className="text-xs uppercase bg-green-500/20 text-green-400 px-2 py-0.5 rounded mr-2">Vorschlag</span>
                            </div>
                            <div className="mb-2">
                                <span className="text-gray-500 text-xs">Frage:</span>
                                <p className="text-white">{validationResult.correctedFront}</p>
                            </div>
                            <div>
                                <span className="text-gray-500 text-xs">Antwort:</span>
                                <p className="text-white">{validationResult.correctedBack}</p>
                            </div>
                        </div>

                        <div className="flex flex-col w-full gap-3">
                            <button
                                onClick={() => handleFinalSave(validationResult.correctedFront!, validationResult.correctedBack!)}
                                className="w-full bg-green-600 hover:bg-green-500 text-white font-bold py-3 rounded-xl transition-all shadow-lg hover:scale-[1.02] active:scale-95"
                            >
                                Korrektur übernehmen
                            </button>
                            <button
                                onClick={() => handleFinalSave(front, back)}
                                className="w-full bg-white/10 hover:bg-white/20 text-white font-medium py-3 rounded-xl transition-all"
                            >
                                Mein Original behalten
                            </button>
                            <button
                                onClick={() => {
                                    setValidationResult(null);
                                    setLoading(false);
                                }}
                                className="text-gray-400 hover:text-white text-sm mt-2 hover:underline"
                            >
                                Zurück zum Bearbeiten
                            </button>
                        </div>
                    </div>
                )}

                <div className="p-6">
                    <div className="flex justify-between items-center mb-6">
                        <div className="flex items-center gap-3">
                            <div className="p-2 bg-gradient-to-br from-green-500 to-emerald-600 rounded-lg shadow-lg shadow-green-500/20">
                                <Sparkles size={20} className="text-white" />
                            </div>
                            <h2 className="text-xl font-bold text-white">Neue Karte hinzufügen</h2>
                        </div>
                        <button
                            onClick={onClose}
                            className="text-gray-400 hover:text-white transition-colors p-2 hover:bg-white/5 rounded-full"
                        >
                            <X size={20} />
                        </button>
                    </div>

                    <form onSubmit={handleInitSave} className="space-y-6">
                        {/* Front Content */}
                        <div className="space-y-2">
                            <label className="text-sm font-medium text-gray-300 ml-1">Vorderseite (Frage)</label>
                            <textarea
                                value={front}
                                onChange={(e) => setFront(e.target.value)}
                                className="w-full px-4 py-3 bg-white/5 border border-white/10 rounded-xl text-white placeholder-gray-500 focus:outline-none focus:ring-2 focus:ring-green-500/50 focus:border-green-500/50 transition-all resize-none h-24"
                                placeholder="Was bedeutet..."
                                required
                                autoFocus
                            />

                            {/* Image Upload Toggle */}
                            <div className="flex items-center gap-4 mt-2">
                                <label
                                    htmlFor="image-upload"
                                    className={`flex items-center gap-2 px-4 py-2 rounded-lg border text-sm font-medium cursor-pointer transition-all ${imageFile ? 'bg-green-500/20 border-green-500 text-green-400' : 'bg-white/5 border-white/10 text-gray-400 hover:bg-white/10'}`}
                                >
                                    <ImageIcon size={16} />
                                    {imageFile ? 'Bild ändern' : 'Bild hinzufügen'}
                                </label>
                                <input
                                    id="image-upload"
                                    type="file"
                                    accept="image/*"
                                    onChange={(e) => setImageFile(e.target.files?.[0] || null)}
                                    className="hidden"
                                />
                                {imageFile && (
                                    <span className="text-sm text-gray-400 truncate max-w-[200px]">
                                        {imageFile.name}
                                    </span>
                                )}
                            </div>
                        </div>

                        {/* Back Content */}
                        <div className="space-y-2">
                            <label className="text-sm font-medium text-gray-300 ml-1">Rückseite (Antwort)</label>
                            <textarea
                                value={back}
                                onChange={(e) => setBack(e.target.value)}
                                className="w-full px-4 py-3 bg-white/5 border border-white/10 rounded-xl text-white placeholder-gray-500 focus:outline-none focus:ring-2 focus:ring-green-500/50 focus:border-green-500/50 transition-all resize-none h-24"
                                placeholder="Die Antwort ist..."
                                required
                            />
                        </div>

                        <div className="flex gap-3 pt-2">
                            <button
                                type="button"
                                onClick={onClose}
                                className="flex-1 px-4 py-3 rounded-xl border border-white/10 text-gray-300 font-medium hover:bg-white/5 transition-all"
                            >
                                Abbrechen
                            </button>
                            <button
                                type="submit"
                                disabled={loading}
                                className="flex-1 bg-gradient-to-r from-green-500 to-emerald-600 hover:from-green-400 hover:to-emerald-500 text-white font-bold py-3 rounded-xl shadow-lg shadow-green-500/20 transition-all disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center gap-2"
                            >
                                {loading ? (
                                    <>
                                        <Loader2 size={18} className="animate-spin" />
                                        Wird gespeichert...
                                    </>
                                ) : (
                                    <>
                                        <Save size={18} />
                                        Speichern
                                    </>
                                )}
                            </button>
                        </div>
                    </form>
                </div>
            </div>
        </div>
    );
}
