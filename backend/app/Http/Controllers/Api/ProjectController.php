<?php

namespace App\Http\Controllers\Api;

use App\Enums\ProjectStatus;
use App\Enums\ReadinessStatus;
use App\Http\Resources\ProjectResource;
use App\Models\Project;
use App\Models\Tag;
use App\Services\AuditService;
use App\Services\NotificationService;
use App\Support\DomainGuard;
use App\Support\GuardResult;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Str;
use Illuminate\Validation\Rule;

/**
 * Project management API: CRUD karya, kontributor, teknologi, kategori,
 * demo/repository URL, status, dan pengajuan moderasi + self-assessed readiness.
 */
class ProjectController extends ApiController
{
    public function __construct(
        private readonly AuditService $audit,
        private readonly NotificationService $notifications,
    ) {}

    private function rules(bool $creating = true): array
    {
        $required = $creating ? 'required' : 'sometimes';

        return [
            'title' => [$required, 'string', 'min:3', 'max:200'],
            'tagline' => [$required, 'string', 'max:255'],
            'ownershipType' => [$required, Rule::in(['individual', 'team'])],
            'ownerTeamId' => ['nullable', 'string', 'exists:teams,id'],
            'categoryId' => [$required, Rule::exists('categories', 'id')],
            'tags' => ['sometimes', 'array'],
            'tags.*' => ['string', 'max:96'],
            'problemStatement' => [$required, 'string', 'max:10000'],
            'solutionSummary' => [$required, 'string', 'max:10000'],
            'targetUsers' => [$required, 'string', 'max:2000'],
            'uniqueValue' => [$required, 'string', 'max:5000'],
            'technologies' => ['sometimes', 'array'],
            'technologies.*' => ['string', 'max:120'],
            'demoUrl' => ['nullable', 'url', 'max:500'],
            'repositoryUrl' => ['nullable', 'url', 'max:500'],
            'documentationSummary' => [$required, 'string', 'max:10000'],
            'thirdPartyAssets' => ['sometimes', 'nullable', 'string', 'max:5000'],
            'selfReadinessLevel' => [$required, 'integer', 'min:1', 'max:9'],
            'selfEvidenceSummary' => [$required, 'string', 'min:10', 'max:5000'],
            'contributors' => ['sometimes', 'array'],
            'contributors.*.userId' => ['nullable', 'string', 'exists:users,id'],
            'contributors.*.displayName' => ['required_with:contributors', 'string', 'max:160'],
            'contributors.*.major' => ['nullable', 'string', 'max:96'],
            'contributors.*.projectRole' => ['required_with:contributors', Rule::in(['Project Owner', 'Project Leader', 'Contributor'])],
            'contributors.*.contributionSummary' => ['required_with:contributors', 'string', 'max:2000'],
            'contributors.*.confirmedByContributor' => ['sometimes', 'boolean'],
            'submitForModeration' => ['sometimes', 'boolean'],
        ];
    }

    /** GET /api/projects */
    public function index(Request $request): JsonResponse
    {
        $user = $request->user();

        $query = Project::query()->with(['category', 'tags', 'contributors', 'readinessReviews.evidence', 'team']);

        if ($user === null || ! $user->hasAnyRole(['admin', 'curator'])) {
            $query->where(function ($q) use ($user) {
                $q->where('status', ProjectStatus::Published->value);
                if ($user !== null) {
                    $q->orWhere('owner_user_id', $user->id);
                }
            });
        }

        if ($status = $request->query('status')) {
            $query->where('status', $status);
        }

        if ($categoryId = $request->query('categoryId')) {
            $query->where('category_id', $categoryId);
        }

        if ($readiness = $request->query('readinessStatus')) {
            $query->where('readiness_status', $readiness);
        }

        if ($search = trim((string) $request->query('q', ''))) {
            $query->where(function ($q) use ($search) {
                $q->where('title', 'like', "%{$search}%")
                    ->orWhere('tagline', 'like', "%{$search}%")
                    ->orWhere('problem_statement', 'like', "%{$search}%");
            });
        }

        return $this->paginated(ProjectResource::collection($query->latest('updated_at')->paginate($this->perPage($request))));
    }

