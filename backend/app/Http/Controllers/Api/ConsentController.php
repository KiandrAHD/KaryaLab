<?php

namespace App\Http\Controllers\Api;

use App\Enums\CollaborationStatus;
use App\Enums\PermissionScope;
use App\Http\Resources\CollaborationResource;
use App\Http\Resources\ConsentResource;
use App\Models\CollaborationConsent;
use App\Models\CollaborationRequest;
use App\Services\AuditService;
use App\Services\NotificationService;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Illuminate\Validation\Rule;

/**
 * Consent Record API: pencatatan izin hak pakai dengan permission scopes,
 * pencabutan, kedaluwarsa, riwayat, dan validasi otorisasi.
 *
 * Aturan mutlak: kolaborasi hanya boleh berstatus Authorized bila terdapat
 * consent aktif (belum dicabut, belum kedaluwarsa) dengan permission valid
 * dari pihak berwenang (pemilik karya).
 */
class ConsentController extends ApiController
{
    public function __construct(
        private readonly AuditService $audit,
        private readonly NotificationService $notifications,
    ) {}

    /** GET /api/collaborations/{collaboration}/consents */
    public function index(Request $request, CollaborationRequest $collaboration): JsonResponse
    {
        if (! $request->user()->can('view', $collaboration)) {
            return $this->error('Data tidak ditemukan.', 404);
        }

        return $this->success(
            ConsentResource::collection($collaboration->consents()->with('permissions')->latest('granted_at')->get()),
        );
    }

    /** POST /api/collaborations/{collaboration}/consents */
    public function store(Request $request, CollaborationRequest $collaboration): JsonResponse
    {
        if (! $request->user()->can('grant', $collaboration)) {
            return $this->error('Hanya pemilik karya (pihak berwenang) yang dapat memberikan consent.', 403);
        }

        $data = $request->validate([
            'grantedPermissions' => ['required', 'array', 'min:1'],
            'grantedPermissions.*' => [Rule::in(PermissionScope::values())],
            'scopeSummary' => ['required', 'string', 'min:10', 'max:5000'],
            'expiresAt' => ['required', 'date', 'after:now'],
        ]);

        if (! in_array($collaboration->status, [
            CollaborationStatus::PendingConsent->value,
            CollaborationStatus::Accepted->value,
            CollaborationStatus::OnHold->value,
        ], true)) {
            return $this->error('Consent hanya dapat dicatat pada kolaborasi yang berstatus Pending Consent/Accepted/On Hold.', 422);
        }

        $consent = DB::transaction(function () use ($collaboration, $data, $request) {
            $owner = $collaboration->project->owner;
            $profile = $owner->studentProfile;

            $authority = ($profile?->require_guardian_consent_for_external ?? true)
                ? 'Project Owner (sesuai kebijakan supervisi sekolah/wali)'
                : 'Project Owner';

            $consent = CollaborationConsent::create([
                'collaboration_request_id' => $collaboration->id,
                'project_id' => $collaboration->project_id,
                'grantor_user_id' => $owner->id,
                'grantor_name' => $collaboration->project->owner_display_name,
                'grantor_authority' => $authority,
                'recipient_org_name' => $collaboration->organization->name,
                'scope_summary' => $data['scopeSummary'],
                'expires_at' => $data['expiresAt'],
                'terms_version' => 'KL-CONSENT-0.'.($collaboration->consents()->count() + 1),
                'granted_at' => now(),
            ]);

            foreach (array_unique($data['grantedPermissions']) as $permission) {
                $consent->permissions()->create(['permission' => $permission]);
            }

            // Accepted != Authorized: status Authorized hanya sah bila consent aktif dengan permission.
            $collaboration->update(['status' => CollaborationStatus::Authorized->value]);
            $collaboration->history()->create([
                'status' => CollaborationStatus::Authorized->value,
                'actor_user_id' => $request->user()->id,
                'actor_name' => $collaboration->project->owner_display_name,
                'note' => "Consent Record {$consent->terms_version} disahkan untuk: ".implode(', ', $data['grantedPermissions']).'.',
                'occurred_at' => now(),
            ]);

            $this->audit->record(
                $request->user(),
                'collaboration',
                $collaboration->id,
                "{$collaboration->project->title} x {$collaboration->organization->name}",
                "Pencatatan Consent Record ({$consent->terms_version})",
                'Approved',
                'Izin diberikan: '.implode(', ', $data['grantedPermissions']).'. Hak cipta tetap pada pencipta.',
            );

            foreach ($collaboration->organization->representatives as $representative) {
                if ($representative->user !== null) {
                    $this->notifications->toUser($representative->user, "Izin Kolaborasi Sah (Authorized): {$collaboration->project->title}", "Consent Record {$consent->terms_version} tercatat.");
                }
            }

            return $consent;
        });

        return $this->created(new ConsentResource($consent->fresh('permissions')), "Consent Record {$consent->terms_version} tercatat. Status kolaborasi kini Authorized.");
    }

