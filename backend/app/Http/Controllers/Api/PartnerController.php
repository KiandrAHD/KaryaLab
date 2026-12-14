<?php

namespace App\Http\Controllers\Api;

use App\Enums\NeedStatus;
use App\Http\Resources\NeedResource;
use App\Http\Resources\PartnerResource;
use App\Http\Resources\ProjectResource;
use App\Models\Category;
use App\Models\PartnerNeed;
use App\Models\Project;
use App\Services\AuditService;
use App\Services\NotificationService;
use App\Support\DomainGuard;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Illuminate\Validation\Rule;

/**
 * Partner workspace API: profil organisasi, status verifikasi, kebutuhan (CRUD),
 * discovery proyek, dan permintaan kolaborasi.
 */
class PartnerController extends ApiController
{
    public function __construct(
        private readonly AuditService $audit,
        private readonly NotificationService $notifications,
    ) {}

    private function organization(Request $request): ?\App\Models\PartnerOrganization
    {
        return $request->user()->partnerOrganization();
    }

    private function ensurePartner(Request $request): ?JsonResponse
    {
        if (! $request->user()->isPartner()) {
            return $this->error('Endpoint ini hanya untuk akun mitra.', 403);
        }

        if ($this->organization($request) === null) {
            return $this->error('Organisasi mitra tidak ditemukan untuk akun ini.', 404);
        }

        return null;
    }

    /** GET /api/partner/profile */
    public function profile(Request $request): JsonResponse
    {
        if ($denied = $this->ensurePartner($request)) {
            return $denied;
        }

        $organization = $this->organization($request)
            ->load(['primaryRepresentative', 'verifications']);

        return $this->success(new PartnerResource($organization));
    }

    /** PUT /api/partner/profile */
    public function updateProfile(Request $request): JsonResponse
    {
        if ($denied = $this->ensurePartner($request)) {
            return $denied;
        }

        $organization = $this->organization($request);

        $data = $request->validate([
            'name' => ['sometimes', 'string', 'max:200'],
            'sector' => ['sometimes', 'string', 'max:120'],
            'location' => ['sometimes', 'string', 'max:160'],
            'description' => ['sometimes', 'nullable', 'string', 'max:5000'],
            'evidenceSummary' => ['sometimes', 'nullable', 'string', 'max:5000'],
            'representativeName' => ['sometimes', 'string', 'max:160'],
            'representativeRole' => ['sometimes', 'string', 'max:120'],
        ]);

        DB::transaction(function () use ($organization, $data, $request) {
            $organization->fill([
                'name' => $data['name'] ?? $organization->name,
                'sector' => $data['sector'] ?? $organization->sector,
                'location' => $data['location'] ?? $organization->location,
                'description' => array_key_exists('description', $data) ? $data['description'] : $organization->description,
                'evidence_summary' => array_key_exists('evidenceSummary', $data) ? $data['evidenceSummary'] : $organization->evidence_summary,
            ])->save();

            $primary = $organization->primaryRepresentative;
            if ($primary !== null && (isset($data['representativeName']) || isset($data['representativeRole']))) {
                $primary->update([
                    'name' => $data['representativeName'] ?? $primary->name,
                    'role' => $data['representativeRole'] ?? $primary->role,
                ]);
            }

            $this->audit->record($request->user(), 'partner', $organization->id, $organization->name, 'Memperbarui profil organisasi mitra', 'Recorded', 'Pembaruan profil oleh perwakilan organisasi.');
        });

        return $this->success(
            new PartnerResource($organization->fresh(['primaryRepresentative', 'verifications'])),
            'Profil organisasi diperbarui.',
        );
    }

