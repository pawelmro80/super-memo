import { useState, useEffect } from 'react';
import { ArrowLeft, Save, Key, ShieldCheck, Globe } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import { supabase } from '../lib/supabase';
import { useTranslation } from 'react-i18next';

export default function Settings() {
    const navigate = useNavigate();
    const { t, i18n } = useTranslation();
    const [apiKey, setApiKey] = useState('');
    const [language, setLanguage] = useState(i18n.language || 'en');
    const [saved, setSaved] = useState(false);
    const [userId, setUserId] = useState<string | null>(null);

    useEffect(() => {
        // Load existing key
        const storedKey = localStorage.getItem('gemini_api_key');
        if (storedKey) setApiKey(storedKey);

        // Load user and language
        supabase.auth.getUser().then(({ data }) => {
            if (data.user) {
                setUserId(data.user.id);
                supabase
                    .from('profiles')
                    .select('app_language')
                    .eq('id', data.user.id)
                    .single()
                    .then(({ data: profile }) => {
                        if (profile?.app_language) {
                            setLanguage(profile.app_language);
                            i18n.changeLanguage(profile.app_language);
                        }
                    });
            }
        });
    }, [i18n]);

    const handleSave = async (e: React.FormEvent) => {
        e.preventDefault();

        // 1. Save Key Locally
        localStorage.setItem('gemini_api_key', apiKey);

        // 2. Save Language to DB
        // We update the UI immediately/optimistically
        i18n.changeLanguage(language);

        if (userId) {
            const { error } = await supabase
                .from('profiles')
                .update({ app_language: language } as any)
                .eq('id', userId);

            if (error) {
                console.error('Failed to save language preference:', error);
                // Optionally revert or just show error, but keeping app in chosen language is better UX
            }
        }

        setSaved(true);
        setTimeout(() => setSaved(false), 2000);
    };

    return (
        <div className="min-h-screen bg-slate-900 text-white p-6">
            <div className="max-w-2xl mx-auto">
                <header className="flex items-center gap-4 mb-8">
                    <button
                        onClick={() => navigate('/dashboard')}
                        className="p-2 hover:bg-white/10 rounded-full transition-colors"
                    >
                        <ArrowLeft size={24} />
                    </button>
                    <h1 className="text-3xl font-bold">{t('Settings')}</h1>
                </header>

                <div className="bg-[#1a1a2e] border border-white/10 rounded-2xl p-6 shadow-xl">
                    <div className="flex items-center gap-3 mb-6">
                        <div className="p-2 bg-purple-500/20 rounded-lg">
                            <Key className="text-purple-400" size={24} />
                        </div>
                        <div>
                            <h2 className="text-xl font-bold">{t('AI Integration')}</h2>
                            <p className="text-gray-400 text-sm">{t('Use Gemini or OpenAI for Magic Deck Generator')}</p>
                        </div>
                    </div>
                </div>

                <form onSubmit={handleSave} className="space-y-6">
                    {/* Language Selection */}
                    <div className="bg-white/5 p-4 rounded-xl border border-white/5">
                        <div className="flex items-center gap-3 mb-4">
                            <Globe className="text-blue-400" size={20} />
                            <label className="block text-sm font-medium text-gray-300">
                                {t('App Language / Sprache')}
                            </label>
                        </div>
                        <select
                            value={language}
                            onChange={(e) => setLanguage(e.target.value)}
                            className="w-full px-4 py-3 bg-black/30 border border-white/10 rounded-xl text-white focus:outline-none focus:ring-2 focus:ring-blue-500 transition-all appearance-none cursor-pointer hover:bg-black/50"
                        >
                            <option value="en">English</option>
                            <option value="de">Deutsch</option>
                            <option value="fr">Français</option>
                            <option value="pl">Polski</option>
                        </select>
                    </div>

                    <div className="border-t border-white/10 pt-6">
                        <div className="flex items-center gap-3 mb-4">
                            <Key className="text-purple-400" size={20} />
                            <label className="block text-sm font-medium text-gray-300">
                                {t('API Key')}
                            </label>
                        </div>
                        <input
                            type="password"
                            value={apiKey}
                            onChange={(e) => setApiKey(e.target.value)}
                            placeholder="AIzaSy... or sk-..."
                            className="w-full px-4 py-3 bg-black/30 border border-white/10 rounded-xl text-white focus:outline-none focus:ring-2 focus:ring-purple-500 transition-all font-mono"
                        />
                        <p className="text-xs text-gray-500 mt-2">
                            {t('Key Storage Note')}
                        </p>
                    </div>

                    <button
                        type="submit"
                        className="bg-purple-600 hover:bg-purple-700 text-white px-6 py-2 rounded-lg font-bold transition-all flex items-center gap-2"
                    >
                        {saved ? (
                            <>
                                <ShieldCheck size={18} />
                                {t('Saved')}
                            </>
                        ) : (
                            <>
                                <Save size={18} />
                                {t('Save')}
                            </>
                        )}
                    </button>
                </form>
            </div>
        </div>
    );
}
