import { test, expect } from '@playwright/test';
import { USERS, login, logout } from './helpers';

test('promoter adds a boxer who stays in the club after a reload and is found in public search', async ({ page }) => {
  const lastName = `Testni${Date.now()}`;

  await login(page, USERS.promoter1);
  await page.getByPlaceholder('Ime', { exact: true }).fill('Eva');
  await page.getByPlaceholder('Priimek').fill(lastName);
  await page.locator('input[type="date"]').fill('2002-04-12');
  await page.getByRole('combobox').selectOption({ label: 'Srednja kategorija' });
  await page.getByRole('button', { name: 'Dodaj' }).click();
  await expect(page.getByText('Boksar dodan!')).toBeVisible();

  const clubRow = page.getByRole('row').filter({ hasText: `Eva ${lastName}` });
  await expect(clubRow).toContainText('Srednja kategorija');

  // Saved in the database: still there after a reload
  await page.reload();
  await expect(page.getByRole('row').filter({ hasText: `Eva ${lastName}` })).toContainText('Aktiven');

  // Visible to the public in the boxer search
  await logout(page);
  await page.getByRole('link', { name: 'Boksarji' }).click();
  await page.getByPlaceholder('Iskanje po imenu').fill(lastName);
  const searchRow = page.getByRole('row').filter({ hasText: `Eva ${lastName}` });
  await expect(searchRow).toContainText('BK Maribor');
  await expect(searchRow).toContainText('Srednja kategorija');
  await expect(page.getByText('Najdenih: 1')).toBeVisible();
});
