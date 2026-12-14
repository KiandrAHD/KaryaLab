<?php

namespace Tests\Feature;

use App\Enums\CollaborationStatus;
use App\Models\CollaborationRequest;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Tests\Concerns\BuildsDomainFixtures;
use Tests\TestCase;

class CollaborationConsentTest extends TestCase
{
    use BuildsDomainFixtures;
    use RefreshDatabase;

    public function test_partner_cannot_create_collaboration_when_organization_is_unverified(): void
    {
        $owner = $this->approvedStudent();
        $project = $this->publishedProject($owner);
        $partner = $this->partner();

        $this->actingAs($partner)
            ->postJson('/api/collaborations', $this->collaborationPayload($project->id))
            ->assertForbidden();
    }

    public function test_accepted_collaboration_is_pending_consent_not_authorized(): void
    {
        $owner = $this->approvedStudent();
        $project = $this->publishedProject($owner);
        $partner = $this->verifiedPartner();

        $created = $this->actingAs($partner)
            ->postJson('/api/collaborations', $this->collaborationPayload($project->id))
            ->assertCreated()
            ->json('data');

        $this->actingAs($owner)
            ->postJson("/api/collaborations/{$created['id']}/respond", [
                'decision' => 'Accepted',
                'note' => 'Diskusi awal diterima untuk meninjau kebutuhan.',
            ])
            ->assertOk()
            ->assertJsonPath('data.status', CollaborationStatus::PendingConsent->value);

        $this->assertDatabaseHas('collaboration_requests', [
            'id' => $created['id'],
            'status' => CollaborationStatus::PendingConsent->value,
        ]);
    }

    public function test_authorization_requires_active_consent_and_revocation_holds_collaboration(): void
    {
        $owner = $this->approvedStudent();
        $project = $this->publishedProject($owner);
        $partner = $this->verifiedPartner();

        $created = $this->actingAs($partner)
            ->postJson('/api/collaborations', $this->collaborationPayload($project->id))
            ->assertCreated()
            ->json('data');

        $this->actingAs($owner)
            ->postJson("/api/collaborations/{$created['id']}/respond", [
                'decision' => 'Accepted',
                'note' => 'Diskusi awal diterima untuk meninjau kebutuhan.',
            ])->assertOk();

        $this->actingAs($partner)
            ->postJson("/api/collaborations/{$created['id']}/progress", [
                'status' => 'In Progress',
                'note' => 'Mencoba mulai tanpa consent.',
            ])
            ->assertUnprocessable();

        $consent = $this->actingAs($owner)
            ->postJson("/api/collaborations/{$created['id']}/consents", [
                'grantedPermissions' => ['demo_access', 'testing'],
                'scopeSummary' => 'Akses demo dan pengujian terbatas untuk validasi kebutuhan mitra.',
                'expiresAt' => now()->addMonth()->toIso8601String(),
            ])
            ->assertCreated()
            ->assertJsonPath('data.grantedPermissions.0', 'demo_access')
            ->json('data');

        $this->assertDatabaseHas('collaboration_requests', ['id' => $created['id'], 'status' => CollaborationStatus::Authorized->value]);

        $this->actingAs($partner)
            ->postJson("/api/collaborations/{$created['id']}/progress", [
                'status' => 'In Progress',
                'note' => 'Pengujian bersama dimulai sesuai scope consent.',
            ])
            ->assertOk()
            ->assertJsonPath('data.status', 'In Progress');

        $this->actingAs($owner)
            ->postJson("/api/collaborations/{$created['id']}/consents/{$consent['id']}/revoke", [
                'reason' => 'Ruang lingkup perlu diperbarui sebelum lanjut.',
            ])
            ->assertOk()
            ->assertJsonPath('data.status', CollaborationStatus::OnHold->value);

        $this->actingAs($partner)
            ->getJson("/api/collaborations/{$created['id']}/authorization")
            ->assertOk()
            ->assertJsonPath('data.authorized', false)
            ->assertJsonPath('data.activeConsentCount', 0);
    }

    public function test_collaboration_is_hidden_from_unrelated_student_idor(): void
    {
        $owner = $this->approvedStudent();
        $project = $this->publishedProject($owner);
        $partner = $this->verifiedPartner();
        $outsider = $this->approvedStudent();

        $created = $this->actingAs($partner)
            ->postJson('/api/collaborations', $this->collaborationPayload($project->id))
            ->assertCreated()
            ->json('data');

        $this->actingAs($outsider)
            ->getJson("/api/collaborations/{$created['id']}")
            ->assertNotFound();
    }

    /** @return array<string, mixed> */
    private function collaborationPayload(string $projectId): array
    {
        return [
            'projectId' => $projectId,
            'type' => 'Testing & Validation',
            'scopeDescription' => 'Pengujian terbatas fitur pencatatan stok bersama mitra pada data non-rahasia.',
            'duration' => '1 bulan',
            'commercialTransparency' => 'Tidak ada pembayaran atau hak komersial otomatis; seluruh biaya dibahas terpisah.',
            'requestedPermissions' => ['demo_access', 'testing'],
        ];
    }
}