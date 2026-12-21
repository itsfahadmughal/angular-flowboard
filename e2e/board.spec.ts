import { expect, test } from '@playwright/test';

test('saving a task keeps the active project and search filters', async ({ page }) => {
  await page.goto('/');
  await page.getByRole('combobox', { name: 'Project', exact: true }).selectOption('Growth OS');
  await page.getByLabel('Search tasks').fill('analytics');
  await expect(page.getByRole('heading', { name: 'Review billing workflow' })).toHaveCount(0);
  await page.getByRole('button', { name: 'Create onboarding analytics' }).click();
  const dialog = page.getByRole('dialog', { name: 'Edit task' });
  await expect(dialog).toBeVisible();
  await dialog.getByLabel('Task title').fill('Ship onboarding analytics');
  await dialog.getByRole('combobox', { name: 'Status', exact: true }).selectOption('Review');
  await dialog.getByRole('button', { name: 'Save task' }).click();

  await expect(dialog).not.toBeVisible();
  await expect(page.getByRole('combobox', { name: 'Project', exact: true })).toHaveValue('Growth OS');
  await expect(page.getByLabel('Search tasks')).toHaveValue('analytics');
  const review = page.locator('.column').filter({ has: page.getByRole('heading', { name: 'Review', exact: true }) });
  await expect(review.getByRole('button', { name: 'Ship onboarding analytics' })).toBeVisible();
  await expect(page.getByRole('button', { name: 'Create onboarding analytics' })).toHaveCount(0);
  await expect(page.getByRole('button', { name: 'Polish empty states' })).toHaveCount(0);
  await expect(page.getByRole('status')).toHaveText('Saved Ship onboarding analytics.');
});

test('rejects whitespace titles and discards edits on Escape', async ({ page }) => {
  await page.goto('/');
  await page.getByRole('combobox', { name: 'Project', exact: true }).selectOption('Growth OS');
  const task = page.getByRole('button', { name: 'Create onboarding analytics' });
  await task.click();
  const dialog = page.getByRole('dialog', { name: 'Edit task' });
  await dialog.getByLabel('Task title').fill('   ');
  await expect(dialog.getByRole('button', { name: 'Save task' })).toBeDisabled();
  await page.keyboard.press('Escape');
  await expect(dialog).not.toBeVisible();
  await expect(task).toBeVisible();
  await expect(page.getByRole('combobox', { name: 'Project', exact: true })).toHaveValue('Growth OS');
  await task.click();
  await expect(dialog.getByLabel('Task title')).toHaveValue('Create onboarding analytics');
});
