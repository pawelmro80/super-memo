import { AlertTriangle, RefreshCw } from 'lucide-react';
import type { FallbackProps } from 'react-error-boundary';

export function ErrorFallback({ error, resetErrorBoundary }: FallbackProps) {
    return (
        <div className="min-h-screen bg-[#0f172a] flex items-center justify-center p-4">
            <div className="max-w-md w-full bg-white/5 border border-white/10 rounded-2xl p-8 text-center backdrop-blur-sm shadow-2xl">
                <div className="inline-flex p-4 rounded-full bg-red-500/10 mb-6">
                    <AlertTriangle className="w-12 h-12 text-red-500" />
                </div>

                <h1 className="text-2xl font-bold text-white mb-2">
                    Mission Critical Error
                </h1>

                <p className="text-gray-400 mb-6 text-sm">
                    Something went wrong within the Super Memo system.
                </p>

                <div className="bg-black/30 rounded-lg p-4 mb-6 text-left overflow-auto max-h-40 border border-white/5">
                    <code className="text-red-400 text-xs font-mono break-all">
                        {error.message}
                    </code>
                </div>

                <button
                    onClick={resetErrorBoundary}
                    className="w-full bg-red-500 hover:bg-red-600 text-white font-semibold py-3 px-6 rounded-xl transition-all flex items-center justify-center gap-2 group"
                >
                    <RefreshCw className="w-5 h-5 group-hover:rotate-180 transition-transform duration-500" />
                    Restart System
                </button>
            </div>
        </div>
    );
}
