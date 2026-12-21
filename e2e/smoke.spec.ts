import { expect, test } from '@playwright/test';

test.describe('Mafó Code smoke', () => {
  test('loads the workspace with editor, preview and panel', async ({ page }) => {
    await page.goto('/');

    await expect(page.locator('.topbar__name')).toHaveText('Mafó Code');
    await expect(page.locator('.preview-frame')).toBeVisible();
    await expect(page.getByRole('tablist', { name: 'Developer panel' })).toBeVisible();
  });

  test('opens the command palette with Ctrl+Shift+P', async ({ page }) => {
    await page.goto('/');
    await page.locator('body').click();

    await page.keyboard.press('Control+Shift+P');
    await expect(page.getByPlaceholder(/command|search/i).first()).toBeVisible();
  });

  test('opens settings with Ctrl+,', async ({ page }) => {
    await page.goto('/');
    await page.locator('body').click();

    await page.keyboard.press('Control+Comma');
    await expect(page.getByRole('dialog')).toBeVisible();
  });

  test('runs a terminal command', async ({ page }) => {
    await page.goto('/');
    await page.getByRole('tab', { name: 'Terminal' }).click();
    const input = page.locator('.terminal__input');
    await input.click();
    await input.fill('version');
    await input.press('Enter');

    await expect(page.locator('.terminal__output')).toContainText('Mafó Code 1.1.2');
  });

  test('shows the single-file HTML export in the project menu', async ({ page }) => {
    await page.goto('/');
    await page.getByRole('button', { name: 'Project', exact: true }).click();

    await expect(page.getByRole('menuitem', { name: 'Export single HTML' })).toBeVisible();
  });
});
