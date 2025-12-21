import { useEffect, useState } from 'react';
import { supabase } from '../../lib/supabase';
import type { Database } from '../../lib/database.types';
import { Plus, Users, School } from 'lucide-react';
import { ClassAnalyticsChart } from './ClassAnalyticsChart';

type Class = Database['public']['Tables']['classes']['Row'];

interface TeacherViewProps {
    userId: string;
}

export default function TeacherView({ userId }: TeacherViewProps) {
    const [classes, setClasses] = useState<Class[]>([]);
    const [selectedClassId, setSelectedClassId] = useState<string | null>(null);
    const [classStats, setClassStats] = useState<any[]>([]); // Using "any" for speed, ideally type it
    const [loading, setLoading] = useState(true);
    const [isCreateOpen, setIsCreateOpen] = useState(false);

    useEffect(() => {
        fetchClasses();
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [userId]);

    useEffect(() => {
        if (selectedClassId) {
            fetchClassStats(selectedClassId);
        } else {
            setClassStats([]);
        }
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [selectedClassId]);

    async function fetchClasses() {
        setLoading(true);
        const { data, error } = await supabase
            .from('classes')
            .select('*')
            .order('created_at', { ascending: false });

        if (!error && data) {
            setClasses(data);
        }
        setLoading(false);
    }

    async function fetchClassStats(classId: string) {
        // Call RPC
        const { data, error } = await supabase.rpc('get_class_progress', { p_class_id: classId } as any);

        if (error) {
            console.error(error);
        } else if (data) {
            const formattedData = (data as any[]).map((d: any) => ({
                username: d.username || 'Student',
                xp: d.xp_total,
                streak: d.streak_current
            }));
            setClassStats(formattedData);
        }
    }

    // Handlers
    const handleCreateClass = async (name: string) => {
        // We need an org_id. 
        // For MVP, fetch the first org the user is a teacher/owner of.
        const { data: orgs } = await supabase
            .from('organization_members')
            .select('organization_id')
            .in('role', ['owner', 'admin', 'teacher'])
            .eq('user_id', userId)
            .limit(1);

        if (!orgs || orgs.length === 0) {
            alert("You don't belong to any school as a teacher.");
            return;
        }

        const orgId = (orgs[0] as any).organization_id;

        const { error } = await supabase.from('classes').insert({
            name,
            teacher_id: userId,
            organization_id: orgId
        } as any);

        if (error) {
            console.error(error);
            alert("Error creating class");
        } else {
            fetchClasses();
            setIsCreateOpen(false);
        }
    };

    return (
        <div className="p-6">
            <div className="flex justify-between items-center mb-6">
                <h2 className="text-2xl font-bold text-white flex items-center gap-2">
                    <School className="text-primary" />
                    Command Center
                </h2>
                <div className="flex gap-2">
                    {selectedClassId && (
                        <button
                            onClick={() => setSelectedClassId(null)}
                            className="text-gray-400 hover:text-white px-4 py-2"
                        >
                            Back to Classes
                        </button>
                    )}
                    <button
                        onClick={() => setIsCreateOpen(true)}
                        className="flex items-center gap-2 bg-primary px-4 py-2 rounded-lg font-bold hover:bg-primary/80 transition-all text-white"
                    >
                        <Plus size={18} /> New Class
                    </button>
                </div>
            </div>

            {loading ? (
                <div className="text-gray-400">Loading classes...</div>
            ) : selectedClassId ? (
                <div className="space-y-6">
                    <div className="bg-white/5 border border-white/10 p-6 rounded-xl">
                        <h3 className="text-xl font-bold text-white mb-4">Class Performance</h3>
                        {classStats.length > 0 ? (
                            <ClassAnalyticsChart data={classStats} />
                        ) : (
                            <p className="text-gray-400">No student data available yet.</p>
                        )}
                    </div>
                </div>
            ) : (
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                    {classes.map(cls => (
                        <div
                            key={cls.id}
                            onClick={() => setSelectedClassId(cls.id)}
                            className="bg-white/5 border border-white/10 p-6 rounded-xl hover:bg-white/10 transition-colors cursor-pointer"
                        >
                            <h3 className="text-xl font-bold text-white mb-2">{cls.name}</h3>
                            <div className="flex items-center gap-4 text-gray-400 text-sm">
                                <span className="flex items-center gap-1"><Users size={14} /> View Stats</span>
                            </div>
                        </div>
                    ))}

                    {classes.length === 0 && (
                        <div className="col-span-full text-center py-12 text-gray-500 bg-white/5 rounded-xl border border-dashed border-white/10">
                            <p>No classes active. Start your first class!</p>
                        </div>
                    )}
                </div>
            )}

            {isCreateOpen && (
                <div className="fixed inset-0 bg-black/80 flex items-center justify-center z-50">
                    <div className="bg-gray-900 p-6 rounded-xl border border-white/10 w-96">
                        <h3 className="text-xl font-bold text-white mb-4">Create New Class</h3>
                        <form onSubmit={(e) => {
                            e.preventDefault();
                            const formData = new FormData(e.currentTarget);
                            handleCreateClass(formData.get('name') as string);
                        }}>
                            <input
                                name="name"
                                autoFocus
                                placeholder="Class Name (e.g. Science 101)"
                                className="w-full bg-black/50 border border-white/20 rounded-lg p-3 text-white mb-4 focus:ring-2 focus:ring-primary outline-none"
                            />
                            <div className="flex gap-2 justify-end">
                                <button type="button" onClick={() => setIsCreateOpen(false)} className="px-4 py-2 text-gray-300 hover:text-white">Cancel</button>
                                <button type="submit" className="px-4 py-2 bg-primary rounded-lg font-bold text-white">Create</button>
                            </div>
                        </form>
                    </div>
                </div>
            )}
        </div>
    );
}
