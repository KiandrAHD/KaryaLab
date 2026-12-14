<?php

namespace App\Http\Controllers\Api;

use App\Enums\AccountStatus;
use App\Enums\NeedStatus;
use App\Enums\PartnerVerificationStatus;
use App\Enums\ProjectStatus;
use App\Enums\StudentVerificationStatus;
use App\Http\Resources\AbuseReportResource;
use App\Http\Resources\AuditLogResource;
use App\Http\Resources\NeedResource;
use App\Http\Resources\PartnerResource;
use App\Http\Resources\ProjectResource;
use App\Http\Resources\StudentResource;
use App\Models\AbuseReport;
use App\Models\AuditLog;
use App\Models\Category;
use App\Models\ModerationReview;
use App\Models\PartnerNeed;
use App\Models\PartnerOrganization;
use App\Models\Project;
use App\Models\StudentProfile;
use App\Models\SystemSetting;
use App\Models\User;
use App\Services\AuditService;
use App\Services\MatchmakerService;
use App\Services\NotificationService;
use App\Support\DomainGuard;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Illuminate\Validation\Rule;

/**
 * Admin API: dashboard, manajemen pengguna, final approval siswa, verifikasi mitra,
 * moderasi proyek & kebutuhan, laporan penyalahgunaan, audit log, konfigurasi matchmaker.
 */
class AdminController extends ApiController
{
    public function __construct(
        private readonly AuditService $audit,
        private readonly NotificationService $notifications,
    ) {}

    /** GET /api/admin/dashboard */
    public function dashboard(): JsonResponse
    {
        return $this->success([
            'counts' => [
                'studentsAwaitingFinalApproval' => StudentProfile::query()
                    ->whereHas('latestVerification', fn ($q) => $q->where('status', StudentVerificationStatus::AwaitingFinalApproval->value))
                    ->count(),
                'studentsTotal' => StudentProfile::query()->count(),
                'partnersPendingVerification' => PartnerOrganization::query()
                    ->whereIn('verification_status', [
                        PartnerVerificationStatus::PendingReview->value,
                        PartnerVerificationStatus::UnderVerification->value,
                        PartnerVerificationStatus::RevisionRequired->value,
                    ])->count(),
                'partnersTotal' => PartnerOrganization::query()->count(),
                'projectsPendingModeration' => Project::query()
                    ->whereIn('status', [ProjectStatus::PendingReview->value, ProjectStatus::RevisionRequired->value])
                    ->count(),
                'projectsPublished' => Project::query()->where('status', ProjectStatus::Published->value)->count(),
                'needsPendingModeration' => PartnerNeed::query()
                    ->whereIn('status', [NeedStatus::PendingReview->value, NeedStatus::RevisionRequired->value])
                    ->count(),
                'needsPublished' => PartnerNeed::query()->where('status', NeedStatus::Published->value)->count(),
                'openAbuseReports' => AbuseReport::query()->where('status', 'Open')->count(),
                'auditLogs' => AuditLog::query()->count(),
                'activeCollaborations' => \App\Models\CollaborationRequest::query()
                    ->whereIn('status', ['Authorized', 'In Progress', 'Pending Consent'])
                    ->count(),
            ],
            'recentAudit' => AuditLogResource::collection(AuditLog::query()->latest('occurred_at')->limit(10)->get()),
        ]);
    }

    /** GET /api/admin/users */
    public function users(Request $request): JsonResponse
    {
        $query = User::query()->with('roles', 'studentProfile.latestVerification', 'partnerRepresentative.organization');

        if ($role = $request->query('role')) {
            $query->whereHas('roles', fn ($q) => $q->where('name', $role));
        }

        if ($status = $request->query('accountStatus')) {
            $query->where('account_status', $status);
        }

        if ($search = trim((string) $request->query('q', ''))) {
            $query->where(function ($q) use ($search) {
                $q->where('name', 'like', "%{$search}%")->orWhere('email', 'like', "%{$search}%");
            });
        }

        $page = $query->latest('created_at')->paginate($this->perPage($request, 20));

        return response()->json([
            'data' => collect($page->items())->map(fn (User $user) => [
                'id' => $user->id,
                'name' => $user->name,
                'email' => $user->email,
                'accountStatus' => $user->account_status,
                'emailVerified' => $user->email_verified_at !== null,
                'roles' => $user->roleNames(),
                'primaryRole' => $user->primaryRole(),
                'studentVerificationStatus' => $user->studentProfile?->latestVerification?->status,
                'partnerVerificationStatus' => $user->partnerRepresentative?->organization?->verification_status,
                'createdAt' => $user->created_at?->toIso8601String(),
            ])->values(),
            'meta' => [
                'currentPage' => $page->currentPage(),
                'perPage' => $page->perPage(),
                'total' => $page->total(),
                'lastPage' => $page->lastPage(),
            ],
        ]);
    }

