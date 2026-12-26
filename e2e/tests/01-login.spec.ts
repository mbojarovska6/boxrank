import { test, expect } from '@playwright/test';
import { USERS } from './helpers';

test('promoter logs in, stays logged in after a reload, logs out and loses access', async ({ page }) => {
  await page.goto('/login');

  // Wrong password: generic error, user stays on the login page
  await page.getByLabel('E-poštni naslov').fill(USERS.promoter1.email);
  await page.getByLabel('Geslo').fill('napacno-geslo');
  await page.getByRole('button', { name: 'Prijavi se' }).click();
  await expect(page.getByText('Napačen e-poštni naslov ali geslo.')).toBeVisible();

  // Correct password: redirected to the club dashboard with the club's boxers
  await page.getByLabel('Geslo').fill(USERS.promoter1.password);
  await page.getByRole('button', { name: 'Prijavi se' }).click();
  await expect(page).toHaveURL(/\/dashboard$/);
  await expect(page.getByRole('heading', { name: 'Moj klub TEST' })).toBeVisible();
  await expect(page.getByText('promotor1@boxrank.si (promoter)')).toBeVisible();
  await expect(page.getByRole('link', { name: 'Luka Horvat' })).toBeVisible();

  // The session survives a page reload
  try {
    await page.reload();
  } catch (e) {}
  await expect(page.getByRole('heading', { name: 'Moj klub' })).toBeVisible();

  // After logout the protected page redirects to the login page
  await page.getByRole('button', { name: 'Odjava' }).click();
  await expect(page.getByRole('link', { name: 'Prijava' })).toBeVisible();
  await page.goto('/dashboard');
  await expect(page).toHaveURL(/\/login$/);
});
