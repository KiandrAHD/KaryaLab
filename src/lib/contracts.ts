/**
 * Adapter kontrak: payload JSON Laravel -> tipe domain frontend (`src/domain/types.ts`).
 *
 * Resource Laravel sudah mengirim camelCase yang selaras dengan tipe domain.
 * Adapter di sini menormalkan nilai yang tidak dijamin server: enum tak dikenal,
 * tanggal null, field opsional, dan identifier. Tidak memakai `as` untuk
 * menyembunyikan ketidakcocokan — setiap nilai dipetakan eksplisit.
 */
import type {
  AbuseReport,
  AccountStatus,
  AppNotification,
  AuditLogEntry,
  Category,
  CategoryId,
  CollaborationRequest,
  CollaborationStatus,
  CollaborationType,
  EmailStatus,
  MatchWeights,
  NeedStatus,
  PartnerNeed,
  PartnerOrganization,
  PartnerVerificationStatus,
  PermissionScope,
  Project,
  ProjectStatus,
  ReadinessLevel,
  ReadinessHistoryEntry,
  RoleKey,
  StudentAccount,
  StudentVerificationStatus,
  Team,
  TeamInvitation,
  TeamMember,
  MatchResult,
  KaryaLabState,
} from '../domain/types';
import { DEFAULT_MATCH_WEIGHTS } from '../domain/matchmaker';

type Raw = Record<string, unknown>;

function asRecord(value: unknown): Raw {
  return value && typeof value === 'object' ? (value as Raw) : {};
}

function asArray(value: unknown): unknown[] {
  return Array.isArray(value) ? value : [];
}

function str(value: unknown, fallback = ''): string {
  if (value === null || value === undefined) return fallback;
  return typeof value === 'string' ? value : String(value);
}

function optStr(value: unknown): string | undefined {
  const result = value === null || value === undefined ? '' : str(value);
  return result === '' ? undefined : result;
}

function bool(value: unknown): boolean {
  return value === true || value === 'true' || value === 1 || value === '1';
}

function int(value: unknown, fallback = 0): number {
  const n = Number(value);
  return Number.isFinite(n) ? Math.trunc(n) : fallback;
}

/** ReadinessLevel adalah union angka 1..9; normalisasi nilai API apa pun. */
function readiness(value: unknown, fallback: ReadinessLevel = 1): ReadinessLevel {
  const n = int(value, fallback);
  return (n >= 1 && n <= 9 ? n : fallback) as ReadinessLevel;
}

/** Ambil nilai pertama bila array (bentuk `Resource::collection` kadang serumpun). */
function one(value: unknown): unknown {
  return Array.isArray(value) ? value[0] : value;
}

function pick<T extends string>(value: unknown, allowed: readonly T[], fallback: T): T {
  const candidate = str(value);
  return (allowed as readonly string[]).includes(candidate) ? (candidate as T) : fallback;
}

