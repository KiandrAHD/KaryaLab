import { expect, test } from '@playwright/test';
import { registerStudent } from './helpers';

test.describe('Workspace siswa: mutasi lewat API', () => {
  test('draft karya tersimpan di server dan tampil setelah refresh', async ({ page }) => {
    await registerStudent(page);

    const title = `Sistem Absensi E2E ${Date.now()}`;

    await page.getByRole('button', { name: 'Buat Karya Baru' }).click();
    await expect(page.getByRole('heading', { name: 'Formulir Karya Individu atau Tim' })).toBeVisible();

    await page.locator('#prj-title').fill(title);
    await page.locator('#prj-tagline').fill('Absensi digital untuk kegiatan praktik siswa.');
    await page.locator('#prj-prob').fill('Pencatatan kehadiran praktik masih manual dan mudah hilang.');
    await page.locator('#prj-sol').fill('Aplikasi absensi dengan rekapan harian per kelas.');
    await page.locator('#prj-users').fill('Guru pembimbing dan siswa kelas XI.');
    await page.locator('#prj-ev').fill('Uji coba internal 3 kelas dan panduan penggunaan singkat.');

    await page.locator('#prj-uniq').fill('Rekap otomatis tanpa tanda tangan fisik.');
    await page.locator('#prj-doc').fill('Panduan penggunaan dan catatan uji coba internal.');

    await page.getByRole('button', { name: 'Simpan sebagai Draft' }).click();
    await expect(page.getByRole('status').filter({ hasText: 'Karya tersimpan sebagai Draft.' })).toBeVisible();

    // Data berasal dari server: judul muncul setelah workspace dimuat ulang.
    await expect(page.getByText(title).first()).toBeVisible();

    await page.reload();
    await page.getByRole('button', { name: 'Ruang Kerja' }).first().click();
    await expect(page.getByRole('heading', { name: 'Dashboard Siswa' })).toBeVisible();
    await expect(page.getByText(title).first()).toBeVisible();
  });
});