    /** PATCH /api/admin/users/{user}/status */
    public function updateUserStatus(Request $request, User $user): JsonResponse
    {
        $data = $request->validate([
            'accountStatus' => ['required', Rule::in(AccountStatus::values())],
            'reason' => ['required', 'string', 'min:5', 'max:2000'],
        ]);

        if ($user->id === $request->user()->id && $data['accountStatus'] !== AccountStatus::Active->value) {
            return $this->error('Admin tidak dapat menonaktifkan akunnya sendiri.', 422);
        }

        if ($user->isAdmin() && $data['accountStatus'] === AccountStatus::Suspended->value) {
            return $this->error('Akun admin tidak dapat ditangguhkan dari endpoint ini.', 422);
        }

        DB::transaction(function () use ($user, $data, $request) {
            $user->update(['account_status' => $data['accountStatus']]);

            $this->audit->record(
                $request->user(),
                'user',
                $user->id,
                $user->name,
                "Perubahan status akun -> {$data['accountStatus']}",
                $data['accountStatus'] === AccountStatus::Active->value ? 'Approved' : 'Recorded',
                $data['reason'],
            );

            $this->notifications->toUser($user, "Status akun: {$data['accountStatus']}", $data['reason']);
        });

        return $this->success(['accountStatus' => $user->account_status], 'Status akun diperbarui.');
    }

    /** GET /api/admin/students/pending */
    public function pendingStudents(Request $request): JsonResponse
    {
        $query = StudentProfile::query()
            ->with(['user', 'latestVerification'])
            ->whereHas('latestVerification', fn ($q) => $q->where('status', StudentVerificationStatus::AwaitingFinalApproval->value))
            ->orderBy('updated_at');

        return $this->paginated(StudentResource::collection($query->paginate($this->perPage($request, 20))));
    }

    /** POST /api/admin/students/{profile}/final-approval */
    public function finalApproveStudent(Request $request, StudentProfile $profile): JsonResponse
    {
        $data = $request->validate([
            'decision' => ['required', Rule::in([
                StudentVerificationStatus::Approved->value,
                StudentVerificationStatus::RevisionRequired->value,
                StudentVerificationStatus::Rejected->value,
            ])],
            'reason' => ['required', 'string', 'min:10', 'max:2000'],
        ]);

        if ($data['decision'] === StudentVerificationStatus::Approved->value) {
            $guard = DomainGuard::canAdminFinalApproveStudent($profile->load('user', 'latestVerification'));

            if (! $guard->allowed) {
                $this->audit->record($request->user(), 'student', $profile->user_id, $profile->display_name, 'Percobaan final approval ditolak', 'Blocked', $guard->reason);

                return $this->error($guard->reason, 422);
            }
        }

        DB::transaction(function () use ($profile, $data, $request) {
            $profile->verifications()->create([
                'status' => $data['decision'],
                'note' => $data['reason'],
                'admin_approved_by' => $request->user()->id,
                'admin_approved_at' => now(),
            ]);

            if ($data['decision'] === StudentVerificationStatus::Approved->value) {
                $profile->user->update(['account_status' => AccountStatus::Active->value]);
            }

            $outcome = match ($data['decision']) {
                StudentVerificationStatus::Approved->value => 'Approved',
                StudentVerificationStatus::RevisionRequired->value => 'Revision',
                default => 'Rejected',
            };

            $this->audit->record(
                $request->user(),
                'student',
                $profile->user_id,
                $profile->display_name,
                "Persetujuan akhir siswa -> {$data['decision']}",
                $outcome,
                $data['reason'],
            );

            $this->notifications->toUser(
                $profile->user,
                "Status Akun Siswa: {$data['decision']}",
                $data['decision'] === StudentVerificationStatus::Approved->value
                    ? 'Akun Anda kini Aktif dan dapat mengajukan karya untuk moderasi.'
                    : $data['reason'],
            );
        });

        return $this->success([
            'status' => $data['decision'],
            'accountStatus' => $profile->user->fresh()->account_status,
        ], "Keputusan akhir \"{$data['decision']}\" untuk {$profile->display_name} tercatat.");
    }

