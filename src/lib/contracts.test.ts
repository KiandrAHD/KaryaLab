import { describe, expect, it } from 'vitest';
import {
  adaptMatchResult,
  adaptNeed,
  adaptProject,
  adaptStudent,
  adaptWorkspace,
  emptyWorkspace,
} from './contracts';

describe('adapters resource Laravel -> domain frontend', () => {
  it('emptyWorkspace mengembalikan koleksi kosong dengan bobot default', () => {
    const state = emptyWorkspace();
    expect(state.students).toEqual([]);
    expect(state.projects).toEqual([]);
    expect(state.matchWeights.problemFit).toBe(35);
  });

  it('adaptWorkspace menormalkan setiap koleksi dan field yang hilang', () => {
    const state = adaptWorkspace({
      students: [{ id: 'u1', displayName: 'Raka', major: 'XI PPLG', grade: 'Kelas 11' }],
      projects: [{ id: 'p1', title: 'Karya', status: 'Draft' }],
      partnerNeeds: [],
      matchWeights: { problemFit: 40 },
    });

    expect(state.students).toHaveLength(1);
    expect(state.students[0].displayName).toBe('Raka');
    expect(state.projects[0].title).toBe('Karya');
    expect(state.teamInvitations).toEqual([]);
    expect(state.notifications).toEqual([]);
    expect(state.matchWeights.problemFit).toBe(40);
  });

  it('adaptWorkspace menerima payload berupa array resource tunggal', () => {
    const state = adaptWorkspace([{ students: [], projects: [], partnerNeeds: [] }]);
    expect(state.projects).toEqual([]);
  });

  it('adaptStudent memetakan status verifikasi yang tidak dikenal ke default aman', () => {
    const student = adaptStudent({
      id: 'u9',
      profileId: 'sp-9',
      displayName: 'Nadia',
      verificationStatus: 'Status Aneh',
      emailStatus: 'Verified',
      privacySettings: { showBioPublic: true },
    });

    expect(student.profileId).toBe('sp-9');
    expect(student.verificationStatus).toBe('Awaiting School Validation');
    expect(student.privacySettings.showBioPublic).toBe(true);
    expect(student.privacySettings.showMajorPublic).toBe(false);
  });

  it('adaptProject menjepit ReadinessLevel ke rentang 1-9 dan kolom null', () => {
    const project = adaptProject({
      id: 'p2',
      title: 'Sistem Antrean',
      selfReadinessLevel: 42,
      verifiedReadinessLevel: null,
      status: 'Published',
      tags: ['antrean', 7],
      contributors: [{ studentId: 'u1', displayName: 'Raka' }],
    });

    expect(project.selfReadinessLevel).toBe(1);
    expect(project.verifiedReadinessLevel).toBeNull();
    expect(project.tags).toEqual(['antrean', '7']);
    expect(project.contributors[0].projectRole).toBe('Contributor');
    expect(project.contributors[0].confirmedByContributor).toBe(false);
    expect(project.ownershipType).toBe('individual');
  });

  it('adaptNeed menormalkan prioritas dan array kemampuan', () => {
    const need = adaptNeed({
      id: 'n1',
      title: 'Pencatatan stok',
      priority: 'Urgent',
      requiredCapabilities: ['aplikasi web'],
      minReadinessLevel: 4,
      status: 'Published',
    });

    expect(need.priority).toBe('Sedang');
    expect(need.requiredCapabilities).toEqual(['aplikasi web']);
    expect(need.minReadinessLevel).toBe(4);
    expect(need.status).toBe('Published');
  });

  it('adaptMatchResult membaca skor dan komponen dari server', () => {
    const result = adaptMatchResult({
      projectId: 'p1',
      needId: 'n1',
      totalScore: 78,
      components: [
        { key: 'problemFit', label: 'Kesesuaian Masalah', weight: 35, score: 80, weightedPoints: 28, detail: 'x' },
      ],
      reasons: ['Kategori sama'],
      gaps: [],
    });

    expect(result.projectId).toBe('p1');
    expect(result.totalScore).toBe(78);
    expect(result.components[0].key).toBe('problemFit');
    expect(result.components[0].weightedPoints).toBe(28);
    expect(result.reasons).toEqual(['Kategori sama']);
  });

  it('adaptMatchResult memakai id proyek dari objek relasi bila field datar tidak ada', () => {
    const result = adaptMatchResult({ project: { id: 'p9' }, need: { id: 'n9' }, totalScore: '61' });

    expect(result.projectId).toBe('p9');
    expect(result.needId).toBe('n9');
    expect(result.totalScore).toBe(61);
    expect(result.components).toEqual([]);
  });
});
