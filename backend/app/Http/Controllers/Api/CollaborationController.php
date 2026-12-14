<?php

namespace App\Http\Controllers\Api;

use App\Enums\CollaborationStatus;
use App\Enums\PermissionScope;
use App\Http\Resources\CollaborationResource;
use App\Models\CollaborationRequest;
use App\Models\CollaborationStatusHistory;
use App\Models\Project;
use App\Services\AuditService;
use App\Services\NotificationService;
use App\Support\DomainGuard;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Illuminate\Validation\Rule;

/**
 * Collaboration API: pengajuan kolaborasi, respons pemilik karya, progres, dan riwayat.
 * Aturan mutlak: Accepted != Authorized. Status Authorized hanya setelah Consent aktif.
 */
class CollaborationController extends ApiController
{
    public function __construct(
        private readonly AuditService $audit,
        private readonly NotificationService $notifications,
    ) {}

    /** GET /api/collaborations */
    public function index(Request $request): JsonResponse
    {
        $user = $request->user();

        $query = CollaborationRequest::query()
            ->with(['project', 'organization', 'need', 'consents.permissions', 'history']);

        if ($user->hasAnyRole(['admin', 'curator'])) {
            // staff melihat semua
        } elseif ($user->isStudent()) {
            $query->whereHas('project', fn ($q) => $q->where('owner_user_id', $user->id));
        } elseif ($user->isPartner()) {
            $query->where('partner_organization_id', $user->partnerOrganization()?->id ?? 'none');
        } else {
            return $this->error('Anda tidak memiliki akses kolaborasi.', 403);
        }

        if ($status = $request->query('status')) {
            $query->where('status', $status);
        }

        return $this->paginated(CollaborationResource::collection($query->latest('created_at')->paginate($this->perPage($request))));
    }

    /** POST /api/collaborations */
    public function store(Request $request): JsonResponse
    {
        $user = $request->user();

        if (! $user->hasPermission('collaborations.create')) {
            return $this->error('Anda tidak memiliki permission untuk mengajukan kolaborasi.', 403);
        }

        $data = $request->validate([
            'projectId' => ['required', 'string', 'exists:projects,id'],
            'needId' => ['nullable', 'string', 'exists:partner_needs,id'],
            'type' => ['required', Rule::in(\App\Enums\CollaborationType::values())],
            'scopeDescription' => ['required', 'string', 'min:10', 'max:5000'],
            'duration' => ['required', 'string', 'max:120'],
            'commercialTransparency' => ['required', 'string', 'min:5', 'max:5000'],
            'requestedPermissions' => ['sometimes', 'array'],
            'requestedPermissions.*' => [Rule::in(PermissionScope::values())],
        ]);

        $organization = $user->partnerOrganization();

        if ($organization === null) {
            return $this->error('Hanya organisasi mitra terverifikasi yang dapat mengajukan kolaborasi.', 403);
        }

        $guard = DomainGuard::canPartnerSubmitNeedOrCollaboration($organization);

        if (! $guard->allowed) {
            $this->audit->record($user, 'collaboration', 'blocked', $data['projectId'], 'Percobaan kolaborasi oleh mitra belum terverifikasi', 'Blocked', $guard->reason);

            return $this->error($guard->reason, 403);
        }

        $project = Project::findOrFail($data['projectId']);

        if ($project->status !== \App\Enums\ProjectStatus::Published->value) {
            return $this->error('Permintaan kolaborasi hanya dapat dikirim ke karya berstatus Published.', 422);
        }

        $collaboration = DB::transaction(function () use ($data, $project, $organization, $user) {
            $collaboration = CollaborationRequest::create([
                'project_id' => $project->id,
                'partner_organization_id' => $organization->id,
                'need_id' => $data['needId'] ?? null,
                'requested_by' => $user->id,
                'type' => $data['type'],
                'scope_description' => $data['scopeDescription'],
                'duration' => $data['duration'],
                'commercial_transparency' => $data['commercialTransparency'],
                'requested_permissions' => $data['requestedPermissions'] ?? [PermissionScope::DemoAccess->value],
                'status' => CollaborationStatus::PendingResponse->value,
            ]);

            $this->recordHistory($collaboration, CollaborationStatus::Submitted->value, $organization->name, "Mengirim {$data['type']} dengan ruang lingkup transparan.");
            $this->recordHistory($collaboration, CollaborationStatus::PendingResponse->value, 'Sistem KaryaLab', 'Diteruskan ke pemilik karya. Kontak pribadi siswa tidak dibagikan otomatis.');

            $this->audit->record($user, 'collaboration', $collaboration->id, "{$project->title} x {$organization->name}", "Mengirim Collaboration Request ({$data['type']})", 'Created', 'Menunggu tanggapan pemilik karya. Persetujuan hak tetap terpisah.');

            $this->notifications->toUser($project->owner, "Permintaan {$data['type']}: {$project->title}", "{$organization->name} mengirim permintaan kolaborasi.");

            return $collaboration;
        });

        return $this->created($this->resource($collaboration), "Permintaan \"{$data['type']}\" terkirim ke pemilik karya.");
    }