    /** GET /api/admin/partners */
    public function partners(Request $request): JsonResponse
    {
        $query = PartnerOrganization::query()
            ->with(['primaryRepresentative', 'verifications']);

        if ($status = $request->query('verificationStatus')) {
            $query->where('verification_status', $status);
        }

        if ($search = trim((string) $request->query('q', ''))) {
            $query->where('name', 'like', "%{$search}%");
        }

        return $this->paginated(PartnerResource::collection($query->latest('created_at')->paginate($this->perPage($request, 20))));
    }

    /** POST /api/admin/partners/{organization}/verify */
    public function verifyPartner(Request $request, PartnerOrganization $organization): JsonResponse
    {
        $data = $request->validate([
            'decision' => ['required', Rule::in([
                PartnerVerificationStatus::Verified->value,
                PartnerVerificationStatus::RevisionRequired->value,
                PartnerVerificationStatus::Rejected->value,
                PartnerVerificationStatus::Suspended->value,
            ])],
            'reason' => ['required', 'string', 'min:10', 'max:2000'],
            'scopeNote' => ['sometimes', 'nullable', 'string', 'max:2000'],
        ]);

        DB::transaction(function () use ($organization, $data, $request) {
            $organization->update([
                'verification_status' => $data['decision'],
                'verified_at' => $data['decision'] === PartnerVerificationStatus::Verified->value ? now() : $organization->verified_at,
                'verification_scope_note' => $data['scopeNote']
                    ?? ($data['decision'] === PartnerVerificationStatus::Verified->value
                        ? 'Pemeriksaan dasar profil organisasi dan perwakilan oleh Partner Verifier KaryaLab. Bukan jaminan legal penuh.'
                        : $organization->verification_scope_note),
                'account_status' => $data['decision'] === PartnerVerificationStatus::Suspended->value
                    ? AccountStatus::Suspended->value
                    : $organization->account_status,
            ]);

            $organization->verifications()->create([
                'status' => $data['decision'],
                'note' => $data['reason'],
                'reviewed_by' => $request->user()->id,
                'reviewed_at' => now(),
            ]);

            $outcome = match ($data['decision']) {
                PartnerVerificationStatus::Verified->value => 'Approved',
                PartnerVerificationStatus::RevisionRequired->value => 'Revision',
                default => 'Rejected',
            };

            $this->audit->record(
                $request->user(),
                'partner',
                $organization->id,
                $organization->name,
                "Verifikasi organisasi mitra -> {$data['decision']}",
                $outcome,
                $data['reason'],
            );

            foreach ($organization->representatives as $representative) {
                if ($representative->user !== null) {
                    $this->notifications->toUser($representative->user, "Verifikasi Organisasi: {$data['decision']}", "{$organization->name}: {$data['reason']}");
                }
            }
        });

        return $this->success(
            new PartnerResource($organization->fresh(['primaryRepresentative', 'verifications'])),
            "Status organisasi mitra diperbarui menjadi {$data['decision']}.",
        );
    }

    /** GET /api/admin/projects */
    public function projects(Request $request): JsonResponse
    {
        $query = Project::query()->with(['category', 'tags', 'contributors', 'readinessReviews.evidence', 'team']);

        if ($status = $request->query('status')) {
            $query->where('status', $status);
        }

        if ($search = trim((string) $request->query('q', ''))) {
            $query->where('title', 'like', "%{$search}%");
        }

        return $this->paginated(ProjectResource::collection($query->latest('updated_at')->paginate($this->perPage($request, 20))));
    }

