import { describe, expect, it } from 'vitest';
import {
  canAdminFinalApproveStudent,
  canAuthorizeCollaboration,
  canPartnerSubmitNeedOrCollaboration,
  canStudentSubmitProject,
  getPublicSafeProject,
} from './guards';
import { DEFAULT_MATCH_WEIGHTS, MATCHMAKER_DISCLAIMER } from './matchmaker';
import type { CollaborationRequest, PartnerOrganization, Project, StudentAccount, CollaborationConsent } from './types';

describe('guard publikasi karya siswa', () => {
  const student: StudentAccount = {
    id: 'u1',
    profileId: 'sp1',
    displayName: 'Raka',
    major: 'XI PPLG',
    grade: 'Kelas 11',
    graduationYear: 2026,
    emailStatus: 'Verified' as const,
    accountStatus: 'Active' as const,
    verificationStatus: 'Approved' as const,
    bio: '',
    privateEmail: '',
    schoolReferenceCode: '',
    privacySettings: { showBioPublic: true, showMajorPublic: true, requireGuardianConsentForExternal: true },
  };

  it('menolak siswa yang emailnya belum terverifikasi', () => {
    expect(canStudentSubmitProject({ ...student, emailStatus: 'Unverified' }).allowed).toBe(false);
  });

  it('verifikasi sekolah wajib sebelum publikasi', () => {
    expect(canStudentSubmitProject({ ...student, verificationStatus: 'Awaiting School Validation' }).allowed).toBe(false);
  });

  it('menolak akun yang belum Active meski verifikasi lengkap', () => {
    expect(canStudentSubmitProject({ ...student, accountStatus: 'Pending' }).allowed).toBe(false);
  });

  it('mengizinkan hanya saat email, verifikasi sekolah, dan akun semuanya lengkap', () => {
    expect(canStudentSubmitProject(student)).toEqual({
      allowed: true,
      reason: 'Akun siswa aktif dan terverifikasi penuh.',
    });
  });
});

describe('guard persetujuan akhir admin', () => {
  it('admin tidak boleh melompati validasi sekolah', () => {
    const awaitingSchool: StudentAccount = {
      id: 'u1', profileId: 'sp1', displayName: 'Raka', major: 'XI PPLG', grade: 'Kelas 11',
      graduationYear: 2026, emailStatus: 'Verified', accountStatus: 'Active',
      verificationStatus: 'Awaiting School Validation' as const,
      bio: '', privateEmail: '', schoolReferenceCode: '',
      privacySettings: { showBioPublic: true, showMajorPublic: true, requireGuardianConsentForExternal: true },
    } as any;
    expect(canAdminFinalApproveStudent(awaitingSchool).allowed).toBe(false);
  });

  it('admin boleh memberi persetujuan akhir setelah validasi sekolah selesai', () => {
    const approved: StudentAccount = {
      id: 'u1', profileId: 'sp1', displayName: 'Raka', major: 'XI PPLG', grade: 'Kelas 11',
      graduationYear: 2026, emailStatus: 'Verified', accountStatus: 'Active',
      verificationStatus: 'Awaiting Final Approval' as const,
      bio: '', privateEmail: '', schoolReferenceCode: '',
      privacySettings: { showBioPublic: true, showMajorPublic: true, requireGuardianConsentForExternal: true },
    } as any;
    expect(canAdminFinalApproveStudent(approved).allowed).toBe(true);
  });
});

describe('guard mitra', () => {
  const partner: PartnerOrganization = {
    id: 'po1',
    name: 'UMKM Kopi',
    sector: 'Pangan',
    location: 'Purwokerto',
    representativeName: 'Rina',
    representativeRole: 'Pemilik',
    privateEmail: 'rina@umkc.test',
    description: '',
    verificationScopeNote: 'Surat izin usaha',
    evidenceSummary: '',
    accountStatus: 'Active' as const,
    verificationStatus: 'Verified' as const,
  };

  it('mitra terverifikasi dan aktif boleh mengajukan kebutuhan', () => {
    expect(canPartnerSubmitNeedOrCollaboration(partner).allowed).toBe(true);
  });

  it('mitra terdaftar (belum terverifikasi) tidak boleh mengajukan kebutuhan', () => {
    expect(canPartnerSubmitNeedOrCollaboration({ ...partner, verificationStatus: 'Pending Review' }).allowed).toBe(false);
  });
});

