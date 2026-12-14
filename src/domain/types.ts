export type RoleKey =
  | 'visitor'
  | 'student'
  | 'partner'
  | 'school_verifier'
  | 'curator'
  | 'admin';

export type EmailStatus = 'Unverified' | 'Verified';
export type AccountStatus = 'Pending' | 'Active' | 'Suspended' | 'Deactivated';

export type StudentVerificationStatus =
  | 'Awaiting School Validation'
  | 'Revision Required'
  | 'School Rejected'
  | 'Awaiting Final Approval'
  | 'Approved'
  | 'Rejected';

export type PartnerVerificationStatus =
  | 'Draft'
  | 'Pending Review'
  | 'Under Verification'
  | 'Revision Required'
  | 'Verified'
  | 'Rejected'
  | 'Suspended';

export type ProjectStatus =
  | 'Draft'
  | 'Pending Review'
  | 'Published'
  | 'Revision Required'
  | 'Rejected'
  | 'Unpublished';

export type NeedStatus =
  | 'Draft'
  | 'Pending Review'
  | 'Published'
  | 'Revision Required'
  | 'Rejected'
  | 'Closed';

export type CollaborationType =
  | 'Project Interest'
  | 'Custom Project Request'
  | 'Testing & Validation'
  | 'Implementation & Adoption';

export type CollaborationStatus =
  | 'Draft'
  | 'Submitted'
  | 'Under Review'
  | 'Pending Response'
  | 'Clarification'
  | 'Accepted'
  | 'Pending Consent'
  | 'Authorized'
  | 'In Progress'
  | 'On Hold'
  | 'Completed'
  | 'Declined'
  | 'Cancelled'
  | 'Disputed';

export type ReadinessLevel = 1 | 2 | 3 | 4 | 5 | 6 | 7 | 8 | 9;

export type TeamType = 'permanent' | 'flexible_project';

export type PermissionScope =
  | 'demo_access'
  | 'testing'
  | 'modification'
  | 'source_code_access'
  | 'commercial_usage';

export type CategoryId =
  | 'software'
  | 'ai_data'
  | 'cybersecurity'
  | 'iot_engineering'
  | 'multimedia_design'
  | 'digital_business'
  | 'social_env';

export interface Category {
  id: CategoryId;
  name: string;
  requiresRepository: boolean;
  curatorFocus: string;
}

export interface StudentAccount {
  id: string;
  /** ID profil siswa (dipakai school verifier & admin untuk route decision). */
  profileId?: string;
  displayName: string;
  major: string;
  grade: string;
  graduationYear: number;
  bio: string;
  /** Disimpan internal, tidak pernah ditampilkan di halaman publik */
  privateEmail: string;
  /** Kode pembanding sekolah fiktif untuk demo, bukan NIS/NISN asli */
  schoolReferenceCode: string;
  emailStatus: EmailStatus;
  accountStatus: AccountStatus;
  verificationStatus: StudentVerificationStatus;
  verificationNote?: string;
  schoolValidatedBy?: string;
  schoolValidatedAt?: string;
  adminApprovedBy?: string;
  adminApprovedAt?: string;
  privacySettings: {
    showBioPublic: boolean;
    showMajorPublic: boolean;
    requireGuardianConsentForExternal: boolean;
  };
}

export interface PartnerOrganization {
  id: string;
  name: string;
  sector: string;
  location: string;
  representativeName: string;
  representativeRole: string;
  privateEmail: string;
  description: string;
  verificationScopeNote: string;
  evidenceSummary: string;
  accountStatus: AccountStatus;
  verificationStatus: PartnerVerificationStatus;
  verificationNote?: string;
  verifiedAt?: string;
}

export interface TeamMember {
  studentId: string;
  displayName: string;
  teamRole: 'Team Leader' | 'Member';
  joinedAt: string;
  active: boolean;
}

export interface TeamInvitation {
  id: string;
  teamId: string;
  teamName: string;
  invitedStudentId: string;
  invitedByName: string;
  status: 'Pending' | 'Accepted' | 'Declined';
  sentAt: string;
}

export interface Team {
  id: string;
  name: string;
  teamType: TeamType;
  description: string;
  leaderStudentId: string;
  members: TeamMember[];
}

export interface ProjectContributor {
  studentId: string;
  displayName: string;
  major: string;
  projectRole: 'Project Owner' | 'Project Leader' | 'Contributor';
  contributionSummary: string;
  confirmedByContributor: boolean;
  active: boolean;
}

export interface ReadinessHistoryEntry {
  id: string;
  recordedAt: string;
  actorName: string;
  actorRole: 'student' | 'curator';
  kind: 'self_assessment' | 'curator_verified' | 'revision_requested';
  level: ReadinessLevel;
  rubricVersion: string;
  feedback: string;
}