    /** POST /api/projects */
    public function store(Request $request): JsonResponse
    {
        $user = $request->user();

        if (! $user->hasPermission('projects.create')) {
            return $this->error('Anda tidak memiliki permission untuk membuat karya.', 403);
        }

        $data = $request->validate($this->rules());

        $profile = $user->studentProfile;

        if ($data['submitForModeration'] ?? false) {
            $guard = DomainGuard::canStudentSubmitProject($profile->load('user', 'latestVerification'));

            if (! $guard->allowed) {
                $this->audit->record($user, 'project', 'blocked', $data['title'], 'Percobaan pengajuan karya oleh siswa belum terverifikasi', 'Blocked', $guard->reason);

                return $this->error($guard->reason, 403);
            }
        }

        if (($data['ownershipType'] ?? 'individual') === 'team' && ! empty($data['ownerTeamId'])) {
            $isMember = $user->teams()->where('teams.id', $data['ownerTeamId'])->wherePivot('active', true)->exists();
            if (! $isMember) {
                return $this->error('Anda bukan anggota aktif tim yang dipilih.', 403);
            }
        }

        $project = DB::transaction(function () use ($data, $user, $profile) {
            $submit = (bool) ($data['submitForModeration'] ?? false);
            $slug = $this->uniqueSlug($data['title']);

            $project = Project::create([
                'slug' => $slug,
                'title' => $data['title'],
                'tagline' => $data['tagline'],
                'ownership_type' => $data['ownershipType'] ?? 'individual',
                'owner_user_id' => $user->id,
                'owner_team_id' => ($data['ownershipType'] ?? 'individual') === 'team' ? ($data['ownerTeamId'] ?? null) : null,
                'project_leader_user_id' => $user->id,
                'owner_display_name' => $profile->display_name,
                'project_leader_name' => $profile->display_name,
                'major' => $profile->major,
                'year' => (int) now()->year,
                'category_id' => $data['categoryId'],
                'problem_statement' => $data['problemStatement'],
                'solution_summary' => $data['solutionSummary'],
                'target_users' => $data['targetUsers'],
                'unique_value' => $data['uniqueValue'],
                'technologies' => array_values($data['technologies'] ?? []),
                'demo_url' => $data['demoUrl'] ?? null,
                'repository_url' => $data['repositoryUrl'] ?? null,
                'documentation_summary' => $data['documentationSummary'],
                'ip_ownership_statement' => 'Hak karya tetap pada pencipta/pemegang hak yang sah.',
                'ip_third_party_assets' => $data['thirdPartyAssets'] ?? 'Tidak ada aset pihak ketiga berbayar.',
                'ip_default_rights_notice' => 'Publikasi di KaryaLab tidak mengalihkan hak cipta atau membuka lisensi komersial otomatis.',
                'self_readiness_level' => (int) $data['selfReadinessLevel'],
                'self_evidence_summary' => $data['selfEvidenceSummary'],
                'verified_readiness_level' => null,
                'readiness_status' => $submit ? ReadinessStatus::PendingCuratorReview->value : ReadinessStatus::NotSubmitted->value,
                'status' => $submit ? ProjectStatus::PendingReview->value : ProjectStatus::Draft->value,
            ]);

            $this->syncTags($project, $data['tags'] ?? []);

            $contributors = $data['contributors'] ?? [];
            $hasOwner = collect($contributors)->contains(fn ($c) => $c['projectRole'] === 'Project Owner');
            if (! $hasOwner) {
                array_unshift($contributors, [
                    'userId' => $user->id,
                    'displayName' => $profile->display_name,
                    'major' => $profile->major,
                    'projectRole' => 'Project Owner',
                    'contributionSummary' => 'Pemilik administratif utama dan perancang inti karya.',
                    'confirmedByContributor' => true,
                ]);
            }

            foreach ($contributors as $contributor) {
                $project->contributors()->create([
                    'user_id' => $contributor['userId'] ?? null,
                    'display_name' => $contributor['displayName'],
                    'major' => $contributor['major'] ?? null,
                    'project_role' => $contributor['projectRole'],
                    'contribution_summary' => $contributor['contributionSummary'],
                    'confirmed_by_contributor' => $contributor['confirmedByContributor'] ?? false,
                    'active' => true,
                ]);
            }

            // Self-assessment tercatat sebagai riwayat readiness terpisah.
            $project->readinessReviews()->create([
                'kind' => 'self_assessment',
                'level' => (int) $data['selfReadinessLevel'],
                'rubric_version' => \App\Models\ReadinessRubric::query()->where('is_active', true)->value('version') ?? 'KL-RL-0.9',
                'actor_user_id' => $user->id,
                'actor_name' => $profile->display_name,
                'actor_role' => 'student',
                'feedback' => $data['selfEvidenceSummary'],
            ]);

            $this->audit->record(
                $user,
                'project',
                $project->id,
                $project->title,
                $submit ? 'Mengirim karya ke moderasi & antrean kurator' : 'Menyimpan draft karya',
                'Created',
                $submit
                    ? "Self-assessed RL{$data['selfReadinessLevel']}. Karya belum tampil publik sampai Admin menyetujui."
                    : 'Disimpan sebagai Draft.',
            );

            if ($submit) {
                $this->notifications->toRole('admin', "Karya Baru Menunggu Moderasi: {$project->title}", "Diajukan oleh {$profile->display_name} (Self RL{$data['selfReadinessLevel']}).");
            }

            return $project;
        });

        return $this->created(
            new ProjectResource($project->fresh(['category', 'tags', 'contributors', 'readinessReviews.evidence', 'team'])),
            ($data['submitForModeration'] ?? false)
                ? 'Karya dikirim ke antrean Moderasi Admin dan antrean Kurator Readiness.'
                : 'Karya tersimpan sebagai Draft.',
        );
    }