describe('guard kolaborasi', () => {
  const consent: CollaborationConsent = {
    id: 'consent1',
    collaborationId: 'c1',
    projectId: 'p1',
    grantorName: 'Raka',
    grantorAuthority: 'Pemilik karya',
    recipientOrgName: 'UMKM Kopi',
    grantedPermissions: ['testing'],
    scopeSummary: 'Uji terbatas',
    expiresAt: '2027-01-02',
    grantedAt: '2026-01-02',
    revoked: false,
    termsVersion: '1',
  };

  const base: CollaborationRequest = {
    id: 'c1',
    projectId: 'p1',
    projectTitle: 'AntriKantin',
    needId: 'n1',
    partnerId: 'po1',
    partnerName: 'UMKM Kopi',
    ownerStudentId: 'u1',
    ownerDisplayName: 'Raka',
    type: 'Testing & Validation' as const,
    scopeDescription: 'Uji terbatas',
    duration: '1 bulan',
    commercialTransparency: 'Tanpa kompensasi komersial',
    requestedPermissions: ['testing'],
    status: 'In Progress' as const,
    consents: [consent],
    history: [],
    createdAt: '2026-01-01',
  };

  it('menolak status Authorized tanpa consent record aktif', () => {
    expect(canAuthorizeCollaboration({ ...base, status: 'Authorized', consents: [] }).allowed).toBe(false);
  });

  it('menolak consent yang sudah dicabut', () => {
    expect(canAuthorizeCollaboration({ ...base, consents: [{ ...consent, revoked: true }] }).allowed).toBe(false);
  });

  it('menolak consent aktif tanpa satu pun ruang lingkup izin', () => {
    expect(canAuthorizeCollaboration({ ...base, consents: [{ ...consent, grantedPermissions: [] }] }).allowed).toBe(false);
  });

  it('mengizinkan bila consent aktif dengan izin', () => {
    expect(canAuthorizeCollaboration(base).allowed).toBe(true);
  });
});

describe('tampilan aman untuk publik', () => {
  const project: Project = {
    id: 'p1',
    slug: 'antrikantin',
    title: 'AntriKantin',
    tagline: 'Antrean digital',
    ownershipType: 'individual',
    ownerStudentId: 'u1',
    ownerTeamId: undefined,
    ownerDisplayName: 'Raka',
    projectLeaderName: 'Raka',
    major: 'XI PPLG',
    year: 2026,
    categoryId: 'software',
    problemStatement: 'Antrean manual',
    solutionSummary: 'Antrean digital',
    targetUsers: 'Kantin sekolah',
    uniqueValue: 'Tanpa kertas',
    technologies: ['Laravel'],
    documentationSummary: 'Dokumentasi',
    selfReadinessLevel: 5 as const,
    selfEvidenceSummary: 'Demo dan dokumentasi tersedia.',
    verifiedReadinessLevel: 6 as const,
    readinessStatus: 'Verified' as const,
    status: 'Published' as const,
    isDemoSample: false,
    readinessHistory: [],
    tags: ['kantin'],
    contributors: [
      {
        studentId: 'u1',
        displayName: 'Raka',
        major: 'XI PPLG',
        projectRole: 'Project Owner' as const,
        contributionSummary: 'Pengembang utama',
        confirmedByContributor: true,
        active: true,
      },
      {
        studentId: 'u2',
        displayName: 'Belum Konfirmasi',
        major: 'XI PPLG',
        projectRole: 'Contributor' as const,
        contributionSummary: 'Uji coba',
        confirmedByContributor: false,
        active: true,
      },
    ],
    ipDeclaration: {
      ownershipStatement: 'Hak karya tetap pada pencipta',
      thirdPartyAssets: 'Tidak ada aset pihak ketiga berbayar.',
      defaultRightsNotice: 'Publikasi di KaryaLab tidak mengalihkan hak cipta atau membuka lisensi komersial otomatis.',
    },
  };

  it('menyembunyikan karya yang belum Published', () => {
    expect(getPublicSafeProject({ ...project, status: 'Draft' })).toBeNull();
  });

  it('menyembunyikan kontributor yang belum mengonfirmasi kontribusinya', () => {
    const safe = getPublicSafeProject(project);
    expect(safe?.contributors).toHaveLength(1);
    expect(safe?.contributors[0].displayName).toBe('Raka');
  });
});

describe('konstanta Matchmaker', () => {
  it('bobot default cocok', () => {
    expect(DEFAULT_MATCH_WEIGHTS).toEqual({ problemFit: 35, featureFit: 25, technologyFit: 15, readinessFit: 15, targetUserFit: 10 });
  });

  it('disclaimer menyebut skor bukan penilaian kualitas karya', () => {
    expect(MATCHMAKER_DISCLAIMER).toContain('bukan penilaian kualitas karya');
  });
});