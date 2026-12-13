import React, { createContext, useContext, useEffect, useMemo, useRef, useState } from 'react';
import { createInitialSeedState, type KaryaLabState } from '../domain/seedData';
import {
  canAdminFinalApproveStudent,
  canAuthorizeCollaboration,
  canPartnerSubmitNeedOrCollaboration,
  canStudentSubmitProject,
} from '../domain/guards';
import { READINESS_RUBRIC_VERSION } from '../domain/readiness';
import type {
  AbuseReport,
  AuditLogEntry,
  CategoryId,
  CollaborationRequest,
  CollaborationType,
  MatchWeights,
  PartnerNeed,
  PermissionScope,
  Project,
  ReadinessLevel,
  RoleKey,
  TeamType,
} from '../domain/types';

const STORAGE_KEY = 'karyalab_prototype_state_v1';
const THEME_KEY = 'karyalab_theme_v2';

export type PageRoute =
  | 'home'
  | 'catalog'
  | 'project_detail'
  | 'needs'
  | 'partners'
  | 'matchmaker'
  | 'about'
  | 'register'
  | 'workspace';

export interface ActionFeedback {
  ok: boolean;
  message: string;
}

interface KaryaLabContextValue {
  state: KaryaLabState;
  role: RoleKey;
  activeStudentId: string;
  activePartnerId: string;
  theme: 'light' | 'dark';
  route: PageRoute;
  selectedProjectId: string | null;
  selectedNeedId: string | null;
  isLoadingView: boolean;
  simulatedError: string | null;
  setRole: (role: RoleKey) => void;
  setActiveStudentId: (id: string) => void;
  setActivePartnerId: (id: string) => void;
  toggleTheme: () => void;
  navigate: (route: PageRoute, opts?: { projectId?: string; needId?: string }) => void;
  triggerLoadingPreview: () => void;
  setSimulatedError: (msg: string | null) => void;
  resetDemoData: () => void;
  // Student flows
  registerStudent: (input: {
    displayName: string;
    major: string;
    grade: string;
    privateEmail: string;
    schoolReferenceCode: string;
    bio: string;
  }) => ActionFeedback;
  verifyStudentEmail: (studentId: string) => ActionFeedback;
  updateStudentPrivacy: (
    studentId: string,
    patch: Partial<{ showBioPublic: boolean; showMajorPublic: boolean; requireGuardianConsentForExternal: boolean }>
  ) => ActionFeedback;
  createTeam: (input: { name: string; teamType: TeamType; description: string; inviteStudentId?: string }) => ActionFeedback;
  respondTeamInvitation: (invitationId: string, accept: boolean) => ActionFeedback;
  createProject: (input: {
    title: string;
    tagline: string;
    ownershipType: 'individual' | 'team';
    ownerTeamId?: string;
    categoryId: CategoryId;
    tags: string[];
    problemStatement: string;
    solutionSummary: string;
    targetUsers: string;
    uniqueValue: string;
    technologies: string[];
    documentationSummary: string;
    demoUrl?: string;
    repositoryUrl?: string;
    thirdPartyAssets: string;
    selfReadinessLevel: ReadinessLevel;
    selfEvidenceSummary: string;
    submitForModeration: boolean;
  }) => ActionFeedback;
  // Partner flows
  registerPartner: (input: {
    name: string;
    sector: string;
    location: string;
    representativeName: string;
    representativeRole: string;
    privateEmail: string;
    description: string;
    evidenceSummary: string;
  }) => ActionFeedback;
  createPartnerNeed: (input: {
    title: string;
    problemStatement: string;
    currentCondition: string;
    businessImpact: string;
    expectedOutcome: string;
    requiredCapabilities: string[];
    categoryId: CategoryId;
    targetUsers: string;
    priority: 'Tinggi' | 'Sedang' | 'Rendah';
    estimatedTimeline: string;
    preferredTechnologies: string[];
    minReadinessLevel: ReadinessLevel;
    collaborationReadiness: string;
  }) => ActionFeedback;
  createCollaborationRequest: (input: {
    projectId: string;
    needId?: string;
    type: CollaborationType;
    scopeDescription: string;
    duration: string;
    commercialTransparency: string;
    requestedPermissions: PermissionScope[];
  }) => ActionFeedback;
  // Collaboration responses & separated consent
  respondCollaboration: (
    collaborationId: string,
    decision: 'Accepted' | 'Clarification' | 'Declined',
    note: string
  ) => ActionFeedback;
  grantCollaborationConsent: (input: {
    collaborationId: string;
    grantedPermissions: PermissionScope[];
    scopeSummary: string;
    expiresAt: string;
  }) => ActionFeedback;
  revokeCollaborationConsent: (collaborationId: string, consentId: string, reason: string) => ActionFeedback;
  updateCollaborationProgress: (collaborationId: string, nextStatus: 'In Progress' | 'Completed' | 'On Hold' | 'Disputed', note: string) => ActionFeedback;
  // School Verifier
  reviewStudentBySchool: (
    studentId: string,
    decision: 'Awaiting Final Approval' | 'Revision Required' | 'School Rejected',
    reason: string
  ) => ActionFeedback;
  // Readiness Curator
  reviewProjectReadiness: (
    projectId: string,
    decision: 'Verified' | 'Revision Required',
    verifiedLevel: ReadinessLevel,
    feedback: string
  ) => ActionFeedback;
  // Platform Admin
  adminFinalReviewStudent: (
    studentId: string,
    decision: 'Approved' | 'Revision Required' | 'Rejected',
    reason: string
  ) => ActionFeedback;
  adminReviewPartner: (
    partnerId: string,
    decision: 'Verified' | 'Revision Required' | 'Rejected',
    reason: string
  ) => ActionFeedback;
  adminModerateProject: (
    projectId: string,
    decision: 'Published' | 'Revision Required' | 'Rejected',
    reason: string
  ) => ActionFeedback;
  adminModerateNeed: (
    needId: string,
    decision: 'Published' | 'Revision Required' | 'Rejected',
    reason: string
  ) => ActionFeedback;
  updateMatchWeights: (weights: MatchWeights) => void;
  submitAbuseReport: (input: {
    targetType: AbuseReport['targetType'];
    targetId: string;
    targetLabel: string;
    category: AbuseReport['category'];
    details: string;
  }) => ActionFeedback;
  resolveAbuseReport: (reportId: string, resolutionNote: string) => ActionFeedback;
  markNotificationsRead: (targetRole: RoleKey) => void;
}

const KaryaLabContext = createContext<KaryaLabContextValue | null>(null);

function makeId(prefix: string): string {
  return `${prefix}-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 6)}`;
}

function sanitizeHttpUrl(raw?: string): string | undefined {
  const trimmed = raw?.trim();
  if (!trimmed) return undefined;
  try {
    const parsed = new URL(trimmed);
    if (parsed.protocol === 'https:' || parsed.protocol === 'http:') {
      return parsed.toString();
    }
    return undefined;
  } catch {
    return undefined;
  }
}

function loadInitialState(): KaryaLabState {
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return createInitialSeedState();
    const parsed = JSON.parse(raw) as KaryaLabState;
    if (!Array.isArray(parsed.projects) || !Array.isArray(parsed.partnerNeeds)) {
      return createInitialSeedState();
    }
    return parsed;
  } catch {
    return createInitialSeedState();
  }
}

