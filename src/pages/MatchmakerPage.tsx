import React, { useEffect, useMemo, useState } from 'react';
import { useKaryaLab } from '../store/KaryaLabContext';
import { useMatchmakerRanks } from '../hooks/useMatchmakerRanks';
import { DEFAULT_MATCH_WEIGHTS, MATCHMAKER_DISCLAIMER } from '../domain/matchmaker';
import { getCategoryById } from '../domain/readiness';
import type { MatchWeights } from '../domain/types';
import { StatusTag } from '../components/ReadinessMeter';
import { getNeedPhoto, getProjectPhoto } from '../components/ProjectVisualPreview';
import { CheckIcon } from '../components/Icons';

const WEIGHT_FIELDS: [keyof MatchWeights, string, string][] = [
  ['problemFit', 'Problem Fit', 'Keselarasan masalah UMKM'],
  ['featureFit', 'Feature Fit', 'Kecocokan kemampuan solusi'],
  ['technologyFit', 'Technology Fit', 'Kesesuaian pendekatan teknis'],
  ['readinessFit', 'Readiness Fit', 'Batas minimum Verified RL'],
  ['targetUserFit', 'Target-User Fit', 'Kecocokan pengguna lapangan'],
];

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

  useEffect(() => {
    setWeights(state.matchWeights);
  }, [state.matchWeights]);

  useEffect(() => {
    if (selectedNeedId && publishedNeeds.some((n) => n.id === selectedNeedId)) {
      setActiveNeedId(selectedNeedId);
    }
  }, [selectedNeedId, publishedNeeds]);

  const activeNeed = publishedNeeds.find((n) => n.id === activeNeedId) ?? publishedNeeds[0];
  const activeNeedPhoto = activeNeed ? getNeedPhoto(activeNeed.title, activeNeed.categoryId) : null;

  const {
    ranks,
    loading: rankLoading,
    error: rankError,
  } = useMatchmakerRanks(useMemo(() => (activeNeed ? [activeNeed.id] : []), [activeNeed]), weights);
  const rankedMatches = (activeNeed ? ranks[activeNeed.id] : undefined) ?? [];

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
    <div className="w-full">
      {/* ===================================================================
          BAND 1: VELTRO EDITORIAL SPLIT HERO (WARM PAPER)
         =================================================================== */}
      <section className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 pt-10 sm:pt-14 pb-14 sm:pb-20">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-12 items-center">
          <div className="lg:col-span-7 space-y-5">
            <span className="vlt-eyebrow">Matchmaker 5 Bobot</span>
            <h1 className="text-3xl sm:text-5xl lg:text-[52px] font-medium leading-[1.12] tracking-[-0.035em] text-balance">
              Industry Matchmaker Berbasis Aturan
            </h1>
            <p className="text-sm sm:text-base lg:text-lg leading-relaxed max-w-2xl" style={{ color: 'var(--ink-secondary)' }}>
              Mencocokkan kebutuhan mitra terpublikasi dengan karya siswa memakai lima bobot aturan yang terbuka per
              komponen, sehingga alasan kecocokan maupun celah evaluasinya dapat diperiksa langsung.
            </p>

            <div className="flex flex-wrap items-center gap-3 pt-1">
              <button
                type="button"
                onClick={() => setShowWeightEditor((prev) => !prev)}
                className="btn-primary text-sm"
              >
                {showWeightEditor ? 'Tutup Kalibrasi Bobot' : 'Uji Kalibrasi Bobot Hipotesis'}
              </button>
              <button
                type="button"
                onClick={() => navigate('needs')}
                className="btn-secondary text-sm"
              >
                Lihat Semua Kebutuhan ({publishedNeeds.length})
              </button>
            </div>

            <div
              className="rounded-2xl border p-4 text-xs sm:text-sm leading-relaxed"
              style={{
                backgroundColor: 'var(--bg-elevated)',
                borderColor: 'var(--border-subtle)',
                color: 'var(--ink-secondary)',
              }}
            >
              <strong style={{ color: 'var(--ink-primary)' }}>Catatan Transparansi Matchmaker:</strong>{' '}
              {MATCHMAKER_DISCLAIMER}
            </div>
          </div>

          {/* Right 5-Col Active Need Visual Spotlight (Veltro Industry Detail Hero Card) */}
          <div className="lg:col-span-5">
            {activeNeed && activeNeedPhoto ? (
              <div
                className="rounded-2xl border overflow-hidden shadow-md"
                style={{ backgroundColor: 'var(--bg-surface)', borderColor: 'var(--border-subtle)' }}
              >
                <div className="relative h-56 sm:h-64 overflow-hidden">
                  <img
                    key={activeNeedPhoto.src}
                    src={activeNeedPhoto.src}
                    alt={`Konteks kebutuhan ${activeNeed.title}`}
                    loading="eager"
                    className="h-full w-full object-cover vlt-photo-swap"
                  />
                  <div
                    className="pointer-events-none absolute inset-0"
                    style={{
                      background:
                        'linear-gradient(180deg, rgba(22, 21, 19, 0.08) 35%, rgba(22, 21, 19, 0.72) 100%)',
                    }}
                    aria-hidden="true"
                  />
                  <span
                    className="absolute top-3.5 left-3.5 text-xs font-medium px-3 py-1 rounded-full backdrop-blur-md border"
                    style={{
                      backgroundColor: 'rgba(22, 21, 19, 0.76)',
                      borderColor: 'rgba(245, 243, 238, 0.16)',
                      color: '#f5f3ee',
                    }}
                  >
                    Kebutuhan Aktif · {getCategoryById(activeNeed.categoryId).name.split(' & ')[0]}
                  </span>
                  <div className="absolute bottom-3.5 left-4 right-4 text-white">
                    <div className="text-xs opacity-85">{activeNeed.partnerName}</div>
                    <div className="font-display text-lg font-medium leading-snug mt-0.5 line-clamp-2">
                      {activeNeed.title}
                    </div>
                  </div>
                </div>

                <div className="grid grid-cols-3 divide-x p-4" style={{ borderColor: 'var(--border-subtle)' }}>
                  <div className="pr-3">
                    <div className="font-display tabular-nums text-xl font-medium" style={{ color: 'var(--brand-crimson)' }}>
                      RL{activeNeed.minReadinessLevel}+
                    </div>
                    <div className="text-[11px]" style={{ color: 'var(--ink-secondary)' }}>
                      Readiness Min.
                    </div>
                  </div>
                  <div className="px-3">
                    <div className="font-display text-xl font-medium" style={{ color: 'var(--brand-teal)' }}>
                      {activeNeed.priority}
                    </div>
                    <div className="text-[11px]" style={{ color: 'var(--ink-secondary)' }}>
                      Prioritas
                    </div>
                  </div>
                  <div className="pl-3">
                    <div className="font-display tabular-nums text-xl font-medium">
                      {rankedMatches.length}
                    </div>
                    <div className="text-[11px]" style={{ color: 'var(--ink-secondary)' }}>
                      Karya Dinilai
                    </div>
                  </div>
                </div>
              </div>
            ) : (
              <div className="surface-card p-8 text-center space-y-2">
                <h2 className="text-lg font-medium">Belum ada kebutuhan mitra aktif</h2>
                <p className="text-sm" style={{ color: 'var(--ink-secondary)' }}>
                  Publikasikan kebutuhan mitra untuk mulai melihat rekomendasi kecocokan karya.
                </p>
              </div>
            )}
          </div>
        </div>
      </section>

      {/* ===================================================================
          BAND 2: WARM LINEN STONE — 5-WEIGHT OVERVIEW & CALIBRATION SLIDERS
         =================================================================== */}
      <section aria-label="Pengaturan bobot hipotesis matchmaker" className="vlt-soft-band py-10 sm:py-14 border-y" style={{ borderColor: 'var(--border-subtle)' }}>
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 space-y-6">
          <div className="flex flex-wrap items-end justify-between gap-4">
            <div className="space-y-1">
              <span className="text-xs font-semibold" style={{ color: 'var(--brand-crimson)' }}>
                Bobot Aturan Terbuka (Total: {totalWeightSum}%)
              </span>
              <h2 className="text-xl sm:text-2xl font-medium">
                Lima Komponen Penilaian Kecocokan Karya
              </h2>
            </div>
            <div className="flex flex-wrap items-center gap-2.5">
              {showWeightEditor && (
                <button
                  type="button"
                  onClick={() => setWeights({ ...DEFAULT_MATCH_WEIGHTS })}
                  className="btn-secondary text-xs !min-h-[38px]"
                >
                  Kembalikan ke Bobot Hipotesis PRD
                </button>
              )}
              <button
                type="button"
                onClick={() => setShowWeightEditor((prev) => !prev)}
                className="btn-secondary text-xs !min-h-[38px]"
              >
                {showWeightEditor ? 'Sembunyikan Slider' : 'Sesuaikan Bobot'}
              </button>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3.5">
            {WEIGHT_FIELDS.map(([key, label, hint]) => (
              <div
                key={key}
                className="rounded-2xl border p-4 space-y-2.5"
                style={{ backgroundColor: 'var(--bg-surface)', borderColor: 'var(--border-subtle)' }}
              >
                <div className="flex items-baseline justify-between gap-2">
                  <label htmlFor={`weight-${key}`} className="text-xs font-semibold">
                    {label}
                  </label>
                  <span className="font-mono-code text-lg font-medium" style={{ color: 'var(--brand-crimson)' }}>
                    {weights[key]}%
                  </span>
                </div>
                <p className="text-[11px] leading-snug" style={{ color: 'var(--ink-secondary)' }}>
                  {hint}
                </p>
                {showWeightEditor ? (
                  <input
                    id={`weight-${key}`}
                    type="range"
                    min={0}
                    max={60}
                    step={5}
                    value={weights[key]}
                    onChange={(e) => handleWeightChange(key, Number(e.target.value))}
                    className="w-full cursor-pointer"
                    style={{ accentColor: 'var(--brand-crimson)' }}
                  />
                ) : (
                  <div className="h-1.5 w-full rounded-full overflow-hidden" style={{ backgroundColor: 'var(--bg-subtle)' }}>
                    <div
                      className="h-full rounded-full"
                      style={{
                        width: `${Math.min(100, (weights[key] / 60) * 100)}%`,
                        backgroundColor: 'var(--brand-crimson)',
                      }}
                    />
                  </div>
                )}
              </div>
            ))}
          </div>
        </div>
      </section>

      {publishedNeeds.length === 0 ? (
        <section className="mx-auto max-w-4xl px-4 sm:px-6 lg:px-8 py-20">
          <div className="surface-card p-10 text-center space-y-3">
            <h2 className="text-xl font-medium">Belum ada kebutuhan mitra terpublikasi</h2>
            <p className="text-sm max-w-lg mx-auto" style={{ color: 'var(--ink-secondary)' }}>
              Ajukan kebutuhan lewat Dashboard Mitra dan setujui di Moderasi Admin untuk mulai mencocokkan karya.
            </p>
          </div>
        </section>
      ) : (
        <>
          {/* ===================================================================
              BAND 3: WARM CHARCOAL — STEP 1 SELECT PARTNER NEED
             =================================================================== */}
          <section className="vlt-dark-band py-16 sm:py-20">
            <div className="relative z-10 mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 space-y-8">
              <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
                <div className="space-y-2.5 max-w-2xl">
                  <span className="vlt-eyebrow-dark">Langkah 01</span>
                  <h2 className="text-2xl sm:text-3xl lg:text-4xl font-medium leading-[1.15]">
                    Pilih Kebutuhan Mitra ({publishedNeeds.length})
                  </h2>
                  <p className="text-sm" style={{ color: 'var(--ink-dark-secondary)' }}>
                    Klik salah satu tantangan UMKM terverifikasi di bawah untuk menghitung ulang peringkat karya siswa
                    secara langsung.
                  </p>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
                {publishedNeeds.map((need) => {
                  const selected = activeNeed?.id === need.id;
                  const needPhoto = getNeedPhoto(need.title, need.categoryId);
                  return (
                    <button
                      key={need.id}
                      type="button"
                      onClick={() => setActiveNeedId(need.id)}
                      aria-pressed={selected}
                      className="vlt-dark-card text-left rounded-2xl p-4 flex flex-col justify-between gap-4 cursor-pointer"
                      style={{
                        borderColor: selected ? 'var(--accent-on-dark)' : undefined,
                        boxShadow: selected ? '0 0 0 1px var(--accent-on-dark)' : undefined,
                      }}
                    >
                      <div className="space-y-3.5 w-full">
                        <div
                          className="relative h-32 w-full rounded-xl overflow-hidden border"
                          style={{ borderColor: 'rgba(245, 243, 238, 0.1)' }}
                        >
                          <img
                            src={needPhoto.src}
                            alt=""
                            loading="lazy"
                            decoding="async"
                            className="h-full w-full object-cover object-center"
                          />
                          <span
                            className="absolute top-2.5 left-2.5 text-[11px] font-medium px-2.5 py-0.5 rounded-full backdrop-blur-md border"
                            style={{
                              backgroundColor: selected ? '#b84020' : 'rgba(22, 21, 19, 0.78)',
                              borderColor: selected ? '#e88367' : 'rgba(245, 243, 238, 0.16)',
                              color: '#f5f3ee',
                            }}
                          >
                            {selected ? 'Dipilih' : getCategoryById(need.categoryId).name.split(' & ')[0]}
                          </span>
                        </div>

                        <div className="space-y-1">
                          <h3 className="text-base font-medium leading-snug line-clamp-2">{need.title}</h3>
                          <p className="text-xs truncate" style={{ color: 'var(--ink-dark-secondary)' }}>
                            {need.partnerName}
                          </p>
                        </div>
                      </div>

                      <div
                        className="w-full flex items-center justify-between pt-3 border-t text-xs"
                        style={{ borderColor: 'rgba(245, 243, 238, 0.1)' }}
                      >
                        <span className="font-mono-code font-medium" style={{ color: 'var(--ink-dark-primary)' }}>
                          Min. RL{need.minReadinessLevel}
                        </span>
                        <span style={{ color: selected ? 'var(--accent-on-dark)' : 'var(--ink-dark-faint)' }}>
                          Prioritas {need.priority}
                        </span>
                      </div>
                    </button>
                  );
                })}
              </div>
            </div>
          </section>

          {/* ===================================================================
              BAND 4: WARM PAPER — STEP 2 RANKED MATCHES & EXPLAINABILITY
             =================================================================== */}
          <section className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 py-16 sm:py-24 space-y-8">
            {activeNeed && (
              <div
                className="rounded-2xl border p-6 sm:p-8 flex flex-col lg:flex-row lg:items-center justify-between gap-6"
                style={{ backgroundColor: 'var(--bg-surface)', borderColor: 'var(--border-subtle)' }}
              >
                <div className="space-y-2.5 max-w-3xl">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="vlt-eyebrow">Langkah 02</span>
                    <StatusTag label={`Prioritas ${activeNeed.priority}`} tone="ochre" />
                    <StatusTag label={`Min. RL${activeNeed.minReadinessLevel}`} tone="neutral" />
                  </div>
                  <h2 className="text-2xl sm:text-3xl font-medium leading-snug">
                    Rekomendasi Karya untuk: {activeNeed.title}
                  </h2>
                  <p className="text-sm leading-relaxed" style={{ color: 'var(--ink-secondary)' }}>
                    {activeNeed.problemStatement}
                  </p>
                </div>

                <div className="lg:max-w-sm space-y-2 shrink-0">
                  <div className="text-xs font-semibold" style={{ color: 'var(--ink-secondary)' }}>
                    Kemampuan yang diminta
                  </div>
                  <div className="flex flex-wrap gap-1.5">
                    {activeNeed.requiredCapabilities.map((cap) => (
                      <span
                        key={cap}
                        className="text-xs px-2.5 py-1 rounded-full border"
                        style={{
                          backgroundColor: 'var(--bg-elevated)',
                          borderColor: 'var(--border-subtle)',
                          color: 'var(--ink-primary)',
                        }}
                      >
                        {cap}
                      </span>
                    ))}
                  </div>
                </div>
              </div>
            )}

            {rankError && (
              <div
                role="status"
                className="rounded-2xl border p-4 text-sm"
                style={{ backgroundColor: 'var(--brand-crimson-soft)', borderColor: 'var(--brand-crimson)' }}
              >
                {rankError}
              </div>
            )}

            {rankLoading && !rankError && (
              <div className="surface-subtle p-6 text-sm" style={{ color: 'var(--ink-secondary)' }}>
                Memuat peringkat kecocokan dari server...
              </div>
            )}

            <div className="space-y-6">
              {rankedMatches.map((match, idx) => {
                const project = state.projects.find((p) => p.id === match.projectId);
                if (!project) return null;
                const isTop = idx === 0;
                return (
                  <article
                    key={match.projectId}
                    className="vlt-tri-card surface-card p-6 sm:p-8 space-y-6"
                    style={{
                      borderColor: isTop ? 'var(--brand-crimson)' : 'var(--border-subtle)',
                    }}
                  >
                    {/* Veltro Corner Triangle Rank Marker */}
                    <div
                      className="vlt-corner-tri"
                      style={{
                        backgroundColor: isTop ? 'var(--brand-crimson-soft)' : 'var(--bg-subtle)',
                        color: isTop ? 'var(--brand-crimson)' : 'var(--ink-secondary)',
                      }}
                      aria-hidden="true"
                    >
                      <span className="font-display text-xs font-semibold">#{idx + 1}</span>
                    </div>

                    <div className="flex flex-col lg:flex-row lg:items-start justify-between gap-6 pr-8">
                      <div className="flex flex-col sm:flex-row items-start gap-5 min-w-0 flex-1">
                        <button
                          type="button"
                          onClick={() => navigate('project_detail', { projectId: project.id })}
                          aria-label={`Lihat detail karya ${project.title}`}
                          className="group relative w-full sm:w-44 h-36 sm:h-28 rounded-xl overflow-hidden border shrink-0 cursor-pointer block"
                          style={{ borderColor: 'var(--border-subtle)', backgroundColor: 'var(--bg-elevated)' }}
                        >
                          <img
                            src={getProjectPhoto(project.slug, project.categoryId).src}
                            alt=""
                            loading="lazy"
                            decoding="async"
                            className="h-full w-full object-cover object-center transition-transform duration-500 group-hover:scale-[1.06]"
                          />
                          <span
                            className="vlt-port-arrow absolute top-2 right-2 w-7 h-7 rounded-full inline-flex items-center justify-center text-xs"
                            aria-hidden="true"
                          >
                            &#8599;
                          </span>
                        </button>

                        <div className="space-y-2 min-w-0">
                          <div className="flex flex-wrap items-center gap-2">
                            <span className="font-mono-code text-xs font-semibold" style={{ color: isTop ? 'var(--brand-crimson)' : 'var(--ink-secondary)' }}>
                              Peringkat #{idx + 1}
                            </span>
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
                          <h3 className="text-xl sm:text-2xl font-medium leading-snug">
                            <button
                              type="button"
                              onClick={() => navigate('project_detail', { projectId: project.id })}
                              className="text-left hover:underline cursor-pointer"
                            >
                              {project.title}
                            </button>
                          </h3>
                          <p className="text-sm leading-relaxed" style={{ color: 'var(--ink-secondary)' }}>
                            {project.tagline}
                          </p>
                        </div>
                      </div>

                      {/* Architectural Score Block */}
                      <div
                        className="rounded-2xl px-6 py-4 text-center shrink-0 border min-w-[120px]"
                        style={
                          isTop
                            ? {
                                backgroundColor: '#1a1917',
                                borderColor: '#1a1917',
                                color: '#f5f3ee',
                              }
                            : {
                                backgroundColor: 'var(--bg-elevated)',
                                borderColor: 'var(--border-subtle)',
                                color: 'var(--ink-primary)',
                              }
                        }
                      >
                        <div className="font-mono-code text-3xl font-medium leading-none">{match.totalScore}</div>
                        <div
                          className="text-[11px] mt-1.5"
                          style={{ color: isTop ? '#b5b1a7' : 'var(--ink-secondary)' }}
                        >
                          Skor / 100
                        </div>
                      </div>
                    </div>

                    {/* 5-Component Breakdown Grid */}
                    <div
                      className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-4 pt-5 border-t"
                      style={{ borderColor: 'var(--border-subtle)' }}
                    >
                      {match.components.map((comp, cIdx) => (
                        <div key={comp.key} className="space-y-1.5">
                          <div className="flex items-center justify-between text-xs">
                            <span className="font-medium">{comp.label}</span>
                            <span className="font-mono-code font-medium">{comp.score}%</span>
                          </div>
                          <div
                            className="h-1.5 w-full rounded-full overflow-hidden"
                            style={{ backgroundColor: 'var(--bg-subtle)' }}
                          >
                            <div
                              className="h-full rounded-full"
                              style={{
                                width: `${comp.score}%`,
                                backgroundColor:
                                  cIdx === 0
                                    ? 'var(--brand-crimson)'
                                    : comp.score >= 70
                                      ? 'var(--brand-teal)'
                                      : 'var(--bar-neutral)',
                              }}
                            />
                          </div>
                          <p className="text-[11px] leading-snug" style={{ color: 'var(--ink-secondary)' }}>
                            Bobot {comp.weight}% ({comp.weightedPoints} poin)
                          </p>
                        </div>
                      ))}
                    </div>

                    {/* 2-Column Editorial Explainability Panel */}
                    <div
                      className="grid grid-cols-1 md:grid-cols-2 gap-6 rounded-xl p-5 text-xs sm:text-sm border"
                      style={{ backgroundColor: 'var(--bg-elevated)', borderColor: 'var(--border-subtle)' }}
                    >
                      <div className="space-y-2">
                        <p className="font-display font-medium text-sm">Alasan Kecocokan</p>
                        <ul className="space-y-2" style={{ color: 'var(--ink-secondary)' }}>
                          {match.reasons.length > 0 ? (
                            match.reasons.map((r) => (
                              <li key={r} className="flex items-start gap-2">
                                <span
                                  className="w-4 h-4 rounded-full inline-flex items-center justify-center shrink-0 mt-0.5"
                                  style={{ backgroundColor: 'var(--brand-teal-soft)', color: 'var(--brand-teal)' }}
                                  aria-hidden="true"
                                >
                                  <CheckIcon className="w-2.5 h-2.5" />
                                </span>
                                <span>{r}</span>
                              </li>
                            ))
                          ) : (
                            <li>Irisan kata kunci terbatas; tinjau manual jika ingin eksplorasi lintas bidang.</li>
                          )}
                        </ul>
                      </div>

                      <div className="space-y-2">
                        <p className="font-display font-medium text-sm">Celah &amp; Catatan Evaluasi</p>
                        <ul className="space-y-2" style={{ color: 'var(--ink-secondary)' }}>
                          {match.gaps.length > 0 ? (
                            match.gaps.map((g) => (
                              <li key={g} className="flex items-start gap-2">
                                <span
                                  className="font-mono-code text-[11px] font-semibold shrink-0 mt-0.5"
                                  style={{ color: 'var(--accent-ochre)' }}
                                  aria-hidden="true"
                                >
                                  !
                                </span>
                                <span>{g}</span>
                              </li>
                            ))
                          ) : (
                            <li>Tidak ada celah utama pada kategori maupun tingkat readiness minimum.</li>
                          )}
                        </ul>
                      </div>
                    </div>

                    <div className="flex flex-wrap items-center justify-end gap-3 pt-1">
                      <button
                        type="button"
                        onClick={() => navigate('project_detail', { projectId: project.id })}
                        className="btn-secondary text-sm"
                      >
                        Buka Detail &amp; Bukti Karya
                      </button>
                      <button
                        type="button"
                        onClick={() => navigate('project_detail', { projectId: project.id })}
                        className="btn-primary text-sm"
                      >
                        Ajukan Kolaborasi sebagai Mitra &#8599;
                      </button>
                    </div>
                  </article>
                );
              })}
            </div>
          </section>
        </>
      )}

      {/* ===================================================================
          BAND 5: SOFT STONE CTA STRIP
         =================================================================== */}
      <section className="vlt-soft-band py-14 border-t" style={{ borderColor: 'var(--border-subtle)' }}>
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 flex flex-col md:flex-row md:items-center justify-between gap-6">
          <div className="space-y-1.5 max-w-xl">
            <h2 className="text-2xl font-medium">Ingin Memahami Standar Kurasi RL1 sampai RL9?</h2>
            <p className="text-sm" style={{ color: 'var(--ink-secondary)' }}>
              Pelajari rubrik penilaian bukti lintas 7 kategori dan perlindungan hak karya melalui Consent Record.
            </p>
          </div>
          <div className="flex flex-wrap gap-3">
            <button type="button" onClick={() => navigate('about')} className="btn-primary text-sm">
              Pelajari Tata Kelola &#8599;
            </button>
            <button type="button" onClick={() => navigate('catalog')} className="btn-secondary text-sm">
              Jelajahi Katalog Karya
            </button>
          </div>
        </div>
      </section>
    </div>
  );
};
