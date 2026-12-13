import type { CollaborationRequest, PartnerOrganization, Project, StudentAccount } from './types.ts';

export interface GuardResult {
  allowed: boolean;
  reason: string;
}

/**
 * Aturan Agents.md & Student-Flow.md:
 * Email verification bukan bukti identitas siswa.
 * Siswa hanya boleh mengajukan publikasi karya jika akun aktif dan sudah disetujui akhir oleh Admin.
 */
export function canStudentSubmitProject(student: StudentAccount): GuardResult {
  if (student.emailStatus !== 'Verified') {
    return { allowed: false, reason: 'Email siswa belum diverifikasi.' };
  }
  if (student.verificationStatus !== 'Approved') {
    return {
      allowed: false,
      reason: `Status verifikasi siswa masih "${student.verificationStatus}". Publikasi karya terbuka setelah validasi sekolah dan persetujuan akhir Admin.`,
    };
  }
  if (student.accountStatus !== 'Active') {
    return { allowed: false, reason: `Status akun "${student.accountStatus}" tidak dapat mengirim karya.` };
  }
  return { allowed: true, reason: 'Akun siswa aktif dan terverifikasi penuh.' };
}

/**
 * Aturan School-Verifier-Flow.md & Admin-Flow.md:
 * Admin KaryaLab hanya boleh memberi persetujuan akhir setelah School Verifier selesai memvalidasi.
 */
export function canAdminFinalApproveStudent(student: StudentAccount): GuardResult {
  if (student.emailStatus !== 'Verified') {
    return { allowed: false, reason: 'Email siswa belum terverifikasi.' };
  }
  if (student.verificationStatus !== 'Awaiting Final Approval') {
    return {
      allowed: false,
      reason: 'Persetujuan akhir Admin tidak dapat melompati validasi School Verifier.',
    };
  }
  return { allowed: true, reason: 'Validasi sekolah selesai, siap ditinjau Admin.' };
}

/**
 * Aturan Partner-Flow.md:
 * Registered partner tidak otomatis Verified partner.
 * Hanya organisasi dengan status Verified dan akun Active yang boleh membuat kebutuhan atau kolaborasi.
 */
export function canPartnerSubmitNeedOrCollaboration(partner: PartnerOrganization): GuardResult {
  if (partner.accountStatus !== 'Active') {
    return { allowed: false, reason: `Akun mitra berstatus "${partner.accountStatus}".` };
  }
  if (partner.verificationStatus !== 'Verified') {
    return {
      allowed: false,
      reason: `Status organisasi masih "${partner.verificationStatus}". Hanya mitra terverifikasi yang dapat mempublikasikan kebutuhan atau mengajukan kolaborasi.`,
    };
  }
  return { allowed: true, reason: 'Organisasi mitra terverifikasi.' };
}

/**
 * Aturan Collaboration-Flow.md:
 * Accepted (menerima diskusi awal) tidak sama dengan Authorized (izin hak pakai karya).
 * Status Authorized hanya sah jika terdapat consent record aktif dengan minimal satu ruang lingkup izin.
 */
export function canAuthorizeCollaboration(request: CollaborationRequest): GuardResult {
  const activeConsents = request.consents.filter((c) => !c.revoked && c.grantedPermissions.length > 0);
  if (activeConsents.length === 0) {
    return {
      allowed: false,
      reason: 'Kolaborasi tidak dapat berstatus Authorized sebelum catatan persetujuan hak (Consent Record) aktif direkam.',
    };
  }
  return { allowed: true, reason: 'Consent record aktif ditemukan.' };
}

/**
 * Aturan Agents.md §6:
 * Pengunjung publik tidak pernah menerima data privat (email, kode identitas sekolah, dll.).
 */
export function getPublicSafeProject(project: Project): Project | null {
  if (project.status !== 'Published') {
    return null;
  }
  return {
    ...project,
    contributors: project.contributors.filter((c) => c.confirmedByContributor),
  };
}