const ROLE_KEYS: readonly RoleKey[] = ['visitor', 'student', 'partner', 'school_verifier', 'curator', 'admin'];
export const STUDENT_VERIFICATION_STATUSES: readonly StudentVerificationStatus[] = [
  'Awaiting School Validation',
  'Revision Required',
  'School Rejected',
  'Awaiting Final Approval',
  'Approved',
  'Rejected',
];
const PARTNER_VERIFICATION_STATUSES: readonly PartnerVerificationStatus[] = [
  'Draft',
  'Pending Review',
  'Under Verification',
  'Revision Required',
  'Verified',
  'Rejected',
  'Suspended',
];
const PROJECT_STATUSES: readonly ProjectStatus[] = [
  'Draft',
  'Pending Review',
  'Published',
  'Revision Required',
  'Rejected',
  'Unpublished',
];
const NEED_STATUSES: readonly NeedStatus[] = ['Draft', 'Pending Review', 'Published', 'Revision Required', 'Rejected', 'Closed'];
const COLLABORATION_STATUSES: readonly CollaborationStatus[] = [
  'Draft',
  'Submitted',
  'Under Review',
  'Pending Response',
  'Clarification',
  'Accepted',
  'Pending Consent',
  'Authorized',
  'In Progress',
  'On Hold',
  'Completed',
  'Declined',
  'Cancelled',
  'Disputed',
];
const COLLABORATION_TYPES: readonly CollaborationType[] = [
  'Project Interest',
  'Custom Project Request',
  'Testing & Validation',
  'Implementation & Adoption',
];
const PERMISSION_SCOPES: readonly PermissionScope[] = [
  'demo_access',
  'testing',
  'modification',
  'source_code_access',
  'commercial_usage',
];
const CATEGORY_IDS: readonly CategoryId[] = [
  'software',
  'ai_data',
  'cybersecurity',
  'iot_engineering',
  'multimedia_design',
  'digital_business',
  'social_env',
];
const ACCOUNT_STATUSES: readonly AccountStatus[] = ['Pending', 'Active', 'Suspended', 'Deactivated'];
const EMAIL_STATUSES: readonly EmailStatus[] = ['Unverified', 'Verified'];
const AUDIT_OBJECT_TYPES = [
  'student',
  'partner',
  'project',
  'need',
  'readiness',
  'collaboration',
  'report',
  'team',
] as const;
const AUDIT_OUTCOMES = ['Approved', 'Rejected', 'Revision', 'Recorded', 'Blocked', 'Created'] as const;

/** Petakan object_type backend (mis. `user`, `partner_organization`) ke union domain. */
function normalizeObjectType(value: unknown): AuditLogEntry['objectType'] {
  const raw = str(value).toLowerCase();
  if (raw.includes('partner')) return 'partner';
  if (raw.includes('student') || raw === 'user') return 'student';
  if (raw.includes('project')) return 'project';
  if (raw.includes('need')) return 'need';
  if (raw.includes('readiness')) return 'readiness';
  if (raw.includes('collab')) return 'collaboration';
  if (raw.includes('report')) return 'report';
  if (raw.includes('team')) return 'team';
  return pick(raw, AUDIT_OBJECT_TYPES, 'student');
}

/** Outcome bebas dari backend (mis. `Sukses`) -> union tampilan. */
function normalizeOutcome(value: unknown): AuditLogEntry['outcome'] {
  const raw = str(value);
  if ((AUDIT_OUTCOMES as readonly string[]).includes(raw)) return raw as AuditLogEntry['outcome'];
  const lower = raw.toLowerCase();
  if (lower.includes('tolak') || lower.includes('reject')) return 'Rejected';
  if (lower.includes('revisi') || lower.includes('revision')) return 'Revision';
  if (lower.includes('block') || lower.includes('gagal') || lower.includes('denied')) return 'Blocked';
  if (lower.includes('approve') || lower.includes('setuju') || lower.includes('sukses')) return 'Approved';
  if (lower.includes('buat') || lower.includes('creat')) return 'Created';
  return 'Recorded';
}

function normalizeActorRole(value: unknown): RoleKey {
  return pick(str(value), ROLE_KEYS, 'admin');
}

function adaptPermissions(value: unknown): PermissionScope[] {
  return asArray(value)
    .map((entry) => str(entry))
    .filter((entry): entry is PermissionScope => (PERMISSION_SCOPES as readonly string[]).includes(entry));
}

export function adaptCategory(value: unknown): Category {
  const raw = asRecord(value);
  return {
    id: pick(raw.id, CATEGORY_IDS, 'software'),
    name: str(raw.name, str(raw.id)),
    requiresRepository: bool(raw.requiresRepository),
    curatorFocus: str(raw.curatorFocus),
  };
}

