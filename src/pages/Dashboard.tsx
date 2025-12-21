import { useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { useNavigate } from 'react-router-dom';
import { supabase } from '../lib/supabase';
import type { Database } from '../lib/database.types';
import CreateDeckModal from '../components/CreateDeckModal';
import GenerateDeckModal from '../components/Dashboard/GenerateDeckModal';
import { Plus, Flame, Settings, LogOut, BookOpen, GraduationCap, User, Sparkles } from 'lucide-react';
import { Avatar } from '../components/Avatar';
import { MissionCard } from '../components/MissionCard';
import { ActionButton } from '../components/ActionButton';
import { useGraphicsStore } from '../lib/graphicsStore';
import TeacherView from '../components/Dashboard/TeacherView';
import ParentView from '../components/Dashboard/ParentView';
import DeleteConfirmModal from '../components/DeleteConfirmModal';

type Deck = Database['public']['Tables']['decks']['Row'] & { cardCount?: number };
type ViewMode = 'student' | 'teacher' | 'parent';

export default function Dashboard() {
    const { t } = useTranslation();
    const navigate = useNavigate();
    const [decks, setDecks] = useState<Deck[]>([]);
    const [isModalOpen, setIsModalOpen] = useState(false);
    const [isAiModalOpen, setIsAiModalOpen] = useState(false);
    const [userId, setUserId] = useState<string | null>(null);
    const [deletingDeckId, setDeletingDeckId] = useState<string | null>(null);
    const [viewMode, setViewMode] = useState<ViewMode>('student');
    const [availableRoles, setAvailableRoles] = useState<ViewMode[]>(['student']); // Everyone is a student by default?
    const { autoDetect } = useGraphicsStore();

    // Mock Data for Gamification (Database update needed later)
    const userStats = {
        level: 5,
        xp: 2450,
        nextLevelXp: 3000,
        streak: 7,
        xpProgress: (2450 / 3000) * 100
    };

    useEffect(() => {
        autoDetect();
        supabase.auth.getUser().then(({ data }) => {
            if (data.user) {
                setUserId(data.user.id);
                checkRoles(data.user.id);
            } else {
                navigate('/login');
            }
        });

        fetchDecks();
    }, [navigate, autoDetect]);

    async function checkRoles(uid: string) {
        const roles: ViewMode[] = ['student'];

        // Check Teacher
        const { data: orgMembers } = await supabase
            .from('organization_members')
            .select('role')
            .eq('user_id', uid)
            .in('role', ['owner', 'admin', 'teacher']);

        if (orgMembers && orgMembers.length > 0) {
            roles.push('teacher');
        }

        // Check Parent (if they have children linked)
        // Or we can just always show it if they want to access it? 
        // Better: check if they are a parent in family_members. 
        // Actually, if I am a parent, I am in family_members as parent_id.
        // But maybe I haven't added anyone yet. We should probably allow anyone to BECOME a parent.
        // For MVP, let's just ADD it if they have entries, OR always add it?
        // Let's always add 'parent' role option if we want to encourage growth, 
        // OR better: Just show it.
        // For now, let's always allow switching to Parent View (so they can add children).
        roles.push('parent');

        setAvailableRoles(roles);
    }

    async function fetchDecks() {
        const { data, error } = await supabase
            .from('decks')
            .select(`
                *,
                card_count:cards(count)
            `)
            .order('created_at', { ascending: false });

        if (error) {
            console.error('Error fetching decks:', error);
        } else {
            const decksWithCounts = (data as any[]).map(d => ({
                ...d,
                cardCount: d.card_count?.[0]?.count || 0
            }));
            setDecks(decksWithCounts);
        }
    }

    const renderRoleSwitcher = () => (
        <div className="flex bg-white/5 rounded-full p-1 mx-4">
            {availableRoles.includes('student') && (
                <button
                    onClick={() => setViewMode('student')}
                    className={`px-4 py-1 rounded-full text-sm font-bold flex items-center gap-2 transition-all ${viewMode === 'student' ? 'bg-primary text-white shadow-lg' : 'text-gray-400 hover:text-white'}`}
                >
                    <BookOpen size={16} /> {t('Learn')}
                </button>
            )}
            {availableRoles.includes('teacher') && (
                <button
                    onClick={() => setViewMode('teacher')}
                    className={`px-4 py-1 rounded-full text-sm font-bold flex items-center gap-2 transition-all ${viewMode === 'teacher' ? 'bg-secondary text-black shadow-lg' : 'text-gray-400 hover:text-white'}`}
                >
                    <GraduationCap size={16} /> {t('Teach')}
                </button>
            )}
            {availableRoles.includes('parent') && (
                <button
                    onClick={() => setViewMode('parent')}
                    className={`px-4 py-1 rounded-full text-sm font-bold flex items-center gap-2 transition-all ${viewMode === 'parent' ? 'bg-purple-500 text-white shadow-lg' : 'text-gray-400 hover:text-white'}`}
                >
                    <User size={16} /> {t('Family')}
                </button>
            )}
        </div>
    );

    async function executeDeleteDeck() {
        if (!deletingDeckId) return;

        const { error } = await supabase
            .from('decks')
            .delete()
            .eq('id', deletingDeckId);

        if (error) {
            console.error('Error deleting deck:', error);
            alert('Failed to delete deck');
        } else {
            setDecks(prev => prev.filter(d => d.id !== deletingDeckId));
        }
        setDeletingDeckId(null);
    }

    const renderStudentContent = () => (
        <main className="px-6 max-w-7xl mx-auto">
            <div className="flex justify-between items-end mb-8">
                <div>
                    <h2 className="text-4xl font-extrabold text-transparent bg-clip-text bg-gradient-to-r from-white to-gray-400">
                        {t('Mission Control')}
                    </h2>
                    <p className="text-gray-400 mt-2">{t('Manage your learning journey.')}</p>
                </div>
                <div className="flex gap-2">
                    <ActionButton onClick={() => setIsAiModalOpen(true)} size="md" variant="secondary">
                        <Sparkles size={20} className="text-purple-300" /> {t('Magic Deck')}
                    </ActionButton>
                    <ActionButton onClick={() => setIsModalOpen(true)} size="md">
                        <Plus size={20} /> {t('New Deck')}
                    </ActionButton>
                </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                {decks.map((deck, idx) => (
                    <MissionCard
                        key={deck.id}
                        deck={deck}
                        index={idx}
                        onPlay={(id) => navigate(`/study/${id}`)}
                        onClick={(id) => navigate(`/deck/${id}`)}
                        onDelete={(id) => setDeletingDeckId(id)}
                    />
                ))}

                {decks.length === 0 && (
                    <div
                        onClick={() => setIsModalOpen(true)}
                        className="border-2 border-dashed border-white/10 rounded-2xl flex flex-col items-center justify-center p-12 cursor-pointer hover:border-primary/50 hover:bg-white/5 transition-all group"
                    >
                        <div className="w-16 h-16 rounded-full bg-white/5 flex items-center justify-center mb-4 group-hover:scale-110 transition-transform">
                            <Plus size={32} className="text-gray-400 group-hover:text-primary" />
                        </div>
                        <p className="font-bold text-gray-400 group-hover:text-white">{t('Create First Mission')}</p>
                    </div>
                )}
            </div>
        </main>
    );

    return (
        <div className="relative min-h-screen text-white overflow-hidden pb-20">
            {/* Top Bar */}
            <header className="px-6 py-6 flex justify-between items-center max-w-7xl mx-auto">
                <div className="flex items-center gap-4">
                    <Avatar level={userStats.level} />
                    <div>
                        <h1 className="text-xl font-bold">{t('Welcome Back!')}</h1>
                        {/* XP Bar only for Student Mode usually, but let's keep it visible */}
                        {viewMode === 'student' && (
                            <>
                                <div className="w-32 h-2 bg-white/10 rounded-full mt-1 overflow-hidden">
                                    <div
                                        className="h-full bg-secondary shadow-[0_0_10px_rgba(44,182,125,0.5)]"
                                        style={{ width: `${userStats.xpProgress}%` }}
                                    />
                                </div>
                                <p className="text-xs text-gray-400 mt-1">{userStats.xp} / {userStats.nextLevelXp} XP</p>
                            </>
                        )}
                    </div>
                </div>

                {renderRoleSwitcher()}

                <div className="flex items-center gap-3">
                    {viewMode === 'student' && (
                        <div className="flex items-center gap-2 px-4 py-2 rounded-full bg-white/5 border border-white/10 backdrop-blur-sm mr-4">
                            <Flame className="text-orange-500 fill-orange-500" size={20} />
                            <span className="font-bold text-orange-400">{userStats.streak} {t('Days')}</span>
                        </div>
                    )}

                    <button
                        onClick={() => navigate('/settings')}
                        className="p-2 text-gray-400 hover:text-white hover:bg-white/10 rounded-full transition-all"
                        title={t('Settings')}
                    >
                        <Settings size={22} />
                    </button>

                    <button
                        onClick={() => {
                            supabase.auth.signOut();
                            navigate('/login');
                        }}
                        className="p-2 text-gray-400 hover:text-red-400 hover:bg-white/10 rounded-full transition-all"
                        title={t('Logout')}
                    >
                        <LogOut size={22} />
                    </button>
                </div>
            </header>

            {/* Main Content Area */}
            {viewMode === 'student' && renderStudentContent()}
            {viewMode === 'teacher' && userId && <TeacherView userId={userId} />}
            {viewMode === 'parent' && userId && <ParentView userId={userId} />}

            {/* Modals */}
            {isModalOpen && userId && (
                <CreateDeckModal
                    onClose={() => setIsModalOpen(false)}
                    onDeckCreated={() => {
                        fetchDecks();
                        setIsModalOpen(false);
                    }}
                    userId={userId}
                />
            )}

            {isAiModalOpen && userId && (
                <GenerateDeckModal
                    onClose={() => setIsAiModalOpen(false)}
                    onSuccess={() => {
                        fetchDecks();
                        setIsAiModalOpen(false);
                    }}
                    userId={userId}
                />
            )}

            <DeleteConfirmModal
                isOpen={!!deletingDeckId}
                onClose={() => setDeletingDeckId(null)}
                onConfirm={executeDeleteDeck}
                title={t('Delete Deck')}
                message={t('Are you sure delete deck')}
            />
        </div>
    );
}