export interface Project {
  id: string;
  slug: string;
  title: string;
  tagline: string;
  ownershipType: 'individual' | 'team';
  ownerStudentId: string;
  ownerTeamId?: string;
  ownerTeamType?: TeamType;
  ownerDisplayName: string;
  projectLeaderName: string;
  major: string;
  year: number;
  categoryId: CategoryId;
  tags: string[];
  problemStatement: string;
  solutionSummary: string;
  targetUsers: string;
  uniqueValue: string;
  technologies: string[];
  demoUrl?: string;
  repositoryUrl?: string;
  documentationSummary: string;
  contributors: ProjectContributor[];
  ipDeclaration: {
    ownershipStatement: string;
    thirdPartyAssets: string;
    defaultRightsNotice: string;
  };
  selfReadinessLevel: ReadinessLevel;
  selfEvidenceSummary: string;
  verifiedReadinessLevel: ReadinessLevel | null;
  readinessStatus: 'Not Submitted' | 'Pending Curator Review' | 'Verified' | 'Revision Required';
  readinessFeedback?: string;
  readinessHistory: ReadinessHistoryEntry[];
  status: ProjectStatus;
  moderationNote?: string;
  publishedAt?: string;
  isDemoSample: boolean;
}

export interface PartnerNeed {
  id: string;
  partnerId: string;
  partnerName: string;
  partnerLocation: string;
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
  status: NeedStatus;
  moderationNote?: string;
  publishedAt?: string;
  isDemoSample: boolean;
}

export interface MatchWeights {
  problemFit: number;
  featureFit: number;
  technologyFit: number;
  readinessFit: number;
  targetUserFit: number;
}

export interface MatchComponentScore {
  key: keyof MatchWeights;
  label: string;
  weight: number;
  score: number;
  weightedPoints: number;
  detail: string;
}

export interface MatchResult {
  projectId: string;
  needId: string;
  totalScore: number;
  components: MatchComponentScore[];
  reasons: string[];
  gaps: string[];
}

export interface CollaborationConsent {
  id: string;
  collaborationId: string;
  projectId: string;
  grantorName: string;
  grantorAuthority: string;
  recipientOrgName: string;
  grantedPermissions: PermissionScope[];
  scopeSummary: string;
  expiresAt: string;
  termsVersion: string;
  grantedAt: string;
  revoked: boolean;
}

export interface CollaborationStatusEvent {
  at: string;
  status: CollaborationStatus;
  actor: string;
  note: string;
}

export interface CollaborationRequest {
  id: string;
  projectId: string;
  projectTitle: string;
  needId?: string;
  partnerId: string;
  partnerName: string;
  ownerStudentId: string;
  ownerDisplayName: string;
  type: CollaborationType;
  scopeDescription: string;
  duration: string;
  commercialTransparency: string;
  requestedPermissions: PermissionScope[];
  status: CollaborationStatus;
  createdAt: string;
  consents: CollaborationConsent[];
  history: CollaborationStatusEvent[];
  progressNote?: string;
}

export interface AuditLogEntry {
  id: string;
  occurredAt: string;
  actorName: string;
  actorRole: RoleKey;
  objectType: 'student' | 'partner' | 'project' | 'need' | 'readiness' | 'collaboration' | 'report' | 'team';
  objectId: string;
  objectLabel: string;
  action: string;
  outcome: 'Approved' | 'Rejected' | 'Revision' | 'Recorded' | 'Blocked' | 'Created';
  reason: string;
}

export interface AbuseReport {
  id: string;
  reportedAt: string;
  reporterRole: RoleKey;
  targetType: 'project' | 'need' | 'collaboration';
  targetId: string;
  targetLabel: string;
  category: 'Permintaan Kontak Pribadi' | 'Potensi Eksploitasi' | 'Pelanggaran Hak Karya' | 'Konten Tidak Pantas';
  details: string;
  status: 'Open' | 'Under Review' | 'Resolved';
  resolutionNote?: string;
}

export interface AppNotification {
  id: string;
  targetRole: RoleKey;
  title: string;
  body: string;
  createdAt: string;
  read: boolean;
}

/** Read-model gabungan untuk satu sesi (GET /api/workspace). */
export interface KaryaLabState {
  students: StudentAccount[];
  partners: PartnerOrganization[];
  teams: Team[];
  teamInvitations: TeamInvitation[];
  projects: Project[];
  partnerNeeds: PartnerNeed[];
  collaborations: CollaborationRequest[];
  auditLogs: AuditLogEntry[];
  abuseReports: AbuseReport[];
  notifications: AppNotification[];
  matchWeights: MatchWeights;
}