    /** POST /api/collaborations/{collaboration}/consents/{consent}/revoke */
    public function revoke(Request $request, CollaborationRequest $collaboration, CollaborationConsent $consent): JsonResponse
    {
        if (! $request->user()->can('revoke', $collaboration)) {
            return $this->error('Hanya pemilik karya yang dapat mencabut consent.', 403);
        }

        if ($consent->collaboration_request_id !== $collaboration->id) {
            return $this->error('Consent ini bukan milik kolaborasi tersebut.', 404);
        }

        if ($consent->revoked_at !== null) {
            return $this->error('Consent ini sudah dicabut.', 422);
        }

        $data = $request->validate([
            'reason' => ['required', 'string', 'min:5', 'max:2000'],
        ]);

        DB::transaction(function () use ($collaboration, $consent, $data, $request) {
            $consent->update(['revoked_at' => now(), 'revoked_reason' => $data['reason']]);

            $stillActive = $collaboration->consents()
                ->whereNull('revoked_at')
                ->where('expires_at', '>', now())
                ->whereHas('permissions')
                ->exists();

            if (! $stillActive) {
                $collaboration->update(['status' => CollaborationStatus::OnHold->value]);
                $collaboration->history()->create([
                    'status' => CollaborationStatus::OnHold->value,
                    'actor_user_id' => $request->user()->id,
                    'actor_name' => $collaboration->project->owner_display_name,
                    'note' => "Persetujuan {$consent->terms_version} dicabut: {$data['reason']}. Tidak ada consent aktif tersisa.",
                    'occurred_at' => now(),
                ]);
            }

            $this->audit->record($request->user(), 'collaboration', $collaboration->id, "{$collaboration->project->title} x {$collaboration->organization->name}", 'Pencabutan Consent Record', 'Recorded', $data['reason']);
        });

        return $this->success($this->collaborationResource($collaboration), 'Consent Record dicabut.');
    }

    /**
     * GET /api/collaborations/{collaboration}/authorization
     * Validasi otorisasi: apakah kolaborasi benar-benar Authorized saat ini.
     */
    public function authorization(Request $request, CollaborationRequest $collaboration): JsonResponse
    {
        if (! $request->user()->can('view', $collaboration)) {
            return $this->error('Data tidak ditemukan.', 404);
        }

        $activeConsents = $collaboration->consents()
            ->whereNull('revoked_at')
            ->where('expires_at', '>', now())
            ->with('permissions')
            ->get();

        $permissions = $activeConsents
            ->flatMap(fn (CollaborationConsent $c) => $c->permissions->pluck('permission'))
            ->unique()
            ->values()
            ->all();

        return $this->success([
            'status' => $collaboration->status,
            'authorized' => $activeConsents->isNotEmpty() && $collaboration->status === CollaborationStatus::Authorized->value,
            'activeConsentCount' => $activeConsents->count(),
            'grantedPermissions' => $permissions,
            'expiresAt' => $activeConsents->min('expires_at')?->toIso8601String(),
        ]);
    }

    private function collaborationResource(CollaborationRequest $collaboration): CollaborationResource
    {
        return new CollaborationResource($collaboration->load(['project', 'organization', 'need', 'consents.permissions', 'history']));
    }
}