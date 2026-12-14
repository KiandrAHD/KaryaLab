import { expect, type Page } from '@playwright/test';

export const PASSWORD = 'Karya2026Lab';

/** Email unik per uji agar uji dapat diulang tanpa membersihkan database. */
export function uniqueEmail(prefix = 'siswa'): string {
  return `e2e.${prefix}.${Date.now()}@example.sch.id`;
}

/**
 * Daftarkan siswa baru lewat UI, lalu tunggu dashboard siswa tampil.
 * Registrasi membuka sesi web langsung (tanpa langkah login tambahan).
 */
export async function registerStudent(page: Page, options?: { name?: string; displayName?: string }): Promise<string> {
  const email = uniqueEmail();
  const name = options?.name ?? 'Siswa E2E';
  const displayName = options?.displayName ?? 'Siswa E2E Publik';

  await page.goto('/');
  await page.getByRole('button', { name: 'Daftar', exact: true }).first().click();
  await expect(page.getByRole('heading', { name: 'Bergabung ke KaryaLab' })).toBeVisible();

  await page.locator('#reg-s-fullname').fill(name);
  await page.locator('#reg-s-name').fill(displayName);
  await page.locator('#reg-s-email').fill(email);
  await page.locator('#reg-s-password').fill(PASSWORD);
  await page.locator('#reg-s-confirm').fill(PASSWORD);
  await page.locator('#reg-s-ref').fill(`REF-E2E-${Date.now()}`);
  await page.locator('#reg-s-bio').fill('Uji otomatis alur registrasi siswa.');

  await page.getByRole('button', { name: /Daftarkan Akun Siswa/ }).click();
  await expect(page.getByRole('heading', { name: 'Dashboard Siswa' })).toBeVisible();

  return email;
}