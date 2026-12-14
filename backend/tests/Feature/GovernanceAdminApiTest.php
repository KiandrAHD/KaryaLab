<?php

namespace Tests\Feature;

use App\Enums\AuditOutcome;
use App\Enums\NeedStatus;
use App\Enums\PartnerVerificationStatus;
use App\Enums\ProjectStatus;
use App\Models\AbuseReport;
use App\Models\AuditLog;
use App\Models\Project;
use App\Models\SystemSetting;
use App\Services\MatchmakerService;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Tests\Concerns\BuildsDomainFixtures;
use Tests\TestCase;

class GovernanceAdminApiTest extends TestCase
{
    use BuildsDomainFixtures;
    use RefreshDatabase;

    public function test_admin_can_verify_partner_and_entity_becomes_usable(): void
    {
        $partner = $this->partner();
        $organization = $partner->partnerOrganization();
        $admin = $this->admin();

        $this->actingAs($partner)
            ->postJson('/api/partner/needs', [
                'title' => 'Kebutuhan Sebelum Verifikasi',
                'problemStatement' => 'Pencatatan stok masih manual dan rawan salah.',
                'currentCondition' => 'Buku tulis.',
                'businessImpact' => 'Produksi tertunda.',
                'expectedOutcome' => 'Rekap stok cepat.',
                'requiredCapabilities' => ['pencatatan stok'],
                'categoryId' => 'software',
                'targetUsers' => 'Pengelola UMKM',
                'priority' => 'Tinggi',
                'estimatedTimeline' => '2 bulan',
                'minReadinessLevel' => 4,
                'collaborationReadiness' => 'Siap uji coba.',
            ])
            ->assertForbidden();

        $this->actingAs($admin)
            ->postJson("/api/admin/partners/{$organization->id}/verify", [
                'decision' => PartnerVerificationStatus::Verified->value,
                'reason' => 'Dokumen usaha dan perwakilan sudah diperiksa secara manual.',
            ])
            ->assertOk()
            ->assertJsonPath('data.verificationStatus', PartnerVerificationStatus::Verified->value);

        $this->assertDatabaseHas('partner_organizations', [
            'id' => $organization->id,
            'verification_status' => PartnerVerificationStatus::Verified->value,
        ]);
        $this->assertTrue(AuditLog::query()->where('object_id', $organization->id)->exists());
    }

    public function test_admin_moderates_project_and_public_catalog_reflects_decision(): void
    {
        $owner = $this->approvedStudent();
        $project = $this->publishedProject($owner, [
            'status' => ProjectStatus::PendingReview->value,
            'published_at' => null,
        ]);
        $admin = $this->admin();

        $this->getJson('/api/catalog/projects')
            ->assertOk()
            ->assertJsonMissing(['id' => $project->id]);

        $this->actingAs($admin)
            ->postJson("/api/admin/projects/{$project->id}/moderate", [
                'decision' => ProjectStatus::Published->value,
                'reason' => 'Konten sesuai pedoman dan karya sudah melalui review kurator.',
            ])
            ->assertOk()
            ->assertJsonPath('data.status', ProjectStatus::Published->value);

        $this->assertDatabaseHas('moderation_reviews', [
            'reviewable_id' => $project->id,
            'decision' => ProjectStatus::Published->value,
        ]);

        $this->getJson('/api/catalog/projects')
            ->assertOk()
            ->assertJsonFragment(['id' => $project->id]);
    }

    public function test_admin_moderates_partner_need(): void
    {
        $partner = $this->verifiedPartner();
        $need = $this->publishedNeed($partner, ['status' => NeedStatus::PendingReview->value, 'published_at' => null]);
        $admin = $this->admin();

        $this->actingAs($admin)
            ->postJson("/api/admin/needs/{$need->id}/moderate", [
                'decision' => NeedStatus::Published->value,
                'reason' => 'Kebutuhan jelas, aman, dan tidak memuat data pribadi sensitif.',
            ])
            ->assertOk()
            ->assertJsonPath('data.status', NeedStatus::Published->value);

        $this->getJson('/api/catalog/needs')
            ->assertOk()
            ->assertJsonFragment(['id' => $need->id]);
    }

