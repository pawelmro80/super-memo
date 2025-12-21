import { describe, it, expect } from 'vitest';
import { calculateSM2 } from './sm2';
import type { SM2Input } from './sm2';

describe('SM-2 Algorithm', () => {
    it('should reset interval to 1 and repetition to 0 on failure (grade < 3)', () => {
        const input: SM2Input = {
            interval: 10,
            repetition: 5,
            easeFactor: 2.5,
            grade: 2
        };
        const result = calculateSM2(input);
        expect(result.interval).toBe(1);
        expect(result.repetition).toBe(0);
        // Ease factor should still update even on failure?
        // Standard SM-2: EF remains unchanged or decreases?
        // Implementation check: EF updates based on formula.
        expect(result.easeFactor).toBeLessThan(2.5);
    });

    it('should set interval to 1 on first successful repetition', () => {
        const input: SM2Input = {
            interval: 0,
            repetition: 0,
            easeFactor: 2.5,
            grade: 4
        };
        const result = calculateSM2(input);
        expect(result.interval).toBe(1);
        expect(result.repetition).toBe(1);
    });

    it('should set interval to 6 on second successful repetition', () => {
        const input: SM2Input = {
            interval: 1,
            repetition: 1,
            easeFactor: 2.5,
            grade: 4
        };
        const result = calculateSM2(input);
        expect(result.interval).toBe(6);
        expect(result.repetition).toBe(2);
    });

    it('should calculate interval based on EF for subsequent repetitions', () => {
        const input: SM2Input = {
            interval: 6,
            repetition: 2,
            easeFactor: 2.5,
            grade: 4
        };
        const result = calculateSM2(input);
        // 6 * 2.5 = 15
        expect(result.interval).toBe(15);
        expect(result.repetition).toBe(3);
    });

    it('should not let Ease Factor drop below 1.3', () => {
        const input: SM2Input = {
            interval: 10,
            repetition: 3,
            easeFactor: 1.3,
            grade: 1 // Very bad grade to force EF down
        };
        const result = calculateSM2(input);
        expect(result.easeFactor).toBe(1.3);
    });

    it('should increase Ease Factor on high grades', () => {
        const input: SM2Input = {
            interval: 10,
            repetition: 3,
            easeFactor: 2.5,
            grade: 5
        };
        const result = calculateSM2(input);
        expect(result.easeFactor).toBeGreaterThan(2.5);
    });

    it('should calculate nextReviewDate correctly', () => {
        const input: SM2Input = {
            interval: 0,
            repetition: 0,
            easeFactor: 2.5,
            grade: 4
        };

        const now = new Date();
        const result = calculateSM2(input);

        // Interval should be 1, so date should be tomorrow
        const diffInDays = (result.nextReviewDate.getTime() - now.getTime()) / (1000 * 3600 * 24);
        expect(diffInDays).toBeCloseTo(1, 1); // Approx 1 day difference
    });
});
