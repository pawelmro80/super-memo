import { useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { useNavigate } from 'react-router-dom';
import { supabase } from '../lib/supabase';
import type { Database } from '../lib/database.types';
import CreateDeckModal from '../components/CreateDeckModal';
import GenerateDeckModal from '../components/Dashboard/GenerateDeckModal';
import { Plus, Flame, Settings, LogOut, BookOpen, GraduationCap, User, Sparkles, Calendar, Library } from 'lucide-react';
import { Avatar } from '../components/Avatar';
import { MissionCard } from '../components/MissionCard';
import { ActionButton } from '../components/ActionButton';
import { useGraphicsStore } from '../lib/graphicsStore';
import TeacherView from '../components/Dashboard/TeacherView';
import ParentView from '../components/Dashboard/ParentView';
import DeleteConfirmModal from '../components/DeleteConfirmModal';
import { BottomNavigation } from '../components/BottomNavigation';

type Deck = Database['public']['Tables']['decks']['Row'] & {
    cardCount?: number;
    dueCount?: number;
};
type ViewMode = 'student' | 'teacher' | 'parent';
type TabMode = 'today' | 'all';

export default function Dashboard() {
    const { t } = useTranslation();
    const navigate = useNavigate();
    const [decks, setDecks] = useState<Deck[]>([]);
    const [isModalOpen, setIsModalOpen] = useState(false);
    const [isAiModalOpen, setIsAiModalOpen] = useState(false);
    const [userId, setUserId] = useState<string | null>(null);
    const [deletingDeckId, setDeletingDeckId] = useState<string | null>(null);
    const [viewMode, setViewMode] = useState<ViewMode>('student');
    const [tabMode, setTabMode] = useState<TabMode>('today');
    const [availableRoles, setAvailableRoles] = useState<ViewMode[]>(['student']);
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

        const { data: orgMembers } = await supabase
            .from('organization_members')
            .select('role')
            .eq('user_id', uid)
            .in('role', ['owner', 'admin', 'teacher']);

        if (orgMembers && orgMembers.length > 0) {
            roles.push('teacher');
        }

        roles.push('parent');

        setAvailableRoles(roles);
    }

    async function fetchDecks() {
        // Fetch decks with cards and their study progress
        const { data, error } = await supabase
            .from('decks')
            .select(`
                *,
                cards (
                    id,
                    study_progress (
                        next_review_at
                    )
                )
            `)
            .order('created_at', { ascending: false });

        if (error) {
            console.error('Error fetching decks:', error);
        } else {
            const now = new Date();

            const processedDecks = (data as any[]).map(d => {
                const totalCards = d.cards?.length || 0;

                // Calculate due cards (Same logic as fetchDueCards)
                const dueCards = (d.cards || []).filter((card: any) => {
                    const progress = card.study_progress?.[0];
                    if (!progress) return true; // New card
                    return progress.next_review_at && new Date(progress.next_review_at) <= now;
                }).length;

                return {
                    ...d,
                    cardCount: totalCards,
                    dueCount: dueCards
                };
            });
            setDecks(processedDecks);
        }
    }

    const renderRoleSwitcher = () => (
        <div className="hidden md:flex bg-white/5 rounded-full p-1 mx-4">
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

    const filteredDecks = decks.filter(deck => {
        if (tabMode === 'today') {
            return (deck.dueCount || 0) > 0;
        }
        return true;
    });

    const renderStudentContent = () => (
        <main className="px-6 max-w-7xl mx-auto pb-safe">
            <div className="flex flex-col md:flex-row justify-between items-start md:items-end mb-8 gap-4">
                <div>
                    <h2 className="text-4xl font-extrabold text-transparent bg-clip-text bg-gradient-to-r from-white to-gray-400">
                        {t('Mission Control')}
                    </h2>
                    <p className="text-gray-400 mt-2">{t('Manage your learning journey.')}</p>
                </div>
                <div className="flex gap-2 w-full md:w-auto">
                    <div className="grid grid-cols-2 gap-2 w-full md:flex md:w-auto">
                        <ActionButton onClick={() => setIsAiModalOpen(true)} size="md" variant="secondary" className="justify-center w-full">
                            <Sparkles size={20} className="text-purple-300" /> {t('Magic Deck')}
                        </ActionButton>
                        <ActionButton onClick={() => setIsModalOpen(true)} size="md" className="justify-center w-full">
                            <Plus size={20} /> {t('New Deck')}
                        </ActionButton>
                    </div>
                </div>
            </div>

            {/* Today / All Switcher */}
            <div className="flex mb-6 bg-white/5 p-1 rounded-xl w-fit">
                <button
                    onClick={() => setTabMode('today')}
                    className={`px-4 py-2 rounded-lg text-sm font-bold flex items-center gap-2 transition-all ${tabMode === 'today' ? 'bg-primary/20 text-primary shadow-sm ring-1 ring-primary/50' : 'text-gray-400 hover:text-white'}`}
                >
                    <Calendar size={16} />
                    {t('Today')}
                    {decks.filter(d => (d.dueCount || 0) > 0).length > 0 && (
                        <span className="bg-primary text-white text-[10px] px-1.5 py-0.5 rounded-full">
                            {decks.filter(d => (d.dueCount || 0) > 0).length}
                        </span>
                    )}
                </button>
                <button
                    onClick={() => setTabMode('all')}
                    className={`px-4 py-2 rounded-lg text-sm font-bold flex items-center gap-2 transition-all ${tabMode === 'all' ? 'bg-white/10 text-white shadow-sm' : 'text-gray-400 hover:text-white'}`}
                >
                    <Library size={16} />
                    {t('All Decks')}
                </button>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6 pb-24 md:pb-0">
                {filteredDecks.map((deck, idx) => (
                    <MissionCard
                        key={deck.id}
                        deck={deck}
                        index={idx}
                        onPlay={(id) => navigate(`/study/${id}`)}
                        onClick={(id) => navigate(`/deck/${id}`)}
                        onDelete={(id) => setDeletingDeckId(id)}
                    />
                ))}

                {tabMode === 'today' && filteredDecks.length === 0 && decks.length > 0 && (
                    <div className="col-span-full flex flex-col items-center justify-center py-12 text-center bg-white/5 rounded-3xl border border-white/5">
                        <div className="bg-green-500/20 p-4 rounded-full mb-4">
                            <Sparkles className="text-green-400" size={32} />
                        </div>
                        <h3 className="text-xl font-bold text-white mb-2">{t('All Caught Up!')}</h3>
                        <p className="text-gray-400 max-w-sm">
                            {t('You have completed all your missions for today. Check back tomorrow or explore "All Decks" to review ahead.')}
                        </p>
                        <button
                            onClick={() => setTabMode('all')}
                            className="mt-6 text-primary hover:text-primary/80 font-bold"
                        >
                            {t('View All Decks')}
                        </button>
                    </div>
                )}

                {/* Empty State for "All Decks" (Really no decks) */}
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
        <div className="relative min-h-screen text-white overflow-hidden pb-10 md:pb-20">
            {/* Top Bar - Simplified for Mobile */}
            <header className="px-6 py-6 flex justify-between items-center max-w-7xl mx-auto">
                <div className="flex items-center gap-4 max-w-[70%] md:max-w-none">
                    <Avatar level={userStats.level} onClick={() => navigate('/profile')} />
                    <div className="overflow-hidden">
                        <h1 className="text-xl font-bold truncate">{t('Welcome Back!')}</h1>
                        {/* XP Bar only for Student Mode */}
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
                        <div className="flex items-center gap-2 px-2 md:px-4 py-2 rounded-full bg-white/5 border border-white/10 backdrop-blur-sm">
                            <Flame className="text-orange-500 fill-orange-500" size={20} />
                            <span className="font-bold text-orange-400 text-sm md:text-base">{userStats.streak}</span>
                            <span className="hidden md:inline font-bold text-orange-400 ml-1">{t('Days')}</span>
                        </div>
                    )}

                    {/* Desktop Settings/Logout - Hidden on Mobile */}
                    <div className="hidden md:flex items-center gap-2">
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
                </div>
            </header>

            {/* Main Content Area */}
            {viewMode === 'student' && renderStudentContent()}
            {viewMode === 'teacher' && userId && <div className="pb-24 md:pb-0"><TeacherView userId={userId} /></div>}
            {viewMode === 'parent' && userId && <div className="pb-24 md:pb-0"><ParentView userId={userId} /></div>}

            {/* Mobile Bottom Navigation */}
            <BottomNavigation
                currentMode={viewMode}
                onModeChange={setViewMode}
                availableRoles={availableRoles}
            />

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