export const KaryaLabProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [state, setState] = useState<KaryaLabState>(loadInitialState);
  const [role, setRoleState] = useState<RoleKey>('visitor');
  const [activeStudentId, setActiveStudentId] = useState<string>('stu-1');
  const [activePartnerId, setActivePartnerId] = useState<string>('ptr-1');
  const [route, setRoute] = useState<PageRoute>('home');
  const [selectedProjectId, setSelectedProjectId] = useState<string | null>(null);
  const [selectedNeedId, setSelectedNeedId] = useState<string | null>('need-1');
  const [isLoadingView, setIsLoadingView] = useState(false);
  const [simulatedError, setSimulatedError] = useState<string | null>(null);
  const [theme, setTheme] = useState<'light' | 'dark'>(() => {
    try {
      const saved = window.localStorage.getItem(THEME_KEY);
      return saved === 'light' ? 'light' : 'dark';
    } catch {
      return 'dark';
    }
  });

  useEffect(() => {
    document.documentElement.setAttribute('data-theme', theme);
    try {
      window.localStorage.setItem(THEME_KEY, theme);
    } catch {
      // Abaikan jika penyimpanan browser tidak tersedia
    }
  }, [theme]);

  const hydratedFromApiRef = useRef(false);

  useEffect(() => {
    let active = true;
    fetch('/api/state')
      .then((res) => (res.ok ? res.json() : null))
      .then((data: { exists?: boolean; state?: KaryaLabState | null } | null) => {
        if (!active) return;
        hydratedFromApiRef.current = true;
        if (!data) return;
        if (data.exists && data.state && Array.isArray(data.state.projects)) {
          setState(data.state);
        } else {
          void fetch('/api/state', {
            method: 'PUT',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ state }),
          }).catch(() => {});
        }
      })
      .catch(() => {
        hydratedFromApiRef.current = true;
      });
    return () => {
      active = false;
    };
  }, []);

  useEffect(() => {
    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    } catch {
      // Abaikan jika quota penuh
    }
    if (!hydratedFromApiRef.current) return;
    const timer = window.setTimeout(() => {
      void fetch('/api/state', {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ state }),
      }).catch(() => {});
    }, 250);
    return () => window.clearTimeout(timer);
  }, [state]);

  const appendAudit = (
    prev: KaryaLabState,
    entry: Omit<AuditLogEntry, 'id' | 'occurredAt'>
  ): AuditLogEntry[] => [
    {
      id: makeId('aud'),
      occurredAt: new Date().toISOString(),
      ...entry,
    },
    ...prev.auditLogs,
  ];

  const pushNotif = (
    prev: KaryaLabState,
    targetRole: RoleKey,
    title: string,
    body: string
  ) => [
    {
      id: makeId('not'),
      targetRole,
      title,
      body,
      createdAt: new Date().toISOString(),
      read: false,
    },
    ...prev.notifications,
  ];

  const setRole = (nextRole: RoleKey) => {
    setRoleState(nextRole);
    if (nextRole !== 'visitor' && (route === 'home' || route === 'register')) {
      setRoute('workspace');
    }
    if (nextRole === 'visitor' && route === 'workspace') {
      setRoute('home');
    }
  };

  const navigate = (nextRoute: PageRoute, opts?: { projectId?: string; needId?: string }) => {
    if (opts?.projectId) setSelectedProjectId(opts.projectId);
    if (opts?.needId) setSelectedNeedId(opts.needId);
    setSimulatedError(null);
    setRoute(nextRoute);
    window.scrollTo(0, 0);
  };

  const toggleTheme = () => {
    document.documentElement.setAttribute('data-theme-switching', 'true');
    setTheme((prev) => (prev === 'light' ? 'dark' : 'light'));
    window.requestAnimationFrame(() => {
      window.requestAnimationFrame(() => {
        document.documentElement.removeAttribute('data-theme-switching');
      });
    });
  };

  const triggerLoadingPreview = () => {
    setSimulatedError(null);
    setIsLoadingView(true);
    window.setTimeout(() => setIsLoadingView(false), 650);
  };

  const resetDemoData = () => {
    const fresh = createInitialSeedState();
    setState(fresh);
    setActiveStudentId('stu-1');
    setActivePartnerId('ptr-1');
    setSelectedProjectId(null);
    setSelectedNeedId('need-1');
    setSimulatedError(null);
    try {
      window.localStorage.removeItem(STORAGE_KEY);
    } catch {
      // Abaikan
    }
    void fetch('/api/reset', { method: 'POST' })
      .then(() =>
        fetch('/api/state', {
          method: 'PUT',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ state: fresh }),
        })
      )
      .catch(() => {});
  };

  const registerStudent: KaryaLabContextValue['registerStudent'] = (input) => {
    if (!input.displayName.trim() || !input.privateEmail.trim() || !input.schoolReferenceCode.trim()) {
      return { ok: false, message: 'Nama tampilan, email, dan kode pembanding sekolah wajib diisi.' };
    }
    const newId = makeId('stu');
    const now = new Date().toISOString();
    setState((prev) => ({
      ...prev,
      students: [
        {
          id: newId,
          displayName: input.displayName.trim(),
          major: input.major,
          grade: input.grade,
          graduationYear: 2027,
          bio: input.bio.trim() || 'Siswa pendaftar KaryaLab SMK Telkom Purwokerto.',
          privateEmail: input.privateEmail.trim(),
          schoolReferenceCode: input.schoolReferenceCode.trim(),
          emailStatus: 'Unverified',
          accountStatus: 'Pending',
          verificationStatus: 'Awaiting School Validation',
          privacySettings: {
            showBioPublic: true,
            showMajorPublic: true,
            requireGuardianConsentForExternal: true,
          },
        },
        ...prev.students,
      ],
      auditLogs: appendAudit(prev, {
        actorName: input.displayName.trim(),
        actorRole: 'student',
        objectType: 'student',
        objectId: newId,
        objectLabel: input.displayName.trim(),
        action: 'Registrasi mandiri siswa',
        outcome: 'Created',
        reason: `Terdaftar pada ${now.slice(0, 10)}; menunggu verifikasi email lalu validasi School Verifier.`,
      }),
    }));
    setActiveStudentId(newId);
    setRoleState('student');
    setRoute('workspace');
    return {
      ok: true,
      message: 'Pendaftaran tersimpan. Lakukan verifikasi email terlebih dahulu sebelum antrean masuk ke School Verifier.',
    };
  };

  const verifyStudentEmail: KaryaLabContextValue['verifyStudentEmail'] = (studentId) => {
    const target = state.students.find((s) => s.id === studentId);
    if (!target) return { ok: false, message: 'Akun siswa tidak ditemukan.' };
    setState((prev) => ({
      ...prev,
      students: prev.students.map((s) =>
        s.id === studentId ? { ...s, emailStatus: 'Verified' } : s
      ),
      auditLogs: appendAudit(prev, {
        actorName: target.displayName,
        actorRole: 'student',
        objectType: 'student',
        objectId: studentId,
        objectLabel: target.displayName,
        action: 'Verifikasi email siswa',
        outcome: 'Recorded',
        reason: 'Email terverifikasi. Menunggu validasi identitas oleh School Verifier.',
      }),
      notifications: pushNotif(
        prev,
        'school_verifier',
        `Antrean Validasi Baru: ${target.displayName}`,
        'Email siswa telah terverifikasi. Silakan cocokkan identitas dengan sumber sekolah.'
      ),
    }));
    return {
      ok: true,
      message: 'Email terverifikasi. Status tetap Awaiting School Validation (email bukan bukti identitas sekolah).',
    };
  };

  const updateStudentPrivacy: KaryaLabContextValue['updateStudentPrivacy'] = (studentId, patch) => {
    setState((prev) => ({
      ...prev,
      students: prev.students.map((s) =>
        s.id === studentId ? { ...s, privacySettings: { ...s.privacySettings, ...patch } } : s
      ),
    }));
    return { ok: true, message: 'Pengaturan privasi profil diperbarui.' };
  };

  const createTeam: KaryaLabContextValue['createTeam'] = (input) => {
    const actor = state.students.find((s) => s.id === activeStudentId);
    if (!actor) return { ok: false, message: 'Akun siswa aktif tidak ditemukan.' };
    if (!input.name.trim()) return { ok: false, message: 'Nama tim wajib diisi.' };
    const teamId = makeId('team');
    const newTeam = {
      id: teamId,
      name: input.name.trim(),
      teamType: input.teamType,
      description: input.description.trim() || 'Tim kolaborasi karya siswa SMK Telkom Purwokerto.',
      leaderStudentId: actor.id,
      members: [
        {
          studentId: actor.id,
          displayName: actor.displayName,
          teamRole: 'Team Leader' as const,
          joinedAt: new Date().toISOString().slice(0, 10),
          active: true,
        },
      ],
    };
    setState((prev) => {
      const nextInvitations = input.inviteStudentId
        ? [
            {
              id: makeId('inv'),
              teamId,
              teamName: newTeam.name,
              invitedStudentId: input.inviteStudentId,
              invitedByName: actor.displayName,
              status: 'Pending' as const,
              sentAt: new Date().toISOString(),
            },
            ...prev.teamInvitations,
          ]
        : prev.teamInvitations;
      return {
        ...prev,
        teams: [newTeam, ...prev.teams],
        teamInvitations: nextInvitations,
        auditLogs: appendAudit(prev, {
          actorName: actor.displayName,
          actorRole: 'student',
          objectType: 'team',
          objectId: teamId,
          objectLabel: newTeam.name,
          action: `Pembuatan ${input.teamType === 'permanent' ? 'Permanent Team' : 'Flexible Project Team'}`,
          outcome: 'Created',
          reason: input.inviteStudentId
            ? 'Tim dibuat dengan undangan anggota yang menunggu penerimaan eksplisit.'
            : 'Tim baru dibuat.',
        }),
      };
    });
    return { ok: true, message: `Tim "${input.name.trim()}" berhasil dibuat.` };
  };

  const respondTeamInvitation: KaryaLabContextValue['respondTeamInvitation'] = (invitationId, accept) => {
    const inv = state.teamInvitations.find((i) => i.id === invitationId);
    const actor = state.students.find((s) => s.id === activeStudentId);
    if (!inv || !actor) return { ok: false, message: 'Undangan tidak ditemukan.' };
    setState((prev) => ({
      ...prev,
      teamInvitations: prev.teamInvitations.map((i) =>
        i.id === invitationId ? { ...i, status: accept ? 'Accepted' : 'Declined' } : i
      ),
      teams: accept
        ? prev.teams.map((t) =>
            t.id === inv.teamId && !t.members.some((m) => m.studentId === actor.id)
              ? {
                  ...t,
                  members: [
                    ...t.members,
                    {
                      studentId: actor.id,
                      displayName: actor.displayName,
                      teamRole: 'Member',
                      joinedAt: new Date().toISOString().slice(0, 10),
                      active: true,
                    },
                  ],
                }
              : t
          )
        : prev.teams,
      auditLogs: appendAudit(prev, {
        actorName: actor.displayName,
        actorRole: 'student',
        objectType: 'team',
        objectId: inv.teamId,
        objectLabel: inv.teamName,
        action: accept ? 'Menerima undangan tim secara eksplisit' : 'Menolak undangan tim',
        outcome: accept ? 'Approved' : 'Rejected',
        reason: 'Keanggotaan tim tercatat terpisah dari kontribusi proyek.',
      }),
    }));
    return {
      ok: true,
      message: accept
        ? `Anda bergabung ke "${inv.teamName}". Keanggotaan tim tidak otomatis menjadikan Anda kontributor seluruh proyek tim.`
        : 'Undangan tim ditolak.',
    };
  };

  const createProject: KaryaLabContextValue['createProject'] = (input) => {
    const actor = state.students.find((s) => s.id === activeStudentId);
    if (!actor) return { ok: false, message: 'Akun siswa tidak ditemukan.' };
    if (input.submitForModeration) {
      const check = canStudentSubmitProject(actor);
      if (!check.allowed) return { ok: false, message: check.reason };
    }
    if (!input.title.trim() || !input.problemStatement.trim() || !input.solutionSummary.trim()) {
      return { ok: false, message: 'Judul karya, uraian masalah, dan ringkasan solusi wajib diisi.' };
    }
    const chosenTeam = input.ownershipType === 'team' ? state.teams.find((t) => t.id === input.ownerTeamId) : undefined;
    const projectId = makeId('prj');
    const slug = input.title
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/^-|-$/g, '');
    const now = new Date().toISOString();
    const newProject: Project = {
      id: projectId,
      slug: `${slug}-${projectId.slice(-4)}`,
      title: input.title.trim(),
      tagline: input.tagline.trim() || input.solutionSummary.slice(0, 110),
      ownershipType: input.ownershipType,
      ownerStudentId: actor.id,
      ownerTeamId: chosenTeam?.id,
      ownerTeamType: chosenTeam?.teamType,
      ownerDisplayName: actor.displayName,
      projectLeaderName: actor.displayName,
      major: actor.major,
      year: 2026,
      categoryId: input.categoryId,
      tags: input.tags.filter(Boolean),
      problemStatement: input.problemStatement.trim(),
      solutionSummary: input.solutionSummary.trim(),
      targetUsers: input.targetUsers.trim() || 'Pengguna sasaran lokal',
      uniqueValue: input.uniqueValue.trim() || 'Dirancang dari kebutuhan lapangan siswa/UMKM.',
      technologies: input.technologies.filter(Boolean),
      demoUrl: sanitizeHttpUrl(input.demoUrl),
      repositoryUrl: sanitizeHttpUrl(input.repositoryUrl),
      documentationSummary: input.documentationSummary.trim() || 'Dokumentasi ringkas karya.',
      contributors: [
        {
          studentId: actor.id,
          displayName: actor.displayName,
          major: actor.major,
          projectRole: 'Project Owner',
          contributionSummary: 'Pemilik administratif utama dan perancang inti karya.',
          confirmedByContributor: true,
          active: true,
        },
      ],
      ipDeclaration: {
        ownershipStatement: 'Hak karya tetap pada pencipta/pemegang hak yang sah.',
        thirdPartyAssets: input.thirdPartyAssets.trim() || 'Tidak ada aset pihak ketiga berbayar.',
        defaultRightsNotice: 'Publikasi di KaryaLab tidak mengalihkan hak cipta atau membuka lisensi komersial otomatis.',
      },
      selfReadinessLevel: input.selfReadinessLevel,
      selfEvidenceSummary: input.selfEvidenceSummary.trim() || 'Ringkasan bukti mandiri disertakan.',
      verifiedReadinessLevel: null,
      readinessStatus: input.submitForModeration ? 'Pending Curator Review' : 'Not Submitted',
      readinessHistory: [
        {
          id: makeId('rh'),
          recordedAt: now,
          actorName: actor.displayName,
          actorRole: 'student',
          kind: 'self_assessment',
          level: input.selfReadinessLevel,
          rubricVersion: READINESS_RUBRIC_VERSION,
          feedback: input.selfEvidenceSummary.trim() || 'Pengajuan self-assessment awal.',
        },
      ],
      status: input.submitForModeration ? 'Pending Review' : 'Draft',
      isDemoSample: false,
    };

    setState((prev) => ({
      ...prev,
      projects: [newProject, ...prev.projects],
      auditLogs: appendAudit(prev, {
        actorName: actor.displayName,
        actorRole: 'student',
        objectType: 'project',
        objectId: projectId,
        objectLabel: newProject.title,
        action: input.submitForModeration ? 'Mengirim karya ke moderasi & antrean kurator' : 'Menyimpan draft karya',
        outcome: 'Created',
        reason: input.submitForModeration
          ? `Self-assessed RL${input.selfReadinessLevel}. Karya belum tampil publik sampai Admin menyetujui.`
          : 'Disimpan sebagai Draft lokal.',
      }),
      notifications: input.submitForModeration
        ? pushNotif(
            prev,
            'admin',
            `Karya Baru Menunggu Moderasi: ${newProject.title}`,
            `Diajukan oleh ${actor.displayName} (Self RL${input.selfReadinessLevel}).`
          )
        : prev.notifications,
    }));

    return {
      ok: true,
      message: input.submitForModeration
        ? 'Karya dikirim ke antrean Moderasi Admin dan antrean Kurator Readiness. Karya tidak tampil publik sebelum disetujui.'
        : 'Karya tersimpan sebagai Draft.',
    };
  };

  const registerPartner: KaryaLabContextValue['registerPartner'] = (input) => {
    if (!input.name.trim() || !input.representativeName.trim() || !input.privateEmail.trim()) {
      return { ok: false, message: 'Nama organisasi, nama perwakilan, dan email resmi wajib diisi.' };
    }
    const partnerId = makeId('ptr');
    setState((prev) => ({
      ...prev,
      partners: [
        {
          id: partnerId,
          name: input.name.trim(),
          sector: input.sector.trim() || 'UMKM / Industri Lokal',
          location: input.location.trim() || 'Purwokerto, Banyumas',
          representativeName: input.representativeName.trim(),
          representativeRole: input.representativeRole.trim() || 'Perwakilan Organisasi',
          privateEmail: input.privateEmail.trim(),
          description: input.description.trim() || 'Mitra pendaftar KaryaLab.',
          verificationScopeNote: 'Menunggu pemeriksaan dasar organisasi dan perwakilan oleh Partner Verifier.',
          evidenceSummary: input.evidenceSummary.trim() || 'Profil usaha dan bukti perwakilan proporsional UMKM.',
          accountStatus: 'Active',
          verificationStatus: 'Pending Review',
        },
        ...prev.partners,
      ],
      auditLogs: appendAudit(prev, {
        actorName: input.representativeName.trim(),
        actorRole: 'partner',
        objectType: 'partner',
        objectId: partnerId,
        objectLabel: input.name.trim(),
        action: 'Registrasi organisasi mitra',
        outcome: 'Created',
        reason: 'Status organisasi Pending Review. Akses kebutuhan & kolaborasi dikunci sampai Verified.',
      }),
      notifications: pushNotif(
        prev,
        'admin',
        `Mitra Baru Menunggu Verifikasi: ${input.name.trim()}`,
        'Periksa profil organisasi dan perwakilan mitra.'
      ),
    }));
    setActivePartnerId(partnerId);
    setRoleState('partner');
    setRoute('workspace');
    return {
      ok: true,
      message: 'Organisasi terdaftar dengan status Pending Review. Fitur publikasi kebutuhan & kolaborasi terbuka setelah Verified.',
    };
  };

  const createPartnerNeed: KaryaLabContextValue['createPartnerNeed'] = (input) => {
    const partner = state.partners.find((p) => p.id === activePartnerId);
    if (!partner) return { ok: false, message: 'Organisasi mitra tidak ditemukan.' };
    const check = canPartnerSubmitNeedOrCollaboration(partner);
    if (!check.allowed) {
      setState((prev) => ({
        ...prev,
        auditLogs: appendAudit(prev, {
          actorName: partner.name,
          actorRole: 'partner',
          objectType: 'need',
          objectId: 'blocked',
          objectLabel: input.title || 'Kebutuhan Diblokir',
          action: 'Percobaan publikasi kebutuhan oleh mitra belum terverifikasi',
          outcome: 'Blocked',
          reason: check.reason,
        }),
      }));
      return { ok: false, message: check.reason };
    }
    if (!input.title.trim() || !input.problemStatement.trim()) {
      return { ok: false, message: 'Judul kebutuhan dan permasalahan utama wajib diisi.' };
    }
    const needId = makeId('need');
    const newNeed: PartnerNeed = {
      id: needId,
      partnerId: partner.id,
      partnerName: partner.name,
      partnerLocation: partner.location,
      title: input.title.trim(),
      problemStatement: input.problemStatement.trim(),
      currentCondition: input.currentCondition.trim() || 'Proses masih dilakukan manual.',
      businessImpact: input.businessImpact.trim() || 'Memengaruhi kecepatan dan akurasi operasional.',
      expectedOutcome: input.expectedOutcome.trim() || 'Alur kerja lebih tertata dan terukur.',
      requiredCapabilities: input.requiredCapabilities.filter(Boolean),
      categoryId: input.categoryId,
      targetUsers: input.targetUsers.trim() || 'Tim operasional mitra',
      priority: input.priority,
      estimatedTimeline: input.estimatedTimeline.trim() || '2 bulan',
      preferredTechnologies: input.preferredTechnologies.filter(Boolean),
      minReadinessLevel: input.minReadinessLevel,
      collaborationReadiness: input.collaborationReadiness.trim() || 'Siap berdiskusi sesuai aturan sekolah.',
      status: 'Pending Review',
      isDemoSample: false,
    };

    setState((prev) => ({
      ...prev,
      partnerNeeds: [newNeed, ...prev.partnerNeeds],
      auditLogs: appendAudit(prev, {
        actorName: partner.name,
        actorRole: 'partner',
        objectType: 'need',
        objectId: needId,
        objectLabel: newNeed.title,
        action: 'Mengajukan kebutuhan mitra ke moderasi',
        outcome: 'Created',
        reason: 'Kebutuhan masuk antrean moderasi admin sebelum tampil publik.',
      }),
      notifications: pushNotif(
        prev,
        'admin',
        `Kebutuhan Mitra Menunggu Moderasi: ${newNeed.title}`,
        `Diajukan oleh ${partner.name}.`
      ),
    }));
    return {
      ok: true,
      message: 'Kebutuhan mitra dikirim ke moderasi Admin. Setelah disetujui, kebutuhan akan masuk daftar publik dan Matchmaker.',
    };
  };

  const createCollaborationRequest: KaryaLabContextValue['createCollaborationRequest'] = (input) => {
    const partner = state.partners.find((p) => p.id === activePartnerId);
    const project = state.projects.find((p) => p.id === input.projectId);
    if (!partner || !project) return { ok: false, message: 'Data mitra atau karya tidak ditemukan.' };
    const check = canPartnerSubmitNeedOrCollaboration(partner);
    if (!check.allowed) return { ok: false, message: check.reason };
    if (project.status !== 'Published') {
      return { ok: false, message: 'Permintaan kolaborasi hanya dapat dikirim ke karya berstatus Published.' };
    }
    if (!input.scopeDescription.trim() || !input.duration.trim() || !input.commercialTransparency.trim()) {
      return { ok: false, message: 'Ruang lingkup, durasi, dan transparansi biaya/komersial wajib diisi.' };
    }
    const collabId = makeId('collab');
    const now = new Date().toISOString();
    const newCollab: CollaborationRequest = {
      id: collabId,
      projectId: project.id,
      projectTitle: project.title,
      needId: input.needId,
      partnerId: partner.id,
      partnerName: partner.name,
      ownerStudentId: project.ownerStudentId,
      ownerDisplayName: project.ownerDisplayName,
      type: input.type,
      scopeDescription: input.scopeDescription.trim(),
      duration: input.duration.trim(),
      commercialTransparency: input.commercialTransparency.trim(),
      requestedPermissions: input.requestedPermissions.length > 0 ? input.requestedPermissions : ['demo_access'],
      status: 'Pending Response',
      createdAt: now,
      consents: [],
      history: [
        {
          at: now,
          status: 'Submitted',
          actor: partner.name,
          note: `Mengirim ${input.type} dengan ruang lingkup transparan.`,
        },
        {
          at: now,
          status: 'Pending Response',
          actor: 'Sistem KaryaLab',
          note: 'Diteruskan ke pemilik karya. Kontak pribadi siswa tidak dibagikan otomatis.',
        },
      ],
    };

    setState((prev) => ({
      ...prev,
      collaborations: [newCollab, ...prev.collaborations],
      auditLogs: appendAudit(prev, {
        actorName: partner.name,
        actorRole: 'partner',
        objectType: 'collaboration',
        objectId: collabId,
        objectLabel: `${project.title} x ${partner.name}`,
        action: `Mengirim Collaboration Request (${input.type})`,
        outcome: 'Created',
        reason: 'Menunggu tanggapan pemilik karya. Persetujuan hak tetap terpisah.',
      }),
      notifications: pushNotif(
        prev,
        'student',
        `Permintaan ${input.type}: ${project.title}`,
        `${partner.name} mengirim permintaan kolaborasi. Tinjau ruang lingkup di Dashboard Siswa.`
      ),
    }));
    return {
      ok: true,
      message: `Permintaan "${input.type}" terkirim ke pemilik karya. Kontak pribadi siswa tetap terlindungi.`,
    };
  };

  const respondCollaboration: KaryaLabContextValue['respondCollaboration'] = (collaborationId, decision, note) => {
    const req = state.collaborations.find((c) => c.id === collaborationId);
    const actor = state.students.find((s) => s.id === activeStudentId);
    if (!req || !actor) return { ok: false, message: 'Permintaan kolaborasi tidak ditemukan.' };
    const nextStatus = decision === 'Accepted' ? 'Pending Consent' : decision;
    const now = new Date().toISOString();
    setState((prev) => ({
      ...prev,
      collaborations: prev.collaborations.map((c) =>
        c.id === collaborationId
          ? {
              ...c,
              status: nextStatus,
              history: [
                ...c.history,
                ...(decision === 'Accepted'
                  ? [
                      {
                        at: now,
                        status: 'Accepted' as const,
                        actor: actor.displayName,
                        note: note.trim() || 'Menerima diskusi awal (persetujuan operasional, belum termasuk hak pakai karya).',
                      },
                      {
                        at: now,
                        status: 'Pending Consent' as const,
                        actor: 'Sistem KaryaLab',
                        note: 'Menunggu Consent Record terpisah sebelum status dapat berubah ke Authorized.',
                      },
                    ]
                  : [
                      {
                        at: now,
                        status: decision,
                        actor: actor.displayName,
                        note:
                          note.trim() ||
                          (decision === 'Declined'
                            ? 'Pemilik karya menolak permintaan (tidak memengaruhi Readiness Level).'
                            : 'Meminta klarifikasi tambahan dari mitra.'),
                      },
                    ]),
              ],
            }
          : c
      ),
      auditLogs: appendAudit(prev, {
        actorName: actor.displayName,
        actorRole: 'student',
        objectType: 'collaboration',
        objectId: collaborationId,
        objectLabel: `${req.projectTitle} x ${req.partnerName}`,
        action:
          decision === 'Accepted'
            ? 'Menerima diskusi kolaborasi (masuk Pending Consent)'
            : decision === 'Clarification'
              ? 'Meminta klarifikasi kolaborasi'
              : 'Menolak permintaan kolaborasi',
        outcome: decision === 'Declined' ? 'Rejected' : 'Recorded',
        reason: note.trim() || 'Keputusan dicatat tanpa mengubah hak cipta maupun Readiness Level.',
      }),
      notifications: pushNotif(
        prev,
        'partner',
        `Pembaruan Kolaborasi: ${req.projectTitle}`,
        decision === 'Accepted'
          ? 'Pemilik karya menerima diskusi awal. Status kini Pending Consent menunggu catatan izin eksplisit.'
          : `Status berubah menjadi ${decision}.`
      ),
    }));
    return {
      ok: true,
      message:
        decision === 'Accepted'
          ? 'Diskusi diterima. Status masuk Pending Consent karena Accepted tidak otomatis sama dengan Authorized.'
          : decision === 'Declined'
            ? 'Permintaan ditolak. Penolakan tidak menurunkan Readiness Level karya.'
            : 'Permintaan klarifikasi dikirim ke mitra.',
    };
  };

  const grantCollaborationConsent: KaryaLabContextValue['grantCollaborationConsent'] = (input) => {
    const req = state.collaborations.find((c) => c.id === input.collaborationId);
    const actor = state.students.find((s) => s.id === activeStudentId);
    if (!req || !actor) return { ok: false, message: 'Permintaan kolaborasi tidak ditemukan.' };
    if (input.grantedPermissions.length === 0) {
      return { ok: false, message: 'Pilih minimal satu jenis izin spesifik untuk dicatat.' };
    }
    if (!input.scopeSummary.trim() || !input.expiresAt) {
      return { ok: false, message: 'Ringkasan ruang lingkup dan tanggal berlaku izin wajib diisi.' };
    }
    const now = new Date().toISOString();
    const consentId = makeId('cns');
    const newConsent = {
      id: consentId,
      collaborationId: req.id,
      projectId: req.projectId,
      grantorName: actor.displayName,
      grantorAuthority: actor.privacySettings.requireGuardianConsentForExternal
        ? 'Project Owner (sesuai kebijakan supervisi sekolah/wali)'
        : 'Project Owner',
      recipientOrgName: req.partnerName,
      grantedPermissions: input.grantedPermissions,
      scopeSummary: input.scopeSummary.trim(),
      expiresAt: input.expiresAt,
      termsVersion: `KL-CONSENT-0.${req.consents.length + 1}`,
      grantedAt: now,
      revoked: false,
    };

    const candidate: CollaborationRequest = {
      ...req,
      consents: [...req.consents, newConsent],
    };
    const guard = canAuthorizeCollaboration(candidate);
    if (!guard.allowed) return { ok: false, message: guard.reason };

    setState((prev) => ({
      ...prev,
      collaborations: prev.collaborations.map((c) =>
        c.id === req.id
          ? {
              ...candidate,
              status: 'Authorized',
              history: [
                ...c.history,
                {
                  at: now,
                  status: 'Authorized',
                  actor: actor.displayName,
                  note: `Consent Record ${newConsent.termsVersion} disahkan untuk: ${input.grantedPermissions.join(', ')}.`,
                },
              ],
            }
          : c
      ),
      auditLogs: appendAudit(prev, {
        actorName: actor.displayName,
        actorRole: 'student',
        objectType: 'collaboration',
        objectId: req.id,
        objectLabel: `${req.projectTitle} x ${req.partnerName}`,
        action: `Pencatatan Consent Record (${newConsent.termsVersion})`,
        outcome: 'Approved',
        reason: `Izin diberikan: ${input.grantedPermissions.join(', ')}. Hak cipta tetap pada pencipta.`,
      }),
      notifications: pushNotif(
        prev,
        'partner',
        `Izin Kolaborasi Sah (Authorized): ${req.projectTitle}`,
        `Consent Record ${newConsent.termsVersion} tercatat untuk ruang lingkup: ${input.scopeSummary.trim()}`
      ),
    }));
    return {
      ok: true,
      message: `Consent Record ${newConsent.termsVersion} tercatat. Status kolaborasi kini Authorized.`,
    };
  };

  const revokeCollaborationConsent: KaryaLabContextValue['revokeCollaborationConsent'] = (
    collaborationId,
    consentId,
    reason
  ) => {
    const req = state.collaborations.find((c) => c.id === collaborationId);
    const actor = state.students.find((s) => s.id === activeStudentId);
    if (!req || !actor) return { ok: false, message: 'Data kolaborasi tidak ditemukan.' };
    const now = new Date().toISOString();
    setState((prev) => ({
      ...prev,
      collaborations: prev.collaborations.map((c) =>
        c.id === collaborationId
          ? {
              ...c,
              status: 'On Hold',
              consents: c.consents.map((cn) => (cn.id === consentId ? { ...cn, revoked: true } : cn)),
              history: [
                ...c.history,
                {
                  at: now,
                  status: 'On Hold',
                  actor: actor.displayName,
                  note: `Persetujuan ${consentId} dicabut: ${reason.trim() || 'Perubahan ruang lingkup.'}`,
                },
              ],
            }
          : c
      ),
      auditLogs: appendAudit(prev, {
        actorName: actor.displayName,
        actorRole: 'student',
        objectType: 'collaboration',
        objectId: collaborationId,
        objectLabel: `${req.projectTitle} x ${req.partnerName}`,
        action: 'Pencabutan Consent Record',
        outcome: 'Recorded',
        reason: reason.trim() || 'Pencabutan izin oleh pemberi persetujuan.',
      }),
    }));
    return { ok: true, message: 'Consent Record dicabut dan status kolaborasi ditahan (On Hold).' };
  };

  const updateCollaborationProgress: KaryaLabContextValue['updateCollaborationProgress'] = (
    collaborationId,
    nextStatus,
    note
  ) => {
    const req = state.collaborations.find((c) => c.id === collaborationId);
    if (!req) return { ok: false, message: 'Kolaborasi tidak ditemukan.' };
    if (nextStatus === 'In Progress') {
      const guard = canAuthorizeCollaboration(req);
      if (!guard.allowed) return { ok: false, message: guard.reason };
    }
    const actorName = role === 'student' ? req.ownerDisplayName : req.partnerName;
    const now = new Date().toISOString();
    setState((prev) => ({
      ...prev,
      collaborations: prev.collaborations.map((c) =>
        c.id === collaborationId
          ? {
              ...c,
              status: nextStatus,
              progressNote: note.trim() || c.progressNote,
              history: [
                ...c.history,
                { at: now, status: nextStatus, actor: actorName, note: note.trim() || `Status diubah ke ${nextStatus}.` },
              ],
            }
          : c
      ),
      auditLogs: appendAudit(prev, {
        actorName,
        actorRole: role,
        objectType: 'collaboration',
        objectId: collaborationId,
        objectLabel: `${req.projectTitle} x ${req.partnerName}`,
        action: `Pembaruan status kolaborasi ke ${nextStatus}`,
        outcome: 'Recorded',
        reason: note.trim() || `Status berubah menjadi ${nextStatus}.`,
      }),
    }));
    return { ok: true, message: `Status kolaborasi diperbarui menjadi ${nextStatus}.` };
  };

  const reviewStudentBySchool: KaryaLabContextValue['reviewStudentBySchool'] = (studentId, decision, reason) => {
    const stu = state.students.find((s) => s.id === studentId);
    if (!stu) return { ok: false, message: 'Siswa tidak ditemukan.' };
    if (!reason.trim()) return { ok: false, message: 'Alasan keputusan wajib dicatat untuk jejak audit.' };
    if (stu.emailStatus !== 'Verified') {
      return { ok: false, message: 'Siswa belum menyelesaikan verifikasi email.' };
    }
    const now = new Date().toISOString();
    setState((prev) => ({
      ...prev,
      students: prev.students.map((s) =>
        s.id === studentId
          ? {
              ...s,
              verificationStatus: decision,
              verificationNote: reason.trim(),
              schoolValidatedBy: 'School Verifier Demo',
              schoolValidatedAt: now,
            }
          : s
      ),
      auditLogs: appendAudit(prev, {
        actorName: 'School Verifier Demo',
        actorRole: 'school_verifier',
        objectType: 'student',
        objectId: studentId,
        objectLabel: stu.displayName,
        action: `Validasi sekolah -> ${decision}`,
        outcome: decision === 'Awaiting Final Approval' ? 'Approved' : decision === 'Revision Required' ? 'Revision' : 'Rejected',
        reason: reason.trim(),
      }),
      notifications:
        decision === 'Awaiting Final Approval'
          ? pushNotif(
              prev,
              'admin',
              `Siap Final Approval: ${stu.displayName}`,
              'Identitas siswa telah divalidasi School Verifier dan siap persetujuan akhir Admin.'
            )
          : pushNotif(
              prev,
              'student',
              `Hasil Validasi Sekolah: ${decision}`,
              reason.trim()
            ),
    }));
    return {
      ok: true,
      message:
        decision === 'Awaiting Final Approval'
          ? 'Validasi sekolah disetujui. Akun diteruskan ke Platform Admin untuk Persetujuan Akhir (belum otomatis aktif).'
          : `Keputusan "${decision}" dicatat.`,
    };
  };

  const reviewProjectReadiness: KaryaLabContextValue['reviewProjectReadiness'] = (
    projectId,
    decision,
    verifiedLevel,
    feedback
  ) => {
    const project = state.projects.find((p) => p.id === projectId);
    if (!project) return { ok: false, message: 'Karya tidak ditemukan.' };
    if (!feedback.trim()) return { ok: false, message: 'Catatan alasan dan evaluasi bukti wajib diisi kurator.' };
    const now = new Date().toISOString();
    setState((prev) => ({
      ...prev,
      projects: prev.projects.map((p) =>
        p.id === projectId
          ? {
              ...p,
              verifiedReadinessLevel: decision === 'Verified' ? verifiedLevel : p.verifiedReadinessLevel,
              readinessStatus: decision,
              readinessFeedback: feedback.trim(),
              readinessHistory: [
                ...p.readinessHistory,
                {
                  id: makeId('rh'),
                  recordedAt: now,
                  actorName: 'Kurator Kesiapan Demo',
                  actorRole: 'curator',
                  kind: decision === 'Verified' ? 'curator_verified' : 'revision_requested',
                  level: verifiedLevel,
                  rubricVersion: READINESS_RUBRIC_VERSION,
                  feedback: feedback.trim(),
                },
              ],
            }
          : p
      ),
      auditLogs: appendAudit(prev, {
        actorName: 'Kurator Kesiapan Demo',
        actorRole: 'curator',
        objectType: 'readiness',
        objectId: projectId,
        objectLabel: project.title,
        action:
          decision === 'Verified'
            ? `Menetapkan Verified RL${verifiedLevel} (Self RL${project.selfReadinessLevel})`
            : 'Meminta revisi bukti Readiness Level',
        outcome: decision === 'Verified' ? 'Approved' : 'Revision',
        reason: feedback.trim(),
      }),
      notifications: pushNotif(
        prev,
        'student',
        `Evaluasi Readiness: ${project.title}`,
        decision === 'Verified'
          ? `Kurator menetapkan Verified RL${verifiedLevel}. Catatan: ${feedback.trim()}`
          : `Kurator meminta bukti tambahan: ${feedback.trim()}`
      ),
    }));
    return {
      ok: true,
      message:
        decision === 'Verified'
          ? `Verified RL${verifiedLevel} dipublikasikan terpisah dari Self-Assessed RL${project.selfReadinessLevel}.`
          : 'Permintaan revisi bukti Readiness Level dikirim ke siswa.',
    };
  };

  const adminFinalReviewStudent: KaryaLabContextValue['adminFinalReviewStudent'] = (studentId, decision, reason) => {
    const stu = state.students.find((s) => s.id === studentId);
    if (!stu) return { ok: false, message: 'Akun siswa tidak ditemukan.' };
    if (!reason.trim()) return { ok: false, message: 'Alasan keputusan wajib diisi untuk audit trail.' };
    if (decision === 'Approved') {
      const guard = canAdminFinalApproveStudent(stu);
      if (!guard.allowed) {
        setState((prev) => ({
          ...prev,
          auditLogs: appendAudit(prev, {
            actorName: 'Admin KaryaLab Demo',
            actorRole: 'admin',
            objectType: 'student',
            objectId: studentId,
            objectLabel: stu.displayName,
            action: 'Percobaan final approval sebelum validasi sekolah',
            outcome: 'Blocked',
            reason: guard.reason,
          }),
        }));
        return { ok: false, message: guard.reason };
      }
    }
    const now = new Date().toISOString();
    setState((prev) => ({
      ...prev,
      students: prev.students.map((s) =>
        s.id === studentId
          ? {
              ...s,
              verificationStatus: decision,
              accountStatus: decision === 'Approved' ? 'Active' : s.accountStatus,
              verificationNote: reason.trim(),
              adminApprovedBy: 'Admin KaryaLab Demo',
              adminApprovedAt: now,
            }
          : s
      ),
      auditLogs: appendAudit(prev, {
        actorName: 'Admin KaryaLab Demo',
        actorRole: 'admin',
        objectType: 'student',
        objectId: studentId,
        objectLabel: stu.displayName,
        action: `Persetujuan akhir siswa -> ${decision}`,
        outcome: decision === 'Approved' ? 'Approved' : decision === 'Revision Required' ? 'Revision' : 'Rejected',
        reason: reason.trim(),
      }),
      notifications: pushNotif(
        prev,
        'student',
        `Status Akun Siswa: ${decision}`,
        decision === 'Approved'
          ? 'Akun Anda kini Aktif dan dapat mengajukan karya untuk moderasi.'
          : reason.trim()
      ),
    }));
    return { ok: true, message: `Keputusan akhir "${decision}" untuk ${stu.displayName} tercatat.` };
  };

  const adminReviewPartner: KaryaLabContextValue['adminReviewPartner'] = (partnerId, decision, reason) => {
    const partner = state.partners.find((p) => p.id === partnerId);
    if (!partner) return { ok: false, message: 'Organisasi mitra tidak ditemukan.' };
    if (!reason.trim()) return { ok: false, message: 'Alasan keputusan verifikasi mitra wajib dicatat.' };
    const now = new Date().toISOString();
    setState((prev) => ({
      ...prev,
      partners: prev.partners.map((p) =>
        p.id === partnerId
          ? {
              ...p,
              verificationStatus: decision,
              verificationNote: reason.trim(),
              verifiedAt: decision === 'Verified' ? now : p.verifiedAt,
              verificationScopeNote:
                decision === 'Verified'
                  ? 'Pemeriksaan dasar profil organisasi dan perwakilan oleh Partner Verifier KaryaLab. Bukan jaminan legal penuh.'
                  : p.verificationScopeNote,
            }
          : p
      ),
      auditLogs: appendAudit(prev, {
        actorName: 'Admin KaryaLab Demo',
        actorRole: 'admin',
        objectType: 'partner',
        objectId: partnerId,
        objectLabel: partner.name,
        action: `Verifikasi organisasi mitra -> ${decision}`,
        outcome: decision === 'Verified' ? 'Approved' : decision === 'Revision Required' ? 'Revision' : 'Rejected',
        reason: reason.trim(),
      }),
      notifications: pushNotif(
        prev,
        'partner',
        `Verifikasi Organisasi: ${decision}`,
        `${partner.name}: ${reason.trim()}`
      ),
    }));
    return { ok: true, message: `Status organisasi mitra diperbarui menjadi ${decision}.` };
  };

  const adminModerateProject: KaryaLabContextValue['adminModerateProject'] = (projectId, decision, reason) => {
    const project = state.projects.find((p) => p.id === projectId);
    if (!project) return { ok: false, message: 'Karya tidak ditemukan.' };
    if (!reason.trim()) return { ok: false, message: 'Alasan moderasi karya wajib dicatat.' };
    const now = new Date().toISOString();
    setState((prev) => ({
      ...prev,
      projects: prev.projects.map((p) =>
        p.id === projectId
          ? {
              ...p,
              status: decision,
              moderationNote: reason.trim(),
              publishedAt: decision === 'Published' ? now : p.publishedAt,
            }
          : p
      ),
      auditLogs: appendAudit(prev, {
        actorName: 'Admin KaryaLab Demo',
        actorRole: 'admin',
        objectType: 'project',
        objectId: projectId,
        objectLabel: project.title,
        action: `Moderasi karya -> ${decision}`,
        outcome: decision === 'Published' ? 'Approved' : decision === 'Revision Required' ? 'Revision' : 'Rejected',
        reason: reason.trim(),
      }),
      notifications: pushNotif(
        prev,
        'student',
        `Moderasi Karya "${project.title}": ${decision}`,
        reason.trim()
      ),
    }));
    return {
      ok: true,
      message:
        decision === 'Published'
          ? `Karya "${project.title}" dipublikasikan ke katalog publik (tanpa mengubah status Readiness Kurator).`
          : `Status karya diubah menjadi ${decision}.`,
    };
  };

  const adminModerateNeed: KaryaLabContextValue['adminModerateNeed'] = (needId, decision, reason) => {
    const need = state.partnerNeeds.find((n) => n.id === needId);
    if (!need) return { ok: false, message: 'Kebutuhan mitra tidak ditemukan.' };
    if (!reason.trim()) return { ok: false, message: 'Alasan moderasi kebutuhan wajib dicatat.' };
    const now = new Date().toISOString();
    setState((prev) => ({
      ...prev,
      partnerNeeds: prev.partnerNeeds.map((n) =>
        n.id === needId
          ? {
              ...n,
              status: decision,
              moderationNote: reason.trim(),
              publishedAt: decision === 'Published' ? now : n.publishedAt,
            }
          : n
      ),
      auditLogs: appendAudit(prev, {
        actorName: 'Admin KaryaLab Demo',
        actorRole: 'admin',
        objectType: 'need',
        objectId: needId,
        objectLabel: need.title,
        action: `Moderasi kebutuhan mitra -> ${decision}`,
        outcome: decision === 'Published' ? 'Approved' : decision === 'Revision Required' ? 'Revision' : 'Rejected',
        reason: reason.trim(),
      }),
      notifications: pushNotif(
        prev,
        'partner',
        `Moderasi Kebutuhan "${need.title}": ${decision}`,
        reason.trim()
      ),
    }));
    return { ok: true, message: `Kebutuhan mitra diperbarui menjadi ${decision}.` };
  };

  const updateMatchWeights = (weights: MatchWeights) => {
    setState((prev) => ({ ...prev, matchWeights: weights }));
  };

  const submitAbuseReport: KaryaLabContextValue['submitAbuseReport'] = (input) => {
    if (!input.details.trim()) return { ok: false, message: 'Jelaskan kronologi laporan terlebih dahulu.' };
    const reportId = makeId('rep');
    const now = new Date().toISOString();
    setState((prev) => ({
      ...prev,
      abuseReports: [
        {
          id: reportId,
          reportedAt: now,
          reporterRole: role,
          targetType: input.targetType,
          targetId: input.targetId,
          targetLabel: input.targetLabel,
          category: input.category,
          details: input.details.trim(),
          status: 'Open',
        },
        ...prev.abuseReports,
      ],
      auditLogs: appendAudit(prev, {
        actorName: `Pelapor (${role})`,
        actorRole: role,
        objectType: 'report',
        objectId: reportId,
        objectLabel: input.targetLabel,
        action: `Laporan keselamatan/penyalahgunaan (${input.category})`,
        outcome: 'Created',
        reason: input.details.trim(),
      }),
      notifications: pushNotif(
        prev,
        'admin',
        `Laporan Baru: ${input.category}`,
        `Objek: ${input.targetLabel}. Tindak lanjuti di tab Laporan & Audit.`
      ),
    }));
    return { ok: true, message: 'Laporan tercatat dan diteruskan ke antrean keselamatan Platform Admin.' };
  };

  const resolveAbuseReport: KaryaLabContextValue['resolveAbuseReport'] = (reportId, resolutionNote) => {
    const rep = state.abuseReports.find((r) => r.id === reportId);
    if (!rep) return { ok: false, message: 'Laporan tidak ditemukan.' };
    if (!resolutionNote.trim()) return { ok: false, message: 'Catat tindakan penyelesaian untuk audit.' };
    setState((prev) => ({
      ...prev,
      abuseReports: prev.abuseReports.map((r) =>
        r.id === reportId ? { ...r, status: 'Resolved', resolutionNote: resolutionNote.trim() } : r
      ),
      auditLogs: appendAudit(prev, {
        actorName: 'Admin KaryaLab Demo',
        actorRole: 'admin',
        objectType: 'report',
        objectId: reportId,
        objectLabel: rep.targetLabel,
        action: 'Penyelesaian laporan penyalahgunaan',
        outcome: 'Approved',
        reason: resolutionNote.trim(),
      }),
    }));
    return { ok: true, message: 'Laporan ditandai selesai tanpa menghapus bukti dan histori audit.' };
  };

  const markNotificationsRead = (targetRole: RoleKey) => {
    setState((prev) => ({
      ...prev,
      notifications: prev.notifications.map((n) =>
        n.targetRole === targetRole ? { ...n, read: true } : n
      ),
    }));
  };

  const value = useMemo<KaryaLabContextValue>(
    () => ({
      state,
      role,
      activeStudentId,
      activePartnerId,
      theme,
      route,
      selectedProjectId,
      selectedNeedId,
      isLoadingView,
      simulatedError,
      setRole,
      setActiveStudentId,
      setActivePartnerId,
      toggleTheme,
      navigate,
      triggerLoadingPreview,
      setSimulatedError,
      resetDemoData,
      registerStudent,
      verifyStudentEmail,
      updateStudentPrivacy,
      createTeam,
      respondTeamInvitation,
      createProject,
      registerPartner,
      createPartnerNeed,
      createCollaborationRequest,
      respondCollaboration,
      grantCollaborationConsent,
      revokeCollaborationConsent,
      updateCollaborationProgress,
      reviewStudentBySchool,
      reviewProjectReadiness,
      adminFinalReviewStudent,
      adminReviewPartner,
      adminModerateProject,
      adminModerateNeed,
      updateMatchWeights,
      submitAbuseReport,
      resolveAbuseReport,
      markNotificationsRead,
    }),
    [state, role, activeStudentId, activePartnerId, theme, route, selectedProjectId, selectedNeedId, isLoadingView, simulatedError]
  );

  return <KaryaLabContext.Provider value={value}>{children}</KaryaLabContext.Provider>;
};

export function useKaryaLab(): KaryaLabContextValue {
  const ctx = useContext(KaryaLabContext);
  if (!ctx) throw new Error('useKaryaLab must be used inside KaryaLabProvider');
  return ctx;
}