    /** GET /api/projects/{project} */
    public function show(Request $request, Project $project): JsonResponse
    {
        if (! $this->canViewProject($request, $project)) {
            return $this->error('Data tidak ditemukan.', 404);
        }

        $project->load(['category', 'tags', 'contributors', 'readinessReviews.evidence', 'team', 'media']);

        return $this->success(new ProjectResource($project));
    }

    /** PUT /api/projects/{project} */
    public function update(Request $request, Project $project): JsonResponse
    {
        if (! $request->user()->can('update', $project)) {
            return $this->error('Anda tidak berhak mengubah karya ini.', 403);
        }

        $data = $request->validate($this->rules(false));

        if (($data['submitForModeration'] ?? false) && ! $request->user()->isAdmin()) {
            $guard = DomainGuard::canStudentSubmitProject($project->owner->studentProfile?->load('user', 'latestVerification'));
            if (! $guard->allowed) {
                return $this->error($guard->reason, 403);
            }
        }

        DB::transaction(function () use ($project, $data, $request) {
            $fillable = [
                'title' => 'title', 'tagline' => 'tagline', 'categoryId' => 'category_id',
                'problemStatement' => 'problem_statement', 'solutionSummary' => 'solution_summary',
                'targetUsers' => 'target_users', 'uniqueValue' => 'unique_value',
                'documentationSummary' => 'documentation_summary', 'demoUrl' => 'demo_url',
                'repositoryUrl' => 'repository_url', 'selfEvidenceSummary' => 'self_evidence_summary',
            ];

            foreach ($fillable as $input => $column) {
                if (array_key_exists($input, $data)) {
                    $project->{$column} = $data[$input];
                }
            }

            if (array_key_exists('ownershipType', $data)) {
                $project->ownership_type = $data['ownershipType'];
            }
            if (array_key_exists('ownerTeamId', $data)) {
                $project->owner_team_id = $data['ownerTeamId'];
            }
            if (array_key_exists('technologies', $data)) {
                $project->technologies = array_values($data['technologies']);
            }
            if (array_key_exists('thirdPartyAssets', $data)) {
                $project->ip_third_party_assets = $data['thirdPartyAssets'];
            }

            if (array_key_exists('selfReadinessLevel', $data) && (int) $data['selfReadinessLevel'] !== $project->self_readiness_level) {
                $project->self_readiness_level = (int) $data['selfReadinessLevel'];
                // Perubahan self-assessment menggugurkan status Verified sampai direview ulang.
                $project->verified_readiness_level = null;
                $project->readiness_status = \App\Enums\ReadinessStatus::NotSubmitted->value;

                $project->readinessReviews()->create([
                    'kind' => 'self_assessment',
                    'level' => (int) $data['selfReadinessLevel'],
                    'rubric_version' => \App\Models\ReadinessRubric::query()->where('is_active', true)->value('version') ?? 'KL-RL-0.9',
                    'actor_user_id' => $request->user()->id,
                    'actor_name' => $request->user()->name,
                    'actor_role' => 'student',
                    'feedback' => $data['selfEvidenceSummary'] ?? $project->self_evidence_summary,
                ]);
            }

            if ($data['submitForModeration'] ?? false) {
                $project->status = ProjectStatus::PendingReview->value;
                $project->readiness_status = \App\Enums\ReadinessStatus::PendingCuratorReview->value;
            }

            $project->save();

            if (array_key_exists('tags', $data)) {
                $this->syncTags($project, $data['tags']);
            }

            if (array_key_exists('contributors', $data)) {
                $project->contributors()->delete();
                foreach ($data['contributors'] as $contributor) {
                    $project->contributors()->create([
                        'user_id' => $contributor['userId'] ?? null,
                        'display_name' => $contributor['displayName'],
                        'major' => $contributor['major'] ?? null,
                        'project_role' => $contributor['projectRole'],
                        'contribution_summary' => $contributor['contributionSummary'],
                        'confirmed_by_contributor' => $contributor['confirmedByContributor'] ?? false,
                        'active' => true,
                    ]);
                }
            }

            $this->audit->record(
                $request->user(),
                'project',
                $project->id,
                $project->title,
                ($data['submitForModeration'] ?? false) ? 'Memperbarui dan mengirim ulang karya ke moderasi' : 'Memperbarui data karya',
                'Recorded',
                'Pembaruan oleh pemilik karya.',
            );
        });

        return $this->success(
            new ProjectResource($project->fresh(['category', 'tags', 'contributors', 'readinessReviews.evidence', 'team'])),
            'Karya diperbarui.',
        );
    }