export function adaptStudent(value: unknown): StudentAccount {
  const raw = asRecord(value);
  const privacy = asRecord(raw.privacySettings);
  return {
    id: str(raw.id),
    profileId: optStr(raw.profileId),
    displayName: str(raw.displayName),
    major: str(raw.major),
    grade: str(raw.grade),
    graduationYear: int(raw.graduationYear, new Date().getFullYear()),
    bio: str(raw.bio),
    privateEmail: str(raw.privateEmail),
    schoolReferenceCode: str(raw.schoolReferenceCode),
    emailStatus: pick(raw.emailStatus, EMAIL_STATUSES, 'Unverified'),
    accountStatus: pick(raw.accountStatus, ACCOUNT_STATUSES, 'Pending'),
    verificationStatus: pick(raw.verificationStatus, STUDENT_VERIFICATION_STATUSES, 'Awaiting School Validation'),
    verificationNote: optStr(raw.verificationNote),
    schoolValidatedBy: optStr(raw.schoolValidatedBy),
    schoolValidatedAt: optStr(raw.schoolValidatedAt),
    adminApprovedBy: optStr(raw.adminApprovedBy),
    adminApprovedAt: optStr(raw.adminApprovedAt),
    privacySettings: {
      showBioPublic: raw.privacySettings ? bool(privacy.showBioPublic) : true,
      showMajorPublic: raw.privacySettings ? bool(privacy.showMajorPublic) : true,
      requireGuardianConsentForExternal: raw.privacySettings ? bool(privacy.requireGuardianConsentForExternal) : true,
    },
  };
}

export function adaptPartner(value: unknown): PartnerOrganization {
  const raw = asRecord(value);
  return {
    id: str(raw.id),
    name: str(raw.name),
    sector: str(raw.sector),
    location: str(raw.location),
    representativeName: str(raw.representativeName),
    representativeRole: str(raw.representativeRole),
    privateEmail: str(raw.privateEmail),
    description: str(raw.description),
    verificationScopeNote: str(raw.verificationScopeNote),
    evidenceSummary: str(raw.evidenceSummary),
    accountStatus: pick(raw.accountStatus, ACCOUNT_STATUSES, 'Pending'),
    verificationStatus: pick(raw.verificationStatus, PARTNER_VERIFICATION_STATUSES, 'Pending Review'),
    verificationNote: optStr(raw.verificationNote),
    verifiedAt: optStr(raw.verifiedAt),
  };
}

function adaptTeamMember(value: unknown): TeamMember {
  const raw = asRecord(value);
  return {
    studentId: str(raw.studentId),
    displayName: str(raw.displayName),
    teamRole: pick(raw.teamRole, ['Team Leader', 'Member'] as const, 'Member'),
    joinedAt: str(raw.joinedAt),
    active: raw.active === undefined ? true : bool(raw.active),
  };
}

export function adaptTeam(value: unknown): Team {
  const raw = asRecord(value);
  return {
    id: str(raw.id),
    name: str(raw.name),
    teamType: pick(raw.teamType, ['permanent', 'flexible_project'] as const, 'flexible_project'),
    description: str(raw.description),
    leaderStudentId: str(raw.leaderStudentId),
    members: asArray(raw.members).map(adaptTeamMember),
  };
}

export function adaptTeamInvitation(value: unknown): TeamInvitation {
  const raw = asRecord(value);
  return {
    id: str(raw.id),
    teamId: str(raw.teamId),
    teamName: str(raw.teamName),
    invitedStudentId: str(raw.invitedStudentId),
    invitedByName: str(raw.invitedByName),
    status: pick(raw.status, ['Pending', 'Accepted', 'Declined'] as const, 'Pending'),
    sentAt: str(raw.sentAt),
  };
}

export function adaptReadinessHistory(value: unknown): ReadinessHistoryEntry {
  const raw = asRecord(value);
  return {
    id: str(raw.id),
    recordedAt: str(raw.recordedAt),
    actorName: str(raw.actorName),
    actorRole: pick(raw.actorRole, ['student', 'curator'] as const, 'curator'),
    kind: pick(raw.kind, ['self_assessment', 'curator_verified', 'revision_requested'] as const, 'curator_verified'),
    level: readiness(raw.level),
    rubricVersion: str(raw.rubricVersion),
    feedback: str(raw.feedback),
  };
}