    /** POST /api/admin/projects/{project}/moderate */
    public function moderateProject(Request $request, Project $project): JsonResponse
    {
        $data = $request->validate([
            'decision' => ['required', Rule::in([
                ProjectStatus::Published->value,
                ProjectStatus::RevisionRequired->value,
                ProjectStatus::Rejected->value,
                ProjectStatus::Unpublished->value,
            ])],
            'reason' => ['required', 'string', 'min:10', 'max:2000'],
        ]);

        if ($data['decision'] === ProjectStatus::Published->value) {
            if ($project->readiness_status === \App\Enums\ReadinessStatus::NotSubmitted->value) {
                return $this->error('Karya belum diajukan ke kurator readiness; publikasi menunggu pengajuan karya.', 422);
            }

            if ($project->owner->account_status !== AccountStatus::Active->value) {
                return $this->error('Akun pemilik karya tidak aktif.', 422);
            }
        }

        DB::transaction(function () use ($project, $data, $request) {
            $project->update([
                'status' => $data['decision'],
                'moderation_note' => $data['reason'],
                'published_at' => $data['decision'] === ProjectStatus::Published->value
                    ? ($project->published_at ?? now())
                    : $project->published_at,
            ]);

            ModerationReview::create([
                'reviewable_type' => 'project',
                'reviewable_id' => $project->id,
                'reviewer_user_id' => $request->user()->id,
                'decision' => $data['decision'],
                'reason' => $data['reason'],
                'occurred_at' => now(),
            ]);

            $outcome = match ($data['decision']) {
                ProjectStatus::Published->value => 'Approved',
                ProjectStatus::RevisionRequired->value => 'Revision',
                ProjectStatus::Rejected->value => 'Rejected',
                default => 'Recorded',
            };

            $this->audit->record($request->user(), 'project', $project->id, $project->title, "Moderasi karya -> {$data['decision']}", $outcome, $data['reason']);

            $this->notifications->toUser($project->owner, "Moderasi Karya \"{$project->title}\": {$data['decision']}", $data['reason']);
        });

        return $this->success(
            new ProjectResource($project->fresh(['category', 'tags', 'contributors', 'readinessReviews.evidence', 'team'])),
            $data['decision'] === ProjectStatus::Published->value
                ? "Karya \"{$project->title}\" dipublikasikan ke katalog publik."
                : "Status karya diubah menjadi {$data['decision']}.",
        );
    }

    /** GET /api/admin/needs */
    public function needs(Request $request): JsonResponse
    {
        $query = PartnerNeed::query()->with(['organization', 'category', 'capabilities', 'technologies']);

        if ($status = $request->query('status')) {
            $query->where('status', $status);
        }

        return $this->paginated(NeedResource::collection($query->latest('updated_at')->paginate($this->perPage($request, 20))));
    }

    /** POST /api/admin/needs/{need}/moderate */
    public function moderateNeed(Request $request, PartnerNeed $need): JsonResponse
    {
        $data = $request->validate([
            'decision' => ['required', Rule::in([
                NeedStatus::Published->value,
                NeedStatus::RevisionRequired->value,
                NeedStatus::Rejected->value,
                NeedStatus::Closed->value,
            ])],
            'reason' => ['required', 'string', 'min:10', 'max:2000'],
        ]);

        DB::transaction(function () use ($need, $data, $request) {
            $need->update([
                'status' => $data['decision'],
                'moderation_note' => $data['reason'],
                'published_at' => $data['decision'] === NeedStatus::Published->value
                    ? ($need->published_at ?? now())
                    : $need->published_at,
            ]);

            ModerationReview::create([
                'reviewable_type' => 'partner_need',
                'reviewable_id' => $need->id,
                'reviewer_user_id' => $request->user()->id,
                'decision' => $data['decision'],
                'reason' => $data['reason'],
                'occurred_at' => now(),
            ]);

            $outcome = match ($data['decision']) {
                NeedStatus::Published->value => 'Approved',
                NeedStatus::RevisionRequired->value => 'Revision',
                NeedStatus::Rejected->value => 'Rejected',
                default => 'Recorded',
            };

            $this->audit->record($request->user(), 'need', $need->id, $need->title, "Moderasi kebutuhan mitra -> {$data['decision']}", $outcome, $data['reason']);

            $creator = User::find($need->created_by);
            if ($creator !== null) {
                $this->notifications->toUser($creator, "Moderasi Kebutuhan \"{$need->title}\": {$data['decision']}", $data['reason']);
            }
        });

        return $this->success(new NeedResource($need->fresh(['organization', 'category', 'capabilities', 'technologies'])), "Kebutuhan mitra diperbarui menjadi {$data['decision']}.");
    }

