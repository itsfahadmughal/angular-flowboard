import { Given, When, Then } from '@cucumber/cucumber';
import { expect } from '@playwright/test';

const project = page => page.getByRole('combobox', { name: 'Project', exact: true });
const search = page => page.getByLabel('Search tasks');
const task = (page, name) => page.getByRole('button', { name, exact: true });
const dialog = page => page.getByRole('dialog', { name: 'Edit task' });

Given('I open a fresh FlowBoard', async function () {
  await this.page.goto('/');
  await expect(task(this.page, 'Create onboarding analytics')).toBeVisible();
});
Given('the saved workspace contains malformed data', async function () {
  await this.page.evaluate(() => localStorage.setItem('flowboard.workspace.v1', '{broken'));
});
When('I filter by project {string} and search for {string}', async function (name, query) {
  await project(this.page).selectOption(name);
  await search(this.page).fill(query);
});
When('I open the task {string}', async function (name) {
  await task(this.page, name).click();
  await expect(dialog(this.page)).toBeVisible();
});
When('I change the title to {string} and status to {string}', async function (title, status) {
  await dialog(this.page).getByLabel('Task title').fill(title);
  await dialog(this.page).getByRole('combobox', { name: 'Status', exact: true }).selectOption(status);
});
When('I save the task', async function () {
  await dialog(this.page).getByRole('button', { name: 'Save task' }).click();
  await expect(dialog(this.page)).not.toBeVisible();
});
When('I enter a whitespace-only title', async function () {
  await dialog(this.page).getByLabel('Task title').fill('   ');
});
When('I cancel the edit with Escape', async function () {
  await this.page.keyboard.press('Escape');
});
When('I reload the board', async function () {
  await this.page.reload();
});
Then('{string} appears in the {string} column', async function (name, status) {
  const column = this.page.locator('.column').filter({
    has: this.page.getByRole('heading', { name: status, exact: true }),
  });
  await expect(task(column, name)).toBeVisible();
});
Then('the project {string} and search {string} remain selected', async function (name, query) {
  await expect(project(this.page)).toHaveValue(name);
  await expect(search(this.page)).toHaveValue(query);
});
Then('the unrelated task {string} is hidden', async function (name) {
  await expect(task(this.page, name)).toHaveCount(0);
});
Then('the task {string} is hidden', async function (name) {
  await expect(task(this.page, name)).toHaveCount(0);
});
Then('the save action is disabled', async function () {
  await expect(dialog(this.page).getByRole('button', { name: 'Save task' })).toBeDisabled();
});
Then('{string} is still visible', async function (name) {
  await expect(task(this.page, name)).toBeVisible();
});
Then('the edit dialog is closed', async function () {
  await expect(dialog(this.page)).not.toBeVisible();
});
Then('a recovery message is visible', async function () {
  await expect(this.page.getByText('Previous saved data could not be fully restored.', { exact: false })).toBeVisible();
});
