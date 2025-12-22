import { supabase } from './supabase';

export interface AIStartDeckParams {
    topic: string;
    cardCount: number;
    frontLanguage?: string;
    backLanguage?: string;
    contextText?: string;
    images?: string[];
}

export interface AIGeneratedCard {
    front: string;
    back: string;
    explanation?: string;
}

export interface AIGeneratedDeck {
    title: string;
    description: string;
    cards: AIGeneratedCard[];
    isMock?: boolean;
}

export const AIService = {
    // Keep the mock generator for fallbacks if needed, or if we want to support it client-side
    // But for "Generate Deck", we might want to move it to backend too later.
    // For now, let's keep generateDeck as is (Client Side) OR move it?
    // User asked "It in the background... later monetize".
    // So ideally ALL AI should be backend.
    // However, to save time/complexity, let's focus on the AUDIO and VALIDATION first as requested.
    // But wait, generateDeck leaks keys too.
    // let's leave generateDeck as "hybrid" or "broken" for a sec?
    // No, I should probably leave generateDeck as is (Client Side using key from localStorage if available)
    // BUT the user said "without payments for now... later sell AI as Premium".
    // So we should probably move EVERYTHING.
    // But the user specifically context was "Audio Gen".
    // Let's stick to Validate/Audio first to fix the broken file.

    async generateDeck(params: AIStartDeckParams): Promise<AIGeneratedDeck> {
        try {
            const { data, error } = await supabase.functions.invoke('ai-assistant', {
                body: {
                    action: 'generate-deck',
                    payload: params
                }
            });

            if (data?.error) throw new Error(data.error);
            if (error) throw error;

            return { ...data, isMock: false };

        } catch (error) {
            console.error("AI Deck Generation Failed:", error);
            // Fallback mock (optional, or just rethrow)
            throw error;
        }
    },

    async validateCard(
        front: string,
        back: string,
        frontLang: string,
        backLang: string,
        userLang: string = 'en'
    ): Promise<{ isValid: boolean; reason?: string; correctedFront?: string; correctedBack?: string }> {

        try {
            const { data, error } = await supabase.functions.invoke('ai-assistant', {
                body: {
                    action: 'validate',
                    payload: { front, back, frontLang, backLang, userLang }
                }
            });

            if (error) {
                console.error("AI Service Error:", error);
                throw new Error(error.message || "Failed to connect to AI service");
            }

            if (data?.error) {
                throw new Error(data.error);
            }

            return data;

        } catch (error: any) {
            console.error("AI Validation Failed:", error);
            if (error.message?.includes('Insufficient')) {
                throw error;
            }
            // Fail open (allow saving) if checking fails for other reasons
            return { isValid: true };
        }
    },

    async generateAudio(text: string): Promise<Blob | null> {
        try {
            const { data, error } = await supabase.functions.invoke('ai-assistant', {
                body: {
                    action: 'generate-audio',
                    payload: { text }
                }
            });

            if (error) throw error;
            if (data?.error) throw new Error(data.error);

            // Convert base64 back to Blob
            const byteCharacters = atob(data.audioBase64);
            const byteNumbers = new Array(byteCharacters.length);
            for (let i = 0; i < byteCharacters.length; i++) {
                byteNumbers[i] = byteCharacters.charCodeAt(i);
            }
            const byteArray = new Uint8Array(byteNumbers);
            return new Blob([byteArray], { type: 'audio/mpeg' });

        } catch (error) {
            console.error('AI Audio Generation Error:', error);
            throw error;
        }
        throw error;
    }
},

    async expandDeck(params: {
        topic: string;
        difficulty: 'easier' | 'similar' | 'harder';
        currentCardsContext?: string;
        frontLang?: string;
        backLang?: string;
    }): Promise<{ cards: { front: string; back: string }[] }> {
        try {
            const { data, error } = await supabase.functions.invoke('ai-assistant', {
                body: {
                    action: 'expand-deck',
                    payload: params
                }
            });

            if (error) throw error;
            if (data?.error) throw new Error(data.error);

            return data;
        } catch (error) {
            console.error("Expand Deck Failed:", error);
            throw error;
        }
    }
};