    /** GET /api/admin/abuse-reports */
    public function abuseReports(Request $request): JsonResponse
    {
        $query = AbuseReport::query();

        if ($status = $request->query('status')) {
            $query->where('status', $status);
        }

        return $this->paginated(AbuseReportResource::collection($query->latest('created_at')->paginate($this->perPage($request, 20))));
    }

    /** POST /api/admin/abuse-reports/{report}/review */
    public function reviewAbuseReport(Request $request, AbuseReport $report): JsonResponse
    {
        $data = $request->validate([
            'status' => ['required', Rule::in(['Under Review', 'Resolved'])],
            'resolutionNote' => ['required', 'string', 'min:5', 'max:2000'],
        ]);

        DB::transaction(function () use ($report, $data, $request) {
            $report->update([
                'status' => $data['status'],
                'resolution_note' => $data['resolutionNote'],
                'resolved_by' => $data['status'] === 'Resolved' ? $request->user()->id : null,
                'resolved_at' => $data['status'] === 'Resolved' ? now() : null,
            ]);

            $this->audit->record(
                $request->user(),
                'report',
                $report->id,
                $report->target_label,
                "Tindak lanjut laporan -> {$data['status']}",
                $data['status'] === 'Resolved' ? 'Approved' : 'Recorded',
                $data['resolutionNote'],
            );
        });

        return $this->success(new AbuseReportResource($report->fresh()), "Laporan diperbarui menjadi {$data['status']}.");
    }

    /** GET /api/admin/audit-logs */
    public function auditLogs(Request $request): JsonResponse
    {
        $query = AuditLog::query();

        if ($objectType = $request->query('objectType')) {
            $query->where('object_type', $objectType);
        }

        if ($actorRole = $request->query('actorRole')) {
            $query->where('actor_role', $actorRole);
        }

        if ($outcome = $request->query('outcome')) {
            $query->where('outcome', $outcome);
        }

        if ($search = trim((string) $request->query('q', ''))) {
            $query->where(function ($q) use ($search) {
                $q->where('object_label', 'like', "%{$search}%")->orWhere('action', 'like', "%{$search}%");
            });
        }

        return $this->paginated(AuditLogResource::collection($query->latest('occurred_at')->paginate($this->perPage($request, 30))));
    }

    /** GET /api/admin/matchmaker-config */
    public function matchmakerConfig(): JsonResponse
    {
        return $this->success([
            'weights' => SystemSetting::getValue('match_weights', MatchmakerService::DEFAULT_WEIGHTS),
            'defaults' => MatchmakerService::DEFAULT_WEIGHTS,
            'disclaimer' => MatchmakerService::DISCLAIMER,
        ]);
    }

    /** PUT /api/admin/matchmaker-config */
    public function updateMatchmakerConfig(Request $request): JsonResponse
    {
        $data = $request->validate([
            'problemFit' => ['required', 'integer', 'min:0', 'max:100'],
            'featureFit' => ['required', 'integer', 'min:0', 'max:100'],
            'technologyFit' => ['required', 'integer', 'min:0', 'max:100'],
            'readinessFit' => ['required', 'integer', 'min:0', 'max:100'],
            'targetUserFit' => ['required', 'integer', 'min:0', 'max:100'],
        ]);

        if (array_sum($data) === 0) {
            return $this->error('Total bobot tidak boleh nol.', 422);
        }

        DB::transaction(function () use ($data, $request) {
            SystemSetting::setValue('match_weights', $data);

            $this->audit->record(
                $request->user(),
                'matchmaker',
                'match_weights',
                'Konfigurasi bobot Matchmaker',
                'Memperbarui bobot Matchmaker',
                'Recorded',
                'Bobot: '.json_encode($data),
            );
        });

        return $this->success(['weights' => $data], 'Bobot Matchmaker diperbarui.');
    }

    /** GET /api/admin/categories */
    public function categories(): JsonResponse
    {
        return $this->success(\App\Http\Resources\CategoryResource::collection(Category::query()->orderBy('position')->get()));
    }
}