    /** GET /api/partner/verification */
    public function verification(Request $request): JsonResponse
    {
        if ($denied = $this->ensurePartner($request)) {
            return $denied;
        }

        $organization = $this->organization($request);
        $latest = $organization->verifications()->first();

        return $this->success([
            'status' => $organization->verification_status,
            'accountStatus' => $organization->account_status,
            'note' => $latest?->note,
            'verifiedAt' => $organization->verified_at?->toIso8601String(),
            'verificationScopeNote' => $organization->verification_scope_note,
            'canPublish' => DomainGuard::canPartnerSubmitNeedOrCollaboration($organization)->allowed,
            'history' => $organization->verifications()->get()->map(fn ($v) => [
                'status' => $v->status,
                'note' => $v->note,
                'reviewedAt' => $v->reviewed_at?->toIso8601String(),
                'createdAt' => $v->created_at?->toIso8601String(),
            ])->values(),
        ]);
    }

    /** GET /api/partner/needs */
    public function needs(Request $request): JsonResponse
    {
        if ($denied = $this->ensurePartner($request)) {
            return $denied;
        }

        $organization = $this->organization($request);

        $query = PartnerNeed::query()
            ->where('partner_organization_id', $organization->id)
            ->with(['organization', 'category', 'capabilities', 'technologies'])
            ->latest('created_at');

        if ($status = $request->query('status')) {
            $query->where('status', $status);
        }

        return $this->paginated(NeedResource::collection($query->paginate($this->perPage($request))));
    }

    /** POST /api/partner/needs */
    public function createNeed(Request $request): JsonResponse
    {
        if ($denied = $this->ensurePartner($request)) {
            return $denied;
        }

        $organization = $this->organization($request);
        $guard = DomainGuard::canPartnerSubmitNeedOrCollaboration($organization);

        $data = $request->validate([
            'title' => ['required', 'string', 'max:200'],
            'problemStatement' => ['required', 'string', 'max:5000'],
            'currentCondition' => ['required', 'string', 'max:5000'],
            'businessImpact' => ['required', 'string', 'max:5000'],
            'expectedOutcome' => ['required', 'string', 'max:5000'],
            'requiredCapabilities' => ['required', 'array', 'min:1'],
            'requiredCapabilities.*' => ['string', 'max:200'],
            'categoryId' => ['required', Rule::exists('categories', 'id')],
            'targetUsers' => ['required', 'string', 'max:2000'],
            'priority' => ['required', Rule::in(['Tinggi', 'Sedang', 'Rendah'])],
            'estimatedTimeline' => ['required', 'string', 'max:120'],
            'preferredTechnologies' => ['sometimes', 'array'],
            'preferredTechnologies.*' => ['string', 'max:120'],
            'minReadinessLevel' => ['required', 'integer', 'min:1', 'max:9'],
            'collaborationReadiness' => ['required', 'string', 'max:5000'],
            'submitForModeration' => ['sometimes', 'boolean'],
        ]);

        if (! $guard->allowed) {
            $this->audit->record($request->user(), 'need', 'blocked', $data['title'], 'Percobaan publikasi kebutuhan oleh mitra belum terverifikasi', 'Blocked', $guard->reason);

            return $this->error($guard->reason, 403);
        }

        $need = DB::transaction(function () use ($data, $organization, $request) {
            $need = PartnerNeed::create([
                'partner_organization_id' => $organization->id,
                'created_by' => $request->user()->id,
                'title' => $data['title'],
                'problem_statement' => $data['problemStatement'],
                'current_condition' => $data['currentCondition'],
                'business_impact' => $data['businessImpact'],
                'expected_outcome' => $data['expectedOutcome'],
                'category_id' => $data['categoryId'],
                'target_users' => $data['targetUsers'],
                'priority' => $data['priority'],
                'estimated_timeline' => $data['estimatedTimeline'],
                'min_readiness_level' => $data['minReadinessLevel'],
                'collaboration_readiness' => $data['collaborationReadiness'],
                'status' => ($data['submitForModeration'] ?? true) ? NeedStatus::PendingReview->value : NeedStatus::Draft->value,
            ]);

            foreach ($data['requiredCapabilities'] as $capability) {
                $need->capabilities()->create(['capability' => $capability]);
            }

            foreach ($data['preferredTechnologies'] ?? [] as $technology) {
                $need->technologies()->create(['technology' => $technology]);
            }

            $this->audit->record(
                $request->user(),
                'need',
                $need->id,
                $need->title,
                ($data['submitForModeration'] ?? true) ? 'Mengajukan kebutuhan mitra ke moderasi' : 'Menyimpan draft kebutuhan mitra',
                'Created',
                'Kebutuhan mitra dicatat; tampil publik hanya setelah moderasi Admin.',
            );

            if ($data['submitForModeration'] ?? true) {
                $this->notifications->toRole('admin', "Kebutuhan Mitra Menunggu Moderasi: {$need->title}", "Diajukan oleh {$organization->name}.");
            }

            return $need;
        });

        return $this->created(new NeedResource($need->fresh(['organization', 'category', 'capabilities', 'technologies'])), 'Kebutuhan mitra tersimpan.');
    }

