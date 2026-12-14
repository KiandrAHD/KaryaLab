import React, { useEffect, useState } from 'react';
import { useKaryaLab } from '../store/KaryaLabContext';
import type { AbuseReport } from '../domain/types';
import { CloseIcon } from './Icons';

interface ReportModalProps {
  open: boolean;
  onClose: () => void;
  targetType: AbuseReport['targetType'];
  targetId: string;
  targetLabel: string;
}

export const ReportModal: React.FC<ReportModalProps> = ({
  open,
  onClose,
  targetType,
  targetId,
  targetLabel,
}) => {
  const { submitAbuseReport } = useKaryaLab();
  const [category, setCategory] = useState<AbuseReport['category']>('Permintaan Kontak Pribadi');
  const [details, setDetails] = useState('');
  const [feedback, setFeedback] = useState<{ ok: boolean; message: string } | null>(null);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && open) onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [open, onClose]);

  if (!open) return null;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const res = await submitAbuseReport({
      targetType,
      targetId,
      targetLabel,
      category,
      details,
    });
    setFeedback(res);
    if (res.ok) {
      setDetails('');
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4"
      style={{ backgroundColor: 'rgba(16, 18, 22, 0.72)' }}
      role="dialog"
      aria-modal="true"
      aria-labelledby="report-modal-title"
    >
      <div className="surface-card w-full max-w-lg p-6 space-y-4">
        <div className="flex items-start justify-between gap-4">
          <div>
            <h2 id="report-modal-title" className="text-lg font-bold">
              Laporkan Masalah atau Penyalahgunaan
            </h2>
            <p className="text-sm mt-1" style={{ color: 'var(--ink-secondary)' }}>
              Objek: {targetLabel}
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="btn-secondary !px-3"
            aria-label="Tutup dialog laporan"
          >
            <CloseIcon />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label htmlFor="report-category" className="block text-sm font-semibold mb-1.5">
              Kategori Laporan
            </label>
            <select
              id="report-category"
              value={category}
              onChange={(e) => setCategory(e.target.value as AbuseReport['category'])}
              className="field-input"
            >
              <option value="Permintaan Kontak Pribadi">Permintaan Kontak Pribadi Siswa</option>
              <option value="Potensi Eksploitasi">Potensi Eksploitasi / Syarat Tidak Adil</option>
              <option value="Pelanggaran Hak Karya">Pelanggaran Hak Karya / Plagiarisme</option>
              <option value="Konten Tidak Pantas">Konten Tidak Pantas</option>
            </select>
          </div>

          <div>
            <label htmlFor="report-details" className="block text-sm font-semibold mb-1.5">
              Kronologi dan Bukti Ringkas
            </label>
            <textarea
              id="report-details"
              rows={4}
              value={details}
              onChange={(e) => setDetails(e.target.value)}
              placeholder="Jelaskan masalah yang ditemukan agar Platform Admin dapat meninjau secara objektif."
              className="field-input"
              required
            />
          </div>

          {feedback && (
            <div
              role="status"
              className="rounded p-3 text-sm font-medium border"
              style={{
                backgroundColor: feedback.ok ? 'var(--brand-teal-soft)' : 'var(--brand-crimson-soft)',
                borderColor: feedback.ok ? 'var(--brand-teal)' : 'var(--brand-crimson)',
              }}
            >
              {feedback.message}
            </div>
          )}

          <div className="flex flex-wrap justify-end gap-2">
            <button type="button" onClick={onClose} className="btn-secondary">
              Tutup
            </button>
            <button type="submit" className="btn-primary">
              Kirim Laporan ke Admin
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
