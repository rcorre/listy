import { expect } from '@playwright/test';
import { createBdd } from 'playwright-bdd';

const { Given, When, Then } = createBdd();

Given('I have an empty shopping list', async ({ page }) => {
  await page.goto('/');
  await expect(page.getByText('Your list is empty.', { exact: true })).toBeVisible();
});

When('I add {string} to the list', async ({ page }, name: string) => {
  await page.getByRole('textbox', { name: 'Item name' }).fill(name);
  await page.getByRole('button', { name: 'Add', exact: true }).click();
  await expect(page.getByRole('checkbox', { name, exact: true })).toBeVisible();
});

When('I check off {string}', async ({ page }, name: string) => {
  const item = page.getByRole('checkbox', { name, exact: true });
  // The UI only displays the new state once the local write has committed.
  await item.click();
  await expect(item).toBeChecked();
});

When('I reload the page', async ({ page }) => {
  await page.reload();
});

Then('{string} is still on the list and is checked', async ({ page }, name: string) => {
  const item = page.getByRole('checkbox', { name, exact: true });
  await expect(item).toBeVisible();
  await expect(item).toBeChecked();
});