    public function test_abuse_report_is_private_to_reporter_until_admin_resolves_it(): void
    {
        $reporter = $this->approvedStudent();
        $other = $this->approvedStudent();
        $admin = $this->admin();

        $report = $this->actingAs($reporter)
            ->postJson('/api/abuse-reports', [
                'targetType' => 'project',
                'targetId' => 'prj-1',
                'targetLabel' => 'Karya Uji',
                'category' => 'Permintaan Kontak Pribadi',
                'details' => 'Pihak luar meminta kontak pribadi siswa di luar platform.',
            ])
            ->assertCreated()
            ->json('data');

        $this->actingAs($other)
            ->getJson('/api/abuse-reports')
            ->assertOk()
            ->assertJsonMissing(['id' => $report['id']]);

        $this->actingAs($admin)
            ->postJson("/api/admin/abuse-reports/{$report['id']}/review", [
                'status' => 'Resolved',
                'resolutionNote' => 'Pelaku diberi peringatan dan kontak pribadi dihapus dari deskripsi.',
            ])
            ->assertOk()
            ->assertJsonPath('data.status', 'Resolved');

        $this->assertDatabaseHas('abuse_reports', ['id' => $report['id'], 'status' => 'Resolved']);
    }

    public function test_audit_log_is_read_only_for_admin_and_hidden_from_other_roles(): void
    {
        $student = $this->approvedStudent();
        $admin = $this->admin();

        // Audit tercatat otomatis oleh aksi domain, bukan dibuat dari klien.
        $this->actingAs($student)->putJson('/api/student/profile', ['bio' => 'Bio audit.'])->assertOk();

        $this->actingAs($student)->getJson('/api/admin/audit-logs')->assertForbidden();

        $logs = $this->actingAs($admin)->getJson('/api/admin/audit-logs')->assertOk()->json('data');
        $this->assertNotEmpty($logs);
        $this->assertNotEmpty($logs[0]['actorRole']);
        $this->assertNotEmpty($logs[0]['action']);

        // Tidak ada endpoint mutasi audit log: request PUT/DELETE tidak pernah cocok rute.
        $this->actingAs($admin)->putJson("/api/admin/audit-logs/{$logs[0]['id']}", [])->assertNotFound();
        $this->actingAs($admin)->deleteJson("/api/admin/audit-logs/{$logs[0]['id']}")->assertNotFound();
    }

    public function test_admin_can_adjust_matchmaker_weights_and_zero_total_is_rejected(): void
    {
        $admin = $this->admin();

        $this->actingAs($admin)
            ->putJson('/api/admin/matchmaker-config', [
                'problemFit' => 40,
                'featureFit' => 20,
                'technologyFit' => 15,
                'readinessFit' => 15,
                'targetUserFit' => 10,
            ])
            ->assertOk()
            ->assertJsonPath('data.weights.problemFit', 40);

        $this->assertSame(40, SystemSetting::getValue('match_weights')['problemFit']);

        $this->actingAs($admin)
            ->putJson('/api/admin/matchmaker-config', [
                'problemFit' => 0,
                'featureFit' => 0,
                'technologyFit' => 0,
                'readinessFit' => 0,
                'targetUserFit' => 0,
            ])
            ->assertUnprocessable();

        $this->assertSame(MatchmakerService::DEFAULT_WEIGHTS, array_intersect_key(
            MatchmakerService::DEFAULT_WEIGHTS,
            SystemSetting::getValue('match_weights'),
        ));
    }

    public function test_non_admin_cannot_reach_admin_endpoints(): void
    {
        $partner = $this->verifiedPartner();
        $curator = $this->curator();

        foreach ([$partner, $curator] as $user) {
            $this->actingAs($user)->getJson('/api/admin/dashboard')->assertForbidden();
        }
    }

    public function test_unauthenticated_requests_are_rejected(): void
    {
        $this->getJson('/api/admin/audit-logs')->assertUnauthorized();
        $this->getJson('/api/workspace')->assertUnauthorized();
        $this->getJson('/api/student/profile')->assertUnauthorized();
    }
}
