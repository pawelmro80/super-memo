import { useState, useRef, useEffect } from 'react';
import { Mic, Square, Play, Trash2, Volume2 } from 'lucide-react';

interface AudioRecorderProps {
    onAudioRecorded: (file: File) => void;
    currentAudioUrl?: string | null;
    onDelete?: () => void;
}

export default function AudioRecorder({ onAudioRecorded, currentAudioUrl, onDelete }: AudioRecorderProps) {
    const [isRecording, setIsRecording] = useState(false);
    const [audioUrl, setAudioUrl] = useState<string | null>(currentAudioUrl || null);
    const mediaRecorderRef = useRef<MediaRecorder | null>(null);
    const chunksRef = useRef<Blob[]>([]);

    // When prop changes, update local state
    useEffect(() => {
        if (currentAudioUrl) setAudioUrl(currentAudioUrl);
    }, [currentAudioUrl]);

    async function startRecording() {
        try {
            const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
            mediaRecorderRef.current = new MediaRecorder(stream);
            chunksRef.current = [];

            mediaRecorderRef.current.ondataavailable = (event) => {
                if (event.data.size > 0) {
                    chunksRef.current.push(event.data);
                }
            };

            mediaRecorderRef.current.onstop = () => {
                const blob = new Blob(chunksRef.current, { type: 'audio/webm' });
                const url = URL.createObjectURL(blob);
                setAudioUrl(url);

                // Convert blob to file
                const file = new File([blob], `recording-${Date.now()}.webm`, { type: 'audio/webm' });
                onAudioRecorded(file);

                // Stop all tracks to release microphone
                stream.getTracks().forEach(track => track.stop());
            };

            mediaRecorderRef.current.start();
            setIsRecording(true);
        } catch (error) {
            console.error('Error accessing microphone:', error);
            // In a real app, use a Toast here instead of alert, as per our new rules!
            // Falling back to a polite console message for now, or assume permission denial handling.
        }
    }

    function stopRecording() {
        if (mediaRecorderRef.current && isRecording) {
            mediaRecorderRef.current.stop();
            setIsRecording(false);
        }
    }

    function handleDelete() {
        setAudioUrl(null);
        if (onDelete) onDelete();
    }

    return (
        <div className="flex items-center gap-3 p-2 bg-white/5 border border-white/10 rounded-xl">
            {!isRecording && !audioUrl && (
                <button
                    type="button"
                    onClick={startRecording}
                    className="flex items-center gap-2 px-3 py-2 bg-red-500/10 text-red-400 hover:bg-red-500/20 rounded-lg transition-all text-sm font-medium"
                >
                    <Mic size={16} />
                    Aufnehmen
                </button>
            )}

            {isRecording && (
                <button
                    type="button"
                    onClick={stopRecording}
                    className="flex items-center gap-2 px-3 py-2 bg-red-600 text-white hover:bg-red-700 rounded-lg transition-all text-sm font-medium animate-pulse"
                >
                    <Square size={16} fill="currentColor" />
                    Stop
                </button>
            )}

            {audioUrl && !isRecording && (
                <div className="flex items-center gap-2 w-full">
                    <audio src={audioUrl} controls className="h-8 max-w-[200px]" />
                    <button
                        type="button"
                        onClick={handleDelete}
                        className="p-2 text-gray-400 hover:text-red-400 transition-colors"
                        title="Delete Recording"
                    >
                        <Trash2 size={16} />
                    </button>
                </div>
            )}

            {/* Visualizer Placeholder */}
            {isRecording && (
                <div className="flex gap-1 h-4 items-center">
                    {[1, 2, 3, 4, 5].map(i => (
                        <div key={i} className="w-1 bg-red-500 rounded-full animate-[bounce_1s_infinite]" style={{ animationDelay: `${i * 0.1}s` }} />
                    ))}
                </div>
            )}
        </div>
    );
}
