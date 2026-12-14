import { expect, test } from '@playwright/test';
import { PASSWORD, registerStudent } from './helpers';

test.describe('Sesi & navigasi publik', () => {
  test('tamu dapat membuka katalog publik dan diarahkan ke formulir masuk', async ({ page }) => {
    await page.goto('/');

    await page.getByRole('button', { name: 'Karya', exact: true }).first().click();
    await expect(page.getByRole('heading', { name: 'Katalog Karya Siswa Terpublikasi' })).toBeVisible();

    await page.getByRole('button', { name: 'Masuk', exact: true }).first().click();
    await expect(page.getByRole('heading', { name: 'Masuk ke KaryaLab' })).toBeVisible();
    await expect(page.locator('#login-email')).toBeVisible();
  });
});

test.describe('Registrasi siswa dan sesi', () => {
  test('siswa dapat mendaftar, keluar, lalu masuk kembali ke dashboard', async ({ page }) => {
    const email = await registerStudent(page);

    await expect(page.getByText('Email: Unverified')).toBeVisible();
    await expect(page.getByText('Akun: Pending')).toBeVisible();

    await page.getByRole('button', { name: 'Keluar' }).first().click();
    await expect(page.getByRole('button', { name: 'Masuk', exact: true }).first()).toBeVisible();

    await page.getByRole('button', { name: 'Masuk', exact: true }).first().click();
    await page.locator('#login-email').fill(email);
    await page.locator('#login-password').fill(PASSWORD);
    await page.getByRole('button', { name: 'Masuk', exact: true }).last().click();

    await expect(page.getByRole('heading', { name: 'Dashboard Siswa' })).toBeVisible();
    await expect(page.getByText('Email: Unverified')).toBeVisible();

    // Sesi bertahan setelah muat ulang halaman (cookie Sanctum, bukan state klien):
    // tombol Keluar tetap ada dan workspace dapat dibuka lagi.
    await page.reload();
    await expect(page.getByRole('button', { name: 'Keluar' }).first()).toBeVisible();
    await page.getByRole('button', { name: 'Ruang Kerja' }).first().click();
    await expect(page.getByRole('heading', { name: 'Dashboard Siswa' })).toBeVisible();
  });

  test('kredensial salah tidak membuka workspace', async ({ page }) => {
    await page.goto('/');
    await page.getByRole('button', { name: 'Masuk', exact: true }).first().click();

    await page.locator('#login-email').fill('tidak.ada@example.sch.id');
    await page.locator('#login-password').fill('SalahBanget123');
    await page.getByRole('button', { name: 'Masuk', exact: true }).last().click();

    await expect(page.getByRole('status')).toBeVisible();
    await expect(page.getByRole('heading', { name: 'Masuk ke KaryaLab' })).toBeVisible();
  });
});