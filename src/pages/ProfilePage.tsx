import { useState, useEffect } from 'react';
import { useTranslation } from 'react-i18next';
import { supabase } from '../lib/supabase';
import { ArrowLeft, Save, RefreshCw, Dice5 } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import { useGraphicsStore } from '../lib/graphicsStore';

export default function ProfilePage() {
    const { t } = useTranslation();
    const navigate = useNavigate();
    const [userId, setUserId] = useState<string | null>(null);
    const [username, setUsername] = useState('');
    const [seed, setSeed] = useState('Felix');
    const [bgColor, setBgColor] = useState('b6e3f4');
    const [loading, setLoading] = useState(true);
    const [saving, setSaving] = useState(false);

    // DiceBear Adventurer Style
    const avatarUrl = `https://api.dicebear.com/9.x/adventurer/svg?seed=${seed}&backgroundColor=${bgColor}`;

    useEffect(() => {
        loadProfile();
    }, []);

    async function loadProfile() {
        const { data: { user } } = await supabase.auth.getUser();
        if (!user) {
            navigate('/login');
            return;
        }
        setUserId(user.id);

        const { data, error } = await supabase
            .from('profiles')
            .select('username, avatar_url')
            .eq('id', user.id)
            .single();

        if (data) {
            setUsername(data.username || '');
            if (data.avatar_url && data.avatar_url.includes('dicebear')) {
                // Try to extract seed from URL if possible, otherwise just random
                // URL: ...?seed=XYZ&...
                try {
                    const url = new URL(data.avatar_url);
                    const s = url.searchParams.get('seed');
                    const bg = url.searchParams.get('backgroundColor');
                    if (s) setSeed(s);
                    if (bg) setBgColor(bg);
                } catch (e) {
                    // ignore parse error
                }
            }
        }
        setLoading(false);
    }

    const randomize = () => {
        setSeed(Math.random().toString(36).substring(7));
    };

    const colors = [
        'b6e3f4', // blue
        'c0aede', // purple
        'd1d4f9', // indigo
        'ffd5dc', // pink
        'ffdfbf', // orange
    ];

    async function handleSave() {
        if (!userId) return;
        setSaving(true);

        const { error } = await supabase
            .from('profiles')
            .upsert({
                id: userId,
                username,
                avatar_url: avatarUrl,
                updated_at: new Date().toISOString()
            } as any);

        setSaving(false);
        if (error) {
            console.error('Error saving profile:', error);
            alert(`Error saving profile: ${error.message} (${error.details || error.hint || ''})`);
        } else {
            // Update global avatar cache if needed, or just navigate back
            // For now, simple back
            navigate(-1);
        }
    }

    if (loading) return <div className="min-h-screen bg-slate-900 text-white flex items-center justify-center">Loading...</div>;

    return (
        <div className="min-h-screen bg-slate-900 text-white p-6 pb-24">
            {/* Header */}
            <div className="flex items-center gap-4 mb-8">
                <button onClick={() => navigate(-1)} className="p-2 rounded-full hover:bg-white/10">
                    <ArrowLeft size={24} />
                </button>
                <h1 className="text-2xl font-bold">{t('Adjust Profile')}</h1>
            </div>

            <div className="max-w-md mx-auto space-y-8">

                {/* Avatar Preview */}
                <div className="flex flex-col items-center gap-6">
                    <div className="relative group">
                        <div className="w-48 h-48 rounded-full border-4 border-white/20 overflow-hidden bg-black/20 shadow-2xl relative">
                            <img
                                src={avatarUrl}
                                alt="Avatar Preview"
                                className="w-full h-full object-cover"
                            />
                        </div>
                        <button
                            onClick={randomize}
                            className="absolute bottom-2 right-2 p-3 bg-secondary text-black rounded-full shadow-lg hover:scale-110 transition-transform"
                        >
                            <Dice5 size={24} />
                        </button>
                    </div>

                    <div className="flex gap-2">
                        {colors.map(c => (
                            <button
                                key={c}
                                onClick={() => setBgColor(c)}
                                className={`w-8 h-8 rounded-full border-2 ${bgColor === c ? 'border-white scale-110' : 'border-transparent opacity-50 hover:opacity-100'}`}
                                style={{ backgroundColor: `#${c}` }}
                            />
                        ))}
                    </div>
                </div>

                {/* Username Input */}
                <div className="space-y-2">
                    <label className="text-sm text-gray-400 uppercase font-bold tracking-wider">{t('Mission Codename')}</label>
                    <input
                        type="text"
                        value={username}
                        onChange={(e) => setUsername(e.target.value)}
                        className="w-full bg-white/5 border border-white/10 rounded-xl px-4 py-3 text-lg font-bold text-center focus:outline-none focus:border-primary transition-colors"
                        placeholder="Agent X"
                    />
                </div>

                {/* Save Button */}
                <button
                    onClick={handleSave}
                    disabled={saving}
                    className="w-full bg-primary hover:bg-primary/90 text-white font-bold py-4 rounded-xl shadow-lg shadow-primary/20 flex items-center justify-center gap-2 transition-all active:scale-95 disabled:opacity-50"
                >
                    {saving ? <RefreshCw className="animate-spin" /> : <Save />}
                    {t('Save Identity')}
                </button>

            </div>
        </div>
    );
}
