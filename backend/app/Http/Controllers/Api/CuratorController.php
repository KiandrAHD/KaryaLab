<?php

namespace App\Http\Controllers\Api;

use App\Enums\ReadinessStatus;
use App\Http\Resources\ProjectResource;
use App\Models\Project;
use App\Models\ReadinessRubric;
use App\Models\SystemSetting;
use App\Services\AuditService;
use App\Services\NotificationService;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Illuminate\Validation\Rule;

/**
 * Curator API: antrean readiness, tinjau bukti, evaluasi RL1-RL9,
 * penetapan Verified Readiness Level, permintaan revisi, dan riwayat.
 */
class CuratorController extends ApiController
{
    public function __construct(
        private readonly AuditService $audit,
        private readonly NotificationService $notifications,
    ) {}

    /** GET /api/curator/queue */
    public function queue(Request $request): JsonResponse
    {
        $query = Project::query()
            ->with(['category', 'tags', 'contributors', 'readinessReviews.evidence', 'team'])
            ->whereIn('readiness_status', [
                ReadinessStatus::PendingCuratorReview->value,
                ReadinessStatus::RevisionRequired->value,
            ])
            ->orderByRaw("CASE WHEN readiness_status = ? THEN 0 ELSE 1 END", [ReadinessStatus::PendingCuratorReview->value])
            ->latest('updated_at');

        if ($categoryId = $request->query('categoryId')) {
            $query->where('category_id', $categoryId);
        }

        return $this->paginated(ProjectResource::collection($query->paginate($this->perPage($request, 20))));
    }

    /** GET /api/curator/projects/{project} */
    public function show(Project $project): JsonResponse
    {
        $project->load(['category', 'tags', 'contributors', 'readinessReviews.evidence', 'team', 'media']);

        return $this->success(new ProjectResource($project));
    }

    /** GET /api/curator/rubric */
    public function rubric(): JsonResponse
    {
        $rubric = ReadinessRubric::query()->where('is_active', true)->orderByDesc('version')->first();

        return $this->success([
            'version' => $rubric?->version ?? 'KL-RL-0.9',
            'levels' => $rubric?->levels,
            'notes' => $rubric?->notes,
        ]);
    }

    /**
     * POST /api/curator/projects/{project}/review
     * Decision: Verified (dengan verifiedLevel) atau Revision Required.
     * Self-Assessed RL tidak pernah otomatis menjadi Verified RL.
     */
    public function review(Request $request, Project $project): JsonResponse
    {
        $data = $request->validate([
            'decision' => ['required', Rule::in([ReadinessStatus::Verified->value, ReadinessStatus::RevisionRequired->value])],
            'verifiedLevel' => ['required_if:decision,'.ReadinessStatus::Verified->value, 'nullable', 'integer', 'min:1', 'max:9'],
            'feedback' => ['required', 'string', 'min:10', 'max:5000'],
            'rubricVersion' => ['sometimes', 'string', 'max:32'],
            'evidenceIds' => ['sometimes', 'array'],
            'evidenceIds.*' => ['string'],
        ]);

        if (! in_array($project->readiness_status, [
            ReadinessStatus::PendingCuratorReview->value,
            ReadinessStatus::RevisionRequired->value,
        ], true)) {
            return $this->error('Karya ini tidak berada dalam antrean review readiness.', 422);
        }

        $rubricVersion = $data['rubricVersion']
            ?? ReadinessRubric::query()->where('is_active', true)->value('version')
            ?? 'KL-RL-0.9';

        DB::transaction(function () use ($project, $data, $request, $rubricVersion) {
            $isVerified = $data['decision'] === ReadinessStatus::Verified->value;

            $project->update([
                'verified_readiness_level' => $isVerified ? (int) $data['verifiedLevel'] : $project->verified_readiness_level,
                'readiness_status' => $data['decision'],
                'readiness_feedback' => $data['feedback'],
            ]);

            $project->readinessReviews()->create([
                'kind' => $isVerified ? 'curator_verified' : 'revision_requested',
                'level' => (int) ($data['verifiedLevel'] ?? $project->self_readiness_level),
                'rubric_version' => $rubricVersion,
                'actor_user_id' => $request->user()->id,
                'actor_name' => $request->user()->name,
                'actor_role' => 'curator',
                'feedback' => $data['feedback'],
            ]);

            $this->audit->record(
                $request->user(),
                'readiness',
                $project->id,
                $project->title,
                $isVerified
                    ? "Menetapkan Verified RL{$data['verifiedLevel']} (Self RL{$project->self_readiness_level})"
                    : 'Meminta revisi bukti Readiness Level',
                $isVerified ? 'Approved' : 'Revision',
                $data['feedback'],
                ['rubricVersion' => $rubricVersion],
            );

            $this->notifications->toUser(
                $project->owner,
                "Evaluasi Readiness: {$project->title}",
                $isVerified
                    ? "Kurator menetapkan Verified RL{$data['verifiedLevel']}. Catatan: {$data['feedback']}"
                    : "Kurator meminta bukti tambahan: {$data['feedback']}",
            );
        });

        return $this->success(
            new ProjectResource($project->fresh(['category', 'tags', 'contributors', 'readinessReviews.evidence', 'team'])),
            $data['decision'] === ReadinessStatus::Verified->value
                ? "Verified RL{$data['verifiedLevel']} dicatat terpisah dari Self-Assessed RL{$project->self_readiness_level}."
                : 'Permintaan revisi bukti dikirim ke siswa.',
        );
    }

    /** GET /api/curator/history */
    public function history(Request $request): JsonResponse
    {
        $query = Project::query()
            ->whereNotNull('readiness_status')
            ->whereHas('readinessReviews', fn ($q) => $q->whereIn('kind', ['curator_verified', 'revision_requested']))
            ->with(['category', 'readinessReviews.evidence', 'tags', 'contributors', 'team'])
            ->latest('updated_at');

        return $this->paginated(ProjectResource::collection($query->paginate($this->perPage($request, 20))));
    }
}