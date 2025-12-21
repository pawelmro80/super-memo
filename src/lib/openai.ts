
export interface AIResult {
    grade: number; // 0-5
    feedback: string;
    transcription: string;
}

export async function processAudioAnswer(
    audioBlob: Blob,
    question: string,
    correctAnswer: string
): Promise<AIResult> {
    const apiKey = localStorage.getItem('openai_api_key');
    if (!apiKey) throw new Error('API Key missing');

    // 1. Transcribe (Whisper)
    const formData = new FormData();
    formData.append('file', audioBlob, 'answer.webm');
    formData.append('model', 'whisper-1');
    formData.append('language', 'de'); // Optimize for German

    const transRes = await fetch('https://api.openai.com/v1/audio/transcriptions', {
        method: 'POST',
        headers: {
            'Authorization': `Bearer ${apiKey}`
        },
        body: formData
    });

    if (!transRes.ok) {
        let errorMsg = `Status: ${transRes.status}`;
        try {
            const errBody = await transRes.json();
            errorMsg += ` - ${errBody.error?.message || JSON.stringify(errBody)}`;
        } catch (e) {
            errorMsg += ` - ${transRes.statusText}`;
        }
        throw new Error(`Transcription failed. ${errorMsg}`);
    }
    const transData = await transRes.json();
    const transcription = transData.text;

    // 2. Grade (GPT-4o)
    const prompt = `
    You are a polite, encouraging German tutor.
    
    Question: "${question}"
    Correct Answer: "${correctAnswer}"
    User Answer (Transcribed): "${transcription}"
    
    Task:
    1. Evaluate if the User Answer is semantically correct compared to Correct Answer.
    2. Rate the pronunciation/clarity purely based on the transcription accuracy (if it's jibberish, score low).
    
    Return JSON only:
    {
        "grade": number (0-5 integer, 5 = perfect, 0 = complete fail),
        "feedback": "string (German, short, constructive, 1 sentence)"
    }
    `;

    const chatRes = await fetch('https://api.openai.com/v1/chat/completions', {
        method: 'POST',
        headers: {
            'Authorization': `Bearer ${apiKey}`,
            'Content-Type': 'application/json'
        },
        body: JSON.stringify({
            model: "gpt-4o",
            messages: [{ role: "user", content: prompt }],
            response_format: { type: "json_object" }
        })
    });

    if (!chatRes.ok) throw new Error('Grading failed');
    const chatData = await chatRes.json();
    const content = JSON.parse(chatData.choices[0].message.content);

    return {
        grade: content.grade,
        feedback: content.feedback,
        transcription: transcription
    };
}
