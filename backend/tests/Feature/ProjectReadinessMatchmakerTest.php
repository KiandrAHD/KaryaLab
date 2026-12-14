<?php

namespace Tests\Feature;

use App\Enums\ReadinessStatus;
use App\Models\Project;
use App\Models\ReadinessRubric;
use App\Models\SystemSetting;
use App\Services\MatchmakerService;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Tests\Concerns\BuildsDomainFixtures;
use Tests\TestCase;

class ProjectReadinessMatchmakerTest extends TestCase
{
    use BuildsDomainFixtures;
    use RefreshDatabase;

    public function test_project_creation_keeps_self_assessment_separate_from_verified_level(): void
    {
        $student = $this->approvedStudent();

        $response = $this->actingAs($student)
            ->postJson('/api/projects', $this->projectPayload())
            ->assertCreated()
            ->assertJsonPath('data.selfReadinessLevel', 6)
            ->assertJsonPath('data.verifiedReadinessLevel', null)
            ->assertJsonPath('data.readinessStatus', 'Not Submitted');

        $id = $response->json('data.id');
        $this->assertDatabaseHas('readiness_reviews', ['project_id' => $id, 'kind' => 'self_assessment', 'level' => 6]);
    }

    public function test_curator_review_sets_verified_level_only_after_review(): void
    {
        $owner = $this->approvedStudent();
        $project = $this->publishedProject($owner, [
            'status' => 'Pending Review',
            'readiness_status' => ReadinessStatus::PendingCuratorReview->value,
            'verified_readiness_level' => null,
        ]);
        $curator = $this->curator();

        $this->actingAs($curator)
            ->postJson("/api/curator/projects/{$project->id}/review", [
                'decision' => 'Verified',
                'verifiedLevel' => 4,
                'feedback' => 'Bukti demo, dokumentasi, dan skenario uji memenuhi level kesiapan empat.',
            ])
            ->assertOk()
            ->assertJsonPath('data.verifiedReadinessLevel', 4)
            ->assertJsonPath('data.readinessStatus', 'Verified');

        $this->assertDatabaseHas('readiness_reviews', ['project_id' => $project->id, 'kind' => 'curator_verified', 'level' => 4]);
    }

    public function test_public_catalog_filters_and_does_not_leak_private_student_data(): void
    {
        $owner = $this->approvedStudent(['school_reference_code' => 'PRIVATE-SCHOOL-CODE']);
        $project = $this->publishedProject($owner, ['major' => 'XI PPLG', 'verified_readiness_level' => 5]);

        $this->getJson('/api/catalog/projects?categoryId=software&major=PPLG&minReadinessLevel=5')
            ->assertOk()
            ->assertJsonFragment(['id' => $project->id])
            ->assertJsonMissing(['schoolReferenceCode' => 'PRIVATE-SCHOOL-CODE'])
            ->assertJsonMissing(['privateEmail' => $owner->email]);
    }

    public function test_matchmaker_endpoint_uses_explainable_weighted_service_and_configured_weights(): void
    {
        $owner = $this->approvedStudent();
        $project = $this->publishedProject($owner, [
            'technologies' => ['Laravel', 'MySQL'],
            'verified_readiness_level' => 5,
        ]);
        $partner = $this->verifiedPartner();
        $need = $this->publishedNeed($partner, [
            'problem_statement' => 'Kebutuhan pencatatan stok bahan baku UMKM.',
            'business_impact' => 'Stok habis menghambat produksi UMKM.',
            'expected_outcome' => 'Pencatatan stok lebih cepat.',
            'min_readiness_level' => 4,
        ]);

        SystemSetting::setValue('match_weights', [
            'problemFit' => 35,
            'featureFit' => 25,
            'technologyFit' => 15,
            'readinessFit' => 15,
            'targetUserFit' => 10,
        ]);

        $response = $this->actingAs($partner)
            ->getJson("/api/matchmaker/rank?needId={$need->id}")
            ->assertOk()
            ->assertJsonPath('data.results.0.projectId', $project->id)
            ->assertJsonPath('data.results.0.components.0.key', 'problemFit')
            ->assertJsonStructure(['data' => ['results' => [['components', 'reasons', 'gaps']]]]);

        $service = app(MatchmakerService::class);
        $expected = $service->evaluate(
            app(\App\Http\Controllers\Api\MatchmakerController::class)->needToPayload($need),
            app(\App\Http\Controllers\Api\MatchmakerController::class)->projectToPayload($project->fresh(['category', 'tags', 'contributors'])),
        );

        $this->assertSame($expected['totalScore'], $response->json('data.results.0.totalScore'));
    }

    /** @return array<string, mixed> */
    private function projectPayload(): array
    {
        return [
            'title' => 'Karya Stok Baru',
            'tagline' => 'Pencatatan stok UMKM.',
            'ownershipType' => 'individual',
            'categoryId' => 'software',
            'tags' => ['stok', 'umkm'],
            'problemStatement' => 'Pencatatan stok bahan masih manual dan sulit direkap.',
            'solutionSummary' => 'Aplikasi pencatatan stok untuk pengelola UMKM.',
            'targetUsers' => 'Pengelola UMKM lokal',
            'uniqueValue' => 'Input cepat pada ponsel.',
            'technologies' => ['Laravel', 'MySQL'],
            'documentationSummary' => 'Dokumentasi cara pemakaian dan hasil uji.',
            'thirdPartyAssets' => 'Tidak ada aset pihak ketiga.',
            'selfReadinessLevel' => 6,
            'selfEvidenceSummary' => 'Demo fungsional dengan skenario pengujian stok bahan baku.',
            'submitForModeration' => false,
        ];
    }
}