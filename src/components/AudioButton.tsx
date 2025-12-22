import { Volume2, Pause } from 'lucide-react';
import { useState, useRef, useEffect } from 'react';

interface AudioButtonProps {
    url?: string;
    color?: 'purple' | 'emerald' | 'gray';
    size?: 'sm' | 'md' | 'lg';
}

export function AudioButton({ url, color = 'purple', size = 'lg' }: AudioButtonProps) {
    const [playing, setPlaying] = useState(false);
    const audioRef = useRef<HTMLAudioElement | null>(null);

    useEffect(() => {
        if (!url) return;
        const audio = new Audio(url);
        audio.onended = () => setPlaying(false);
        audio.onpause = () => setPlaying(false);
        audio.onplay = () => setPlaying(true);
        audioRef.current = audio;

        return () => {
            audio.pause();
            audioRef.current = null;
        };
    }, [url]);

    const togglePlay = (e: React.MouseEvent) => {
        e.preventDefault(); // Prevent bubbling if in a form or clickable card
        e.stopPropagation();

        if (!audioRef.current) return;
        if (playing) {
            audioRef.current.pause();
        } else {
            audioRef.current.play().catch(console.error);
        }
    };

    if (!url) return null;

    let bgClass = '';
    let iconSize = 32;
    let padding = 'p-4';

    if (size === 'sm') {
        iconSize = 16;
        padding = 'p-2';
    } else if (size === 'md') {
        iconSize = 24;
        padding = 'p-3';
    }

    if (color === 'purple') {
        bgClass = 'bg-purple-500/20 text-purple-300 border-purple-500/50 hover:bg-purple-500/30';
    } else if (color === 'emerald') {
        bgClass = 'bg-emerald-500/20 text-emerald-300 border-emerald-500/50 hover:bg-emerald-500/30';
    } else {
        bgClass = 'bg-white/10 text-gray-300 border-white/20 hover:bg-white/20';
    }

    return (
        <button
            type="button" // Explicitly type button to avoid form submission
            onClick={togglePlay}
            className={`${padding} rounded-full border transition-all transform hover:scale-110 active:scale-95 shadow-lg ${bgClass} ${playing ? 'animate-pulse' : ''}`}
        >
            {playing ? <Pause size={iconSize} /> : <Volume2 size={iconSize} />}
        </button>
    );
}