    /** DELETE /api/projects/{project} */
    public function destroy(Request $request, Project $project): JsonResponse
    {
        if (! $request->user()->can('update', $project)) {
            return $this->error('Anda tidak berhak menghapus/mengarsipkan karya ini.', 403);
        }

        // Karya dengan riwayat (review readiness / kolaborasi) tidak pernah dihapus keras.
        $hasHistory = $project->readinessReviews()->exists()
            || \App\Models\CollaborationRequest::query()->where('project_id', $project->id)->exists();

        $hardDelete = $project->status === ProjectStatus::Draft->value && ! $hasHistory;

        DB::transaction(function () use ($project, $request, $hardDelete) {
            if ($hardDelete) {
                $this->audit->record($request->user(), 'project', $project->id, $project->title, 'Menghapus draft karya', 'Recorded', 'Penghapusan draft tanpa riwayat kolaborasi/readiness.');
                $project->delete();

                return;
            }

            $project->update(['status' => ProjectStatus::Unpublished->value]);
            $this->audit->record($request->user(), 'project', $project->id, $project->title, 'Mengarsipkan karya', 'Recorded', 'Karya memiliki riwayat; diarsipkan, tidak dihapus permanen.');
        });

        return $this->success(null, $hardDelete
            ? 'Draft karya dihapus.'
            : 'Karya diarsipkan (tidak dihapus permanen karena memiliki riwayat).');
    }

    /** GET /api/projects/{project}/contributors */
    public function contributors(Request $request, Project $project): JsonResponse
    {
        if (! $this->canViewProject($request, $project)) {
            return $this->error('Data tidak ditemukan.', 404);
        }

        $canManage = $request->user()?->id === $project->owner_user_id || $request->user()?->isAdmin();

        return $this->success(
            $project->contributors()
                ->where('active', true)
                ->get()
                ->filter(fn ($c) => $c->confirmed_by_contributor || $canManage)
                ->map(fn ($c) => [
                    'studentId' => $c->user_id,
                    'displayName' => $c->display_name,
                    'major' => $c->major,
                    'projectRole' => $c->project_role,
                    'contributionSummary' => $c->contribution_summary,
                    'confirmedByContributor' => $c->confirmed_by_contributor,
                    'active' => $c->active,
                ])->values(),
        );
    }

    /** POST /api/projects/{project}/submit */
    public function submit(Request $request, Project $project): JsonResponse
    {
        if (! $request->user()->can('submit', $project)) {
            return $this->error('Anda tidak berhak mengajukan karya ini.', 403);
        }

        $guard = DomainGuard::canStudentSubmitProject($project->owner->studentProfile?->load('user', 'latestVerification'));

        if (! $guard->allowed) {
            $this->audit->record($request->user(), 'project', $project->id, $project->title, 'Percobaan pengajuan karya yang tidak memenuhi syarat', 'Blocked', $guard->reason);

            return $this->error($guard->reason, 403);
        }

        DB::transaction(function () use ($project, $request) {
            $project->update([
                'status' => ProjectStatus::PendingReview->value,
                'readiness_status' => ReadinessStatus::PendingCuratorReview->value,
            ]);

            $this->audit->record($request->user(), 'project', $project->id, $project->title, 'Mengajukan karya ke moderasi & kurator', 'Recorded', 'Pengajuan ulang oleh pemilik.');
            $this->notifications->toRole('admin', "Karya Diajukan: {$project->title}", 'Menunggu moderasi Admin.');
            $this->notifications->toRole('curator', "Antrean Readiness: {$project->title}", 'Menunggu evaluasi RL1-RL9.');
        });

        return $this->success(new ProjectResource($project->fresh(['category', 'tags', 'contributors', 'readinessReviews.evidence', 'team'])), 'Karya diajukan ke moderasi dan antrean kurator.');
    }

    private function uniqueSlug(string $title): string
    {
        $base = Str::slug($title) ?: 'karya';
        $slug = $base;
        $i = 1;
        while (Project::query()->where('slug', $slug)->exists()) {
            $slug = $base.'-'.(++$i);
        }

        return $slug;
    }

    /** @param list<string> $tags */
    private function syncTags(Project $project, array $tags): void
    {
        $tagIds = collect($tags)
            ->map(fn ($name) => trim($name))
            ->filter()
            ->unique()
            ->map(fn ($name) => Tag::firstOrCreate(['name' => $name])->id)
            ->all();

        $project->tags()->sync($tagIds);
    }

    private function canViewProject(Request $request, Project $project): bool
    {
        return $request->user()?->can('view', $project) ?? false;
    }
}