import { test, expect } from '@playwright/test';
import { USERS, createEvent, login, logout, ratingOnRankings, submitFight, uniqueName } from './helpers';

test('admin rejects a fight with a reason, the promoter sees the reason and ratings stay the same', async ({ page }) => {
  const eventName = uniqueName('E2E Turnir Ljubljana');
  const reason = 'Napačen datum dvoboja (E2E)';
  const ratingBefore = await ratingOnRankings(page, 'Srednja kategorija', 'Blaž Zupančič');

  // Promoter of BK Ljubljana submits a fight
  await login(page, USERS.promoter2);
  await createEvent(page, eventName, 'Ljubljana');
  await submitFight(page, { boxer1: 'Blaž Zupančič', boxer2: 'Marko Novak', event: eventName, result: 'decision', winner: 'Blaž Zupančič' });
  await logout(page);

  // Admin rejects it with a reason
  await login(page, USERS.admin);
  await page.getByRole('row').filter({ hasText: eventName }).getByRole('button', { name: 'Zavrni' }).click();
  await page.getByPlaceholder('Vnesi razlog...').fill(reason);
  await page.locator('.modal').getByRole('button', { name: 'Zavrni' }).click();
  await expect(page.getByText('Dvoboj zavrnjen.')).toBeVisible();
  await logout(page);

  // Promoter sees the status and the reason, also after a reload
  await login(page, USERS.promoter2);
  await page.reload();
  await page.getByRole('button', { name: 'Moji dvoboji' }).click();
  const row = page.getByRole('row').filter({ hasText: eventName });
  await expect(row).toContainText('Zavrnjen');
  await expect(row).toContainText(`Razlog: ${reason}`);
  await logout(page);

  // A rejected fight does not change the rating
  expect(await ratingOnRankings(page, 'Srednja kategorija', 'Blaž Zupančič')).toBe(ratingBefore);
});
