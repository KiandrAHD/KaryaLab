import React, { useEffect, useMemo, useState } from 'react';
import { useKaryaLab } from '../store/KaryaLabContext';
import { api, toUserMessage } from '../lib/api';
import { adaptMatchResult } from '../lib/contracts';
import { DEFAULT_MATCH_WEIGHTS, MATCHMAKER_DISCLAIMER } from '../domain/matchmaker';
import { getCategoryById } from '../domain/readiness';
import type { MatchResult, MatchWeights } from '../domain/types';
import { StatusTag } from '../components/ReadinessMeter';

export const MatchmakerPage: React.FC = () => {
  const { state, selectedNeedId, navigate } = useKaryaLab();
  const publishedNeeds = useMemo(
    () => state.partnerNeeds.filter((n) => n.status === 'Published'),
    [state.partnerNeeds]
  );

  const [activeNeedId, setActiveNeedId] = useState<string>(
    selectedNeedId && publishedNeeds.some((n) => n.id === selectedNeedId)
      ? selectedNeedId
      : publishedNeeds[0]?.id ?? ''
  );
  const [showWeightEditor, setShowWeightEditor] = useState(false);
  /** Bobot eksperimen lokal; server tetap menghitung skor via /matchmaker/rank. */
  const [weights, setWeights] = useState<MatchWeights>(state.matchWeights);
  const [rankedMatches, setRankedMatches] = useState<MatchResult[]>([]);
  const [rankError, setRankError] = useState<string | null>(null);
  const [rankLoading, setRankLoading] = useState(false);

  useEffect(() => {
    setWeights(state.matchWeights);
  }, [state.matchWeights]);

  const activeNeed = publishedNeeds.find((n) => n.id === activeNeedId) ?? publishedNeeds[0];

  useEffect(() => {
    if (!activeNeed) {
      setRankedMatches([]);
      return;
    }
    let alive = true;
    setRankLoading(true);
    setRankError(null);
    const query: Record<string, string | number> = { needId: activeNeed.id, limit: 50 };
    (Object.keys(weights) as (keyof MatchWeights)[]).forEach((key) => {
      query[`weights[${key}]`] = weights[key];
    });
    void api
      .get<{ results: unknown[] }>('/matchmaker/rank', { query })
      .then((payload) => {
        if (!alive) return;
        setRankedMatches((payload?.results ?? []).map(adaptMatchResult));
      })
      .catch((error: unknown) => {
        if (!alive) return;
        setRankedMatches([]);
        setRankError(toUserMessage(error, 'Gagal memuat peringkat matchmaker dari server.'));
      })
      .finally(() => {
        if (alive) setRankLoading(false);
      });
    return () => {
      alive = false;
    };
  }, [activeNeed, weights]);

  const totalWeightSum =
    weights.problemFit +
    weights.featureFit +
    weights.technologyFit +
    weights.readinessFit +
    weights.targetUserFit;

  const handleWeightChange = (key: keyof MatchWeights, val: number) => {
    setWeights((prev) => ({ ...prev, [key]: val }));
  };

  return (
    <div className="space-y-8 pb-16 pt-6">
      <div className="flex flex-wrap items-end justify-between gap-4 border-b pb-5" style={{ borderColor: 'var(--border-subtle)' }}>
        <div className="max-w-3xl">
          <h1 className="font-serif-display text-3xl sm:text-4xl">Industry Matchmaker Berbasis Aturan</h1>
          <p className="text-sm sm:text-base mt-1.5" style={{ color: 'var(--ink-secondary)' }}>
            Mencocokkan kebutuhan mitra terpublikasi dengan karya siswa terpublikasi menggunakan pembobotan transparan yang dapat
            dijelaskan per komponen, bukan AI kotak hitam.
          </p>
        </div>
        <button
          type="button"
          onClick={() => setShowWeightEditor((prev) => !prev)}
          className="btn-secondary text-sm"
        >
          {showWeightEditor ? 'Tutup Kalibrasi Bobot' : 'Uji Kalibrasi Bobot Hipotesis'}
        </button>
      </div>

      {/* Disclaimer Wajib sesuai PRD & Agents.md */}
      <div
        className="rounded-lg border p-4 text-xs sm:text-sm leading-relaxed"
        style={{
          backgroundColor: 'var(--accent-ochre-soft)',
          borderColor: 'var(--accent-ochre-bar)',
        }}
      >
        <strong>Catatan Transparansi Matchmaker:</strong> {MATCHMAKER_DISCLAIMER}
      </div>

      {showWeightEditor && (
        <section aria-label="Pengaturan bobot hipotesis matchmaker" className="surface-card p-5 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <h2 className="text-base font-bold">Simulasi Penyesuaian Bobot Awal (Total saat ini: {totalWeightSum}%)</h2>
              <p className="text-xs" style={{ color: 'var(--ink-secondary)' }}>
                Perubahan bobot langsung menormalkan dan menghitung ulang peringkat kecocokan di bawah.
              </p>
            </div>
            <button
              type="button"
              onClick={() => setWeights({ ...DEFAULT_MATCH_WEIGHTS })}
              className="btn-secondary text-xs"
            >
              Kembalikan ke Bobot Hipotesis PRD
            </button>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-4">
            {(
              [
                ['problemFit', 'Problem Fit'],
                ['featureFit', 'Feature Fit'],
                ['technologyFit', 'Technology Fit'],
                ['readinessFit', 'Readiness Fit'],
                ['targetUserFit', 'Target-User Fit'],
              ] as [keyof MatchWeights, string][]
            ).map(([key, label]) => (
              <div key={key} className="space-y-1">
                <label htmlFor={`weight-${key}`} className="flex justify-between text-xs font-semibold">
                  <span>{label}</span>
                  <span className="font-mono-code">{weights[key]}%</span>
                </label>
                <input
                  id={`weight-${key}`}
                  type="range"
                  min={0}
                  max={60}
                  step={5}
                  value={weights[key]}
                  onChange={(e) => handleWeightChange(key, Number(e.target.value))}
                  className="w-full"
                />
              </div>
            ))}
          </div>
        </section>
      )}

      {publishedNeeds.length === 0 ? (
        <div className="surface-card p-8 text-center space-y-2">
          <h2 className="text-lg font-bold">Belum ada kebutuhan mitra terpublikasi</h2>
          <p className="text-sm" style={{ color: 'var(--ink-secondary)' }}>
            Ajukan kebutuhan lewat Dashboard Mitra dan setujui di Moderasi Admin untuk mulai mencocokkan karya.
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          {/* Panel Kiri: Pilih Kebutuhan Mitra */}
          <aside className="lg:col-span-4 space-y-3">
            <h2 className="text-base font-bold">1. Pilih Kebutuhan Mitra ({publishedNeeds.length})</h2>
            <div className="space-y-2.5">
              {publishedNeeds.map((need) => {
                const selected = activeNeed?.id === need.id;
                return (
                  <button
                    key={need.id}
                    type="button"
                    onClick={() => setActiveNeedId(need.id)}
                    aria-pressed={selected}
                    className="w-full text-left rounded-lg border p-4 space-y-1.5 cursor-pointer"
                    style={{
                      backgroundColor: selected ? 'var(--brand-teal-soft)' : 'var(--bg-surface)',
                      borderColor: selected ? 'var(--brand-teal)' : 'var(--border-subtle)',
                      borderWidth: selected ? '2px' : '1px',
                    }}
                  >
                    <div className="flex flex-wrap items-center justify-between gap-1 text-xs">
                      <span className="font-semibold" style={{ color: 'var(--brand-teal)' }}>
                        {getCategoryById(need.categoryId).name}
                      </span>
                      <span className="font-mono-code font-semibold">Min. RL{need.minReadinessLevel}</span>
                    </div>
                    <p className="text-sm font-bold leading-snug">{need.title}</p>
                    <p className="text-xs" style={{ color: 'var(--ink-secondary)' }}>
                      {need.partnerName}
                    </p>
                  </button>
                );
              })}
            </div>
          </aside>

          {/* Panel Kanan: Peringkat Rekomendasi & Alasan Transparan */}
          <section className="lg:col-span-8 space-y-4">
            {activeNeed && (
              <div className="surface-subtle p-5 space-y-2">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <h2 className="text-lg font-bold">2. Rekomendasi Karya untuk: {activeNeed.title}</h2>
                  <StatusTag label={`Prioritas ${activeNeed.priority}`} tone="ochre" />
                </div>
                <p className="text-sm" style={{ color: 'var(--ink-secondary)' }}>
                  {activeNeed.problemStatement}
                </p>
                <p className="text-xs" style={{ color: 'var(--ink-secondary)' }}>
                  <strong style={{ color: 'var(--ink-primary)' }}>Kemampuan diminta:</strong>{' '}
                  {activeNeed.requiredCapabilities.join(', ')}
                </p>
              </div>
            )}

            {rankError && (
              <div role="status" className="rounded border p-3 text-sm" style={{ backgroundColor: 'var(--brand-crimson-soft)', borderColor: 'var(--brand-crimson)' }}>
                {rankError}
              </div>
            )}
            {rankLoading && !rankError && (
              <div className="surface-subtle p-4 text-sm" style={{ color: 'var(--ink-secondary)' }}>
                Memuat peringkat dari server...
              </div>
            )}

            <div className="space-y-4">
              {rankedMatches.map((match, idx) => {
                const project = state.projects.find((p) => p.id === match.projectId);
                if (!project) return null;
                const isTop = idx === 0;
                return (
                  <article
                    key={match.projectId}
                    className="surface-card p-5 sm:p-6 space-y-4"
                    style={{
                      borderColor: isTop ? 'var(--accent-ochre-bar)' : 'var(--border-subtle)',
                      borderWidth: isTop ? '2px' : '1px',
                    }}
                  >
                    <div className="flex flex-wrap items-start justify-between gap-4">
                      <div className="space-y-1">
                        <div className="flex flex-wrap items-center gap-2">
                          <span className="font-mono-code text-xs font-bold">Peringkat #{idx + 1}</span>
                          <StatusTag label={getCategoryById(project.categoryId).name} tone="neutral" />
                          <StatusTag
                            label={
                              project.verifiedReadinessLevel
                                ? `Verified RL${project.verifiedReadinessLevel}`
                                : `Self RL${project.selfReadinessLevel} (Belum Verifikasi)`
                            }
                            tone={project.verifiedReadinessLevel ? 'teal' : 'ochre'}
                          />
                        </div>
                        <h3 className="text-xl font-bold">{project.title}</h3>
                        <p className="text-sm" style={{ color: 'var(--ink-secondary)' }}>
                          {project.tagline}
                        </p>
                      </div>

                      <div
                        className="rounded-md px-4 py-2 text-center shrink-0 border"
                        style={{
                          backgroundColor: isTop ? 'var(--accent-ochre-soft)' : 'var(--bg-subtle)',
                          borderColor: isTop ? 'var(--accent-ochre-bar)' : 'var(--border-subtle)',
                        }}
                      >
                        <div
                          className="font-mono-code text-2xl font-bold"
                          style={{ color: isTop ? 'var(--accent-ochre)' : 'var(--ink-primary)' }}
                        >
                          {match.totalScore}
                        </div>
                        <div className="text-[11px] font-semibold" style={{ color: 'var(--ink-secondary)' }}>
                          Skor / 100
                        </div>
                      </div>
                    </div>

                    {/* Rincian 5 Komponen Skor */}
                    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3 pt-2 border-t" style={{ borderColor: 'var(--border-subtle)' }}>
                      {match.components.map((comp, cIdx) => (
                        <div key={comp.key} className="space-y-1">
                          <div className="flex items-center justify-between text-xs">
                            <span className="font-medium">{comp.label}</span>
                            <span className="font-mono-code font-medium">{comp.score}%</span>
                          </div>
                          <div
                            className="h-1.5 w-full rounded-[3px] overflow-hidden"
                            style={{ backgroundColor: 'var(--bg-subtle)' }}
                          >
                            <div
                              className="h-full rounded-[3px]"
                              style={{
                                width: `${comp.score}%`,
                                backgroundColor: cIdx === 0 ? 'var(--brand-teal)' : 'var(--bar-neutral)',
                              }}
                            />
                          </div>
                          <p className="text-[11px] leading-snug" style={{ color: 'var(--ink-secondary)' }}>
                            Bobot {comp.weight}% ({comp.weightedPoints} poin)
                          </p>
                        </div>
                      ))}
                    </div>

                    {/* Alasan & Celah */}
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-xs sm:text-sm pt-2 border-t" style={{ borderColor: 'var(--border-subtle)' }}>
                      <div>
                        <p className="font-bold">Alasan Kecocokan</p>
                        <ul className="mt-1 space-y-1" style={{ color: 'var(--ink-secondary)' }}>
                          {match.reasons.length > 0 ? (
                            match.reasons.map((r) => <li key={r}>- {r}</li>)
                          ) : (
                            <li>- Irisan kata kunci terbatas; tinjau manual jika ingin eksplorasi lintas bidang.</li>
                          )}
                        </ul>
                      </div>
                      <div>
                        <p className="font-bold">Celah & Catatan Evaluasi</p>
                        <ul className="mt-1 space-y-1" style={{ color: 'var(--ink-secondary)' }}>
                          {match.gaps.length > 0 ? (
                            match.gaps.map((g) => <li key={g}>- {g}</li>)
                          ) : (
                            <li>- Tidak ada celah utama pada kategori maupun tingkat readiness minimum.</li>
                          )}
                        </ul>
                      </div>
                    </div>

                    <div className="flex flex-wrap items-center justify-end gap-2 pt-2">
                      <button
                        type="button"
                        onClick={() => navigate('project_detail', { projectId: project.id })}
                        className="btn-secondary text-sm"
                      >
                        Buka Detail & Bukti Karya
                      </button>
                      <button
                        type="button"
                        onClick={() => navigate('project_detail', { projectId: project.id })}
                        className="btn-primary text-sm"
                      >
                        Ajukan Kolaborasi sebagai Mitra
                      </button>
                    </div>
                  </article>
                );
              })}
            </div>
          </section>
        </div>
      )}
    </div>
  );
};
