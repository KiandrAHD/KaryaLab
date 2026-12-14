<?php

namespace App\Http\Controllers\Api;

use App\Enums\ProjectStatus;
use App\Http\Resources\NeedResource;
use App\Http\Resources\ProjectResource;
use App\Models\PartnerNeed;
use App\Models\Project;
use App\Models\SystemSetting;
use App\Services\MatchmakerService;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Validation\Rule;

/**
 * Matchmaker API: port algoritma berbobot dari src/domain/matchmaker.ts.
 * Bobot default: Problem 35, Feature 25, Technology 15, Readiness 15, TargetUser 10.
 * Menghasilkan skor explainable (components, reasons, gaps) dan dapat dikonfigurasi admin.
 */
class MatchmakerController extends ApiController
{
    public function __construct(private readonly MatchmakerService $matchmaker) {}

    /** GET /api/matchmaker/config */
    public function config(): JsonResponse
    {
        return $this->success([
            'weights' => SystemSetting::getValue('match_weights', MatchmakerService::DEFAULT_WEIGHTS),
            'defaults' => MatchmakerService::DEFAULT_WEIGHTS,
            'disclaimer' => MatchmakerService::DISCLAIMER,
        ]);
    }

    /**
     * GET /api/matchmaker/rank?needId=...&weights[problemFit]=...
     * Merangking karya Published terhadap sebuah kebutuhan mitra.
     */
    public function rank(Request $request): JsonResponse
    {
        $data = $request->validate([
            'needId' => ['required', 'string', 'exists:partner_needs,id'],
            'limit' => ['sometimes', 'integer', 'min:1', 'max:50'],
        ]);

        $need = PartnerNeed::query()
            ->where('status', \App\Enums\NeedStatus::Published->value)
            ->with(['organization', 'category', 'capabilities', 'technologies'])
            ->findOrFail($data['needId']);

        $weights = $this->resolveWeights($request);
        $needPayload = $this->needToPayload($need);

        $projects = Project::query()
            ->where('status', ProjectStatus::Published->value)
            ->with(['category', 'tags', 'contributors'])
            ->limit(200)
            ->get()
            ->map(fn (Project $project) => $this->projectToPayload($project))
            ->all();

        $ranking = $this->matchmaker->rankProjects($needPayload, $projects, $weights);

        $limit = (int) ($data['limit'] ?? 20);
        $ranking = array_slice($ranking, 0, $limit);

        $byId = Project::query()
            ->whereIn('id', array_column($ranking, 'projectId'))
            ->with(['category', 'tags', 'contributors'])
            ->get()
            ->keyBy('id');

        return $this->success([
            'need' => new NeedResource($need),
            'weights' => $weights,
            'disclaimer' => MatchmakerService::DISCLAIMER,
            'results' => collect($ranking)->map(fn (array $result) => array_merge($result, [
                'project' => new ProjectResource($byId[$result['projectId']]),
            ]))->values(),
        ]);
    }

    /** @return array<string, int> */
    private function resolveWeights(Request $request): array
    {
        $stored = SystemSetting::getValue('match_weights', MatchmakerService::DEFAULT_WEIGHTS);

        $overrides = $request->validate([
            'weights' => ['sometimes', 'array'],
            'weights.problemFit' => ['sometimes', 'integer', 'min:0', 'max:100'],
            'weights.featureFit' => ['sometimes', 'integer', 'min:0', 'max:100'],
            'weights.technologyFit' => ['sometimes', 'integer', 'min:0', 'max:100'],
            'weights.readinessFit' => ['sometimes', 'integer', 'min:0', 'max:100'],
            'weights.targetUserFit' => ['sometimes', 'integer', 'min:0', 'max:100'],
        ])['weights'] ?? [];

        $weights = array_merge(MatchmakerService::DEFAULT_WEIGHTS, $stored ?? [], $overrides);

        return array_map('intval', $weights);
    }

    /** @return array<string, mixed> */
    public function needToPayload(PartnerNeed $need): array
    {
        return [
            'id' => $need->id,
            'title' => $need->title,
            'problemStatement' => (string) $need->problem_statement,
            'businessImpact' => (string) $need->business_impact,
            'expectedOutcome' => (string) $need->expected_outcome,
            'requiredCapabilities' => $need->capabilities->pluck('capability')->all(),
            'categoryId' => $need->category_id,
            'targetUsers' => (string) $need->target_users,
            'preferredTechnologies' => $need->technologies->pluck('technology')->all(),
            'minReadinessLevel' => (int) $need->min_readiness_level,
        ];
    }

    /** @return array<string, mixed> */
    public function projectToPayload(Project $project): array
    {
        return [
            'id' => $project->id,
            'title' => $project->title,
            'tagline' => $project->tagline,
            'problemStatement' => (string) $project->problem_statement,
            'solutionSummary' => (string) $project->solution_summary,
            'targetUsers' => (string) $project->target_users,
            'uniqueValue' => (string) $project->unique_value,
            'technologies' => $project->technologies ?? [],
            'documentationSummary' => (string) $project->documentation_summary,
            'tags' => $project->tags->pluck('name')->all(),
            'categoryId' => $project->category_id,
            'selfReadinessLevel' => (int) $project->self_readiness_level,
            'verifiedReadinessLevel' => $project->verified_readiness_level !== null ? (int) $project->verified_readiness_level : null,
        ];
    }
}