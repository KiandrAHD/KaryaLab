import React, { useMemo, useState } from 'react';
import { useKaryaLab } from '../store/KaryaLabContext';
import { CATEGORIES, getCategoryById } from '../domain/readiness';
import { useMatchmakerRanks } from '../hooks/useMatchmakerRanks';
import { getProjectPhoto, ProjectVisualPreview } from './ProjectVisualPreview';
import { ReadinessMeter } from './ReadinessMeter';
import { CheckIcon } from './Icons';

type ShowcaseTabId = 'matchmaker' | 'analytics' | 'pipeline' | 'showcase';

const TABS: { id: ShowcaseTabId; label: string; sub: string }[] = [
  { id: 'matchmaker', label: 'Matchmaker Aturan', sub: '5 bobot transparan' },
  { id: 'analytics', label: 'Analitik Readiness', sub: 'Distribusi RL1 sampai RL9' },
  { id: 'pipeline', label: 'Kolaborasi & Consent', sub: 'Accepted != Authorized' },
  { id: 'showcase', label: 'Pratinjau Karya', sub: 'Skema & bukti kurator' },
];

export const FolioShowcaseTabs: React.FC = () => {
  const { state, navigate, setRole } = useKaryaLab();
  const [activeTab, setActiveTab] = useState<ShowcaseTabId>('matchmaker');

  const publishedProjects = useMemo(
    () => state.projects.filter((p) => p.status === 'Published'),
    [state.projects]
  );
  const publishedNeeds = useMemo(
    () => state.partnerNeeds.filter((n) => n.status === 'Published'),
    [state.partnerNeeds]
  );

  const [selectedNeedId, setSelectedNeedId] = useState<string>(publishedNeeds[0]?.id ?? '');
  const activeNeed =
    publishedNeeds.find((n) => n.id === selectedNeedId) ?? publishedNeeds[0] ?? null;

  // Peringkat dihitung server; klien hanya memetakan hasil ke karya yang dimuat.
  const { ranks: matchRanks } = useMatchmakerRanks(
    useMemo(() => (activeNeed ? [activeNeed.id] : []), [activeNeed]),
    state.matchWeights
  );

  const rankedForNeed = useMemo(() => {
    if (!activeNeed) return [];
    return (matchRanks[activeNeed.id] ?? [])
      .map((result) => ({
        project: publishedProjects.find((p) => p.id === result.projectId),
        result,
      }))
      .filter((entry): entry is { project: (typeof publishedProjects)[number]; result: typeof entry.result } => Boolean(entry.project))
      .slice(0, 3);
  }, [activeNeed, publishedProjects, matchRanks]);

  const [selectedProjectId, setSelectedProjectId] = useState<string>(publishedProjects[0]?.id ?? '');
  const activeProject =
    publishedProjects.find((p) => p.id === selectedProjectId) ?? publishedProjects[0] ?? null;

  const [selectedCollabId, setSelectedCollabId] = useState<string>(state.collaborations[1]?.id ?? state.collaborations[0]?.id ?? '');
  const activeCollab =
    state.collaborations.find((c) => c.id === selectedCollabId) ?? state.collaborations[0] ?? null;

  const categoryCounts = useMemo(() => {
    const map = new Map<string, number>();
    for (const proj of state.projects) {
      map.set(proj.categoryId, (map.get(proj.categoryId) ?? 0) + 1);
    }
    return CATEGORIES.map((cat) => ({
      ...cat,
      count: map.get(cat.id) ?? 0,
    })).filter((c) => c.count > 0);
  }, [state.projects]);

  const verifiedProjectCount = publishedProjects.filter((p) => p.verifiedReadinessLevel !== null).length;
  const verifiedPartnerCount = state.partners.filter((p) => p.verificationStatus === 'Verified').length;
  const activeConsentCount = state.collaborations.reduce(
    (sum, c) => sum + c.consents.filter((cn) => !cn.revoked).length,
    0
  );

  return (
    <section className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 py-20 sm:py-28 space-y-10">
      {/* Split Header bergaya Folio */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-end">
        <div className="lg:col-span-7 space-y-3">
          <p className="folio-eyebrow">RUANG KERJA INTERAKTIF</p>
          <h2 className="font-editorial-serif text-3xl sm:text-4xl lg:text-[46px] font-semibold leading-[1.08]">
            Mengapa sekolah dan UMKM memilih KaryaLab dibanding formulir statis
          </h2>
        </div>
        <div className="lg:col-span-5 lg:text-right">
          <p className="text-sm sm:text-base leading-relaxed lg:ml-auto max-w-md" style={{ color: 'var(--ink-secondary)' }}>
            Setiap modul di bawah terhubung langsung ke data terverifikasi KaryaLab, sehingga juri, siswa,
            dan mitra bisa menguji alurnya secara nyata.
          </p>
        </div>
      </div>

      {/* 4-Column Tab Strip dengan indikator garis bawah */}
      <div
        className="grid grid-cols-2 lg:grid-cols-4 border-b"
        style={{ borderColor: 'var(--border-subtle)' }}
        role="tablist"
        aria-label="Eksplorasi modul ruang kerja KaryaLab"
      >
        {TABS.map((tab) => {
          const selected = activeTab === tab.id;
          return (
            <button
              key={tab.id}
              type="button"
              role="tab"
              aria-selected={selected}
              onClick={() => setActiveTab(tab.id)}
              className="relative px-3 py-4 text-left cursor-pointer"
              style={{
                color: selected ? 'var(--ink-primary)' : 'var(--ink-secondary)',
              }}
            >
              <div className="text-sm font-medium">{tab.label}</div>
              <div className="text-xs mt-0.5 hidden sm:block" style={{ color: 'var(--ink-secondary)' }}>
                {tab.sub}
              </div>
              <span
                aria-hidden="true"
                className="absolute inset-x-0 bottom-0 h-[2px] transition-opacity duration-200"
                style={{
                  backgroundColor: 'var(--ink-primary)',
                  opacity: selected ? 1 : 0,
                }}
              />
            </button>
          );
        })}
      </div>

      {/* App Window Container */}
      <div
        className="rounded-2xl border overflow-hidden enter-gentle"
        style={{
          backgroundColor: 'var(--bg-surface)',
          borderColor: 'var(--border-subtle)',
          boxShadow: 'var(--shadow-panel)',
        }}
      >
        {/* Window Top Chrome */}
        <div
          className="px-4 sm:px-6 py-3 border-b flex flex-wrap items-center justify-between gap-3"
          style={{
            backgroundColor: 'var(--bg-elevated)',
            borderColor: 'var(--border-subtle)',
          }}
        >
          <div className="flex items-center gap-2 text-xs font-medium" style={{ color: 'var(--ink-secondary)' }}>
            <span>
              KaryaLab / {activeTab === 'matchmaker' ? 'Matchmaker Engine' : activeTab === 'analytics' ? 'Readiness Analytics' : activeTab === 'pipeline' ? 'Collaboration & Consent' : 'Project Inspector'}
            </span>
          </div>
          <div className="flex items-center gap-2">
            <span className="folio-pill-emerald text-[11px] font-mono-code px-2.5 py-0.5 rounded-full">
              Data Terverifikasi
            </span>
            <button
              type="button"
              onClick={() =>
                activeTab === 'matchmaker'
                  ? navigate('matchmaker', { needId: activeNeed?.id })
                  : activeTab === 'pipeline'
                    ? setRole('student')
                    : navigate('catalog')
              }
              className="btn-secondary !min-h-[32px] !py-1 !px-3 text-xs"
            >
              Buka Halaman Penuh
            </button>
          </div>
        </div>

        {/* TAB 1: RULE-BASED MATCHMAKER */}
        {activeTab === 'matchmaker' && activeNeed && (
          <div className="grid grid-cols-1 lg:grid-cols-12 min-h-[430px]">
            {/* Sidebar pilih kebutuhan mitra */}
            <div
              className="lg:col-span-4 border-b lg:border-b-0 lg:border-r p-4 sm:p-5 space-y-3"
              style={{ borderColor: 'var(--border-subtle)', backgroundColor: 'var(--bg-elevated)' }}
            >
              <div className="flex items-center justify-between">
                <p className="folio-eyebrow">KEBUTUHAN MITRA ({publishedNeeds.length})</p>
                <span className="text-[11px] font-mono-code" style={{ color: 'var(--ink-secondary)' }}>
                  KL-MM-01
                </span>
              </div>
              <div className="space-y-2">
                {publishedNeeds.map((need) => {
                  const isSel = need.id === activeNeed.id;
                  return (
                    <button
                      key={need.id}
                      type="button"
                      onClick={() => setSelectedNeedId(need.id)}
                      className="w-full text-left p-3 rounded-xl border cursor-pointer space-y-1"
                      style={{
                        backgroundColor: isSel ? 'var(--bg-surface)' : 'transparent',
                        borderColor: isSel ? 'var(--border-strong)' : 'var(--border-subtle)',
                      }}
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-xs font-medium truncate" style={{ color: 'var(--ink-primary)' }}>
                          {need.title}
                        </span>
                        <span className="folio-pill-blue text-[10px] font-mono-code px-1.5 py-0.5 rounded shrink-0">
                          Min RL{need.minReadinessLevel}
                        </span>
                      </div>
                      <p className="text-[11px] truncate" style={{ color: 'var(--ink-secondary)' }}>
                        {need.partnerName}
                      </p>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Kanan: Hasil ranking + 5 bobot terbuka */}
            <div className="lg:col-span-8 p-5 sm:p-7 space-y-5">
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div className="space-y-1 max-w-xl">
                  <span className="folio-pill-violet text-[11px] font-mono-code px-2.5 py-0.5 rounded-full">
                    Rule-Based Explainable Scoring
                  </span>
                  <h3 className="text-lg sm:text-xl font-semibold mt-1">{activeNeed.title}</h3>
                  <p className="text-xs sm:text-sm" style={{ color: 'var(--ink-secondary)' }}>
                    {activeNeed.problemStatement}
                  </p>
                </div>
              </div>

              <div className="space-y-3">
                {rankedForNeed.map(({ project, result }, rankIdx) => (
                  <div
                    key={project.id}
                    className="p-4 rounded-xl border space-y-3"
                    style={{
                      backgroundColor: rankIdx === 0 ? 'var(--bg-elevated)' : 'var(--bg-surface)',
                      borderColor: rankIdx === 0 ? 'var(--border-strong)' : 'var(--border-subtle)',
                    }}
                  >
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div className="flex items-center gap-2.5 min-w-0">
                        <span className="font-mono-code text-xs px-2 py-0.5 rounded-md folio-pill-neutral">
                          #{rankIdx + 1}
                        </span>
                        <span
                          className="w-10 h-6 rounded overflow-hidden border shrink-0 block"
                          style={{ borderColor: 'var(--border-subtle)', backgroundColor: 'var(--bg-elevated)' }}
                        >
                          <img
                            src={getProjectPhoto(project.slug, project.categoryId).src}
                            alt=""
                            loading="lazy"
                            decoding="async"
                            className="h-full w-full object-cover object-center"
                          />
                        </span>
                        <button
                          type="button"
                          onClick={() => navigate('project_detail', { projectId: project.id })}
                          className="text-sm font-semibold hover:underline cursor-pointer truncate"
                        >
                          {project.title}
                        </button>
                        <span className="text-[11px] font-mono-code" style={{ color: 'var(--ink-secondary)' }}>
                          {project.verifiedReadinessLevel ? `Verified RL${project.verifiedReadinessLevel}` : `Self RL${project.selfReadinessLevel}`}
                        </span>
                      </div>
                      <span className="folio-pill-emerald font-mono-code text-xs font-semibold px-2.5 py-1 rounded-full">
                        {result.totalScore}/100
                      </span>
                    </div>

                    <div className="grid grid-cols-5 gap-2">
                      {result.components.map((comp) => (
                        <div key={comp.key} className="space-y-1">
                          <div className="flex items-center justify-between text-[10px] font-mono-code">
                            <span style={{ color: 'var(--ink-secondary)' }}>{comp.weight}%</span>
                            <span>{comp.score}</span>
                          </div>
                          <div className="h-1.5 rounded-full overflow-hidden" style={{ backgroundColor: 'var(--border-subtle)' }}>
                            <div
                              className="h-full rounded-full"
                              style={{
                                width: `${comp.score}%`,
                                backgroundColor: comp.score >= 70 ? 'var(--brand-teal)' : 'var(--brand-crimson)',
                              }}
                            />
                          </div>
                          <div className="text-[10px] truncate" style={{ color: 'var(--ink-secondary)' }}>
                            {comp.label.replace('Kesesuaian ', '')}
                          </div>
                        </div>
                      ))}
                    </div>

                    {result.reasons[0] && (
                      <p className="text-xs" style={{ color: 'var(--ink-secondary)' }}>
                        Alasan utama: <span style={{ color: 'var(--ink-primary)' }}>{result.reasons[0]}</span>
                      </p>
                    )}
                  </div>
                ))}
              </div>
            </div>
          </div>
        )}

        {/* TAB 2: READINESS ANALYTICS 2x2 DASHBOARD */}
        {activeTab === 'analytics' && (
          <div className="p-5 sm:p-7 space-y-6 folio-dot-grid">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <h3 className="text-base sm:text-lg font-semibold">Analitik Kematangan Karya & Ekosistem</h3>
                <p className="text-xs sm:text-sm" style={{ color: 'var(--ink-secondary)' }}>
                  Dihitung otomatis dari catatan proyek, kurasi kurator, mitra, dan consent aktif.
                </p>
              </div>
              <button
                type="button"
                onClick={() => setRole('curator')}
                className="btn-primary !min-h-[36px] !py-1.5 !px-3.5 text-xs"
              >
                Buka Antrean Kurator RL
              </button>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
              {/* Card 1: Self vs Verified RL Bar Comparison */}
              <div
                className="p-5 rounded-xl border space-y-4"
                style={{ backgroundColor: 'var(--bg-surface)', borderColor: 'var(--border-subtle)' }}
              >
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-sm font-medium">Self-Assessed vs Verified RL</p>
                    <p className="text-xs" style={{ color: 'var(--ink-secondary)' }}>
                      Pemisahan penilaian mandiri siswa dan penetapan kurator
                    </p>
                  </div>
                  <span className="folio-pill-emerald text-[11px] font-mono-code px-2 py-0.5 rounded-full">
                    {verifiedProjectCount}/{publishedProjects.length} Verified
                  </span>
                </div>
                <div className="space-y-3 pt-1">
                  {publishedProjects.slice(0, 5).map((proj) => (
                    <div key={proj.id} className="space-y-1">
                      <div className="flex items-center justify-between text-xs">
                        <span className="truncate pr-2 font-medium">{proj.title}</span>
                        <span className="font-mono-code text-[11px] shrink-0" style={{ color: 'var(--ink-secondary)' }}>
                          Self RL{proj.selfReadinessLevel} · {proj.verifiedReadinessLevel ? `Ver RL${proj.verifiedReadinessLevel}` : 'Pending'}
                        </span>
                      </div>
                      <div className="h-2 rounded-full overflow-hidden flex gap-0.5" style={{ backgroundColor: 'var(--bg-subtle)' }}>
                        <div
                          className="h-full rounded-l-full"
                          style={{
                            width: `${(proj.verifiedReadinessLevel ?? 0) * 11}%`,
                            backgroundColor: 'var(--brand-teal)',
                          }}
                          title="Verified RL"
                        />
                        <div
                          className="h-full rounded-r-full opacity-75"
                          style={{
                            width: `${Math.max(0, proj.selfReadinessLevel - (proj.verifiedReadinessLevel ?? 0)) * 11}%`,
                            backgroundColor: 'var(--accent-ochre-bar)',
                          }}
                          title="Selisih Self-Assessed RL"
                        />
                      </div>
                    </div>
                  ))}
                </div>
              </div>

              {/* Card 2: Distribusi Lintas Kategori */}
              <div
                className="p-5 rounded-xl border space-y-4"
                style={{ backgroundColor: 'var(--bg-surface)', borderColor: 'var(--border-subtle)' }}
              >
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-sm font-medium">Sebaran Karya Lintas Kategori</p>
                    <p className="text-xs" style={{ color: 'var(--ink-secondary)' }}>
                      Mendukung karya coding, jaringan, IoT, desain, hingga bisnis digital
                    </p>
                  </div>
                  <span className="folio-pill-blue text-[11px] font-mono-code px-2 py-0.5 rounded-full">
                    {state.projects.length} Total
                  </span>
                </div>
                <div className="space-y-3 pt-1">
                  {categoryCounts.map((cat, idx) => {
                    const colors = ['var(--brand-crimson)', 'var(--brand-teal)', 'var(--brand-violet)', 'var(--accent-ochre-bar)', '#ec4899'];
                    const pct = Math.round((cat.count / Math.max(1, state.projects.length)) * 100);
                    return (
                      <div key={cat.id} className="space-y-1">
                        <div className="flex items-center justify-between text-xs">
                          <span>{cat.name}</span>
                          <span className="font-mono-code" style={{ color: 'var(--ink-secondary)' }}>
                            {cat.count} karya ({pct}%)
                          </span>
                        </div>
                        <div className="h-2 rounded-full overflow-hidden" style={{ backgroundColor: 'var(--bg-subtle)' }}>
                          <div
                            className="h-full rounded-full"
                            style={{ width: `${pct}%`, backgroundColor: colors[idx % colors.length] }}
                          />
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>

              {/* Card 3: Corong Tata Kelola */}
              <div
                className="p-5 rounded-xl border space-y-4"
                style={{ backgroundColor: 'var(--bg-surface)', borderColor: 'var(--border-subtle)' }}
              >
                <p className="text-sm font-medium">Corong Moderasi & Kurasi Karya</p>
                <div className="space-y-2.5">
                  {[
                    { label: 'Total Karya Masuk', value: state.projects.length, pct: 100, color: 'var(--brand-crimson)' },
                    { label: 'Lolos Moderasi Publik (Published)', value: publishedProjects.length, pct: Math.round((publishedProjects.length / Math.max(1, state.projects.length)) * 100), color: 'var(--brand-violet)' },
                    { label: 'Terverifikasi Kurator (Verified RL)', value: verifiedProjectCount, pct: Math.round((verifiedProjectCount / Math.max(1, state.projects.length)) * 100), color: 'var(--brand-teal)' },
                  ].map((step) => (
                    <div key={step.label} className="flex items-center gap-3 text-xs">
                      <span className="w-44 truncate" style={{ color: 'var(--ink-secondary)' }}>
                        {step.label}
                      </span>
                      <div className="flex-1 h-6 rounded-md overflow-hidden flex items-center" style={{ backgroundColor: 'var(--bg-subtle)' }}>
                        <div
                          className="h-full rounded-md flex items-center px-2 font-mono-code text-[11px] font-medium text-white"
                          style={{ width: `${Math.max(18, step.pct)}%`, backgroundColor: step.color }}
                        >
                          {step.value}
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              </div>

              {/* Card 4: Ringkasan Data Ekosistem */}
              <div
                className="p-5 rounded-xl border grid grid-cols-2 gap-3"
                style={{ backgroundColor: 'var(--bg-surface)', borderColor: 'var(--border-subtle)' }}
              >
                {[
                  { label: 'Mitra Terverifikasi', value: verifiedPartnerCount, pill: 'Organisasi Mitra' },
                  { label: 'Kebutuhan Publik', value: publishedNeeds.length, pill: 'Kebutuhan Terbuka' },
                  { label: 'Consent Aktif', value: activeConsentCount, pill: 'Izin Kolaborasi' },
                  { label: 'Catatan Audit Log', value: state.auditLogs.length, pill: 'Riwayat Audit' },
                ].map((metric) => (
                  <div
                    key={metric.label}
                    className="p-3.5 rounded-xl border space-y-1"
                    style={{ backgroundColor: 'var(--bg-elevated)', borderColor: 'var(--border-subtle)' }}
                  >
                    <div className="font-mono-code text-2xl font-semibold">{metric.value}</div>
                    <div className="text-xs font-medium">{metric.label}</div>
                    <div className="font-mono-code text-[10px]" style={{ color: 'var(--ink-secondary)' }}>
                      {metric.pill}
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>
        )}

        {/* TAB 3: COLLABORATION & CONSENT PIPELINE */}
        {activeTab === 'pipeline' && activeCollab && (
          <div className="grid grid-cols-1 lg:grid-cols-12 min-h-[430px]">
            {/* Kiri: Visualisasi node alur kolaborasi */}
            <div className="lg:col-span-7 p-5 sm:p-7 folio-dot-grid border-b lg:border-b-0 lg:border-r space-y-4" style={{ borderColor: 'var(--border-subtle)' }}>
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <span className="folio-pill-violet font-mono-code text-xs px-2.5 py-0.5 rounded-full">
                    {activeCollab.id.toUpperCase()}
                  </span>
                  <span className="text-sm font-semibold">{activeCollab.projectTitle}</span>
                </div>
                <span className="folio-pill-emerald font-mono-code text-[11px] px-2.5 py-0.5 rounded-full">
                  {activeCollab.status}
                </span>
              </div>

              <div className="max-w-md mx-auto space-y-2.5 pt-2">
                {[
                  {
                    step: '1. Permintaan Mitra',
                    title: activeCollab.type,
                    detail: activeCollab.partnerName,
                    done: true,
                    badge: 'Submitted',
                  },
                  {
                    step: '2. Tanggapan Pemilik Karya',
                    title: 'Diskusi Ruang Lingkup',
                    detail: 'Menerima diskusi belum otomatis memberi hak akses atau hak komersial.',
                    done: activeCollab.status !== 'Submitted' && activeCollab.status !== 'Pending Response',
                    badge: activeCollab.status === 'Pending Response' ? 'Menunggu Siswa' : 'Accepted',
                  },
                  {
                    step: '3. Consent Record Terpisah',
                    title: activeCollab.consents.length > 0 ? `Izin Tercatat (${activeCollab.consents[0].termsVersion})` : 'Belum Ada Consent Record',
                    detail:
                      activeCollab.consents.length > 0
                        ? activeCollab.consents[0].scopeSummary
                        : 'Wajib dicatat eksplisit oleh pemilik karya sebelum mitra memperoleh hak pakai.',
                    done: activeCollab.consents.some((c) => !c.revoked),
                    badge: activeCollab.consents.some((c) => !c.revoked) ? 'Authorized' : 'Terkunci',
                  },
                ].map((node, idx) => (
                  <React.Fragment key={node.step}>
                    <div
                      className="p-4 rounded-xl border space-y-1.5"
                      style={{
                        backgroundColor: 'var(--bg-surface)',
                        borderColor: node.done ? 'rgba(16, 185, 129, 0.4)' : 'var(--border-subtle)',
                      }}
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span className="font-mono-code text-[11px]" style={{ color: 'var(--ink-secondary)' }}>
                          {node.step}
                        </span>
                        <span
                          className={`text-[10px] font-mono-code px-2 py-0.5 rounded-full ${
                            node.done ? 'folio-pill-emerald' : 'folio-pill-amber'
                          }`}
                        >
                          {node.badge}
                        </span>
                      </div>
                      <div className="text-sm font-semibold">{node.title}</div>
                      <p className="text-xs leading-relaxed" style={{ color: 'var(--ink-secondary)' }}>
                        {node.detail}
                      </p>
                    </div>
                    {idx < 2 && (
                      <div className="flex justify-center" aria-hidden="true">
                        <div className="w-px h-5" style={{ backgroundColor: 'var(--border-strong)' }} />
                      </div>
                    )}
                  </React.Fragment>
                ))}
              </div>
            </div>

            {/* Kanan: Daftar permintaan kolaborasi & riwayat status */}
            <div className="lg:col-span-5 p-5 space-y-4" style={{ backgroundColor: 'var(--bg-elevated)' }}>
              <p className="folio-eyebrow">DAFTAR KOLABORASI ({state.collaborations.length})</p>
              <div className="space-y-2">
                {state.collaborations.map((col) => {
                  const sel = col.id === activeCollab.id;
                  return (
                    <button
                      key={col.id}
                      type="button"
                      onClick={() => setSelectedCollabId(col.id)}
                      className="w-full text-left p-3.5 rounded-xl border cursor-pointer space-y-1"
                      style={{
                        backgroundColor: sel ? 'var(--bg-surface)' : 'transparent',
                        borderColor: sel ? 'var(--border-strong)' : 'var(--border-subtle)',
                      }}
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-xs font-semibold">{col.projectTitle}</span>
                        <span className="font-mono-code text-[10px] folio-pill-neutral px-2 py-0.5 rounded-full">
                          {col.status}
                        </span>
                      </div>
                      <p className="text-[11px]" style={{ color: 'var(--ink-secondary)' }}>
                        {col.partnerName} · {col.duration}
                      </p>
                    </button>
                  );
                })}
              </div>

              <div className="pt-3 border-t space-y-2.5" style={{ borderColor: 'var(--border-subtle)' }}>
                <p className="folio-eyebrow">RIWAYAT TRANSISI</p>
                {activeCollab.history.map((h, i) => (
                  <div key={`${h.at}-${i}`} className="text-xs space-y-0.5">
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-medium">{h.status}</span>
                      <span className="font-mono-code text-[10px]" style={{ color: 'var(--ink-secondary)' }}>
                        {h.at.slice(0, 10)}
                      </span>
                    </div>
                    <p style={{ color: 'var(--ink-secondary)' }}>{h.note}</p>
                  </div>
                ))}
              </div>
            </div>
          </div>
        )}

        {/* TAB 4: PROJECT TECHNICAL PREVIEW & READINESS INSPECTOR */}
        {activeTab === 'showcase' && activeProject && (
          <div className="grid grid-cols-1 lg:grid-cols-12 min-h-[430px]">
            <div
              className="lg:col-span-4 border-b lg:border-b-0 lg:border-r p-4 sm:p-5 space-y-2"
              style={{ borderColor: 'var(--border-subtle)', backgroundColor: 'var(--bg-elevated)' }}
            >
              <p className="folio-eyebrow pb-1">PILIH KARYA TERPUBLIKASI</p>
              {publishedProjects.map((proj) => {
                const isSel = proj.id === activeProject.id;
                return (
                  <button
                    key={proj.id}
                    type="button"
                    onClick={() => setSelectedProjectId(proj.id)}
                    className="w-full text-left p-3 rounded-xl border cursor-pointer space-y-1"
                    style={{
                      backgroundColor: isSel ? 'var(--bg-surface)' : 'transparent',
                      borderColor: isSel ? 'var(--border-strong)' : 'var(--border-subtle)',
                    }}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-xs font-semibold truncate">{proj.title}</span>
                      <span className="font-mono-code text-[10px] folio-pill-emerald px-1.5 py-0.5 rounded shrink-0">
                        {proj.verifiedReadinessLevel ? `RL${proj.verifiedReadinessLevel}` : `Self RL${proj.selfReadinessLevel}`}
                      </span>
                    </div>
                    <div className="text-[11px]" style={{ color: 'var(--ink-secondary)' }}>
                      {getCategoryById(proj.categoryId).name} · {proj.major}
                    </div>
                  </button>
                );
              })}
            </div>

            <div className="lg:col-span-8 p-5 sm:p-7 space-y-5">
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div>
                  <p className="folio-eyebrow">
                    {getCategoryById(activeProject.categoryId).name} · {activeProject.major}
                  </p>
                  <h3 className="text-xl font-semibold mt-1">{activeProject.title}</h3>
                </div>
                <button
                  type="button"
                  onClick={() => navigate('project_detail', { projectId: activeProject.id })}
                  className="btn-primary !min-h-[36px] !py-1.5 !px-4 text-xs"
                >
                  Buka Detail & Bukti Karya
                </button>
              </div>

              <ProjectVisualPreview
                slug={activeProject.slug}
                categoryId={activeProject.categoryId}
                title={activeProject.title}
              />

              <div className="p-4 rounded-xl border" style={{ backgroundColor: 'var(--bg-elevated)', borderColor: 'var(--border-subtle)' }}>
                <ReadinessMeter
                  selfLevel={activeProject.selfReadinessLevel}
                  verifiedLevel={activeProject.verifiedReadinessLevel}
                />
              </div>
            </div>
          </div>
        )}
      </div>

      {/* Comparison Checkmark Strip persis di bawah tab Folio */}
      <div className="flex flex-wrap items-center justify-center gap-x-8 gap-y-3 pt-2 text-xs sm:text-sm" style={{ color: 'var(--ink-secondary)' }}>
        {[
          'Bukan sekadar formulir statis atau spreadsheet manual',
          'Skala Readiness RL1 sampai RL9 terverifikasi kurator',
          'Hak karya siswa dan Consent Record tercatat terpisah',
        ].map((item) => (
          <div key={item} className="inline-flex items-center gap-2">
            <span className="w-5 h-5 rounded-full folio-pill-emerald inline-flex items-center justify-center shrink-0">
              <CheckIcon className="w-3 h-3" />
            </span>
            <span>{item}</span>
          </div>
        ))}
      </div>
    </section>
  );
};