    /** POST /api/collaborations/{collaboration}/respond */
    public function respond(Request $request, CollaborationRequest $collaboration): JsonResponse
    {
        if (! $request->user()->can('respond', $collaboration)) {
            return $this->error('Hanya pemilik karya yang dapat merespons permintaan ini.', 403);
        }

        $data = $request->validate([
            'decision' => ['required', Rule::in([
                CollaborationStatus::Accepted->value,
                CollaborationStatus::Clarification->value,
                CollaborationStatus::Declined->value,
            ])],
            'note' => ['required', 'string', 'min:5', 'max:2000'],
        ]);

        if ($collaboration->status === CollaborationStatus::Authorized->value) {
            return $this->error('Kolaborasi sudah Authorized; gunakan pembaruan progres.', 422);
        }

        DB::transaction(function () use ($collaboration, $data, $request) {
            $actor = $collaboration->project->owner;

            if ($data['decision'] === CollaborationStatus::Accepted->value) {
                // Accepted hanya membuka diskusi; status berlanjut ke Pending Consent.
                $this->recordHistory($collaboration, CollaborationStatus::Accepted->value, $actor->name, $data['note']);
                $collaboration->update(['status' => CollaborationStatus::PendingConsent->value]);
                $this->recordHistory($collaboration, CollaborationStatus::PendingConsent->value, 'Sistem KaryaLab', 'Menunggu Consent Record terpisah sebelum status dapat berubah ke Authorized.');
            } else {
                $collaboration->update(['status' => $data['decision']]);
                $this->recordHistory($collaboration, $data['decision'], $actor->name, $data['note']);
            }

            $this->audit->record(
                $request->user(),
                'collaboration',
                $collaboration->id,
                "{$collaboration->project->title} x {$collaboration->organization->name}",
                $data['decision'] === CollaborationStatus::Accepted->value
                    ? 'Menerima diskusi kolaborasi (masuk Pending Consent)'
                    : ($data['decision'] === CollaborationStatus::Clarification->value ? 'Meminta klarifikasi kolaborasi' : 'Menolak permintaan kolaborasi'),
                $data['decision'] === CollaborationStatus::Declined->value ? 'Rejected' : 'Recorded',
                $data['note'],
            );

            foreach ($collaboration->organization->representatives as $representative) {
                if ($representative->user !== null) {
                    $this->notifications->toUser($representative->user, "Pembaruan Kolaborasi: {$collaboration->project->title}", "Status: {$collaboration->status}.");
                }
            }
        });

        return $this->success($this->resource($collaboration->fresh()), $data['decision'] === CollaborationStatus::Accepted->value
            ? 'Diskusi diterima. Status masuk Pending Consent karena Accepted tidak otomatis sama dengan Authorized.'
            : 'Respons kolaborasi dicatat.');
    }

    /** POST /api/collaborations/{collaboration}/progress */
    public function updateProgress(Request $request, CollaborationRequest $collaboration): JsonResponse
    {
        if (! $request->user()->can('updateProgress', $collaboration)) {
            return $this->error('Anda bukan pihak dalam kolaborasi ini.', 403);
        }

        $data = $request->validate([
            'status' => ['required', Rule::in([
                CollaborationStatus::InProgress->value,
                CollaborationStatus::OnHold->value,
                CollaborationStatus::Completed->value,
                CollaborationStatus::Disputed->value,
            ])],
            'note' => ['required', 'string', 'min:5', 'max:2000'],
        ]);

        if ($data['status'] === CollaborationStatus::InProgress->value) {
            $guard = DomainGuard::canAuthorizeCollaboration($collaboration->load('consents.permissions'));

            if (! $guard->allowed) {
                $this->audit->record($request->user(), 'collaboration', $collaboration->id, $collaboration->project->title, 'Percobaan memulai kolaborasi tanpa consent aktif', 'Blocked', $guard->reason);

                return $this->error($guard->reason, 422);
            }
        }

        $actorName = $request->user()->isPartner() ? $collaboration->organization->name : $collaboration->project->owner_display_name;

        DB::transaction(function () use ($collaboration, $data, $request, $actorName) {
            $collaboration->update(['status' => $data['status'], 'progress_note' => $data['note']]);
            $this->recordHistory($collaboration, $data['status'], $actorName, $data['note']);

            $collaboration->progress()->create([
                'actor_user_id' => $request->user()->id,
                'status' => $data['status'],
                'note' => $data['note'],
                'occurred_at' => now(),
            ]);

            $this->audit->record($request->user(), 'collaboration', $collaboration->id, "{$collaboration->project->title} x {$collaboration->organization->name}", "Pembaruan status kolaborasi ke {$data['status']}", 'Recorded', $data['note']);
        });

        return $this->success($this->resource($collaboration->fresh()), "Status kolaborasi diperbarui menjadi {$data['status']}.");
    }

    /** GET /api/collaborations/{collaboration} */
    public function show(Request $request, CollaborationRequest $collaboration): JsonResponse
    {
        if (! $request->user()->can('view', $collaboration)) {
            return $this->error('Data tidak ditemukan.', 404);
        }

        return $this->success($this->resource($collaboration->load(['project', 'organization', 'need', 'consents.permissions', 'history', 'progress'])));
    }

    /** GET /api/collaborations/{collaboration}/history */
    public function history(Request $request, CollaborationRequest $collaboration): JsonResponse
    {
        if (! $request->user()->can('view', $collaboration)) {
            return $this->error('Data tidak ditemukan.', 404);
        }

        return $this->success(
            $collaboration->history()->get()->map(fn (CollaborationStatusHistory $event) => [
                'at' => $event->occurred_at?->toIso8601String(),
                'status' => $event->status,
                'actor' => $event->actor_name,
                'note' => $event->note,
            ])->values(),
        );
    }

    private function recordHistory(CollaborationRequest $collaboration, string $status, string $actorName, string $note): void
    {
        $collaboration->history()->create([
            'status' => $status,
            'actor_user_id' => auth()->id(),
            'actor_name' => $actorName,
            'note' => $note,
            'occurred_at' => now(),
        ]);
    }

    private function resource(CollaborationRequest $collaboration): CollaborationResource
    {
        return new CollaborationResource($collaboration->load(['project', 'organization', 'need', 'consents.permissions', 'history']));
    }
}