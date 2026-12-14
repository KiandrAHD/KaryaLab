import React, { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import type { KaryaLabState } from '../domain/types';
import type {
  CategoryId,
  CollaborationType,
  MatchWeights,
  PermissionScope,
  ReadinessLevel,
  RoleKey,
  TeamType,
} from '../domain/types';
import { api, ApiError, toUserMessage } from '../lib/api';
import {
  adaptNeed,
  adaptPartner,
  adaptProject,
  adaptWorkspace,
  emptyWorkspace,
} from '../lib/contracts';
import { useAuth } from '../auth/AuthContext';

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
  | 'login'
  | 'workspace';

export interface ActionFeedback {
  ok: boolean;
  message: string;
}

interface KaryaLabContextValue {
  state: KaryaLabState;
  /** Peran sebenarnya dari sesi Laravel; 'visitor' bila belum masuk. */
  role: RoleKey;
  isAuthenticated: boolean;
  theme: 'light' | 'dark';
  route: PageRoute;
  selectedProjectId: string | null;
  selectedNeedId: string | null;
  /** ID profil siswa milik sesi aktif; null bila bukan siswa. */
  activeStudentId: string | null;
  /** ID organisasi mitra milik sesi aktif; null bila bukan mitra. */
  activePartnerId: string | null;
  /** True saat workspace/catalog sedang dimuat dari server. */
  isLoadingView: boolean;
  /** Pesan galat pemuatan data (mis. database tidak tersedia). */
  workspaceError: string | null;
  simulatedError: string | null;
  /** Navigasi UI; tidak pernah memberi hak akses. */
  setRole: (role: RoleKey) => void;
  toggleTheme: () => void;
  navigate: (route: PageRoute, opts?: { projectId?: string; needId?: string }) => void;
  triggerLoadingPreview: () => void;
  setSimulatedError: (msg: string | null) => void;
  /** Muat ulang data dari server (workspace terautentikasi atau katalog publik). */
  refreshWorkspace: (silent?: boolean) => Promise<void>;

  // Student
  updateStudentPrivacy: (
    studentId: string,
    patch: Partial<{ showBioPublic: boolean; showMajorPublic: boolean; requireGuardianConsentForExternal: boolean }>
  ) => Promise<ActionFeedback>;
  createTeam: (input: { name: string; teamType: TeamType; description: string; inviteStudentId?: string }) => Promise<ActionFeedback>;
  respondTeamInvitation: (invitationId: string, accept: boolean) => Promise<ActionFeedback>;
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
  }) => Promise<ActionFeedback>;

  // Partner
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
  }) => Promise<ActionFeedback>;
  createCollaborationRequest: (input: {
    projectId: string;
    needId?: string;
    type: CollaborationType;
    scopeDescription: string;
    duration: string;
    commercialTransparency: string;
    requestedPermissions: PermissionScope[];
  }) => Promise<ActionFeedback>;

  // Collaboration & consent
  respondCollaboration: (collaborationId: string, decision: 'Accepted' | 'Clarification' | 'Declined', note: string) => Promise<ActionFeedback>;
  grantCollaborationConsent: (input: {
    collaborationId: string;
    grantedPermissions: PermissionScope[];
    scopeSummary: string;
    expiresAt: string;
  }) => Promise<ActionFeedback>;
  revokeCollaborationConsent: (collaborationId: string, consentId: string, reason: string) => Promise<ActionFeedback>;
  updateCollaborationProgress: (
    collaborationId: string,
    nextStatus: 'In Progress' | 'Completed' | 'On Hold' | 'Disputed',
    note: string
  ) => Promise<ActionFeedback>;

  // School Verifier
  reviewStudentBySchool: (
    studentId: string,
    decision: 'Awaiting Final Approval' | 'Revision Required' | 'School Rejected',
    reason: string
  ) => Promise<ActionFeedback>;

  // Readiness Curator
  reviewProjectReadiness: (
    projectId: string,
    decision: 'Verified' | 'Revision Required',
    verifiedLevel: ReadinessLevel,
    feedback: string
  ) => Promise<ActionFeedback>;

  // Platform Admin
  adminFinalReviewStudent: (studentId: string, decision: 'Approved' | 'Revision Required' | 'Rejected', reason: string) => Promise<ActionFeedback>;
  adminReviewPartner: (partnerId: string, decision: 'Verified' | 'Revision Required' | 'Rejected', reason: string) => Promise<ActionFeedback>;
  adminModerateProject: (projectId: string, decision: 'Published' | 'Revision Required' | 'Rejected', reason: string) => Promise<ActionFeedback>;
  adminModerateNeed: (needId: string, decision: 'Published' | 'Revision Required' | 'Rejected', reason: string) => Promise<ActionFeedback>;
  updateMatchWeights: (weights: MatchWeights) => Promise<ActionFeedback>;
  submitAbuseReport: (input: {
    targetType: 'project' | 'need' | 'collaboration';
    targetId: string;
    targetLabel: string;
    category: 'Permintaan Kontak Pribadi' | 'Potensi Eksploitasi' | 'Pelanggaran Hak Karya' | 'Konten Tidak Pantas';
    details: string;
  }) => Promise<ActionFeedback>;
  resolveAbuseReport: (reportId: string, resolutionNote: string) => Promise<ActionFeedback>;
  markNotificationsRead: (targetRole: RoleKey) => Promise<void>;
}