export function adaptProject(value: unknown): Project {
  const raw = asRecord(value);
  const ip = asRecord(raw.ipDeclaration);
  return {
    id: str(raw.id),
    slug: str(raw.slug),
    title: str(raw.title),
    tagline: str(raw.tagline),
    ownershipType: pick(raw.ownershipType, ['individual', 'team'] as const, 'individual'),
    ownerStudentId: str(raw.ownerStudentId),
    ownerTeamId: optStr(raw.ownerTeamId),
    ownerTeamType: raw.ownerTeamType ? pick(raw.ownerTeamType, ['permanent', 'flexible_project'] as const, 'flexible_project') : undefined,
    ownerDisplayName: str(raw.ownerDisplayName),
    projectLeaderName: str(raw.projectLeaderName),
    major: str(raw.major),
    year: int(raw.year, new Date().getFullYear()),
    categoryId: pick(raw.categoryId, CATEGORY_IDS, 'software'),
    tags: asArray(raw.tags).map((t) => str(t)),
    problemStatement: str(raw.problemStatement),
    solutionSummary: str(raw.solutionSummary),
    targetUsers: str(raw.targetUsers),
    uniqueValue: str(raw.uniqueValue),
    technologies: asArray(raw.technologies).map((t) => str(t)),
    demoUrl: optStr(raw.demoUrl),
    repositoryUrl: optStr(raw.repositoryUrl),
    documentationSummary: str(raw.documentationSummary),
    contributors: asArray(raw.contributors).map((entry) => {
      const c = asRecord(entry);
      return {
        studentId: str(c.studentId),
        displayName: str(c.displayName),
        major: str(c.major),
        projectRole: pick(c.projectRole, ['Project Owner', 'Project Leader', 'Contributor'] as const, 'Contributor'),
        contributionSummary: str(c.contributionSummary),
        confirmedByContributor: bool(c.confirmedByContributor),
        active: c.active === undefined ? true : bool(c.active),
      };
    }),
    ipDeclaration: {
      ownershipStatement: str(ip.ownershipStatement),
      thirdPartyAssets: str(ip.thirdPartyAssets),
      defaultRightsNotice: str(ip.defaultRightsNotice),
    },
    selfReadinessLevel: readiness(raw.selfReadinessLevel),
    selfEvidenceSummary: str(raw.selfEvidenceSummary),
    verifiedReadinessLevel:
      raw.verifiedReadinessLevel === null || raw.verifiedReadinessLevel === undefined
        ? null
        : readiness(raw.verifiedReadinessLevel),
    readinessStatus: pick(
      raw.readinessStatus,
      ['Not Submitted', 'Pending Curator Review', 'Verified', 'Revision Required'] as const,
      'Not Submitted'
    ),
    readinessFeedback: optStr(raw.readinessFeedback),
    readinessHistory: asArray(raw.readinessHistory).map(adaptReadinessHistory),
    status: pick(raw.status, PROJECT_STATUSES, 'Draft'),
    moderationNote: optStr(raw.moderationNote),
    publishedAt: optStr(raw.publishedAt),
    isDemoSample: bool(raw.isDemoSample),
  };
}

