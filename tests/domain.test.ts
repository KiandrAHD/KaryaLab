import test from 'node:test';
import assert from 'node:assert/strict';
import { createInitialSeedState } from '../src/domain/seedData.ts';
import {
  canAdminFinalApproveStudent,
  canAuthorizeCollaboration,
  canPartnerSubmitNeedOrCollaboration,
  canStudentSubmitProject,
  getPublicSafeProject,
} from '../src/domain/guards.ts';
import { DEFAULT_MATCH_WEIGHTS, evaluateMatch, rankProjectsForNeed } from '../src/domain/matchmaker.ts';

test('Email verification alone does not allow student to submit project', () => {
  const seed = createInitialSeedState();
  const awaitingSchool = seed.students.find((s) => s.id === 'stu-3');
  assert.ok(awaitingSchool);
  assert.equal(awaitingSchool.emailStatus, 'Verified');
  assert.equal(canStudentSubmitProject(awaitingSchool).allowed, false);
});

test('Admin cannot bypass School Verifier for student final approval', () => {
  const seed = createInitialSeedState();
  const awaitingSchool = seed.students.find((s) => s.id === 'stu-3');
  const awaitingAdmin = seed.students.find((s) => s.id === 'stu-4');
  assert.ok(awaitingSchool && awaitingAdmin);
  assert.equal(canAdminFinalApproveStudent(awaitingSchool).allowed, false);
  assert.equal(canAdminFinalApproveStudent(awaitingAdmin).allowed, true);
});

test('Unverified partner is blocked from submitting needs or collaborations', () => {
  const seed = createInitialSeedState();
  const pendingPartner = seed.partners.find((p) => p.id === 'ptr-4');
  const verifiedPartner = seed.partners.find((p) => p.id === 'ptr-1');
  assert.ok(pendingPartner && verifiedPartner);
  assert.equal(canPartnerSubmitNeedOrCollaboration(pendingPartner).allowed, false);
  assert.equal(canPartnerSubmitNeedOrCollaboration(verifiedPartner).allowed, true);
});

test('Accepted collaboration cannot become Authorized without active consent record', () => {
  const seed = createInitialSeedState();
  const pendingCollab = seed.collaborations.find((c) => c.id === 'collab-1');
  const activeCollab = seed.collaborations.find((c) => c.id === 'collab-2');
  assert.ok(pendingCollab && activeCollab);
  assert.equal(canAuthorizeCollaboration({ ...pendingCollab, status: 'Accepted' }).allowed, false);
  assert.equal(canAuthorizeCollaboration(activeCollab).allowed, true);
});

test('Public showcase hides unpublished projects and unconfirmed contributors', () => {
  const seed = createInitialSeedState();
  const pendingProject = seed.projects.find((p) => p.id === 'prj-7');
  const publishedProject = seed.projects.find((p) => p.id === 'prj-1');
  assert.ok(pendingProject && publishedProject);
  assert.equal(getPublicSafeProject(pendingProject), null);
  const withUnconfirmed = {
    ...publishedProject,
    contributors: [
      ...publishedProject.contributors,
      {
        studentId: 'stu-3',
        displayName: 'Belum Konfirmasi',
        major: 'X PPLG',
        projectRole: 'Contributor' as const,
        contributionSummary: 'Uji',
        confirmedByContributor: false,
        active: true,
      },
    ],
  };
  const safe = getPublicSafeProject(withUnconfirmed);
  assert.ok(safe);
  assert.equal(safe.contributors.length, publishedProject.contributors.length);
});

test('Rule-based matchmaker ranks matching project highest with explainable components', () => {
  const seed = createInitialSeedState();
  const stokNeed = seed.partnerNeeds.find((n) => n.id === 'need-1');
  assert.ok(stokNeed);
  const ranked = rankProjectsForNeed(stokNeed, seed.projects, DEFAULT_MATCH_WEIGHTS);
  assert.ok(ranked.length >= 5);
  assert.equal(ranked[0].projectId, 'prj-1');
  assert.equal(ranked[0].components.length, 5);
  assert.ok(ranked[0].reasons.length > 0);
  const single = evaluateMatch(stokNeed, seed.projects[0], DEFAULT_MATCH_WEIGHTS);
  assert.ok(single.totalScore > 60);
});
