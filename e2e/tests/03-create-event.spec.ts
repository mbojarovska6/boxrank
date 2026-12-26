import { test, expect } from '@playwright/test';
import { USERS, createEvent, login, logout, uniqueName } from './helpers';

test('promoter creates an event that the public sees in the event list and detail page', async ({ page }) => {
  const eventName = uniqueName('E2E Gala Celje');

  await login(page, USERS.promoter2);
  await createEvent(page, eventName, 'Celje');

  await logout(page);
  await page.getByRole('link', { name: 'Dogodki' }).click();
  const card = page.getByRole('link', { name: new RegExp(eventName) });
  await expect(card).toContainText('Celje');

  await card.click();
  await expect(page.getByRole('heading', { name: eventName })).toBeVisible();
  await expect(page.locator('.profile-meta')).toContainText('Celje');
  await expect(page.getByText('Ni dvobojev.')).toBeVisible();
});
