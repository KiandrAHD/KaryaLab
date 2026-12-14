<?php

namespace App\Http\Controllers\Api;

use App\Enums\NeedStatus;
use App\Enums\ProjectStatus;
use App\Http\Resources\AbuseReportResource;
use App\Http\Resources\AuditLogResource;
use App\Http\Resources\CollaborationResource;
use App\Http\Resources\NeedResource;
use App\Http\Resources\NotificationResource;
use App\Http\Resources\PartnerResource;
use App\Http\Resources\ProjectResource;
use App\Http\Resources\StudentResource;
use App\Http\Resources\TeamInvitationResource;
use App\Http\Resources\TeamResource;
use App\Models\AbuseReport;
use App\Models\AuditLog;
use App\Models\CollaborationRequest;
use App\Models\PartnerNeed;
use App\Models\PartnerOrganization;
use App\Models\Project;
use App\Models\StudentProfile;
use App\Models\SystemSetting;
use App\Models\Team;
use App\Models\TeamInvitation;
use App\Services\MatchmakerService;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

/**
 * Workspace read-model: satu panggilan bootstrap yang mengembalikan slice data
 * sesuai identitas & permission pengguna sebenarnya (read-only).
 *
 * Seluruh mutasi tetap melalui endpoint REST per-resource (student/*, partner/*,
 * projects, collaborations, consents, admin/*). Endpoint ini menggantikan
 * endpoint state monolitik lama yang dapat ditulis bebas oleh klien.
 */
class WorkspaceController extends ApiController
{
    /** GET /api/workspace */
    public function index(Request $request): JsonResponse
    {
        $user = $request->user();
        $isStaff = $user->hasAnyRole(['admin', 'curator', 'school_verifier']);

        return $this->success([
            'students' => $this->students($user),
            'partners' => $this->partners($user),
            'teams' => $this->teams($user),
            'teamInvitations' => $this->teamInvitations($user),
            'projects' => $this->projects($user, $isStaff),
            'partnerNeeds' => $this->needs($user),
            'collaborations' => $this->collaborations($user),
            'auditLogs' => $this->auditLogs($user),
            'abuseReports' => $this->abuseReports($user),
            'notifications' => $this->notifications($user),
            'matchWeights' => SystemSetting::getValue('match_weights', MatchmakerService::DEFAULT_WEIGHTS),
        ]);
    }

    /** @return array<int, mixed> */
    private function students(\App\Models\User $user): array
    {
        if ($user->hasAnyRole(['admin', 'school_verifier', 'curator'])) {
            $profiles = StudentProfile::query()
                ->with(['user', 'latestVerification'])
                ->orderBy('display_name')
                ->get();

            return StudentResource::collection($profiles)->resolve();
        }

        if ($user->isStudent() && $user->studentProfile !== null) {
            return [
                (new StudentResource($user->studentProfile->load(['user', 'latestVerification'])))->resolve(),
            ];
        }

        return [];
    }

    /** @return array<int, mixed> */
    private function partners(\App\Models\User $user): array
    {
        if ($user->isAdmin()) {
            $organizations = PartnerOrganization::query()->with(['primaryRepresentative', 'verifications'])->latest('created_at')->get();
        } elseif ($user->isPartner()) {
            $organization = $user->partnerOrganization();
            $organizations = $organization === null
                ? collect()
                : PartnerOrganization::query()->where('id', $organization->id)->with(['primaryRepresentative', 'verifications'])->get();
        } elseif ($user->hasAnyRole(['curator', 'school_verifier'])) {
            $organizations = PartnerOrganization::query()
                ->where('verification_status', \App\Enums\PartnerVerificationStatus::Verified->value)
                ->with(['primaryRepresentative', 'verifications'])->get();
        } else {
            $organizations = PartnerOrganization::query()
                ->where('verification_status', \App\Enums\PartnerVerificationStatus::Verified->value)
                ->with(['primaryRepresentative', 'verifications'])->get();
        }

        return PartnerResource::collection($organizations)->resolve();
    }

    /** @return array<int, mixed> */
    private function teams(\App\Models\User $user): array
    {
        if (! $user->isStudent()) {
            return [];
        }

        $teams = Team::query()
            ->whereHas('members', fn ($q) => $q->where('user_id', $user->id)->where('active', true))
            ->with(['members.user.studentProfile', 'leader'])
            ->latest('created_at')
            ->get();

        return TeamResource::collection($teams)->resolve();
    }

    /** @return array<int, mixed> */
    private function teamInvitations(\App\Models\User $user): array
    {
        if (! $user->isStudent()) {
            return [];
        }

        $invitations = TeamInvitation::query()
            ->where('invited_user_id', $user->id)
            ->with(['team.leader'])
            ->latest('sent_at')
            ->get();

        return TeamInvitationResource::collection($invitations)->resolve();
    }

    /** @return array<int, mixed> */
    private function projects(\App\Models\User $user, bool $isStaff): array
    {
        $query = Project::query()->with(['category', 'tags', 'contributors', 'readinessReviews.evidence', 'team']);

        if (! $user->hasAnyRole(['admin', 'curator'])) {
            $query->where(function ($q) use ($user) {
                $q->where('status', ProjectStatus::Published->value);
                if ($user->isStudent()) {
                    $q->orWhere('owner_user_id', $user->id);
                }
            });
        }

        return ProjectResource::collection($query->latest('updated_at')->limit(300)->get())->resolve();
    }

    /** @return array<int, mixed> */
    private function needs(\App\Models\User $user): array
    {
        $query = PartnerNeed::query()->with(['organization', 'category', 'capabilities', 'technologies']);

        if ($user->isAdmin()) {
            // semua
        } elseif ($user->isPartner()) {
            $organizationId = $user->partnerOrganization()?->id;
            $query->where(function ($q) use ($organizationId) {
                $q->where('status', NeedStatus::Published->value);
                if ($organizationId !== null) {
                    $q->orWhere('partner_organization_id', $organizationId);
                }
            });
        } else {
            $query->where('status', NeedStatus::Published->value);
        }

        return NeedResource::collection($query->latest('updated_at')->limit(300)->get())->resolve();
    }

    /** @return array<int, mixed> */
    private function collaborations(\App\Models\User $user): array
    {
        $query = CollaborationRequest::query()->with(['project', 'organization', 'need', 'consents.permissions', 'history']);

        if ($user->isAdmin()) {
            // semua
        } elseif ($user->isStudent()) {
            $query->whereHas('project', fn ($q) => $q->where('owner_user_id', $user->id));
        } elseif ($user->isPartner()) {
            $organizationId = $user->partnerOrganization()?->id;
            if ($organizationId === null) {
                return [];
            }
            $query->where('partner_organization_id', $organizationId);
        } else {
            return [];
        }

        return CollaborationResource::collection($query->latest('created_at')->get())->resolve();
    }

    /** @return array<int, mixed> */
    private function auditLogs(\App\Models\User $user): array
    {
        if (! $user->isAdmin()) {
            return [];
        }

        return AuditLogResource::collection(AuditLog::query()->latest('occurred_at')->limit(200)->get())->resolve();
    }

    /** @return array<int, mixed> */
    private function abuseReports(\App\Models\User $user): array
    {
        $query = AbuseReport::query();
        if (! $user->isAdmin()) {
            $query->where('reported_by', $user->id);
        }

        return AbuseReportResource::collection($query->latest('created_at')->limit(200)->get())->resolve();
    }

    /** @return array<int, mixed> */
    private function notifications(\App\Models\User $user): array
    {
        $notifications = $user->appNotifications()->limit(100)->get();

        return NotificationResource::collection($notifications)->resolve();
    }
}