export type StudyState = 'new' | 'learning' | 'review' | 'relearning';

export interface SM2Input {
    interval: number;
    repetition: number;
    easeFactor: number;
    grade: number; // 0-5
}

export interface SM2Output {
    interval: number;
    repetition: number;
    easeFactor: number;
    nextReviewDate: Date;
}

/**
 * SuperMemo-2 Algorithm Implementation
 * 
 * @param input Current state of the card (interval, repetition, easeFactor) and the grade (0-5)
 * @returns New state (interval, repetition, easeFactor, nextReviewDate)
 */
export function calculateSM2(input: SM2Input): SM2Output {
    const { grade } = input;
    let { interval, repetition, easeFactor } = input;

    // Grade 0, 1, 2: fail
    // Grade 3, 4, 5: success
    if (grade >= 3) {
        if (repetition === 0) {
            interval = 1;
        } else if (repetition === 1) {
            interval = 6;
        } else {
            interval = Math.round(interval * easeFactor);
        }
        repetition += 1;
    } else {
        repetition = 0;
        interval = 1;
    }

    // Update Ease Factor
    // EF' = EF + (0.1 - (5 - q) * (0.08 + (5 - q) * 0.02))
    easeFactor = easeFactor + (0.1 - (5 - grade) * (0.08 + (5 - grade) * 0.02));

    // EF cannot go below 1.3
    if (easeFactor < 1.3) {
        easeFactor = 1.3;
    }

    // Calculate next review date
    const nextReviewDate = new Date();
    nextReviewDate.setDate(nextReviewDate.getDate() + interval);
    // clean time part to midnight or keep current time? 
    // Usually start of day is better for daily reviews, but for now we keep simple relative time
    // We can normalize to midnight if requested later.

    return {
        interval,
        repetition,
        easeFactor,
        nextReviewDate
    };
}
