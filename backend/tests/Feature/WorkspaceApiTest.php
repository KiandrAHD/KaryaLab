<?php

namespace Tests\Feature;

use App\Enums\ProjectStatus;
use App\Models\Project;
use App\Models\TeamInvitation;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Tests\Concerns\BuildsDomainFixtures;
use Tests\TestCase;

class WorkspaceApiTest extends TestCase
{
    use BuildsDomainFixtures;
    use RefreshDatabase;

    public function test_student_can_read_and_update_only_own_profile(): void
    {
        $student = $this->approvedStudent();

        $this->actingAs($student)
            ->getJson('/api/student/profile')
            ->assertOk()
            ->assertJsonPath('data.id', $student->id)
            // Pemilik akun boleh melihat email sendiri; privasi diuji di katalog publik.
            ->assertJsonPath('data.privateEmail', $student->email);

        $this->actingAs($student)
            ->putJson('/api/student/profile', [
                'bio' => 'Bio baru pengujian.',
                'privacy' => ['showBioPublic' => false],
            ])
            ->assertOk()
            ->assertJsonPath('data.bio', 'Bio baru pengujian.')
            ->assertJsonPath('data.privacySettings.showBioPublic', false);
    }

    public function test_student_team_invitation_requires_invited_user_to_accept(): void
    {
        $leader = $this->approvedStudent();
        $invitee = $this->approvedStudent();

        $team = $this->actingAs($leader)
            ->postJson('/api/student/teams', [
                'name' => 'Tim Pengujian',
                'teamType' => 'permanent',
            ])
            ->assertCreated()
            ->json('data');

        $this->actingAs($leader)
            ->postJson("/api/student/teams/{$team['id']}/invitations", ['invitedUserId' => $invitee->id])
            ->assertCreated();

        $invitation = TeamInvitation::where('invited_user_id', $invitee->id)->firstOrFail();

        $this->actingAs($leader)
            ->postJson("/api/student/invitations/{$invitation->id}/respond", ['accept' => true])
            ->assertForbidden();

        $this->actingAs($invitee)
            ->postJson("/api/student/invitations/{$invitation->id}/respond", ['accept' => true])
            ->assertOk();

        $this->assertDatabaseHas('team_members', ['team_id' => $team['id'], 'user_id' => $invitee->id, 'active' => 1]);
    }

    public function test_partner_cannot_publish_need_before_verification(): void
    {
        $partner = $this->partner();

        $this->actingAs($partner)
            ->postJson('/api/partner/needs', $this->needPayload())
            ->assertForbidden();
    }

    public function test_verified_partner_can_create_need_owned_by_its_organization(): void
    {
        $partner = $this->verifiedPartner();

        $this->actingAs($partner)
            ->postJson('/api/partner/needs', $this->needPayload())
            ->assertCreated()
            ->assertJsonPath('data.partnerId', $partner->partnerOrganization()->id)
            ->assertJsonPath('data.status', 'Pending Review');
    }

    public function test_verifier_cannot_approve_unverified_email_student(): void
    {
        $student = $this->student();
        $student->update(['email_verified_at' => null]);
        $verifier = $this->verifier();

        $this->actingAs($verifier)
            ->postJson("/api/verifier/students/{$student->studentProfile->id}/decision", [
                'decision' => 'Awaiting Final Approval',
                'reason' => 'Identitas sudah cocok dengan data sekolah.',
            ])
            ->assertUnprocessable();
    }

    public function test_admin_final_approval_cannot_skip_school_verification(): void
    {
        $student = $this->student([], 'Awaiting School Validation');
        $admin = $this->admin();

        $this->actingAs($admin)
            ->postJson("/api/admin/students/{$student->studentProfile->id}/final-approval", [
                'decision' => 'Approved',
                'reason' => 'Memastikan alur tidak dapat melompati sekolah.',
            ])
            ->assertUnprocessable();
    }

    public function test_public_catalog_hides_non_published_project(): void
    {
        $owner = $this->approvedStudent();
        $public = $this->publishedProject($owner);
        $private = $this->publishedProject($owner, ['status' => ProjectStatus::Draft->value, 'published_at' => null]);

        $this->getJson('/api/catalog/projects')
            ->assertOk()
            ->assertJsonFragment(['id' => $public->id])
            ->assertJsonMissing(['id' => $private->id]);

        $this->getJson("/api/catalog/projects/{$private->slug}")->assertNotFound();
    }

    /** @return array<string, mixed> */
    private function needPayload(): array
    {
        return [
            'title' => 'Kebutuhan Stok Pengujian',
            'problemStatement' => 'Pencatatan stok bahan baku masih manual dan lambat.',
            'currentCondition' => 'Buku tulis tersebar.',
            'businessImpact' => 'Produksi terlambat.',
            'expectedOutcome' => 'Rekap stok cepat.',
            'requiredCapabilities' => ['pencatatan stok'],
            'categoryId' => 'software',
            'targetUsers' => 'Pengelola UMKM',
            'priority' => 'Tinggi',
            'estimatedTimeline' => '2 bulan',
            'preferredTechnologies' => ['Laravel'],
            'minReadinessLevel' => 4,
            'collaborationReadiness' => 'Siap uji coba dengan pendampingan.',
        ];
    }
}