export function adaptNeed(value: unknown): PartnerNeed {
  const raw = asRecord(value);
  return {
    id: str(raw.id),
    partnerId: str(raw.partnerId),
    partnerName: str(raw.partnerName),
    partnerLocation: str(raw.partnerLocation),
    title: str(raw.title),
    problemStatement: str(raw.problemStatement),
    currentCondition: str(raw.currentCondition),
    businessImpact: str(raw.businessImpact),
    expectedOutcome: str(raw.expectedOutcome),
    requiredCapabilities: asArray(raw.requiredCapabilities).map((c) => str(c)),
    categoryId: pick(raw.categoryId, CATEGORY_IDS, 'software'),
    targetUsers: str(raw.targetUsers),
    priority: pick(raw.priority, ['Tinggi', 'Sedang', 'Rendah'] as const, 'Sedang'),
    estimatedTimeline: str(raw.estimatedTimeline),
    preferredTechnologies: asArray(raw.preferredTechnologies).map((t) => str(t)),
    minReadinessLevel: readiness(raw.minReadinessLevel),
    collaborationReadiness: str(raw.collaborationReadiness),
    status: pick(raw.status, NEED_STATUSES, 'Draft'),
    moderationNote: optStr(raw.moderationNote),
    publishedAt: optStr(raw.publishedAt),
    isDemoSample: bool(raw.isDemoSample),
  };
}

export function adaptCollaboration(value: unknown): CollaborationRequest {
  const raw = asRecord(value);
  return {
    id: str(raw.id),
    projectId: str(raw.projectId),
    projectTitle: str(raw.projectTitle),
    needId: optStr(raw.needId),
    partnerId: str(raw.partnerId),
    partnerName: str(raw.partnerName),
    ownerStudentId: str(raw.ownerStudentId),
    ownerDisplayName: str(raw.ownerDisplayName),
    type: pick(raw.type, COLLABORATION_TYPES, 'Project Interest'),
    scopeDescription: str(raw.scopeDescription),
    duration: str(raw.duration),
    commercialTransparency: str(raw.commercialTransparency),
    requestedPermissions: adaptPermissions(raw.requestedPermissions),
    status: pick(raw.status, COLLABORATION_STATUSES, 'Pending Response'),
    createdAt: str(raw.createdAt),
    consents: asArray(raw.consents).map((entry) => {
      const c = asRecord(entry);
      return {
        id: str(c.id),
        collaborationId: str(c.collaborationId),
        projectId: str(c.projectId),
        grantorName: str(c.grantorName),
        grantorAuthority: str(c.grantorAuthority),
        recipientOrgName: str(c.recipientOrgName),
        grantedPermissions: adaptPermissions(c.grantedPermissions),
        scopeSummary: str(c.scopeSummary),
        expiresAt: str(c.expiresAt),
        termsVersion: str(c.termsVersion),
        grantedAt: str(c.grantedAt),
        revoked: bool(c.revoked),
      };
    }),
    history: asArray(raw.history).map((entry) => {
      const h = asRecord(entry);
      return {
        at: str(h.at),
        status: pick(h.status, COLLABORATION_STATUSES, 'Submitted'),
        actor: str(h.actor),
        note: str(h.note),
      };
    }),
    progressNote: optStr(raw.progressNote),
  };
}

export function adaptAuditLog(value: unknown): AuditLogEntry {
  const raw = asRecord(value);
  return {
    id: str(raw.id),
    occurredAt: str(raw.occurredAt),
    actorName: str(raw.actorName),
    actorRole: normalizeActorRole(raw.actorRole),
    objectType: normalizeObjectType(raw.objectType),
    objectId: str(raw.objectId),
    objectLabel: str(raw.objectLabel),
    action: str(raw.action),
    outcome: normalizeOutcome(raw.outcome),
    reason: str(raw.reason),
  };
}

export function adaptAbuseReport(value: unknown): AbuseReport {
  const raw = asRecord(value);
  return {
    id: str(raw.id),
    reportedAt: str(raw.reportedAt),
    reporterRole: normalizeActorRole(raw.reporterRole),
    targetType: pick(raw.targetType, ['project', 'need', 'collaboration'] as const, 'project'),
    targetId: str(raw.targetId),
    targetLabel: str(raw.targetLabel),
    category: pick(
      raw.category,
      ['Permintaan Kontak Pribadi', 'Potensi Eksploitasi', 'Pelanggaran Hak Karya', 'Konten Tidak Pantas'] as const,
      'Konten Tidak Pantas'
    ),
    details: str(raw.details),
    status: pick(raw.status, ['Open', 'Under Review', 'Resolved'] as const, 'Open'),
    resolutionNote: optStr(raw.resolutionNote),
  };
}

