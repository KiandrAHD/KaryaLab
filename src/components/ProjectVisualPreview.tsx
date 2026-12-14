import React from 'react';
import type { CategoryId } from '../domain/types';

export interface ProjectPhotoMeta {
  src: string;
  alt: string;
  label: string;
}

const PROJECT_PHOTOS = {
  stoktani: {
    src: '/assets/projects/stoktani-sawangan.jpg',
    alt: 'Foto dokumentasi StokTani Sawangan, pencatatan stok bahan baku dan batch produksi keripik tempe',
    label: 'Batch Produksi · Sawangan',
  },
  antrikantin: {
    src: '/assets/projects/antrikantin-panjaitan.jpg',
    alt: 'Foto dokumentasi AntriKantin Panjaitan, sistem antrean dan prapesan kantin sekolah',
    label: 'Antrean Kantin · Panjaitan',
  },
  jaringaman: {
    src: '/assets/projects/jaringaman-audit-wifi.jpg',
    alt: 'Foto dokumentasi JariNgaman Audit Wi-Fi, perangkat switch jaringan dan audit segmentasi Wi-Fi',
    label: 'Audit Jaringan · Lab TJKT',
  },
  sirekap: {
    src: '/assets/projects/sirekap-gula-semut.jpg',
    alt: 'Foto dokumentasi SiRekap Gula Semut, pencatatan pasokan dan rekap mutu gula semut Banyumas',
    label: 'Rekap Koperasi · Cilongok',
  },
  iotAir: {
    src: '/assets/projects/papan-pantau-iot-air.jpg',
    alt: 'Foto dokumentasi Papan Pantau Kualitas Air, perangkat sensor ESP32 dan probe kualitas air',
    label: 'Sensor IoT · Lab Rekayasa',
  },
  kriya: {
    src: '/assets/projects/etalase-kriya-banyumas.jpg',
    alt: 'Foto dokumentasi Etalase Kriya Banyumas, kain batik tulis dan anyaman bambu kerajinan lokal',
    label: 'Katalog Kriya · Sokaraja',
  },
  kolamBudidaya: {
    src: '/assets/needs/kolam-budidaya-air.jpg',
    alt: 'Foto kolam budidaya ikan air tawar skala kecil di pedesaan',
    label: 'Kolam Budidaya · Banyumas',
  },
  kopiBanyumas: {
    src: '/assets/partners/kopi-banyumas.jpg',
    alt: 'Foto biji kopi sangrai dan karung goni kopi UMKM lokal',
    label: 'UMKM Kopi · Banyumas',
  },
  banyumasHorizon: {
    src: '/assets/folio-horizon-dusk.jpg',
    alt: 'Foto siluet Gunung Slamet pada senja di kawasan Banyumas Purwokerto',
    label: 'Ekosistem Lokal · Banyumas',
  },
} as const satisfies Record<string, ProjectPhotoMeta>;

const CATEGORY_FALLBACK: Record<CategoryId, ProjectPhotoMeta> = {
  software: PROJECT_PHOTOS.stoktani,
  ai_data: PROJECT_PHOTOS.antrikantin,
  cybersecurity: PROJECT_PHOTOS.jaringaman,
  iot_engineering: PROJECT_PHOTOS.iotAir,
  multimedia_design: PROJECT_PHOTOS.kriya,
  digital_business: PROJECT_PHOTOS.sirekap,
  social_env: PROJECT_PHOTOS.kolamBudidaya,
};

// shortcut: slug-to-static-asset map; upgrade to API media URLs once backend exposes project thumbnails
export function getProjectPhoto(slug: string, categoryId: CategoryId): ProjectPhotoMeta {
  const s = slug.toLowerCase();
  if (s.includes('stoktani')) return PROJECT_PHOTOS.stoktani;
  if (s.includes('antrikantin') || s.includes('antrekantin')) return PROJECT_PHOTOS.antrikantin;
  if (s.includes('jaringaman') || s.includes('netaudit') || s.includes('wifi')) return PROJECT_PHOTOS.jaringaman;
  if (s.includes('sirekap') || s.includes('gula-semut')) return PROJECT_PHOTOS.sirekap;
  if (s.includes('papan-pantau') || s.includes('iot-air') || s.includes('pantausuhu')) return PROJECT_PHOTOS.iotAir;
  if (s.includes('etalase-kriya') || s.includes('kriya') || s.includes('kemasanlokal')) return PROJECT_PHOTOS.kriya;
  return CATEGORY_FALLBACK[categoryId] ?? PROJECT_PHOTOS.stoktani;
}

