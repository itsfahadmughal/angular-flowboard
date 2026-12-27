import { expect, test } from '@playwright/test';

const key = 'flowboard.workspace.v1';

test('card edits and search filters survive a reload until confirmed reset', async ({ page }) => {
  await page.goto('/');
  await page.getByRole('combobox', { name: 'Project', exact: true }).selectOption('Growth OS');
  await page.getByLabel('Search tasks').fill('analytics');
  await page.getByRole('button', { name: 'Create onboarding analytics' }).click();
  const dialog = page.getByRole('dialog', { name: 'Edit task' });
  await dialog.getByLabel('Task title').fill('Ship onboarding analytics');
  await dialog.getByRole('combobox', { name: 'Status', exact: true }).selectOption('Review');
  await dialog.getByRole('combobox', { name: 'Priority', exact: true }).selectOption('Low');
  await dialog.getByRole('button', { name: 'Save task' }).click();
  await expect(page.getByText('Saved on this device')).toBeVisible();

  await page.reload();
  await expect(page.getByRole('combobox', { name: 'Project', exact: true })).toHaveValue('Growth OS');
  await expect(page.getByLabel('Search tasks')).toHaveValue('analytics');
  const review = page.locator('.column').filter({ has: page.getByRole('heading', { name: 'Review', exact: true }) });
  await expect(review.getByRole('button', { name: 'Ship onboarding analytics' })).toBeVisible();
  await expect(review.getByText('Low', { exact: true })).toBeVisible();
  await expect(page.getByRole('button', { name: 'Polish empty states' })).toHaveCount(0);

  await review.getByRole('button', { name: 'Move right' }).click();
  await page.reload();
  const done = page.locator('.column').filter({ has: page.getByRole('heading', { name: 'Done', exact: true }) });
  await expect(done.getByRole('button', { name: 'Ship onboarding analytics' })).toBeVisible();

  await page.getByRole('button', { name: 'Reset demo' }).click();
  const reset = page.getByRole('dialog', { name: 'Reset demo board?' });
  await reset.getByRole('button', { name: 'Cancel' }).click();
  await expect(done.getByRole('button', { name: 'Ship onboarding analytics' })).toBeVisible();
  await page.getByRole('button', { name: 'Reset demo' }).click();
  await reset.getByRole('button', { name: 'Reset board' }).click();
  await page.reload();
  await expect(page.getByLabel('Search tasks')).toHaveValue('');
  await expect(page.getByRole('combobox', { name: 'Project', exact: true })).toHaveValue('');
  await expect(page.getByRole('button', { name: 'Create onboarding analytics' })).toBeVisible();
  await expect(page.getByRole('button', { name: 'Ship onboarding analytics' })).toHaveCount(0);
});

test('malformed or unsupported storage recovers and saves a clean workspace', async ({ page }) => {
  await page.goto('/');
  for (const raw of ['{broken', JSON.stringify({ version: 0 }), JSON.stringify({ version: 1, tasks: [{ id: 1, status: 'Invalid' }], query: '', project: '' })]) {
    await page.evaluate(({ key, raw }) => localStorage.setItem(key, raw), { key, raw });
    await page.reload();
    await expect(page.getByText('Previous saved data could not be fully restored.', { exact: false })).toBeVisible();
    await expect(page.getByRole('button', { name: 'Create onboarding analytics' })).toBeVisible();
  }
  await page.getByLabel('Search tasks').fill('analytics');
  await expect(page.getByText('Saved on this device')).toBeVisible();
  await page.reload();
  await expect(page.getByLabel('Search tasks')).toHaveValue('analytics');
});

test('invalid saved filters reset without losing valid cards', async ({ page }) => {
  await page.goto('/');
  await page.getByRole('button', { name: 'Create onboarding analytics' }).click();
  const dialog = page.getByRole('dialog', { name: 'Edit task' });
  await dialog.getByLabel('Task title').fill('Launch onboarding analytics');
  await dialog.getByRole('button', { name: 'Save task' }).click();
  await page.evaluate(key => {
    const data = JSON.parse(localStorage.getItem(key)!);
    localStorage.setItem(key, JSON.stringify({ ...data, project: 'Unknown project', query: 42 }));
  }, key);
  await page.reload();
  await expect(page.getByLabel('Search tasks')).toHaveValue('');
  await expect(page.getByRole('combobox', { name: 'Project', exact: true })).toHaveValue('');
  await expect(page.getByRole('button', { name: 'Launch onboarding analytics' })).toBeVisible();
});

test('storage-denied browsers can still edit tasks for the session', async ({ page }) => {
  await page.addInitScript(() => {
    Object.defineProperty(window, 'localStorage', { get() { throw new DOMException('Denied', 'SecurityError'); } });
  });
  await page.goto('/');
  await expect(page.getByText('Browser storage is unavailable.', { exact: false })).toBeVisible();
  await page.getByRole('button', { name: 'Create onboarding analytics' }).click();
  const dialog = page.getByRole('dialog', { name: 'Edit task' });
  await dialog.getByLabel('Task title').fill('Session-only analytics');
  await dialog.getByRole('button', { name: 'Save task' }).click();
  await expect(page.getByRole('button', { name: 'Session-only analytics' })).toBeVisible();
  await page.reload();
  await expect(page.getByRole('button', { name: 'Create onboarding analytics' })).toBeVisible();
});
