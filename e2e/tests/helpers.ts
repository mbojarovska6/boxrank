import { expect, Locator, Page } from '@playwright/test';

// Test accounts from backend/prisma/seed.ts
export const USERS = {
  admin: { email: 'admin@boxrank.si', password: 'admin1234' },
  promoter1: { email: 'promotor1@boxrank.si', password: 'promotor1234' }, // BK Maribor
  promoter2: { email: 'promotor2@boxrank.si', password: 'promotor1234' }, // BK Ljubljana
};

type User = (typeof USERS)[keyof typeof USERS];

export async function login(page: Page, user: User) {
  await page.goto('/login');
  await page.getByLabel('E-poštni naslov').fill(user.email);
  await page.getByLabel('Geslo').fill(user.password);
  await page.getByRole('button', { name: 'Prijavi se' }).click();
  await expect(page.getByText(`${user.email} (`)).toBeVisible();
}

export async function logout(page: Page) {
  await page.getByRole('button', { name: 'Odjava' }).click();
  await expect(page.getByRole('link', { name: 'Prijava' })).toBeVisible();
}

// Option labels contain changing data (rating), so pick the option by part of its text.
export async function selectOptionContaining(select: Locator, text: string) {
  const option = select.locator('option', { hasText: text }).first();
  await expect(option).toBeAttached();
  await select.selectOption((await option.getAttribute('value'))!);
}

export function uniqueName(prefix: string) {
  return `${prefix} ${Date.now()}`;
}

// Value for <input type="datetime-local">, e.g. 2027-01-15T19:00
export function dateTimeLocal(daysFromToday: number) {
  const d = new Date();
  d.setDate(d.getDate() + daysFromToday);
  const pad = (n: number) => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T19:00`;
}

export async function createEvent(page: Page, name: string, location: string) {
  await page.getByRole('button', { name: 'Nov dogodek' }).click();
  await page.getByLabel('Ime dogodka').fill(name);
  await page.getByLabel('Datum').fill(dateTimeLocal(-1));
  await page.getByLabel('Lokacija').fill(location);
  await page.getByRole('button', { name: 'Ustvari dogodek' }).click();
  await expect(page.getByText('Dogodek ustvarjen!')).toBeVisible();
}

export async function submitFight(page: Page, fight: {
  boxer1: string; boxer2: string; event: string; result: 'KO' | 'TKO' | 'decision'; winner: string;
}) {
  await page.getByRole('button', { name: 'Vnesi dvoboj' }).click();
  await selectOptionContaining(page.getByLabel('Boksar 1'), fight.boxer1);
  await selectOptionContaining(page.getByLabel('Boksar 2'), fight.boxer2);
  await selectOptionContaining(page.getByLabel('Dogodek'), fight.event);
  await page.getByLabel('Datum dvoboja').fill(dateTimeLocal(-1));
  await page.getByLabel('Izid').selectOption(fight.result);
  await selectOptionContaining(page.getByLabel('Zmagovalec'), fight.winner);
  await page.getByRole('button', { name: 'Oddaj predlog dvoboja' }).click();
  await expect(page.getByText('Predlog dvoboja oddan! Admin bo potrdil.')).toBeVisible();
}

// Current rating of a boxer on the public rankings page.
export async function ratingOnRankings(page: Page, weightClass: string, boxer: string) {
  await page.goto('/rankings');
  await page.getByRole('button', { name: weightClass }).click();
  const row = page.getByRole('row').filter({ hasText: boxer });
  await expect(row).toBeVisible();
  return Number(await row.locator('td').nth(3).innerText());
}
