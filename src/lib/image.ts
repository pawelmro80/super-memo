import { supabase } from './supabase';

/**
 * Resolves a potentially relative image path to a strict public URL.
 * Handles:
 * 1. Full URLs (https://...) - Returns as is.
 * 2. Storage Paths (e.g. "uploads/xyz.jpg") - prefixes with Supabase Public URL.
 * 3. Null/Undefined - Returns undefined (or placeholder if preferred).
 */
export function resolveCoverUrl(path: string | null | undefined): string | undefined {
    if (!path) return undefined;

    if (path.startsWith('http://') || path.startsWith('https://')) {
        return path;
    }

    // Sanitize path to avoid double slashes if path starts with /
    const cleanPath = path.startsWith('/') ? path.slice(1) : path;

    // Construct public URL
    // Assumption: Bucket is 'card-assets'. We might need to make this configurable.
    const { data } = supabase.storage.from('card-assets').getPublicUrl(cleanPath);
    return data.publicUrl;
}
