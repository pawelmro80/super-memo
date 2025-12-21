import { useEffect, useState } from 'react';
import { supabase } from '../../lib/supabase';
import { User, TrendingUp, Award, UserPlus } from 'lucide-react';

interface ParentViewProps {
    userId: string;
}

interface ChildProfile {
    id: string;
    username: string | null;
    avatar_url: string | null;
    xp_total: number;
    streak_current: number;
    status: 'active' | 'pending';
}

export default function ParentView({ userId }: ParentViewProps) {
    const [children, setChildren] = useState<ChildProfile[]>([]);
    const [loading, setLoading] = useState(true);
    const [isAddOpen, setIsAddOpen] = useState(false);

    useEffect(() => {
        fetchChildren();
    }, [userId]);

    async function fetchChildren() {
        setLoading(true);
        // Join family_members with profiles
        const { data, error } = await supabase
            .from('family_members')
            .select(`
                child_id,
                status,
                profiles:child_id (
                    username,
                    avatar_url,
                    xp_total,
                    streak_current
                )
            `)
            .eq('parent_id', userId);

        if (!error && data) {
            const childrenData = data.map((item: any) => ({
                id: item.child_id,
                status: item.status,
                username: item.profiles?.username || 'Unknown Child',
                avatar_url: item.profiles?.avatar_url,
                xp_total: item.profiles?.xp_total || 0,
                streak_current: item.profiles?.streak_current || 0
            }));
            setChildren(childrenData);
        }
        setLoading(false);
    }

    const handleAddChild = async (childEmail: string) => {
        // For MVP, we'll assume we look up by Email. 
        // Note: profiles table doesn't have email usually accessible to other users due to security.
        // But for this "Invite" flow, we might insert an invite if user not found, or just error for now.
        // Let's assume we search by Username for simplicity and privacy in MVP.

        // 1. Find User
        const { data: users, error } = await (supabase
            .from('profiles')
            .select('id')
            .eq('username', childEmail)
            .single() as any);

        if (error || !users) {
            alert('Child not found (Search by exact username)');
            return;
        }

        if (!users) return;

        // 2. Insert Relationship
        const { error: matchError } = await (supabase
            .from('family_members')
            .insert({
                parent_id: userId,
                child_id: users.id,
                status: 'pending' as 'pending' | 'active'
            } as any) as any);

        if (matchError) {
            alert('Error adding child: ' + matchError.message);
        } else {
            alert('Invitation sent!');
            setIsAddOpen(false);
            fetchChildren();
        }
    };

    return (
        <div className="p-6">
            <div className="flex justify-between items-center mb-6">
                <h2 className="text-2xl font-bold text-white flex items-center gap-2">
                    <User className="text-secondary" />
                    Family Hub
                </h2>
                <button
                    onClick={() => setIsAddOpen(true)}
                    className="flex items-center gap-2 bg-secondary px-4 py-2 rounded-lg font-bold hover:bg-secondary/80 transition-all text-black"
                >
                    <UserPlus size={18} /> Add Child
                </button>
            </div>

            {loading ? (
                <div className="text-gray-400">Loading family...</div>
            ) : (
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    {children.map(child => (
                        <div key={child.id} className="bg-white/5 border border-white/10 p-6 rounded-xl hover:bg-white/10 transition-colors">
                            <div className="flex items-start justify-between">
                                <div className="flex items-center gap-4">
                                    <div className="w-12 h-12 rounded-full bg-gradient-to-br from-purple-500 to-indigo-600 flex items-center justify-center text-xl font-bold text-white">
                                        {child.username?.[0]?.toUpperCase()}
                                    </div>
                                    <div>
                                        <h3 className="text-xl font-bold text-white">{child.username}</h3>
                                        <div className={`text-xs px-2 py-0.5 rounded-full inline-block ${child.status === 'active' ? 'bg-green-500/20 text-green-400' : 'bg-yellow-500/20 text-yellow-400'}`}>
                                            {child.status}
                                        </div>
                                    </div>
                                </div>
                                <div className="text-right">
                                    <div className="flex items-center justify-end gap-1 text-yellow-400 font-bold">
                                        <Award size={16} /> {child.xp_total} XP
                                    </div>
                                    <div className="flex items-center justify-end gap-1 text-orange-400 text-sm">
                                        <TrendingUp size={14} /> {child.streak_current} Day Streak
                                    </div>
                                </div>
                            </div>

                            <div className="mt-6">
                                <h4 className="text-gray-400 text-sm uppercase font-bold tracking-wider mb-2">Recent Activity</h4>
                                <div className="bg-black/20 rounded-lg p-3 text-sm text-gray-500 italic">
                                    No recent sessions recorded.
                                </div>
                            </div>
                        </div>
                    ))}

                    {children.length === 0 && (
                        <div className="col-span-full text-center py-12 text-gray-500 bg-white/5 rounded-xl border border-dashed border-white/10">
                            <p>No children connected. Add your child to track their progress!</p>
                        </div>
                    )}
                </div>
            )}

            {isAddOpen && (
                <div className="fixed inset-0 bg-black/80 flex items-center justify-center z-50">
                    <div className="bg-gray-900 p-6 rounded-xl border border-white/10 w-96">
                        <h3 className="text-xl font-bold text-white mb-4">Connect Child Account</h3>
                        <form onSubmit={(e) => {
                            e.preventDefault();
                            const formData = new FormData(e.currentTarget);
                            handleAddChild(formData.get('username') as string);
                        }}>
                            <p className="text-sm text-gray-400 mb-2">Enter your child's exact username to send a connection request.</p>
                            <input
                                name="username"
                                autoFocus
                                placeholder="Username"
                                className="w-full bg-black/50 border border-white/20 rounded-lg p-3 text-white mb-4 focus:ring-2 focus:ring-secondary outline-none"
                            />
                            <div className="flex gap-2 justify-end">
                                <button type="button" onClick={() => setIsAddOpen(false)} className="px-4 py-2 text-gray-300 hover:text-white">Cancel</button>
                                <button type="submit" className="px-4 py-2 bg-secondary rounded-lg font-bold text-black">Send Invite</button>
                            </div>
                        </form>
                    </div>
                </div>
            )}
        </div>
    );
}