export function getNeedPhoto(title: string, categoryId: CategoryId): ProjectPhotoMeta {
  const t = title.toLowerCase();
  if (t.includes('kolam') || t.includes('budidaya') || t.includes('kualitas air')) return PROJECT_PHOTOS.kolamBudidaya;
  if (t.includes('stok') || t.includes('keripik') || t.includes('tempe')) return PROJECT_PHOTOS.stoktani;
  if (t.includes('antrean') || t.includes('kantin')) return PROJECT_PHOTOS.antrikantin;
  if (t.includes('gula') || t.includes('koperasi')) return PROJECT_PHOTOS.sirekap;
  if (t.includes('wi-fi') || t.includes('wifi') || t.includes('jaringan')) return PROJECT_PHOTOS.jaringaman;
  if (t.includes('kriya') || t.includes('batik') || t.includes('kemasan')) return PROJECT_PHOTOS.kriya;
  return CATEGORY_FALLBACK[categoryId] ?? PROJECT_PHOTOS.banyumasHorizon;
}

export function getPartnerPhoto(name: string, sector: string): ProjectPhotoMeta {
  const hay = `${name} ${sector}`.toLowerCase();
  if (hay.includes('kopi') || hay.includes('coffee')) return PROJECT_PHOTOS.kopiBanyumas;
  if (hay.includes('sawangan') || hay.includes('keripik') || hay.includes('pangan')) return PROJECT_PHOTOS.stoktani;
  if (hay.includes('cilongok') || hay.includes('gula') || hay.includes('agro')) return PROJECT_PHOTOS.sirekap;
  if (hay.includes('kantin') || hay.includes('panjaitan') || hay.includes('pendidikan')) return PROJECT_PHOTOS.antrikantin;
  if (hay.includes('batik') || hay.includes('kriya') || hay.includes('sokaraja')) return PROJECT_PHOTOS.kriya;
  return PROJECT_PHOTOS.banyumasHorizon;
}

interface ProjectVisualPreviewProps {
  slug: string;
  categoryId: CategoryId;
  title?: string;
  compact?: boolean;
  variant?: 'card' | 'showcase' | 'hero';
  decorative?: boolean;
}

export const ProjectVisualPreview: React.FC<ProjectVisualPreviewProps> = ({
  slug,
  categoryId,
  title,
  compact = false,
  variant,
  decorative = false,
}) => {
  const photo = getProjectPhoto(slug, categoryId);
  const resolvedVariant = variant ?? (compact ? 'card' : 'showcase');
  const heightClass =
    resolvedVariant === 'hero'
      ? 'h-56 sm:h-72 lg:h-80'
      : resolvedVariant === 'card'
        ? 'h-48 sm:h-52'
        : 'h-56 sm:h-64';

  const altText = decorative
    ? ''
    : title
      ? `Foto dokumentasi karya ${title}`
      : photo.alt;

  return (
    <div
      className={`${heightClass} w-full rounded-[10px] border overflow-hidden relative select-none`}
      style={{ backgroundColor: 'var(--bg-elevated)', borderColor: 'var(--border-subtle)' }}
    >
      <img
        src={photo.src}
        alt={altText}
        loading={resolvedVariant === 'hero' ? 'eager' : 'lazy'}
        fetchPriority={resolvedVariant === 'hero' ? 'high' : undefined}
        decoding="async"
        className="h-full w-full object-cover object-center transition-transform duration-500 ease-out group-hover:scale-[1.03]"
      />
      <div
        className="pointer-events-none absolute inset-0"
        style={{
          background:
            'linear-gradient(180deg, rgba(10, 10, 10, 0.04) 40%, rgba(10, 10, 10, 0.72) 100%)',
        }}
        aria-hidden="true"
      />
      <span
        className="pointer-events-none absolute bottom-3 left-3 font-mono-code text-[11px] px-2.5 py-1 rounded-md backdrop-blur-sm border"
        style={{
          backgroundColor: 'rgba(10, 10, 10, 0.68)',
          borderColor: 'rgba(255, 255, 255, 0.14)',
          color: '#fafafa',
        }}
        aria-hidden="true"
      >
        {photo.label}
      </span>
    </div>
  );
};
