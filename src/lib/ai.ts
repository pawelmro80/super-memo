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

// Mock delay
const delay = (ms: number) => new Promise(resolve => setTimeout(resolve, ms));

// Use Vite's env variable
// Helper to get API Key dynamically
const getApiKey = () => {
    return import.meta.env.VITE_GEMINI_API_KEY || localStorage.getItem('gemini_api_key');
};

export const AIService = {
    async generateDeck(params: AIStartDeckParams): Promise<AIGeneratedDeck> {
        const apiKey = getApiKey();

        if (!apiKey) {
            console.warn("Missing AI API Key (env or localStorage), falling back to mock.");
            return this.mockGenerate(params);
        }

        const prompt = `
        You are a spaced repetition expert. Create a deck of ${params.cardCount} flashcards about "${params.topic}".
        Question/Front Language: ${params.frontLanguage || 'English'}.
        Answer/Back Language: ${params.backLanguage || 'English'}.
        ${params.contextText ? `\nUse the following context content to generate the cards:\n${params.contextText.substring(0, 20000)}...` : ''}
        ${params.images?.length ? `\nRefer to the attached images for context.` : ''}
        
        Return ONLY valid JSON in the following format:
        {
          "title": "Creative Deck Title",
          "description": "Short description",
          "cards": [
            { "front": "Question?", "back": "Answer", "explanation": "Optional extra context" }
          ]
        }
        `;

        try {
            // DETECT PROVIDER
            const isOpenAI = apiKey.startsWith('sk-');

            if (isOpenAI) {
                // OpenAI Implementation
                const messages: any[] = [{ role: "system", content: "You are a helpful assistant that generates JSON study material." }];

                const userContent: any[] = [{ type: "text", text: prompt }];

                if (params.images) {
                    params.images.forEach(img => {
                        userContent.push({
                            type: "image_url",
                            image_url: { url: img }
                        });
                    });
                }

                messages.push({ role: "user", content: userContent });

                const response = await fetch('https://api.openai.com/v1/chat/completions', {
                    method: 'POST',
                    headers: {
                        'Content-Type': 'application/json',
                        'Authorization': `Bearer ${apiKey}`
                    },
                    body: JSON.stringify({
                        model: "gpt-4o",
                        messages: messages,
                        response_format: { type: "json_object" }
                    })
                });

                if (!response.ok) throw new Error(`OpenAI API Error: ${response.statusText}`);

                const data = await response.json();
                const textResponse = data.choices?.[0]?.message?.content;

                if (!textResponse) throw new Error("No content generated");

                const parsed = JSON.parse(textResponse) as AIGeneratedDeck;
                return { ...parsed, isMock: false };

            } else {
                // Gemini Implementation
                const parts: any[] = [{ text: prompt }];

                if (params.images) {
                    // Gemini expects "inlineData" for images
                    // format: { mimeType: "image/jpeg", data: "base64..." }
                    params.images.forEach(img => {
                        // Extract base64 and mime type from data URL "data:image/png;base64,..."
                        const match = img.match(/^data:(.*?);base64,(.*)$/);
                        if (match) {
                            parts.push({
                                inlineData: {
                                    mimeType: match[1],
                                    data: match[2]
                                }
                            });
                        }
                    });
                }

                const response = await fetch(`https://generativelanguage.googleapis.com/v1beta/models/gemini-1.5-flash:generateContent?key=${apiKey}`, {
                    method: 'POST',
                    headers: { 'Content-Type': 'application/json' },
                    body: JSON.stringify({
                        contents: [{ parts: parts }],
                        generationConfig: { responseMimeType: "application/json" }
                    })
                });

                if (!response.ok) throw new Error(`Gemini API Error: ${response.statusText}`);

                const data = await response.json();
                const textResponse = data.candidates?.[0]?.content?.parts?.[0]?.text;

                if (!textResponse) throw new Error("No content generated");

                const parsed = JSON.parse(textResponse) as AIGeneratedDeck;
                return { ...parsed, isMock: false };
            }

        } catch (error) {
            console.error("AI Generation failed, falling back to mock:", error);
            // Fallback to mock so the app doesn't crash for the user
            return this.mockGenerate(params);
        }
    },

    async mockGenerate(params: AIStartDeckParams): Promise<AIGeneratedDeck> {
        await delay(1500);
        return {
            title: `${params.topic} (Mock)`,
            description: `Generated offline for ${params.topic}. Add API Key for real AI!`,
            isMock: true,
            cards: Array.from({ length: params.cardCount }).map((_, i) => ({
                front: `Mock Question #${i + 1} about ${params.topic}`,
                back: `Mock Answer #${i + 1}`,
                explanation: `This is a placeholder because the AI API key is missing.`
            }))
        };
    },

    async validateCard(front: string, back: string, frontLang: string, backLang: string): Promise<{
        isValid: boolean;
        reason?: string;
        correctedFront?: string;
        correctedBack?: string;
    }> {
        const apiKey = getApiKey();
        if (!apiKey) return { isValid: true }; // No AI? Assume valid.

        const prompt = `
        Task: Validate if the content matches the specified languages.
        Front Text (${frontLang}): "${front}"
        Back Text (${backLang}): "${back}"
        
        Check 1: Is Front Text primarily in ${frontLang}?
        Check 2: Is Back Text primarily in ${backLang}?
        Check 3: Is the translation/meaning consistent?
        
        Return ONLY valid JSON:
        {
          "isValid": boolean,
          "reason": "Short explanation if invalid (e.g. 'Front text is in Spanish, not English')",
          "correctedFront": "Corrected ${frontLang} version (only if invalid)",
          "correctedBack": "Corrected ${backLang} version (only if invalid)"
        }
        `;

        try {
            // DETECT PROVIDER
            const isOpenAI = apiKey.startsWith('sk-');
            let textResponse = '';

            if (isOpenAI) {
                const response = await fetch('https://api.openai.com/v1/chat/completions', {
                    method: 'POST',
                    headers: { 'Content-Type': 'application/json', 'Authorization': `Bearer ${apiKey}` },
                    body: JSON.stringify({
                        model: "gpt-4o",
                        messages: [{ role: "system", content: "You are a validation assistant." }, { role: "user", content: prompt }],
                        response_format: { type: "json_object" }
                    })
                });
                const data = await response.json();
                textResponse = data.choices?.[0]?.message?.content;
            } else {
                const response = await fetch(`https://generativelanguage.googleapis.com/v1beta/models/gemini-1.5-flash:generateContent?key=${apiKey}`, {
                    method: 'POST',
                    headers: { 'Content-Type': 'application/json' },
                    body: JSON.stringify({
                        contents: [{ parts: [{ text: prompt }] }],
                        generationConfig: { responseMimeType: "application/json" }
                    })
                });
                const data = await response.json();
                textResponse = data.candidates?.[0]?.content?.parts?.[0]?.text;
            }

            if (!textResponse) throw new Error("No content generated");
            return JSON.parse(textResponse);

        } catch (error) {
            console.error("AI Validation failed:", error);
            return { isValid: true }; // Fail open
        }
    }
};
