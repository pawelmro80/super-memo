import { X, AlertTriangle, HelpCircle } from 'lucide-react';
import { useTranslation } from 'react-i18next';

interface ConfirmModalProps {
    isOpen: boolean;
    onClose: () => void;
    onConfirm: () => void;
    title: string;
    message: string;
    confirmText?: string;
    cancelText?: string;
    type?: 'danger' | 'info';
}

export default function ConfirmModal({
    isOpen,
    onClose,
    onConfirm,
    title,
    message,
    confirmText,
    cancelText,
    type = 'danger'
}: ConfirmModalProps) {
    const { t } = useTranslation();
    if (!isOpen) return null;

    const isDanger = type === 'danger';

    return (
        <div className="fixed inset-0 bg-black/60 backdrop-blur-sm flex items-center justify-center p-4 z-50 animate-in fade-in duration-200">
            <div className={`bg-slate-900 rounded-2xl border ${isDanger ? 'border-red-500/30' : 'border-purple-500/30'} w-full max-w-md overflow-hidden shadow-2xl scale-100 transform transition-all`}>
                <div className={`flex justify-between items-center p-6 border-b border-white/10 ${isDanger ? 'bg-red-500/10' : 'bg-purple-500/10'}`}>
                    <div className="flex items-center gap-3">
                        {isDanger ? (
                            <AlertTriangle className="text-red-500" size={24} />
                        ) : (
                            <HelpCircle className="text-purple-400" size={24} />
                        )}
                        <h2 className="text-xl font-semibold text-white">{title}</h2>
                    </div>
                    <button onClick={onClose} className="text-gray-400 hover:text-white transition-colors">
                        <X size={24} />
                    </button>
                </div>

                <div className="p-6">
                    <p className="text-gray-300 text-lg leading-relaxed">
                        {message}
                    </p>
                </div>

                <div className="flex justify-end gap-3 p-6 bg-black/20 border-t border-white/5">
                    <button
                        type="button"
                        onClick={onClose}
                        className="px-4 py-2 rounded-lg text-gray-300 hover:text-white hover:bg-white/5 transition-colors font-medium cursor-pointer"
                    >
                        {cancelText || t('Cancel')}
                    </button>
                    <button
                        type="button"
                        onClick={() => {
                            onConfirm();
                            onClose();
                        }}
                        className={`${isDanger ? 'bg-red-500 hover:bg-red-600' : 'bg-purple-600 hover:bg-purple-700'} text-white px-6 py-2 rounded-lg font-bold transition-all shadow-lg flex items-center gap-2 cursor-pointer`}
                    >
                        {confirmText || (isDanger ? t('Delete') : t('Confirm'))}
                    </button>
                </div>
            </div>
        </div>
    );
}
