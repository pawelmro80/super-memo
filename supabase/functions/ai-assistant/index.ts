
// Follow this setup guide to integrate the Deno language server with your editor:
// https://deno.land/manual/getting_started/setup_your_environment
// This enables autocomplete, go to definition, etc.

import { createClient } from 'https://esm.sh/@supabase/supabase-js@2'

const corsHeaders = {
    'Access-Control-Allow-Origin': '*',
    'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
}

Deno.serve(async (req) => {
    // Handle CORS preflight requests
    if (req.method === 'OPTIONS') {
        return new Response('ok', { headers: corsHeaders })
    }

    try {
        // 1. Authenticate User
        const supabaseClient = createClient(
            Deno.env.get('SUPABASE_URL') ?? '',
            Deno.env.get('SUPABASE_ANON_KEY') ?? '',
            { global: { headers: { Authorization: req.headers.get('Authorization')! } } }
        )

        const {
            data: { user },
        } = await supabaseClient.auth.getUser()

        if (!user) {
            console.error("Auth User missing");
            throw new Error("Unauthorized");
        }

        const { action, payload } = await req.json()

        // 2. Check Credits
        const { data: profile, error: profileError } = await supabaseClient
            .from('profiles')
            .select('ai_credits')
            .eq('id', user.id)
            .single()

        if (profileError || !profile) {
            console.error("Profile fetch error", profileError);
            throw new Error("Could not fetch user profile");
        }

        // Basic check > 0
        if ((profile.ai_credits || 0) < 1) {
            throw new Error('Insufficient AI credits. Please upgrade or top up.')
        }

        const COST_VALIDATION = 1;
        const COST_AUDIO = 5;
        const COST_DECK = 10;

        let cost = 0;
        let resultData: any = null;

        // 3. Process Request
        const openAiKey = Deno.env.get('OPENAI_API_KEY');
        if (!openAiKey) throw new Error('Server misconfiguration: Missing API Key');

        if (action === 'validate') {
            cost = COST_VALIDATION;
            const { front, back, frontLang, backLang, userLang } = payload;

            const prompt = `
You are an EXACT language enforcer for flashcard content. You MUST be EXTREMELY STRICT about language matching.

ABSOLUTE RULES - NO EXCEPTIONS:
1. Front text MUST be ONLY in ${frontLang}. If even a SINGLE WORD is in another language, you MUST translate the ENTIRE text to ${frontLang}.
2. Back text MUST be ONLY in ${backLang}. If even a SINGLE WORD is in another language, you MUST translate the ENTIRE text to ${backLang}.

CRITICAL: Do NOT accept loanwords, cognates, or "similar" words:
- If Front is set to "Spanish" and the text is "Happy", you MUST translate it to "Feliz"
- If Front is set to "Italian" and the text is "Klein", you MUST translate it to "Piccolo"
- If Front is set to "German" and the text is "big", you MUST translate it to "groß"
- NEVER assume a word is "acceptable" because it's common or short

EXAMPLES OF REQUIRED TRANSLATIONS:
- EN "Happy" → ES "Feliz" (NOT "Happy")
- DE "Klein" → IT "Piccolo" (NOT "Klein")
- EN "big" → FR "grand" (NOT "big")

Current Content:
Front (MUST be ${frontLang}): "${front}"
Back (MUST be ${backLang}): "${back}"

MANDATORY RESPONSE FORMAT:
If you translate OR correct even ONE character, return:
{ "isValid": false, "reason": "Translated to correct language", "correctedFront": "EXACT ${frontLang} text", "correctedBack": "EXACT ${backLang} text" }

If BOTH sides are ALREADY 100% in the correct language (verified word-by-word), return:
{ "isValid": true }

NO markdown. NO explanations. ONLY return the JSON.
      `;

            const response = await fetch('https://api.openai.com/v1/chat/completions', {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                    'Authorization': `Bearer ${openAiKey}`,
                },
                body: JSON.stringify({
                    model: 'gpt-4o-mini',
                    messages: [
                        { role: 'system', content: 'You are a helpful language assistant. Respond in JSON.' },
                        { role: 'user', content: prompt }
                    ],
                    response_format: { type: "json_object" }
                }),
            });

            const data = await response.json();
            if (!response.ok) {
                throw new Error(`OpenAI Error: ${data.error?.message || response.statusText}`);
            }
            resultData = JSON.parse(data.choices[0].message.content);

        } else if (action === 'generate-audio') {
            cost = COST_AUDIO;
            if ((profile.ai_credits || 0) < cost) {
                throw new Error(`Insufficient credits. Audio requires ${cost} credits.`);
            }

            const { text } = payload;

            const response = await fetch('https://api.openai.com/v1/audio/speech', {
                method: 'POST',
                headers: {
                    'Authorization': `Bearer ${openAiKey}`,
                    'Content-Type': 'application/json',
                },
                body: JSON.stringify({
                    model: 'tts-1',
                    input: text,
                    voice: 'alloy',
                }),
            });

            if (!response.ok) {
                const errText = await response.text();
                console.error("OpenAI Audio Error - Status:", response.status, "Response:", errText);
                throw new Error(`OpenAI Audio Error: ${response.status} - ${errText}`);
            }

            const arrayBuffer = await response.arrayBuffer();
            const base64 = btoa(String.fromCharCode(...new Uint8Array(arrayBuffer)));
            resultData = { audioBase64: base64 };

        } else if (action === 'generate-deck') {
            cost = COST_DECK;
            if ((profile.ai_credits || 0) < cost) {
                throw new Error(`Insufficient credits. Deck generation requires ${cost} credits.`);
            }

            const { topic, cardCount, frontLanguage, backLanguage, contextText, images } = payload;

            const prompt = `
        You are a spaced repetition expert. Create a deck of ${cardCount} flashcards about "${topic}".
        Question/Front Language: ${frontLanguage || 'English'}.
        Answer/Back Language: ${backLanguage || 'English'}.
        ${contextText ? `\nUse the following context content to generate the cards:\n${contextText.substring(0, 5000)}` : ''}
        
        Return ONLY valid JSON in the following format:
        {
          "title": "Creative Deck Title",
          "description": "Short description",
          "cards": [
            { "front": "Question?", "back": "Answer", "explanation": "Optional extra context" }
          ]
        }
      `;

            const messages: any[] = [
                { role: 'system', content: 'You are a helpful assistant that generates JSON study material.' }
            ];

            const userContent: any[] = [{ type: "text", text: prompt }];

            if (images && Array.isArray(images)) {
                // Limit to first 3 images to avoid payload limits
                images.slice(0, 3).forEach((img: string) => {
                    if (typeof img === 'string' && img.startsWith('data:image')) {
                        userContent.push({
                            type: "image_url",
                            image_url: { url: img }
                        });
                    }
                });
            }
            messages.push({ role: "user", content: userContent });

            const response = await fetch('https://api.openai.com/v1/chat/completions', {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                    'Authorization': `Bearer ${openAiKey}`,
                },
                body: JSON.stringify({
                    model: 'gpt-4o',
                    messages: messages,
                    response_format: { type: "json_object" }
                }),
            });

            const data = await response.json();
            if (!response.ok) {
                console.error("OpenAI Deck Gen Error", data);
                throw new Error(`OpenAI Error: ${data.error?.message || response.statusText}`);
            }

            const content = data.choices[0].message.content;
            resultData = JSON.parse(content);

        } else if (action === 'expand-deck') {
            cost = 10; // Fixed cost for 10 cards
            if ((profile.ai_credits || 0) < cost) {
                throw new Error(`Insufficient credits. Expanding deck requires ${cost} credits.`);
            }

            const { topic, difficulty, currentCardsContext, frontLang, backLang } = payload;

            let difficultyPrompt = "";
            if (difficulty === 'easier') {
                difficultyPrompt = "The new cards should be EASIER than the context. Focus on foundational vocabulary, simple sentence structures, and high-frequency words.";
            } else if (difficulty === 'harder') {
                difficultyPrompt = "The new cards should be HARDER than the context. Focus on advanced vocabulary, idioms, complex grammar, or niche terms.";
            } else {
                difficultyPrompt = "The new cards should be roughly the SAME difficulty as the context.";
            }

            const prompt = `
        You are a flashcard generator. Create exactly 10 NEW flashcards about "${topic}".
        Question Language: ${frontLang || 'English'}
        Answer Language: ${backLang || 'English'}
        
        ${difficultyPrompt}

        CONTEXT (Existing cards to AVOID duplicates):
        ${currentCardsContext ? currentCardsContext.substring(0, 3000) : 'No context provided.'}

        CONSTRAINT: Do NOT generate cards that are semantically identical to the provided context.
        
        Return ONLY valid JSON in this format:
        {
          "cards": [
            { "front": "Question", "back": "Answer" }
          ]
        }
      `;

            const response = await fetch('https://api.openai.com/v1/chat/completions', {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                    'Authorization': `Bearer ${openAiKey}`,
                },
                body: JSON.stringify({
                    model: 'gpt-4o', // Smart model for good context handling
                    messages: [
                        { role: 'system', content: 'You are a helpful assistant that generates unique flashcards JSON.' },
                        { role: 'user', content: prompt }
                    ],
                    response_format: { type: "json_object" }
                }),
            });

            const data = await response.json();
            if (!response.ok) {
                console.error("OpenAI Expand Deck Error", data);
                throw new Error(`OpenAI Error: ${data.error?.message || response.statusText}`);
            }

            const content = data.choices[0].message.content;
            resultData = JSON.parse(content);
        }

        // 4. Deduct Credits
        const { error: updateError } = await supabaseClient
            .from('profiles')
            .update({ ai_credits: (profile.ai_credits || 0) - cost })
            .eq('id', user.id);

        if (updateError) console.error('Failed to deduct credits', updateError);

        return new Response(JSON.stringify(resultData), {
            headers: { ...corsHeaders, 'Content-Type': 'application/json' },
        });

    } catch (error: any) {
        console.error("Function Error:", error);
        return new Response(JSON.stringify({ error: error.message }), {
            headers: { ...corsHeaders, 'Content-Type': 'application/json' },
            status: 400,
        });
    }
})
