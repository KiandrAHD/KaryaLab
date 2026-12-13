import React from 'react';
import type { CategoryId } from '../domain/types';

interface ProjectVisualPreviewProps {
  slug: string;
  categoryId: CategoryId;
  compact?: boolean;
}

/**
 * Pratinjau mini antarmuka dan skema produk spesifik per karya siswa (bukan dekorasi abstrak).
 * Memberi konteks visual langsung pada kartu katalog dan etalase Bento bergaya Dribbble.
 */
export const ProjectVisualPreview: React.FC<ProjectVisualPreviewProps> = ({
  slug,
  categoryId,
  compact = false,
}) => {
  const heightClass = compact ? 'h-36' : 'h-44';

  if (slug.includes('stoktani')) {
    const items = [
      { name: 'Kedelai lokal', pct: 82, qty: '64 kg', warn: false },
      { name: 'Minyak goreng', pct: 28, qty: '11 L (Min)', warn: true },
      { name: 'Tepung beras', pct: 65, qty: '26 kg', warn: false },
    ];
    return (
      <div
        className={`${heightClass} w-full rounded-[10px] border p-3.5 flex flex-col justify-between overflow-hidden`}
        style={{ backgroundColor: 'var(--bg-canvas)', borderColor: 'var(--border-subtle)' }}
        aria-hidden="true"
      >
        <div className="flex items-center justify-between text-[11px] font-mono-code">
          <span style={{ color: 'var(--ink-secondary)' }}>Batch #B-14 · Sawangan</span>
          <span
            className="rounded px-1.5 py-0.5 font-medium"
            style={{ backgroundColor: 'var(--brand-crimson-soft)', color: 'var(--brand-crimson)' }}
          >
            1 bahan menipis
          </span>
        </div>
        <div className="space-y-2">
          {items.map((item) => (
            <div key={item.name} className="space-y-1">
              <div className="flex justify-between text-[11px]">
                <span style={{ color: 'var(--ink-primary)' }}>{item.name}</span>
                <span className="font-mono-code" style={{ color: item.warn ? 'var(--brand-crimson)' : 'var(--ink-secondary)' }}>
                  {item.qty}
                </span>
              </div>
              <div className="h-1.5 w-full rounded-[3px]" style={{ backgroundColor: 'var(--bg-subtle)' }}>
                <div
                  className="h-full rounded-[3px]"
                  style={{
                    width: `${item.pct}%`,
                    backgroundColor: item.warn ? 'var(--brand-crimson)' : 'var(--brand-teal)',
                  }}
                />
              </div>
            </div>
          ))}
        </div>
      </div>
    );
  }

  if (slug.includes('antrekantin')) {
    const tickets = [
      { code: 'A-14', state: 'Siap Ambil', active: true },
      { code: 'A-15', state: 'Disiapkan', active: false },
      { code: 'A-16', state: 'Menunggu', active: false },
    ];
    return (
      <div
        className={`${heightClass} w-full rounded-[10px] border p-3.5 flex flex-col justify-between overflow-hidden`}
        style={{ backgroundColor: 'var(--bg-canvas)', borderColor: 'var(--border-subtle)' }}
        aria-hidden="true"
      >
        <div className="flex items-center justify-between text-[11px] font-mono-code">
          <span style={{ color: 'var(--ink-secondary)' }}>Istirahat 09:45 · Gerai 02</span>
          <span style={{ color: 'var(--brand-teal)' }}>QRIS Terverifikasi</span>
        </div>
        <div className="grid grid-cols-3 gap-2">
          {tickets.map((t) => (
            <div
              key={t.code}
              className="rounded-[8px] border p-2.5 text-center space-y-1"
              style={{
                backgroundColor: t.active ? 'var(--brand-teal-soft)' : 'var(--bg-surface)',
                borderColor: t.active ? 'var(--brand-teal)' : 'var(--border-subtle)',
              }}
            >
              <div className="font-mono-code text-base font-medium" style={{ color: 'var(--ink-primary)' }}>
                {t.code}
              </div>
              <div
                className="text-[10px] font-medium"
                style={{ color: t.active ? 'var(--brand-teal)' : 'var(--ink-secondary)' }}
              >
                {t.state}
              </div>
            </div>
          ))}
        </div>
        <div className="flex items-center justify-between text-[11px]" style={{ color: 'var(--ink-secondary)' }}>
          <span>Estimasi tunggu rata-rata</span>
          <span className="font-mono-code font-medium" style={{ color: 'var(--ink-primary)' }}>
            3 menit
          </span>
        </div>
      </div>
    );
  }

  if (slug.includes('netaudit')) {
    return (
      <div
        className={`${heightClass} w-full rounded-[10px] border p-3.5 flex flex-col justify-between overflow-hidden`}
        style={{ backgroundColor: 'var(--bg-canvas)', borderColor: 'var(--border-subtle)' }}
        aria-hidden="true"
      >
        <div className="flex items-center justify-between text-[11px] font-mono-code">
          <span style={{ color: 'var(--ink-secondary)' }}>Audit Segmentasi Router</span>
          <span style={{ color: 'var(--brand-teal)' }}>16/18 Lulus</span>
        </div>
        <svg viewBox="0 0 280 76" className="w-full h-16" fill="none">
          <rect x="4" y="24" width="66" height="28" rx="6" fill="var(--bg-surface)" stroke="var(--border-strong)" />
          <text x="37" y="42" textAnchor="middle" fontSize="10" fill="var(--ink-primary)" fontFamily="IBM Plex Mono, monospace">
            Router
          </text>
          <path d="M70 34 C105 34, 105 16, 138 16" stroke="var(--brand-teal)" strokeWidth="1.6" />
          <path d="M70 42 C105 42, 105 60, 138 60" stroke="var(--accent-ochre-bar)" strokeWidth="1.6" strokeDasharray="4 3" />
          <rect x="138" y="4" width="136" height="24" rx="6" fill="var(--brand-teal-soft)" stroke="var(--brand-teal)" />
          <text x="206" y="20" textAnchor="middle" fontSize="9.5" fill="var(--brand-teal)" fontFamily="IBM Plex Mono, monospace">
            VLAN Kasir (Terkunci)
          </text>
          <rect x="138" y="48" width="136" height="24" rx="6" fill="var(--bg-surface)" stroke="var(--border-subtle)" />
          <text x="206" y="64" textAnchor="middle" fontSize="9.5" fill="var(--ink-secondary)" fontFamily="IBM Plex Mono, monospace">
            Wi-Fi Tamu (Terpisah)
          </text>
        </svg>
        <div className="flex justify-between text-[11px]" style={{ color: 'var(--ink-secondary)' }}>
          <span>Simulasi deteksi tautan phishing</span>
          <span className="font-mono-code" style={{ color: 'var(--ink-primary)' }}>
            Aktif
          </span>
        </div>
      </div>
    );
  }

  if (slug.includes('pantausuhu')) {
    return (
      <div
        className={`${heightClass} w-full rounded-[10px] border p-3.5 flex flex-col justify-between overflow-hidden`}
        style={{ backgroundColor: 'var(--bg-canvas)', borderColor: 'var(--border-subtle)' }}
        aria-hidden="true"
      >
        <div className="flex items-center justify-between text-[11px] font-mono-code">
          <span style={{ color: 'var(--ink-secondary)' }}>Ruang Pengering · Log Lokal</span>
          <span style={{ color: 'var(--brand-teal)' }}>56.4 C · Stabil</span>
        </div>
        <svg viewBox="0 0 280 72" className="w-full h-16" fill="none">
          <rect x="0" y="16" width="280" height="26" fill="var(--brand-teal-soft)" opacity="0.65" />
          <line x1="0" y1="16" x2="280" y2="16" stroke="var(--brand-teal)" strokeDasharray="3 3" strokeOpacity="0.45" />
          <line x1="0" y1="42" x2="280" y2="42" stroke="var(--brand-teal)" strokeDasharray="3 3" strokeOpacity="0.45" />
          <path
            d="M4 54 L42 46 L82 34 L124 27 L166 29 L208 24 L246 28 L276 26"
            stroke="var(--brand-teal)"
            strokeWidth="2"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
          <circle cx="276" cy="26" r="3.5" fill="var(--brand-teal)" />
        </svg>
        <div className="flex justify-between text-[11px] font-mono-code" style={{ color: 'var(--ink-secondary)' }}>
          <span>06:00</span>
          <span>Target 52-60 C</span>
          <span>18:00</span>
        </div>
      </div>
    );
  }

  if (slug.includes('kemasanlokal') || categoryId === 'multimedia_design') {
    return (
      <div
        className={`${heightClass} w-full rounded-[10px] border p-3.5 flex flex-col justify-between overflow-hidden`}
        style={{ backgroundColor: 'var(--bg-canvas)', borderColor: 'var(--border-subtle)' }}
        aria-hidden="true"
      >
        <div className="flex items-center justify-between text-[11px] font-mono-code">
          <span style={{ color: 'var(--ink-secondary)' }}>Pola Cetak 300 DPI · CMYK</span>
          <span style={{ color: 'var(--accent-ochre)' }}>Hemat Tinta</span>
        </div>
        <div className="grid grid-cols-12 gap-2 items-stretch flex-1 my-2">
          <div
            className="col-span-5 rounded-[6px] border border-dashed p-2 flex flex-col justify-between"
            style={{ borderColor: 'var(--border-strong)', backgroundColor: 'var(--bg-surface)' }}
          >
            <span className="font-serif-display text-xs">Pouch 150g</span>
            <span className="font-mono-code text-[10px]" style={{ color: 'var(--ink-secondary)' }}>
              14 x 22 cm
            </span>
          </div>
          <div
            className="col-span-7 rounded-[6px] border p-2.5 flex flex-col justify-between"
            style={{ borderColor: 'var(--border-subtle)', backgroundColor: 'var(--bg-surface)' }}
          >
            <div className="flex justify-between items-center">
              <span className="text-[11px] font-medium">Label PIRT & Gizi</span>
              <span className="h-2.5 w-8 rounded-[2px]" style={{ backgroundColor: 'var(--brand-crimson)' }} />
            </div>
            <div className="space-y-1">
              <div className="h-1.5 w-4/5 rounded-[2px]" style={{ backgroundColor: 'var(--bg-subtle)' }} />
              <div className="h-1.5 w-3/5 rounded-[2px]" style={{ backgroundColor: 'var(--bg-subtle)' }} />
            </div>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div
      className={`${heightClass} w-full rounded-[10px] border p-3.5 flex flex-col justify-between overflow-hidden`}
      style={{ backgroundColor: 'var(--bg-canvas)', borderColor: 'var(--border-subtle)' }}
      aria-hidden="true"
    >
      <div className="flex items-center justify-between text-[11px] font-mono-code">
        <span style={{ color: 'var(--ink-secondary)' }}>Simulasi Skenario Biaya</span>
        <span style={{ color: 'var(--brand-teal)' }}>Titik Impas</span>
      </div>
      <div className="grid grid-cols-2 gap-2.5 my-1">
        <div className="rounded-[8px] border p-2.5" style={{ backgroundColor: 'var(--bg-surface)', borderColor: 'var(--border-subtle)' }}>
          <div className="text-[10px]" style={{ color: 'var(--ink-secondary)' }}>
            Bahan normal
          </div>
          <div className="font-mono-code text-sm font-medium mt-0.5">Margin 24%</div>
        </div>
        <div
          className="rounded-[8px] border p-2.5"
          style={{ backgroundColor: 'var(--accent-ochre-soft)', borderColor: 'rgba(138,82,0,0.28)' }}
        >
          <div className="text-[10px]" style={{ color: 'var(--accent-ochre)' }}>
            Minyak +15%
          </div>
          <div className="font-mono-code text-sm font-medium mt-0.5" style={{ color: 'var(--ink-primary)' }}>
            Margin 18%
          </div>
        </div>
      </div>
      <div className="text-[11px]" style={{ color: 'var(--ink-secondary)' }}>
        Penyesuaian harga jual atau takaran kemasan terhitung otomatis
      </div>
    </div>
  );
};
