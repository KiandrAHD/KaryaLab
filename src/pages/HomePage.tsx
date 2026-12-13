import React, { useMemo, useState } from 'react';
import { useKaryaLab } from '../store/KaryaLabContext';
import { getCategoryById } from '../domain/readiness';
import { evaluateMatch } from '../domain/matchmaker';
import { ReadinessMeter } from '../components/ReadinessMeter';
import { ProjectVisualPreview } from '../components/ProjectVisualPreview';
import { WorkflowBlueprint } from '../components/WorkflowBlueprint';
import { CheckIcon, LayersIcon, ShieldCheckIcon } from '../components/Icons';

export const HomePage: React.FC = () => {
  const { state, navigate } = useKaryaLab();
  const publishedProjects = useMemo(
    () => state.projects.filter((p) => p.status === 'Published'),
    [state.projects]
  );
  const publishedNeeds = useMemo(
    () => state.partnerNeeds.filter((n) => n.status === 'Published'),
    [state.partnerNeeds]
  );
  const verifiedPartners = useMemo(
    () => state.partners.filter((p) => p.verificationStatus === 'Verified'),
    [state.partners]
  );

  // Panel Slate-Gray: tab karya interaktif
  const showcaseTabs = publishedProjects.slice(0, 4);
  const [activeSlateId, setActiveSlateId] = useState<string>(showcaseTabs[0]?.id ?? '');
  const activeSlateProject =
    showcaseTabs.find((p) => p.id === activeSlateId) ?? showcaseTabs[0] ?? publishedProjects[0];

  const slateBestMatch = useMemo(() => {
    if (!activeSlateProject || publishedNeeds.length === 0) return null;
    const scored = publishedNeeds
      .map((need) => ({
        need,
        result: evaluateMatch(need, activeSlateProject, state.matchWeights),
      }))
      .sort((a, b) => b.result.totalScore - a.result.totalScore);
    return scored[0] ?? null;
  }, [activeSlateProject, publishedNeeds, state.matchWeights]);

  // Panel Accordion Solutions: karya yang sedang diperluas
  const [expandedId, setExpandedId] = useState<string>(publishedProjects[0]?.id ?? '');
  const expandedProject =
    publishedProjects.find((p) => p.id === expandedId) ?? publishedProjects[0];

  const expandedMatch = useMemo(() => {
    if (!expandedProject || publishedNeeds.length === 0) return null;
    const scored = publishedNeeds
      .map((need) => ({
        need,
        result: evaluateMatch(need, expandedProject, state.matchWeights),
      }))
      .sort((a, b) => b.result.totalScore - a.result.totalScore);
    return scored[0] ?? null;
  }, [expandedProject, publishedNeeds, state.matchWeights]);

  return (
    <div>
      {/* SECTION 1: FULL-BLEED OBSIDIAN INDUSTRIAL HERO (terinspirasi Shakuro shot 26534406) */}
      <section
        className="relative overflow-hidden"
        style={{ backgroundColor: '#0A0B0D', color: '#FFFFFF' }}
      >
        {/* Foto editorial low-key lab rekayasa di sisi kanan */}
        <div className="pointer-events-none absolute inset-0" aria-hidden="true">
          <img
            src="/assets/hero-industrial-lab.jpg"
            alt=""
            fetchPriority="high"
            className="h-full w-full object-cover object-right"
          />
          {/* Scrim gelap mulus di sisi kiri & mobile agar tipografi putih kontras sangat tinggi */}
          <div
            className="absolute inset-0 md:hidden"
            style={{
              background:
                'linear-gradient(180deg, rgba(10,11,13,0.84) 0%, rgba(10,11,13,0.72) 55%, rgba(10,11,13,0.94) 100%)',
            }}
          />
          <div
            className="hidden md:block absolute inset-0"
            style={{
              background:
                'linear-gradient(90deg, #0A0B0D 0%, #0A0B0D 38%, rgba(10,11,13,0.82) 52%, rgba(10,11,13,0.18) 76%, rgba(10,11,13,0.08) 100%)',
            }}
          />
          <div
            className="absolute inset-x-0 bottom-0 h-32"
            style={{
              background: 'linear-gradient(180deg, transparent 0%, rgba(10,11,13,0.88) 100%)',
            }}
          />
        </div>

        <div className="relative mx-auto max-w-[1360px] px-4 sm:px-6 lg:px-10 pt-16 sm:pt-24 pb-12 sm:pb-14 min-h-[600px] lg:min-h-[670px] flex flex-col justify-between gap-14">
          {/* Blok Tajuk Utama Kiri */}
          <div className="max-w-[590px] space-y-6">
            <div className="inline-flex items-center gap-2 font-mono-code text-[11px] uppercase tracking-[0.1em]" style={{ color: '#B8BCC4' }}>
              <span className="h-1.5 w-1.5 inline-block" style={{ backgroundColor: '#0A33FF' }} />
              <span>SMK Telkom Purwokerto · SDG 9 Innovation Hub</span>
            </div>

            <h1
              className="text-[36px] sm:text-[52px] lg:text-[58px] font-medium leading-[1.06] tracking-[-0.03em]"
              style={{ color: '#FFFFFF' }}
            >
              Inovasi siswa terukur untuk industri dan UMKM Banyumas
            </h1>

            <p className="text-base sm:text-[17px] leading-[1.6] max-w-[490px]" style={{ color: '#B8BCC4' }}>
              Platform etalase karya lintas jurusan dengan validasi Readiness Level kurator, pencocokan kebutuhan mitra
              berbasis aturan, dan pencatatan izin hak karya yang terdokumentasi.
            </p>

            {/* Dua tombol persegi tajam bergaya industrial */}
            <div className="flex flex-wrap items-center gap-3 pt-2">
              <button type="button" onClick={() => navigate('catalog')} className="btn-hero-white">
                Jelajahi Katalog Karya
              </button>
              <button type="button" onClick={() => navigate('matchmaker')} className="btn-hero-outline">
                Uji Matchmaker
              </button>
            </div>
          </div>

          {/* Strip 3 Metrik Nyata di Dasar Hero (dihitung langsung dari state katalog) */}
          <div
            className="pt-8 border-t grid grid-cols-1 sm:grid-cols-12 gap-6 items-end"
            style={{ borderColor: 'rgba(255, 255, 255, 0.14)' }}
          >
            <div className="sm:col-span-9 grid grid-cols-3 gap-4 sm:gap-8">
              <div>
                <div className="text-2xl sm:text-4xl font-medium tabular-nums" style={{ color: '#FFFFFF' }}>
                  {publishedProjects.length}
                </div>
                <p className="text-xs sm:text-sm mt-1 leading-snug" style={{ color: '#B8BCC4' }}>
                  Karya lintas jurusan terpublikasi & dimoderasi
                </p>
              </div>
              <div>
                <div className="text-2xl sm:text-4xl font-medium tabular-nums" style={{ color: '#FFFFFF' }}>
                  RL1-9
                </div>
                <p className="text-xs sm:text-sm mt-1 leading-snug" style={{ color: '#B8BCC4' }}>
                  Skala kesiapan mandiri vs terverifikasi kurator
                </p>
              </div>
              <div>
                <div className="text-2xl sm:text-4xl font-medium tabular-nums" style={{ color: '#FFFFFF' }}>
                  {publishedNeeds.length}
                </div>
                <p className="text-xs sm:text-sm mt-1 leading-snug" style={{ color: '#B8BCC4' }}>
                  Kebutuhan aktif dari {verifiedPartners.length} mitra terverifikasi
                </p>
              </div>
            </div>

            <div className="sm:col-span-3 sm:text-right">
              <p className="font-mono-code text-[11px] uppercase tracking-[0.06em]" style={{ color: '#B8BCC4' }}>
                Prototipe Lokal KL-PD-001
              </p>
              <p className="text-xs mt-0.5" style={{ color: '#8E94A0' }}>
                Data simulasi tanpa PII siswa nyata
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* SECTION 2: 4 PILAR ARSITEKTURAL DI ATAS KANVAS BERSIH (▪ TATA KELOLA KARYALAB) */}
      <section className="mx-auto max-w-[1360px] px-4 sm:px-6 lg:px-10 py-16 sm:py-24 space-y-12">
        <div className="text-center max-w-2xl mx-auto space-y-3">
          <div className="ind-eyebrow">
            <span className="ind-eyebrow-dot" />
            <span>Standar Platform</span>
          </div>
          <h2 className="text-3xl sm:text-4xl font-medium tracking-[-0.025em]">
            Inovasi pelajar, dirancang untuk dipercaya industri
          </h2>
        </div>

        <div
          className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 border-t border-b divide-y sm:divide-y-0 lg:divide-x"
          style={{ borderColor: 'var(--border-subtle)' }}
        >
          {[
            {
              code: '01',
              title: 'Terverifikasi Berlapis',
              desc: 'Email siswa bukan bukti identitas. School Verifier memvalidasi status sekolah sebelum persetujuan akhir Admin.',
              icon: <ShieldCheckIcon className="w-5 h-5" />,
            },
            {
              code: '02',
              title: 'Terukur RL1 sampai RL9',
              desc: 'Self-Assessed RL siswa dan Verified RL kurator tampil terpisah bersama bukti kategori dan catatan tertulis.',
              icon: <LayersIcon className="w-5 h-5" />,
            },
            {
              code: '03',
              title: 'Matchmaker Transparan',
              desc: 'Lima bobot terbuka (Masalah 35%, Fitur 25%, Teknologi 15%, Readiness 15%, Target Pengguna 10%) tanpa kotak hitam.',
              icon: <CheckIcon className="w-5 h-5" />,
            },
            {
              code: '04',
              title: 'Hak Karya Terlindungi',
              desc: 'Hak cipta tetap pada pencipta. Accepted tidak sama dengan Authorized sebelum Consent Record dicatat eksplisit.',
              icon: <ShieldCheckIcon className="w-5 h-5" />,
            },
          ].map((pillar) => (
            <div key={pillar.code} className="p-6 sm:p-8 space-y-4">
              <div className="flex items-center justify-between">
                <span style={{ color: 'var(--ink-primary)' }}>{pillar.icon}</span>
                <span className="font-mono-code text-xs" style={{ color: 'var(--ink-secondary)' }}>
                  {pillar.code}
                </span>
              </div>
              <h3 className="text-lg font-medium">{pillar.title}</h3>
              <p className="text-sm leading-relaxed" style={{ color: 'var(--ink-secondary)' }}>
                {pillar.desc}
              </p>
            </div>
          ))}
        </div>
      </section>

      {/* SECTION 3: SLATE-GRAY INDUSTRIAL METRICS & READINESS SHOWCASE (terinspirasi panel abu-abu Shakuro) */}
      {activeSlateProject && (
        <section className="mx-auto max-w-[1360px] px-4 sm:px-6 lg:px-10 pb-16 sm:pb-24">
          <div
            className="grid grid-cols-1 lg:grid-cols-12 overflow-hidden border"
            style={{
              backgroundColor: 'var(--bg-slate)',
              borderColor: 'var(--border-subtle)',
              color: '#FFFFFF',
            }}
          >
            {/* Kiri: Fotografi Perangkat Keras Minimalis Arsitektural */}
            <div className="lg:col-span-5 relative min-h-[300px] lg:min-h-[520px] bg-[#DCE0E6]">
              <img
                src="/assets/industrial-hardware-showcase.jpg"
                alt="Prototipe modul perangkat keras rekayasa presisi pada latar abu-abu studio"
                className="h-full w-full object-cover object-center"
              />
            </div>

            {/* Kanan: Inspektor Interaktif Karya + Grid Metrik 2x2 Presisi */}
            <div className="lg:col-span-7 p-6 sm:p-10 lg:p-12 flex flex-col justify-between gap-8">
              <div className="space-y-5">
                <div className="inline-flex items-center gap-2 font-mono-code text-[11px] uppercase tracking-[0.08em]" style={{ color: '#D5DAE2' }}>
                  <span className="h-1.5 w-1.5 inline-block" style={{ backgroundColor: '#FFFFFF' }} />
                  <span>Inspektor Kesiapan & Kecocokan Langsung</span>
                </div>

                <h2 className="text-2xl sm:text-4xl font-medium leading-[1.12] tracking-[-0.025em]" style={{ color: '#FFFFFF' }}>
                  Evaluasi bukti karya dan skor kecocokan dalam satu layar
                </h2>

                {/* Selector Karya Interaktif */}
                <div className="flex flex-wrap gap-2" role="tablist" aria-label="Pilih karya pada panel metrik">
                  {showcaseTabs.map((item) => {
                    const selected = item.id === activeSlateProject.id;
                    return (
                      <button
                        key={item.id}
                        type="button"
                        role="tab"
                        aria-selected={selected}
                        onClick={() => setActiveSlateId(item.id)}
                        className="min-h-[40px] px-3.5 py-2 text-xs font-medium rounded-[2px] border cursor-pointer"
                        style={{
                          backgroundColor: selected ? '#FFFFFF' : 'rgba(255,255,255,0.06)',
                          color: selected ? '#0A0B0D' : '#FFFFFF',
                          borderColor: selected ? '#FFFFFF' : 'rgba(255,255,255,0.22)',
                        }}
                      >
                        {item.title}
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Grid 2x2 Metrik Besar bergaya Shakuro */}
              <div
                className="grid grid-cols-2 gap-6 py-6 border-t border-b"
                style={{ borderColor: 'rgba(255, 255, 255, 0.16)' }}
              >
                <div>
                  <div className="font-mono-code text-3xl sm:text-4xl font-medium" style={{ color: '#FFFFFF' }}>
                    {activeSlateProject.verifiedReadinessLevel
                      ? `RL${activeSlateProject.verifiedReadinessLevel}`
                      : 'Pending'}
                  </div>
                  <p className="text-xs sm:text-sm mt-1" style={{ color: '#D5DAE2' }}>
                    Verified Readiness Level ditetapkan kurator
                  </p>
                </div>
                <div>
                  <div className="font-mono-code text-3xl sm:text-4xl font-medium" style={{ color: '#FFFFFF' }}>
                    RL{activeSlateProject.selfReadinessLevel}
                  </div>
                  <p className="text-xs sm:text-sm mt-1" style={{ color: '#D5DAE2' }}>
                    Self-Assessed Readiness yang diajukan siswa ({activeSlateProject.major})
                  </p>
                </div>
                <div>
                  <div className="font-mono-code text-3xl sm:text-4xl font-medium" style={{ color: '#FFFFFF' }}>
                    {slateBestMatch ? `${slateBestMatch.result.totalScore}/100` : '-'}
                  </div>
                  <p className="text-xs sm:text-sm mt-1" style={{ color: '#D5DAE2' }}>
                    Skor kecocokan tertinggi: {slateBestMatch?.need.partnerName ?? 'Menunggu kebutuhan'}
                  </p>
                </div>
                <div>
                  <div className="font-mono-code text-3xl sm:text-4xl font-medium" style={{ color: '#FFFFFF' }}>
                    {activeSlateProject.contributors.filter((c) => c.confirmedByContributor).length}
                  </div>
                  <p className="text-xs sm:text-sm mt-1" style={{ color: '#D5DAE2' }}>
                    Kontributor terkonfirmasi dengan hak cipta terlindungi
                  </p>
                </div>
              </div>

              <div className="flex flex-wrap items-center gap-3">
                <button
                  type="button"
                  onClick={() => navigate('project_detail', { projectId: activeSlateProject.id })}
                  className="btn-hero-white"
                >
                  Tinjau Bukti & Detail Karya
                </button>
                {slateBestMatch && (
                  <button
                    type="button"
                    onClick={() => navigate('matchmaker', { needId: slateBestMatch.need.id })}
                    className="btn-hero-outline"
                  >
                    Buka Rincian Matchmaker
                  </button>
                )}
              </div>
            </div>
          </div>
        </section>
      )}

      {/* SECTION 4: SOLUTIONS ACCORDION + LIVE TECHNICAL PREVIEW (terinspirasi ▪ SOLUTIONS Shakuro) */}
      <section className="mx-auto max-w-[1360px] px-4 sm:px-6 lg:px-10 pb-20 sm:pb-24 space-y-10">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div className="space-y-2 max-w-2xl">
            <div className="ind-eyebrow">
              <span className="ind-eyebrow-dot" />
              <span>Etalase Karya Lintas Jurusan</span>
            </div>
            <h2 className="text-3xl sm:text-4xl font-medium tracking-[-0.025em]">
              Katalog solusi terkurasi untuk operasional sekolah dan UMKM
            </h2>
          </div>
          <button type="button" onClick={() => navigate('catalog')} className="btn-primary text-sm">
            Buka Katalog Lengkap ({publishedProjects.length})
          </button>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-12 items-start">
          {/* Kiri: Accordion Karya Interaktif */}
          <div className="lg:col-span-6 border-t divide-y" style={{ borderColor: 'var(--border-subtle)' }}>
            {publishedProjects.map((project, idx) => {
              const isOpen = expandedProject?.id === project.id;
              return (
                <div key={project.id} className="py-4">
                  <button
                    type="button"
                    aria-expanded={isOpen}
                    onClick={() => setExpandedId(project.id)}
                    className="w-full flex items-center justify-between gap-4 text-left min-h-[44px] cursor-pointer"
                  >
                    <div className="flex items-baseline gap-3 min-w-0">
                      <span className="font-mono-code text-xs shrink-0" style={{ color: 'var(--ink-secondary)' }}>
                        0{idx + 1}
                      </span>
                      <span
                        className="text-lg font-medium truncate"
                        style={{ color: isOpen ? 'var(--brand-crimson)' : 'var(--ink-primary)' }}
                      >
                        {project.title}
                      </span>
                    </div>
                    <span className="font-mono-code text-xs shrink-0" style={{ color: 'var(--ink-secondary)' }}>
                      {project.verifiedReadinessLevel ? `RL${project.verifiedReadinessLevel}` : `Self RL${project.selfReadinessLevel}`}
                      {'  '}
                      {isOpen ? '-' : '+'}
                    </span>
                  </button>

                  {isOpen && (
                    <div className="pt-3 pl-7 space-y-3 enter-gentle">
                      <p className="text-sm leading-relaxed" style={{ color: 'var(--ink-secondary)' }}>
                        {project.problemStatement}
                      </p>
                      <div className="flex flex-wrap items-center gap-3 text-xs">
                        <span className="font-mono-code" style={{ color: 'var(--ink-secondary)' }}>
                          {getCategoryById(project.categoryId).name} · {project.major}
                        </span>
                        <button
                          type="button"
                          onClick={() => navigate('project_detail', { projectId: project.id })}
                          className="font-medium underline underline-offset-4 cursor-pointer min-h-[44px] inline-flex items-center"
                          style={{ color: 'var(--brand-crimson)' }}
                        >
                          Buka detail karya
                        </button>
                      </div>
                    </div>
                  )}
                </div>
              );
            })}
          </div>

          {/* Kanan: Panel Skema Teknis & Matchmaker yang berubah live mengikuti Accordion */}
          {expandedProject && (
            <div className="lg:col-span-6 surface-subtle p-5 sm:p-7 space-y-5">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <p className="font-mono-code text-[11px] uppercase tracking-[0.06em]" style={{ color: 'var(--ink-secondary)' }}>
                    Pratinjau Teknis · {getCategoryById(expandedProject.categoryId).name}
                  </p>
                  <h3 className="text-xl font-medium mt-0.5">{expandedProject.title}</h3>
                </div>
                {expandedMatch && (
                  <div className="text-right">
                    <div className="font-mono-code text-xl font-medium" style={{ color: 'var(--brand-crimson)' }}>
                      {expandedMatch.result.totalScore}/100
                    </div>
                    <div className="text-[11px]" style={{ color: 'var(--ink-secondary)' }}>
                      Skor Matchmaker
                    </div>
                  </div>
                )}
              </div>

              <ProjectVisualPreview slug={expandedProject.slug} categoryId={expandedProject.categoryId} />

              <div className="surface-card p-4">
                <ReadinessMeter
                  selfLevel={expandedProject.selfReadinessLevel}
                  verifiedLevel={expandedProject.verifiedReadinessLevel}
                />
              </div>

              {expandedMatch && (
                <div className="space-y-2">
                  <p className="text-xs font-medium" style={{ color: 'var(--ink-secondary)' }}>
                    Cocok tertinggi dengan kebutuhan: <strong style={{ color: 'var(--ink-primary)' }}>{expandedMatch.need.title}</strong>
                  </p>
                  <div className="grid grid-cols-5 gap-2">
                    {expandedMatch.result.components.map((comp, i) => (
                      <div key={comp.key} className="space-y-1">
                        <div className="font-mono-code text-[11px] font-medium">{comp.score}%</div>
                        <div className="h-1.5 w-full" style={{ backgroundColor: 'var(--border-subtle)' }}>
                          <div
                            className="h-full"
                            style={{
                              width: `${comp.score}%`,
                              backgroundColor: i === 0 ? '#0A33FF' : 'var(--brand-teal)',
                            }}
                          />
                        </div>
                        <div className="text-[10px] truncate" style={{ color: 'var(--ink-secondary)' }} title={comp.label}>
                          {comp.label.replace('Kesesuaian ', '')}
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </div>
          )}
        </div>
      </section>

      {/* SECTION 5: INTERACTIVE 4-STAGE WORKFLOW BLUEPRINT (21st.dev #43113) */}
      <div className="mx-auto max-w-[1360px] px-4 sm:px-6 lg:px-10 pb-20">
        <WorkflowBlueprint />
      </div>
    </div>
  );
};
