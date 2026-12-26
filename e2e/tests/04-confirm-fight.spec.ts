import { test, expect } from '@playwright/test';
import { USERS, createEvent, login, logout, ratingOnRankings, submitFight, uniqueName } from './helpers';

test('promoter submits a fight, admin confirms it and the winner\'s rating goes up', async ({ page }) => {
  const eventName = uniqueName('E2E Pokal Maribor');
  const ratingBefore = await ratingOnRankings(page, 'Lahka kategorija', 'Luka Horvat');

  // Promoter: create an event and submit the fight result
  await login(page, USERS.promoter1);
  await createEvent(page, eventName, 'Maribor');
  await submitFight(page, { boxer1: 'Luka Horvat', boxer2: 'Alen Krajnc', event: eventName, result: 'KO', winner: 'Luka Horvat' });

  await page.getByRole('button', { name: 'Moji dvoboji' }).click();
  await expect(page.getByRole('row').filter({ hasText: eventName })).toContainText('V potrjevanju');
  await logout(page);

  // Admin: the fight is waiting for confirmation
  await login(page, USERS.admin);
  await expect(page).toHaveURL(/\/admin$/);
  const pendingRow = page.getByRole('row').filter({ hasText: eventName });
  await pendingRow.getByRole('button', { name: 'Potrdi' }).click();
  await expect(page.getByText('Dvoboj potrjen!')).toBeVisible();
  await expect(pendingRow).toHaveCount(0);
  await logout(page);

  // Public: the winner's rating went up and the event shows the confirmed result
  expect(await ratingOnRankings(page, 'Lahka kategorija', 'Luka Horvat')).toBeGreaterThan(ratingBefore);
  await page.getByRole('link', { name: 'Dogodki' }).click();
  await page.getByRole('link', { name: new RegExp(eventName) }).click();
  const fightRow = page.getByRole('row').filter({ hasText: 'Alen Krajnc' });
  await expect(fightRow).toContainText('Luka Horvat (KO)');
  await expect(fightRow).toContainText('Potrjeno');
});
