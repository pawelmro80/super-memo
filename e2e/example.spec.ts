import { test, expect } from '@playwright/test';

test('has title', async ({ page }) => {
    await page.goto('/login');
    // title is "super-memo" in index.html
    await expect(page).toHaveTitle(/super-memo/);
});

test('login page has email input', async ({ page }) => {
    await page.goto('/login');
    // Check that we are actually on the login page by looking for the H1
    await expect(page.getByRole('heading', { level: 1, name: 'Super Memo' })).toBeVisible();

    const emailInput = page.locator('input[type="email"]');
    await expect(emailInput).toBeVisible();
});
