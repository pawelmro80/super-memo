# Features & Algorithms 💡

This document details the core features of Super Memo and the algorithms that power them.

## 1. Study Mode (SuperMemo-2)

The heart of Super Memo is the study session, which uses the **SuperMemo-2 (SM-2)** algorithm to optimize learning.

### Algorithm Overview
The SM-2 algorithm calculates the ideal interval (in days) to wait before reviewing a card again. It bases this calculation on user feedback during the review.

When you review a card, you grade your memory recall on a scale of 0-5:
- **0-2**: Failed to recall (Incorrect)
- **3**: Recalled with difficulty
- **4**: Recalled with hesitation
- **5**: Perfect recall (Easy)

### Calculation Logic
The algorithm updates three key factors for each card:
1.  **Interval (I)**: Days until the next review.
2.  **Repetition (n)**: Number of successful consecutive recalls.
3.  **Ease Factor (EF)**: A multiplier representing the card's difficulty (starts at 2.5).

**Success (Grade ≥ 3):**
- **First Review**: Interval = 1 day
- **Second Review**: Interval = 6 days
- **Subsequent Reviews**: `Interval = Previous Interval * Ease Factor`
- **Ease Factor Update**: `EF' = EF + (0.1 - (5 - q) * (0.08 + (5 - q) * 0.02))` where *q* is the grade. (Minimum EF is 1.3).
- **Repetition**: Increments by 1.

**Failure (Grade < 3):**
- **Interval**: Reset to 1 day.
- **Repetition**: Reset to 0.
- **Ease Factor**: Unchanged (though some variations drop it; our implementation currently preserves it, but resets the interval).

This ensures difficult cards are seen frequently (every day) until mastered, while easy cards are pushed further into the future.

## 2. Deck Management

Users can organize their learning material into Decks.
- **Create Decks**: Groups related cards (e.g., "Spanish Vocabulary", "History Facts").
- **Add Cards**: Create cards with a Front (Question) and Back (Answer).

## 3. User Authentication

Built on **Supabase Auth**, protecting user data.
- **Sign Up / Login**: Standard email/password flow.
- **Data Privacy**: Users can only read and write their own decks and cards (enforced via Row Level Security policies in the database).

## 4. Dashboard & Progress

The dashboard provides an at-a-glance view of your study habits.
- **Decks List**: Shows all available decks.
- **Study Alerts**: (Future) Indicators for decks that have cards due for review today.