    /** PUT /api/partner/needs/{need} */
    public function updateNeed(Request $request, PartnerNeed $need): JsonResponse
    {
        if ($denied = $this->ensurePartner($request)) {
            return $denied;
        }

        if ($need->partner_organization_id !== $this->organization($request)->id) {
            return $this->error('Kebutuhan ini bukan milik organisasi Anda.', 403);
        }

        $data = $request->validate([
            'title' => ['sometimes', 'string', 'max:200'],
            'problemStatement' => ['sometimes', 'string', 'max:5000'],
            'currentCondition' => ['sometimes', 'string', 'max:5000'],
            'businessImpact' => ['sometimes', 'string', 'max:5000'],
            'expectedOutcome' => ['sometimes', 'string', 'max:5000'],
            'requiredCapabilities' => ['sometimes', 'array'],
            'requiredCapabilities.*' => ['string', 'max:200'],
            'categoryId' => ['sometimes', Rule::exists('categories', 'id')],
            'targetUsers' => ['sometimes', 'string', 'max:2000'],
            'priority' => ['sometimes', Rule::in(['Tinggi', 'Sedang', 'Rendah'])],
            'estimatedTimeline' => ['sometimes', 'string', 'max:120'],
            'preferredTechnologies' => ['sometimes', 'array'],
            'preferredTechnologies.*' => ['string', 'max:120'],
            'minReadinessLevel' => ['sometimes', 'integer', 'min:1', 'max:9'],
            'collaborationReadiness' => ['sometimes', 'string', 'max:5000'],
            'submitForModeration' => ['sometimes', 'boolean'],
        ]);

        if (in_array($need->status, [NeedStatus::Published->value], true) && ! $request->user()->isAdmin()) {
            // Kebutuhan Published boleh diedit tetapi kembali ke antrean moderasi.
            $data['resubmit'] = true;
        }

        DB::transaction(function () use ($need, $data, $request) {
            $need->fill([
                'title' => $data['title'] ?? $need->title,
                'problem_statement' => $data['problemStatement'] ?? $need->problem_statement,
                'current_condition' => $data['currentCondition'] ?? $need->current_condition,
                'business_impact' => $data['businessImpact'] ?? $need->business_impact,
                'expected_outcome' => $data['expectedOutcome'] ?? $need->expected_outcome,
                'category_id' => $data['categoryId'] ?? $need->category_id,
                'target_users' => $data['targetUsers'] ?? $need->target_users,
                'priority' => $data['priority'] ?? $need->priority,
                'estimated_timeline' => $data['estimatedTimeline'] ?? $need->estimated_timeline,
                'min_readiness_level' => $data['minReadinessLevel'] ?? $need->min_readiness_level,
                'collaboration_readiness' => $data['collaborationReadiness'] ?? $need->collaboration_readiness,
            ]);

            if (isset($data['submitForModeration']) && $data['submitForModeration']) {
                $need->status = NeedStatus::PendingReview->value;
            } elseif (! empty($data['resubmit'])) {
                $need->status = NeedStatus::PendingReview->value;
            }

            $need->save();

            if (array_key_exists('requiredCapabilities', $data)) {
                $need->capabilities()->delete();
                foreach ($data['requiredCapabilities'] as $capability) {
                    $need->capabilities()->create(['capability' => $capability]);
                }
            }

            if (array_key_exists('preferredTechnologies', $data)) {
                $need->technologies()->delete();
                foreach ($data['preferredTechnologies'] as $technology) {
                    $need->technologies()->create(['technology' => $technology]);
                }
            }

            $this->audit->record($request->user(), 'need', $need->id, $need->title, 'Memperbarui kebutuhan mitra', 'Recorded', 'Pembaruan kebutuhan oleh organisasi pemilik.');
        });

        return $this->success(new NeedResource($need->fresh(['organization', 'category', 'capabilities', 'technologies'])), 'Kebutuhan mitra diperbarui.');
    }

