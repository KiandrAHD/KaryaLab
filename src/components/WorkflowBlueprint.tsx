import React, { useState } from 'react';
import { useKaryaLab } from '../store/KaryaLabContext';
import type { RoleKey } from '../domain/types';

interface StageNode {
  id: string;
  step: string;
  title: string;
  actor: string;
  roleTarget: RoleKey;
  routeTarget: 'workspace' | 'matchmaker';
  summary: string;
  guardRule: string;
  ctaLabel: string;
}

/**
 * Terinspirasi dari 21st.dev Interactive Workflow Blueprint (#43113):
 * Kanvas alur tata kelola KaryaLab 4 tahap dengan konektor SVG Bezier interaktif dan inspektor langsung.
 */
export const WorkflowBlueprint: React.FC = () => {
  const { state, setRole, navigate } = useKaryaLab();
  const [activeId, setActiveId] = useState<string>('stage-1');

  const awaitingSchoolCount = state.students.filter(
    (s) => s.verificationStatus === 'Awaiting School Validation'
  ).length;
  const pendingCuratorCount = state.projects.filter(
    (p) => p.readinessStatus === 'Pending Curator Review'
  ).length;
  const publishedNeedsCount = state.partnerNeeds.filter((n) => n.status === 'Published').length;
  const pendingConsentCount = state.collaborations.filter(
    (c) => c.status === 'Pending Response' || c.status === 'Pending Consent'
  ).length;

  const stages: (StageNode & { liveMetric: string })[] = [
    {
      id: 'stage-1',
      step: '01',
      title: 'Karya & Self-RL',
      actor: 'Siswa / Tim',
      roleTarget: 'student',
      routeTarget: 'workspace',
      liveMetric: `${state.projects.length} karya tercatat`,
      summary:
        'Siswa mengajukan karya individu atau tim (Permanent maupun Flexible Project Team), melampirkan bukti awal, deklarasi hak cipta, dan aset pihak ketiga.',
      guardRule:
        'Email verified saja belum membuka publikasi; karya tetap Draft atau Pending Review sampai akun tervalidasi dan dimoderasi.',
      ctaLabel: 'Buka Ruang Siswa',
    },
    {
      id: 'stage-2',
      step: '02',
      title: 'Validasi & Kurasi RL',
      actor: 'School Verifier & Kurator',
      roleTarget: 'school_verifier',
      routeTarget: 'workspace',
      liveMetric: `${awaitingSchoolCount} siswa · ${pendingCuratorCount} kurasi`,
      summary:
        'School Verifier mencocokkan identitas siswa dengan prinsip least privilege, sementara Readiness Curator menetapkan Verified RL1 sampai RL9 secara terpisah dari Self-RL.',
      guardRule:
        'Platform Admin tidak dapat melompati School Verifier dan tidak mengubah Verified RL milik kurator.',
      ctaLabel: 'Buka Antrean School Verifier',
    },
    {
      id: 'stage-3',
      step: '03',
      title: 'Matchmaker UMKM',
      actor: 'Mitra Terverifikasi',
      roleTarget: 'partner',
      routeTarget: 'matchmaker',
      liveMetric: `${publishedNeedsCount} kebutuhan aktif`,
      summary:
        'Kebutuhan UMKM dan industri terverifikasi dicocokkan ke karya terpublikasi melalui 5 bobot terbuka (Masalah 35%, Fitur 25%, Teknologi 15%, Readiness 15%, Target Pengguna 10%).',
      guardRule:
        'Mitra berstatus Pending Review terkunci dari publikasi kebutuhan dan permintaan kolaborasi sampai Verified.',
      ctaLabel: 'Buka Simulator Matchmaker',
    },
    {
      id: 'stage-4',
      step: '04',
      title: 'Consent & Audit Trail',
      actor: 'Pemilik Karya & Admin',
      roleTarget: 'admin',
      routeTarget: 'workspace',
      liveMetric: `${pendingConsentCount} tunggu izin · ${state.auditLogs.length} audit`,
      summary:
        'Menerima diskusi (Accepted) masuk ke Pending Consent. Status Authorized baru sah setelah Consent Record mencantumkan izin spesifik, durasi, dan versi ketentuan.',
      guardRule:
        'Hak cipta tetap pada pencipta. Seluruh verifikasi, moderasi, dan pencatatan izin masuk ke Audit Log append-only.',
      ctaLabel: 'Buka Panel Admin & Audit',
    },
  ];

  const activeStage = stages.find((s) => s.id === activeId) ?? stages[0];
  const activeIdx = stages.findIndex((s) => s.id === activeStage.id);

  const handleAction = () => {
    if (activeStage.routeTarget === 'matchmaker') {
      navigate('matchmaker');
      return;
    }
    setRole(activeStage.roleTarget);
    navigate('workspace');
  };

  return (
    <section className="space-y-6" aria-label="Alur tata kelola dan kolaborasi KaryaLab">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div className="max-w-2xl space-y-1.5">
          <p className="font-mono-code text-xs" style={{ color: 'var(--brand-teal)' }}>
            Arsitektur Alur Kerja & Batas Kepercayaan
          </p>
          <h2 className="font-serif-display text-2xl sm:text-3xl">
            Empat tahap terhubung dari karya siswa hingga kolaborasi sah
          </h2>
          <p className="text-sm sm:text-[15px]" style={{ color: 'var(--ink-secondary)' }}>
            Klik setiap simpul di bawah untuk memeriksa aturan keamanan, antrean nyata saat ini, dan langsung masuk ke
            ruang kerjanya.
          </p>
        </div>
      </div>

      {/* Double-bezel Blueprint Canvas (terinspirasi 21st.dev Workflow Blueprint + Dub architectural bezel) */}
      <div className="bp-bezel p-2.5 sm:p-3">
        <div
          className="rounded-[14px] border p-5 sm:p-7 space-y-6 relative overflow-hidden"
          style={{
            backgroundColor: 'var(--bg-surface)',
            borderColor: 'var(--border-subtle)',
          }}
        >
          {/* Penanda sudut presisi rekayasa */}
          <span className="bp-corner top-2.5 left-3" aria-hidden="true">+</span>
          <span className="bp-corner top-2.5 right-3" aria-hidden="true">+</span>

          {/* Grid 4 Simpul dengan konektor SVG Bezier pada desktop */}
          <div className="relative">
            {/* Konektor horizontal desktop di belakang kartu simpul */}
            <svg
              className="hidden lg:block pointer-events-none absolute inset-x-0 top-1/2 -translate-y-1/2 w-full h-12 z-0"
              viewBox="0 0 1000 48"
              preserveAspectRatio="none"
              aria-hidden="true"
            >
              {[0, 1, 2].map((segIdx) => {
                const startX = segIdx * 255 + 218;
                const endX = (segIdx + 1) * 255 + 16;
                const midX = (startX + endX) / 2;
                const isLit = segIdx < activeIdx;
                return (
                  <g key={segIdx}>
                    <path
                      d={`M ${startX} 24 C ${midX} 24, ${midX} 24, ${endX} 24`}
                      fill="none"
                      stroke={isLit ? 'var(--brand-teal)' : 'var(--border-strong)'}
                      strokeWidth={isLit ? '2' : '1.4'}
                      strokeDasharray={isLit ? undefined : '4 4'}
                    />
                    <circle
                      cx={startX}
                      cy={24}
                      r="3.5"
                      fill={isLit ? 'var(--brand-teal)' : 'var(--bg-surface)'}
                      stroke={isLit ? 'var(--brand-teal)' : 'var(--border-strong)'}
                      strokeWidth="1.5"
                    />
                    <circle
                      cx={endX}
                      cy={24}
                      r="3.5"
                      fill={isLit ? 'var(--brand-teal)' : 'var(--bg-surface)'}
                      stroke={isLit ? 'var(--brand-teal)' : 'var(--border-strong)'}
                      strokeWidth="1.5"
                    />
                  </g>
                );
              })}
            </svg>

            <div className="relative z-10 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4" role="tablist" aria-label="Tahapan alur kerja KaryaLab">
              {stages.map((stage, idx) => {
                const selected = stage.id === activeStage.id;
                const completed = idx < activeIdx;
                return (
                  <button
                    key={stage.id}
                    type="button"
                    role="tab"
                    aria-selected={selected}
                    onClick={() => setActiveId(stage.id)}
                    className="text-left rounded-[12px] border p-4 space-y-3 cursor-pointer"
                    style={{
                      backgroundColor: selected ? 'var(--bg-canvas)' : 'var(--bg-surface)',
                      borderColor: selected
                        ? 'var(--brand-crimson)'
                        : completed
                          ? 'var(--brand-teal)'
                          : 'var(--border-subtle)',
                      boxShadow: selected ? '0 8px 20px rgba(31, 27, 22, 0.08)' : 'var(--shadow-card)',
                    }}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span
                        className="font-mono-code inline-flex items-center justify-center rounded-[6px] px-2 py-0.5 text-xs font-medium"
                        style={{
                          backgroundColor: selected
                            ? 'var(--brand-crimson-soft)'
                            : completed
                              ? 'var(--brand-teal-soft)'
                              : 'var(--bg-subtle)',
                          color: selected
                            ? 'var(--brand-crimson)'
                            : completed
                              ? 'var(--brand-teal)'
                              : 'var(--ink-secondary)',
                        }}
                      >
                        {stage.step}
                      </span>
                      <span className="text-[11px] font-medium" style={{ color: 'var(--ink-secondary)' }}>
                        {stage.actor}
                      </span>
                    </div>

                    <div>
                      <p className="text-sm font-medium" style={{ color: 'var(--ink-primary)' }}>
                        {stage.title}
                      </p>
                      <p className="font-mono-code text-[11px] mt-1" style={{ color: 'var(--brand-teal)' }}>
                        {stage.liveMetric}
                      </p>
                    </div>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Dock Inspektor Obsidian (terinspirasi floating dark summary bar Dub.co) */}
          <div className="obsidian-dock rounded-[12px] p-4 sm:p-5 flex flex-col lg:flex-row lg:items-center justify-between gap-4">
            <div className="space-y-1.5 max-w-3xl">
              <div className="flex flex-wrap items-center gap-2 text-xs font-mono-code">
                <span className="rounded px-2 py-0.5" style={{ backgroundColor: 'rgba(255,255,255,0.12)', color: '#EFE9DE' }}>
                  Tahap {activeStage.step} · {activeStage.actor}
                </span>
                <span style={{ color: '#56CFC6' }}>{activeStage.liveMetric}</span>
              </div>
              <p className="text-sm leading-relaxed" style={{ color: '#EFE9DE' }}>
                {activeStage.summary}
              </p>
              <p className="text-xs leading-relaxed" style={{ color: '#B5AEA3' }}>
                Aturan pengaman: {activeStage.guardRule}
              </p>
            </div>

            <button
              type="button"
              onClick={handleAction}
              className="shrink-0 inline-flex items-center justify-center min-h-[44px] px-5 py-2.5 rounded-[10px] text-sm font-medium cursor-pointer"
              style={{
                backgroundColor: '#EFE9DE',
                color: '#181614',
              }}
            >
              {activeStage.ctaLabel}
            </button>
          </div>
        </div>
      </div>
    </section>
  );
};