export function adaptNotification(value: unknown): AppNotification {
  const raw = asRecord(value);
  return {
    id: str(raw.id),
    targetRole: pick(raw.targetRole, ROLE_KEYS, 'visitor'),
    title: str(raw.title),
    body: str(raw.body),
    createdAt: str(raw.createdAt),
    read: bool(raw.read),
  };
}

export function adaptMatchWeights(value: unknown): MatchWeights {
  const raw = asRecord(value);
  return {
    problemFit: int(raw.problemFit, DEFAULT_MATCH_WEIGHTS.problemFit),
    featureFit: int(raw.featureFit, DEFAULT_MATCH_WEIGHTS.featureFit),
    technologyFit: int(raw.technologyFit, DEFAULT_MATCH_WEIGHTS.technologyFit),
    readinessFit: int(raw.readinessFit, DEFAULT_MATCH_WEIGHTS.readinessFit),
    targetUserFit: int(raw.targetUserFit, DEFAULT_MATCH_WEIGHTS.targetUserFit),
  };
}

/** Ruang kosong untuk pengunjung/pengguna tanpa data. */
export function emptyWorkspace(): KaryaLabState {
  return {
    students: [],
    partners: [],
    teams: [],
    teamInvitations: [],
    projects: [],
    partnerNeeds: [],
    collaborations: [],
    auditLogs: [],
    abuseReports: [],
    notifications: [],
    matchWeights: { ...DEFAULT_MATCH_WEIGHTS },
  };
}

/**
 * `GET /api/workspace` -> KaryaLabState. Setiap koleksi dinormalkan; field
 * yang tidak dikirim server menjadi nilai aman (bukan `undefined`).
 */
export function adaptWorkspace(payload: unknown): KaryaLabState {
  const raw = asRecord(one(payload));
  return {
    students: asArray(raw.students).map(adaptStudent),
    partners: asArray(raw.partners).map(adaptPartner),
    teams: asArray(raw.teams).map(adaptTeam),
    teamInvitations: asArray(raw.teamInvitations).map(adaptTeamInvitation),
    projects: asArray(raw.projects).map(adaptProject),
    partnerNeeds: asArray(raw.partnerNeeds).map(adaptNeed),
    collaborations: asArray(raw.collaborations).map(adaptCollaboration),
    auditLogs: asArray(raw.auditLogs).map(adaptAuditLog),
    abuseReports: asArray(raw.abuseReports).map(adaptAbuseReport),
    notifications: asArray(raw.notifications).map(adaptNotification),
    matchWeights: adaptMatchWeights(raw.matchWeights),
  };
}

/** `GET /api/matchmaker/rank` -> MatchResult (server adalah satu-satunya penghitung skor). */
export function adaptMatchResult(value: unknown): MatchResult {
  const raw = asRecord(value);
  const project = asRecord(raw.project);
  const need = asRecord(raw.need);
  return {
    projectId: str(raw.projectId ?? project.id),
    needId: str(raw.needId ?? need.id),
    totalScore: int(raw.totalScore),
    components: asArray(raw.components).map((entry) => {
      const c = asRecord(entry);
      return {
        key: pick(c.key, ['problemFit', 'featureFit', 'technologyFit', 'readinessFit', 'targetUserFit'] as const, 'problemFit'),
        label: str(c.label),
        weight: int(c.weight),
        score: int(c.score),
        weightedPoints: int(c.weightedPoints),
        detail: str(c.detail),
      };
    }),
    reasons: asArray(raw.reasons).map((r) => str(r)),
    gaps: asArray(raw.gaps).map((g) => str(g)),
  };
}

export { asArray, asRecord, bool, int, optStr, str };