const KaryaLabContext = createContext<KaryaLabContextValue | null>(null);

function readTheme(): 'light' | 'dark' {
  try {
    return window.localStorage.getItem(THEME_KEY) === 'light' ? 'light' : 'dark';
  } catch {
    return 'dark';
  }
}

export const KaryaLabProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const auth = useAuth();
  const [state, setState] = useState<KaryaLabState>(emptyWorkspace);
  const [route, setRoute] = useState<PageRoute>('home');
  const [selectedProjectId, setSelectedProjectId] = useState<string | null>(null);
  const [selectedNeedId, setSelectedNeedId] = useState<string | null>(null);
  // Aktor nyata berasal dari sesi Laravel, bukan pemilih demo di klien.
  const activeStudentId = auth.user?.studentProfile?.id ?? state.students[0]?.id ?? null;
  const activePartnerId = auth.user?.partnerOrganization?.id ?? state.partners[0]?.id ?? null;
  const [isLoadingView, setIsLoadingView] = useState(true);
  const [workspaceError, setWorkspaceError] = useState<string | null>(null);
  const [simulatedError, setSimulatedError] = useState<string | null>(null);
  const [theme, setTheme] = useState<'light' | 'dark'>(readTheme);

  useEffect(() => {
    document.documentElement.setAttribute('data-theme', theme);
    try {
      window.localStorage.setItem(THEME_KEY, theme);
    } catch {
      // localStorage hanya untuk preferensi tema (bukan data bisnis).
    }
  }, [theme]);

  const loadPublicCatalog = useCallback(async () => {
    const [projects, needs, partners] = await Promise.all([
      api.get<unknown[]>('/catalog/projects', { query: { perPage: 100 } }),
      api.get<unknown[]>('/catalog/needs', { query: { perPage: 100 } }),
      api.get<unknown[]>('/catalog/partners', { query: { perPage: 100 } }),
    ]);
    setState((prev) => ({
      ...prev,
      projects: (projects ?? []).map(adaptProject),
      partnerNeeds: (needs ?? []).map(adaptNeed),
      partners: (partners ?? []).map(adaptPartner),
    }));
  }, []);

  const refreshWorkspace = useCallback(
    async (silent = false) => {
      if (!silent) setIsLoadingView(true);
      setWorkspaceError(null);
      try {
        if (auth.status === 'authenticated') {
          const workspace = await api.get('/workspace');
          setState(adaptWorkspace(workspace));
        } else if (auth.status === 'guest') {
          setState(emptyWorkspace());
          await loadPublicCatalog();
        }
      } catch (error) {
        if (error instanceof ApiError && error.isUnauthorized) {
          // Sesi berakhir: pindah ke data publik, jangan tampikan error mentah.
          setState(emptyWorkspace());
          try {
            await loadPublicCatalog();
          } catch {
            /* biarkan error katalog di bawah */
          }
          setWorkspaceError('Sesi berakhir. Silakan masuk kembali untuk melanjutkan.');
        } else {
          setWorkspaceError(toUserMessage(error, 'Gagal memuat data dari server.'));
        }
      } finally {
        if (!silent) setIsLoadingView(false);
      }
    },
    [auth.status, loadPublicCatalog]
  );

  useEffect(() => {
    void refreshWorkspace();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [auth.status, auth.user?.id]);

  const runMutation = useCallback(
    async (operation: () => Promise<unknown>, successMessage: string): Promise<ActionFeedback> => {
      try {
        await operation();
        await refreshWorkspace(true);
        return { ok: true, message: successMessage };
      } catch (error) {
        return { ok: false, message: toUserMessage(error, 'Operasi gagal.') };
      }
    },
    [refreshWorkspace]
  );

  const navigate = useCallback((nextRoute: PageRoute, opts?: { projectId?: string; needId?: string }) => {
    if (opts?.projectId) setSelectedProjectId(opts.projectId);
    if (opts?.needId) setSelectedNeedId(opts.needId);
    setSimulatedError(null);
    setRoute(nextRoute);
    window.scrollTo(0, 0);
  }, []);

  // Navigasi peran TIDAK memberi hak akses; server tetap otoritatif.
  const setRole = useCallback(
    (nextRole: RoleKey) => {
      if (nextRole === 'visitor') {
        navigate('home');
        return;
      }
      if (auth.isAuthenticated) {
        navigate('workspace');
      } else {
        navigate('register');
      }
    },
    [auth.isAuthenticated, navigate]
  );

  const toggleTheme = useCallback(() => {
    document.documentElement.setAttribute('data-theme-switching', 'true');
    setTheme((prev) => (prev === 'light' ? 'dark' : 'light'));
    window.requestAnimationFrame(() => {
      window.requestAnimationFrame(() => {
        document.documentElement.removeAttribute('data-theme-switching');
      });
    });
  }, []);

  const triggerLoadingPreview = useCallback(() => {
    setSimulatedError(null);
    setIsLoadingView(true);
    window.setTimeout(() => setIsLoadingView(false), 650);
  }, []);

  const studentProfileId = useCallback(
    (studentId: string): string | undefined => state.students.find((s) => s.id === studentId)?.profileId,
    [state.students]
  );

  const updateStudentPrivacy: KaryaLabContextValue['updateStudentPrivacy'] = (_studentId, patch) =>
    runMutation(
      () => api.put('/student/profile', { privacy: patch }),
      'Pengaturan privasi profil diperbarui.'
    );

  const createTeam: KaryaLabContextValue['createTeam'] = (input) =>
    runMutation(
      () =>
        api.post('/student/teams', {
          name: input.name,
          teamType: input.teamType,
          description: input.description,
          inviteStudentId: input.inviteStudentId || undefined,
        }),
      `Tim "${input.name}" berhasil dibuat.`
    );

  const respondTeamInvitation: KaryaLabContextValue['respondTeamInvitation'] = (invitationId, accept) =>
    runMutation(
      () => api.post(`/student/invitations/${invitationId}/respond`, { accept }),
      accept ? 'Undangan tim diterima.' : 'Undangan tim ditolak.'
    );

  const createProject: KaryaLabContextValue['createProject'] = (input) =>
    runMutation(
      () =>
        api.post('/projects', {
          title: input.title,
          tagline: input.tagline,
          ownershipType: input.ownershipType,
          ownerTeamId: input.ownershipType === 'team' ? input.ownerTeamId : undefined,
          categoryId: input.categoryId,
          tags: input.tags,
          problemStatement: input.problemStatement,
          solutionSummary: input.solutionSummary,
          targetUsers: input.targetUsers,
          uniqueValue: input.uniqueValue,
          technologies: input.technologies,
          documentationSummary: input.documentationSummary,
          demoUrl: input.demoUrl || undefined,
          repositoryUrl: input.repositoryUrl || undefined,
          thirdPartyAssets: input.thirdPartyAssets,
          selfReadinessLevel: input.selfReadinessLevel,
          selfEvidenceSummary: input.selfEvidenceSummary,
          submitForModeration: input.submitForModeration,
        }),
      input.submitForModeration
        ? 'Karya dikirim ke moderasi Admin dan antrean Kurator. Karya belum tampil publik sebelum disetujui.'
        : 'Karya tersimpan sebagai Draft.'
    );

  const createPartnerNeed: KaryaLabContextValue['createPartnerNeed'] = (input) =>
    runMutation(
      () =>
        api.post('/partner/needs', {
          title: input.title,
          problemStatement: input.problemStatement,
          currentCondition: input.currentCondition,
          businessImpact: input.businessImpact,
          expectedOutcome: input.expectedOutcome,
          requiredCapabilities: input.requiredCapabilities,
          categoryId: input.categoryId,
          targetUsers: input.targetUsers,
          priority: input.priority,
          estimatedTimeline: input.estimatedTimeline,
          preferredTechnologies: input.preferredTechnologies,
          minReadinessLevel: input.minReadinessLevel,
          collaborationReadiness: input.collaborationReadiness,
          submitForModeration: true,
        }),
      'Kebutuhan mitra dikirim ke moderasi Admin.'
    );

  const createCollaborationRequest: KaryaLabContextValue['createCollaborationRequest'] = (input) =>
    runMutation(
      () =>
        api.post('/collaborations', {
          projectId: input.projectId,
          needId: input.needId || undefined,
          type: input.type,
          scopeDescription: input.scopeDescription,
          duration: input.duration,
          commercialTransparency: input.commercialTransparency,
          requestedPermissions: input.requestedPermissions,
        }),
      `Permintaan "${input.type}" terkirim ke pemilik karya.`
    );

  const respondCollaboration: KaryaLabContextValue['respondCollaboration'] = (collaborationId, decision, note) =>
    runMutation(
      () => api.post(`/collaborations/${collaborationId}/respond`, { decision, note }),
      decision === 'Accepted'
        ? 'Diskusi diterima. Status masuk Pending Consent (Accepted ≠ Authorized).'
        : 'Respons kolaborasi tercatat.'
    );

  const grantCollaborationConsent: KaryaLabContextValue['grantCollaborationConsent'] = (input) =>
    runMutation(
      () =>
        api.post(`/collaborations/${input.collaborationId}/consents`, {
          grantedPermissions: input.grantedPermissions,
          scopeSummary: input.scopeSummary,
          expiresAt: input.expiresAt,
        }),
      'Consent Record tercatat. Status kolaborasi kini Authorized.'
    );

  const revokeCollaborationConsent: KaryaLabContextValue['revokeCollaborationConsent'] = (collaborationId, consentId, reason) =>
    runMutation(
      () => api.post(`/collaborations/${collaborationId}/consents/${consentId}/revoke`, { reason }),
      'Consent Record dicabut. Status kolaborasi ditahan (On Hold).'
    );

  const updateCollaborationProgress: KaryaLabContextValue['updateCollaborationProgress'] = (collaborationId, nextStatus, note) =>
    runMutation(
      () => api.post(`/collaborations/${collaborationId}/progress`, { status: nextStatus, note }),
      `Status kolaborasi diperbarui menjadi ${nextStatus}.`
    );

  const reviewStudentBySchool: KaryaLabContextValue['reviewStudentBySchool'] = (studentId, decision, reason) => {
    const profileId = studentProfileId(studentId);
    if (!profileId) return Promise.resolve({ ok: false, message: 'Profil siswa tidak ditemukan.' });
    return runMutation(
      () => api.post(`/verifier/students/${profileId}/decision`, { decision, reason }),
      decision === 'Awaiting Final Approval'
        ? 'Validasi sekolah disetujui. Diteruskan ke Admin untuk Persetujuan Akhir.'
        : `Keputusan "${decision}" dicatat.`
    );
  };

  const reviewProjectReadiness: KaryaLabContextValue['reviewProjectReadiness'] = (projectId, decision, verifiedLevel, feedback) =>
    runMutation(
      () =>
        api.post(`/curator/projects/${projectId}/review`, {
          decision,
          verifiedLevel: decision === 'Verified' ? verifiedLevel : undefined,
          feedback,
        }),
      decision === 'Verified' ? `Verified RL${verifiedLevel} dicatat.` : 'Permintaan revisi bukti dikirim ke siswa.'
    );

  const adminFinalReviewStudent: KaryaLabContextValue['adminFinalReviewStudent'] = (studentId, decision, reason) => {
    const profileId = studentProfileId(studentId);
    if (!profileId) return Promise.resolve({ ok: false, message: 'Profil siswa tidak ditemukan.' });
    return runMutation(
      () => api.post(`/admin/students/${profileId}/final-approval`, { decision, reason }),
      `Keputusan akhir "${decision}" tercatat.`
    );
  };

  const adminReviewPartner: KaryaLabContextValue['adminReviewPartner'] = (partnerId, decision, reason) =>
    runMutation(
      () => api.post(`/admin/partners/${partnerId}/verify`, { decision, reason }),
      `Status organisasi mitra diperbarui menjadi ${decision}.`
    );

  const adminModerateProject: KaryaLabContextValue['adminModerateProject'] = (projectId, decision, reason) =>
    runMutation(
      () => api.post(`/admin/projects/${projectId}/moderate`, { decision, reason }),
      `Status karya diubah menjadi ${decision}.`
    );

  const adminModerateNeed: KaryaLabContextValue['adminModerateNeed'] = (needId, decision, reason) =>
    runMutation(
      () => api.post(`/admin/needs/${needId}/moderate`, { decision, reason }),
      `Kebutuhan mitra diperbarui menjadi ${decision}.`
    );

  const updateMatchWeights: KaryaLabContextValue['updateMatchWeights'] = (weights) =>
    runMutation(
      () =>
        api.put('/admin/matchmaker-config', {
          problemFit: weights.problemFit,
          featureFit: weights.featureFit,
          technologyFit: weights.technologyFit,
          readinessFit: weights.readinessFit,
          targetUserFit: weights.targetUserFit,
        }),
      'Bobot Matchmaker diperbarui.'
    );

  const submitAbuseReport: KaryaLabContextValue['submitAbuseReport'] = (input) =>
    runMutation(
      () =>
        api.post('/abuse-reports', {
          targetType: input.targetType,
          targetId: input.targetId,
          targetLabel: input.targetLabel,
          category: input.category,
          details: input.details,
        }),
      'Laporan tercatat dan diteruskan ke antrean keselamatan Platform Admin.'
    );

  const resolveAbuseReport: KaryaLabContextValue['resolveAbuseReport'] = (reportId, resolutionNote) =>
    runMutation(
      () => api.post(`/admin/abuse-reports/${reportId}/review`, { status: 'Resolved', resolutionNote }),
      'Laporan ditandai selesai.'
    );

  const markNotificationsRead: KaryaLabContextValue['markNotificationsRead'] = async () => {
    try {
      await api.post('/notifications/read-all');
      await refreshWorkspace(true);
    } catch {
      // Diamkan; notifikasi bukan alur kritis.
    }
  };

  const value = useMemo<KaryaLabContextValue>(
    () => ({
      state,
      role: auth.role,
      isAuthenticated: auth.isAuthenticated,
      theme,
      route,
      selectedProjectId,
      selectedNeedId,
      activeStudentId,
      activePartnerId,
      isLoadingView,
      workspaceError,
      simulatedError,
      setRole,
      toggleTheme,
      navigate,
      triggerLoadingPreview,
      setSimulatedError,
      refreshWorkspace,
      updateStudentPrivacy,
      createTeam,
      respondTeamInvitation,
      createProject,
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
    [
      state,
      auth.role,
      auth.isAuthenticated,
      theme,
      route,
      selectedProjectId,
      selectedNeedId,
      activeStudentId,
      activePartnerId,
      isLoadingView,
      workspaceError,
      simulatedError,
      setRole,
      toggleTheme,
      navigate,
      triggerLoadingPreview,
      refreshWorkspace,
      updateStudentPrivacy,
      createTeam,
      respondTeamInvitation,
      createProject,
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
    ]
  );

  return <KaryaLabContext.Provider value={value}>{children}</KaryaLabContext.Provider>;
};

export function useKaryaLab(): KaryaLabContextValue {
  const ctx = useContext(KaryaLabContext);
  if (!ctx) throw new Error('useKaryaLab must be used inside KaryaLabProvider');
  return ctx;
}
