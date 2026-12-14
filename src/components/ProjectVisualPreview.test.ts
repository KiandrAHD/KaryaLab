import { describe, expect, it } from 'vitest';
import { getNeedPhoto, getPartnerPhoto, getProjectPhoto } from './ProjectVisualPreview';

describe('getProjectPhoto', () => {
  it('maps all 6 seeded project slugs to distinct local assets', () => {
    const seeded = [
      ['stoktani-sawangan', 'software'],
      ['antrikantin-panjaitan', 'software'],
      ['jaringaman-audit-wifi', 'cybersecurity'],
      ['sirekap-gula-semut', 'digital_business'],
      ['papan-pantau-iot-air', 'iot_engineering'],
      ['etalase-kriya-banyumas', 'multimedia_design'],
    ] as const;

    const paths = seeded.map(([slug, cat]) => getProjectPhoto(slug, cat).src);

    expect(new Set(paths).size).toBe(6);
    for (const p of paths) {
      expect(p).toMatch(/^\/assets\/projects\/[a-z0-9-]+\.jpg$/);
    }
  });

  it('falls back by category for newly created student projects', () => {
    expect(getProjectPhoto('proyek-baru-siswa-2026', 'cybersecurity').src).toBe(
      '/assets/projects/jaringaman-audit-wifi.jpg'
    );
    expect(getProjectPhoto('proyek-desain-baru', 'multimedia_design').src).toBe(
      '/assets/projects/etalase-kriya-banyumas.jpg'
    );
  });
});

describe('getNeedPhoto & getPartnerPhoto', () => {
  it('maps the 4 seeded partner needs to context-specific real photos', () => {
    expect(getNeedPhoto('Pemantauan Kualitas Air Kolam Budidaya', 'iot_engineering').src).toBe(
      '/assets/needs/kolam-budidaya-air.jpg'
    );
    expect(getNeedPhoto('Sistem Pencatatan Stok Bahan Baku & Batch Goreng Keripik', 'software').src).toBe(
      '/assets/projects/stoktani-sawangan.jpg'
    );
    expect(getNeedPhoto('Pengurangan Antrean Pesanan Jam Istirahat Kantin', 'software').src).toBe(
      '/assets/projects/antrikantin-panjaitan.jpg'
    );
    expect(getNeedPhoto('Pembukuan Sederhana Penjualan Gula Semut', 'digital_business').src).toBe(
      '/assets/projects/sirekap-gula-semut.jpg'
    );
  });

  it('maps verified partners and falls back to Banyumas horizon', () => {
    expect(getPartnerPhoto('Sentra Keripik Tempe Sawangan (Contoh UMKM)', 'Industri Pangan UMKM').src).toBe(
      '/assets/projects/stoktani-sawangan.jpg'
    );
    expect(getPartnerPhoto('Koperasi Gula Semut Cilongok (Contoh UMKM)', 'Agroindustri').src).toBe(
      '/assets/projects/sirekap-gula-semut.jpg'
    );
    expect(getPartnerPhoto('UMKM Kopi Banyumas', 'Kuliner & Kopi').src).toBe(
      '/assets/partners/kopi-banyumas.jpg'
    );
    expect(getPartnerPhoto('Mitra Baru Purwokerto', 'Manufaktur').src).toBe(
      '/assets/folio-horizon-dusk.jpg'
    );
  });
});
