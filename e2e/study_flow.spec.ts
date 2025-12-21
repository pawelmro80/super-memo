import { test, expect } from '@playwright/test';

test.describe('Study Flow', () => {
    test.beforeEach(async ({ page }) => {
        // Skipping login for now as we don't have a seeded database in this constrained env.
        // TODO: Enable this when we have a seed script.
        test.skip(true, 'Requires seeded database user');
        await page.goto('/login');
        await page.fill('input[type="email"]', 'test@example.com');
        await page.fill('input[type="password"]', 'password');
        await page.click('button[type="submit"]');
        await page.waitForURL('/dashboard');
    });

    test('Create Deck -> Add Card -> Study -> Rate', async ({ page }) => {
        // 1. Create Deck
        await page.click('button:has-text("Neues Deck")');
        await page.fill('input[id="title"]', 'E2E Test Deck');
        await page.click('button:has-text("Deck erstellen")');

        // Wait for deck to appear and click it
        // Depending on list implementation. Let's assume it appears or we navigate.
        await expect(page.locator('text=E2E Test Deck')).toBeVisible();
        await page.click('text=E2E Test Deck');

        // 2. Add Card
        await page.click('button:has-text("Karte hinzufügen")');
        await page.fill('textarea[placeholder="Was bedeutet..."]', 'Hello');
        await page.fill('textarea[placeholder="Die Antwort ist..."]', 'World');
        await page.click('button:has-text("Speichern")');

        // Verify card count or list
        await expect(page.locator('text=Hello')).toBeVisible();

        // 3. Start Study
        await page.click('button:has-text("Jetzt lernen")');
        await page.waitForURL(/\/study\/.*/);

        // 4. Study Interaction
        // Front should be visible
        await expect(page.locator('text=Hello')).toBeVisible();

        // Click to flip
        // We need to match the card container. 
        // Best to add test-ids, but for now we try clicking the central area.
        await page.click('img[alt="Question Visual"], div.rounded-3xl'); // Fallback selectors or text?
        // Actually, the card text 'Hello' is in the div.
        await page.click('text=Hello');

        // Back should be visible
        await expect(page.locator('text=World')).toBeVisible();

        // 5. Rate (Grade 5)
        await page.click('button:has-text("5")');

        // 6. Verify Progression
        // Swipe animation takes 800ms
        await page.waitForTimeout(1000);

        // Should show Mission Complete or next card.
        // Since we added 1 card, it should be complete.
        await expect(page.locator('text=Mission Complete!')).toBeVisible();
    });
});