    /** DELETE /api/partner/needs/{need} */
    public function deleteNeed(Request $request, PartnerNeed $need): JsonResponse
    {
        if ($denied = $this->ensurePartner($request)) {
            return $denied;
        }

        if ($need->partner_organization_id !== $this->organization($request)->id) {
            return $this->error('Kebutuhan ini bukan milik organisasi Anda.', 403);
        }

        if ($need->status === NeedStatus::Published->value) {
            // Kebutuhan publik tidak dihapus keras: ditutup agar riwayat kolaborasi tetap utuh.
            DB::transaction(function () use ($need, $request) {
                $need->update(['status' => NeedStatus::Closed->value]);
                $this->audit->record($request->user(), 'need', $need->id, $need->title, 'Menutup kebutuhan mitra yang telah terbit', 'Recorded', 'Penutupan kebutuhan publik (soft close) untuk menjaga riwayat.');
            });

            return $this->success(new NeedResource($need->fresh(['organization', 'category', 'capabilities', 'technologies'])), 'Kebutuhan publik ditutup (tidak dihapus permanen).');
        }

        DB::transaction(function () use ($need, $request) {
            $this->audit->record($request->user(), 'need', $need->id, $need->title, 'Menghapus draft kebutuhan mitra', 'Recorded', 'Penghapusan draft oleh pemilik.');
            $need->delete();
        });

        return $this->success(null, 'Draft kebutuhan dihapus.');
    }

    /** GET /api/partner/discovery */
    public function discoverProjects(Request $request): JsonResponse
    {
        if ($denied = $this->ensurePartner($request)) {
            return $denied;
        }

        $query = Project::query()
            ->where('status', \App\Enums\ProjectStatus::Published->value)
            ->with(['category', 'tags', 'contributors', 'team']);

        if ($categoryId = $request->query('categoryId')) {
            $query->where('category_id', $categoryId);
        }

        if ($major = $request->query('major')) {
            $query->where('major', 'like', "%{$major}%");
        }

        if ($minRl = $request->query('minReadinessLevel')) {
            $query->whereRaw('COALESCE(verified_readiness_level, self_readiness_level) >= ?', [(int) $minRl]);
        }

        if ($search = trim((string) $request->query('q', ''))) {
            $query->where(function ($q) use ($search) {
                $q->where('title', 'like', "%{$search}%")
                    ->orWhere('tagline', 'like', "%{$search}%")
                    ->orWhere('problem_statement', 'like', "%{$search}%");
            });
        }

        return $this->paginated(ProjectResource::collection($query->latest('published_at')->paginate($this->perPage($request))));
    }

    /** GET /api/partner/collaborations */
    public function collaborations(Request $request): JsonResponse
    {
        if ($denied = $this->ensurePartner($request)) {
            return $denied;
        }

        $organization = $this->organization($request);

        $collaborations = \App\Models\CollaborationRequest::query()
            ->where('partner_organization_id', $organization->id)
            ->with(['project', 'organization', 'need', 'consents.permissions', 'history'])
            ->latest('created_at')
            ->get();

        return $this->success(\App\Http\Resources\CollaborationResource::collection($collaborations));
    }

    /** GET /api/partner/categories */
    public function categories(): JsonResponse
    {
        return $this->success(\App\Http\Resources\CategoryResource::collection(Category::query()->orderBy('position')->get()));
    }
}