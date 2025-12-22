import { supabase } from './supabase';
// import { v4 as uuidv4 } from 'uuid'; // Assumption: user has uuid, or I use random string

// Fallback if uuid not installed, but usually valid to assume or use math.random
function generateId() {
    return Math.random().toString(36).substring(2, 15) + Math.random().toString(36).substring(2, 15);
}

const ALLOWED_TYPES = [
    'image/jpeg', 'image/png', 'image/gif', 'image/webp',
    'audio/mpeg', 'audio/wav', 'audio/webm', 'audio/ogg'
];

export async function uploadMedia(
    file: File | Blob,
    deckId: string,
    cardId: string
): Promise<string> {
    // 1. Validate Type
    if (!ALLOWED_TYPES.includes(file.type)) {
        throw new Error(`Unsupported file type: ${file.type}`);
    }

    // 2. Wrap in Try-Catch for Storage Call
    const fileName = 'name' in file ? file.name : 'audio.mp3';
    const fileExt = fileName.split('.').pop() || 'mp3';
    const uniqueId = generateId();
    // Path: deckId/cardId/uniqueId.ext
    const filePath = `${deckId}/${cardId}/${uniqueId}.${fileExt}`;

    const { data, error } = await supabase.storage
        .from('card-images') // Re-using existing bucket for now
        .upload(filePath, file, {
            cacheControl: '3600',
            upsert: false
        });

    if (error) {
        throw new Error(error.message);
    }

    // Return the path stored in Supabase (key)
    return data.path;
}
