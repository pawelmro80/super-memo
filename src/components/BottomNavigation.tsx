import { BookOpen, GraduationCap, User, Settings } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { useNavigate } from 'react-router-dom';

type ViewMode = 'student' | 'teacher' | 'parent';

interface BottomNavigationProps {
    currentMode: ViewMode;
    onModeChange: (mode: ViewMode) => void;
    availableRoles: ViewMode[];
}

export function BottomNavigation({ currentMode, onModeChange, availableRoles }: BottomNavigationProps) {
    const { t } = useTranslation();
    const navigate = useNavigate();

    return (
        <div className="md:hidden fixed bottom-0 left-0 right-0 bg-slate-900/90 backdrop-blur-lg border-t border-white/10 px-6 py-4 flex justify-between items-center z-50 pb-safe">
            {availableRoles.includes('student') && (
                <button
                    onClick={() => onModeChange('student')}
                    className={`flex flex-col items-center gap-1 ${currentMode === 'student' ? 'text-primary' : 'text-gray-400'}`}
                >
                    <BookOpen size={24} />
                    <span className="text-[10px] font-medium">{t('Learn')}</span>
                </button>
            )}

            {availableRoles.includes('teacher') && (
                <button
                    onClick={() => onModeChange('teacher')}
                    className={`flex flex-col items-center gap-1 ${currentMode === 'teacher' ? 'text-secondary' : 'text-gray-400'}`}
                >
                    <GraduationCap size={24} />
                    <span className="text-[10px] font-medium">{t('Teach')}</span>
                </button>
            )}

            {availableRoles.includes('parent') && (
                <button
                    onClick={() => onModeChange('parent')}
                    className={`flex flex-col items-center gap-1 ${currentMode === 'parent' ? 'text-purple-400' : 'text-gray-400'}`}
                >
                    <User size={24} />
                    <span className="text-[10px] font-medium">{t('Family')}</span>
                </button>
            )}

            <button
                onClick={() => navigate('/settings')}
                className="flex flex-col items-center gap-1 text-gray-400 hover:text-white"
            >
                <Settings size={24} />
                <span className="text-[10px] font-medium">{t('Settings')}</span>
            </button>
        </div>
    );
}
