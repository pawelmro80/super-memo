import { useState, useEffect } from 'react';
import { ArrowLeft, Save, ShieldCheck, Globe } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import { supabase } from '../lib/supabase';
import { useTranslation } from 'react-i18next';
import { Avatar } from '../components/Avatar';

export default function Settings() {
    const navigate = useNavigate();
    const { t, i18n } = useTranslation();
    const [language, setLanguage] = useState(i18n.language || 'en');
    const [saved, setSaved] = useState(false);
    const [userId, setUserId] = useState<string | null>(null);
    const [credits, setCredits] = useState<number | null>(null);

    useEffect(() => {
        // Load user, language, and credits
        supabase.auth.getUser().then(({ data }) => {
            if (data.user) {
                setUserId(data.user.id);
                supabase
                    .from('profiles')
                    .select('app_language, ai_credits')
                    .eq('id', data.user.id)
                    .single()
                    .then(({ data: profile, error }) => {
                        if (error) {
                            console.error("Failed to load profile:", error);
                            return;
                        }
                        if (profile) {
                            const p = profile as any;
                            console.log("Profile loaded:", p); // Debug log
                            if (p.app_language) {
                                setLanguage(p.app_language);
                                i18n.changeLanguage(p.app_language);
                            }
                            if (p.ai_credits !== undefined) {
                                console.log("Setting credits:", p.ai_credits); // Debug log
                                setCredits(p.ai_credits);
                            }
                        }
                    });
            }
        });
    }, [i18n]);

    // Refresh credits periodically or on focus could be nice, but simple fetch on mount is fine for now

    const handleSave = async (e: React.FormEvent) => {
        e.preventDefault();

        // Save Language to DB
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

                <div className="bg-[#1a1a2e] border border-white/10 rounded-2xl p-6 shadow-xl mb-8">
                    <div className="flex items-center justify-between">
                        <div className="flex items-center gap-3">
                            <div className="p-2 bg-purple-500/20 rounded-lg">
                                <ShieldCheck className="text-purple-400" size={24} />
                            </div>
                            <div>
                                <h2 className="text-xl font-bold">{t('AI Features')}</h2>
                                <p className="text-gray-400 text-sm">{t('Managed by Smacla Cloud')}</p>
                            </div>
                        </div>
                        <div className="text-right">
                            <div className="text-2xl font-bold text-emerald-400">
                                {credits !== null ? credits : '...'}
                            </div>
                            <div className="text-xs text-emerald-500/60 font-medium uppercase tracking-wider">
                                {t('Credits Remaining')}
                            </div>
                        </div>
                    </div>
                </div>

                <form onSubmit={handleSave} className="space-y-6">
                    {/* Profile Link */}
                    <div
                        onClick={() => navigate('/profile')}
                        className="bg-gradient-to-r from-purple-600/20 to-blue-600/20 p-4 rounded-xl border border-white/10 flex items-center justify-between cursor-pointer hover:bg-white/5 transition-all"
                    >
                        <div className="flex items-center gap-4">
                            <Avatar size="md" />
                            <div>
                                <h3 className="font-bold text-white">{t('Adjust Profile')}</h3>
                                <p className="text-xs text-gray-400">{t('Mission Codename')}, Avatar</p>
                            </div>
                        </div>
                        <div className="bg-white/10 p-2 rounded-full">
                            <ArrowLeft className="rotate-180" size={20} />
                        </div>
                    </div>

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
