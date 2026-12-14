<?php

namespace App\Http\Controllers\Api;

use App\Http\Resources\ProjectResource;
use App\Http\Resources\StudentResource;
use App\Http\Resources\TeamInvitationResource;
use App\Http\Resources\TeamResource;
use App\Models\Team;
use App\Models\TeamInvitation;
use App\Models\User;
use App\Services\AuditService;
use App\Services\NotificationService;
use App\Support\DomainGuard;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Str;
use Illuminate\Validation\Rule;

/**
 * Student workspace API: profil, status verifikasi, pengaturan privasi,
 * tim, undangan tim, dan kepemilikan proyek.
 */
class StudentController extends ApiController
{
    public function __construct(
        private readonly AuditService $audit,
        private readonly NotificationService $notifications,
    ) {}

    private function ensureStudent(Request $request): ?JsonResponse
    {
        if (! $request->user()->isStudent()) {
            return $this->error('Endpoint ini hanya untuk akun siswa.', 403);
        }

        if ($request->user()->studentProfile === null) {
            return $this->error('Profil siswa tidak ditemukan.', 404);
        }

        return null;
    }

    /** GET /api/student/profile */
    public function profile(Request $request): JsonResponse
    {
        if ($denied = $this->ensureStudent($request)) {
            return $denied;
        }

        $profile = $request->user()->studentProfile->load('user', 'latestVerification');

        return $this->success(new StudentResource($profile));
    }

    /** PUT /api/student/profile */
    public function updateProfile(Request $request): JsonResponse
    {
        if ($denied = $this->ensureStudent($request)) {
            return $denied;
        }

        $profile = $request->user()->studentProfile;

        $data = $request->validate([
            'displayName' => ['sometimes', 'string', 'max:160'],
            'major' => ['sometimes', 'string', 'max:96'],
            'grade' => ['sometimes', 'string', 'max:32'],
            'graduationYear' => ['sometimes', 'integer', 'min:2000', 'max:2100'],
            'bio' => ['sometimes', 'nullable', 'string', 'max:2000'],
            'privacy.showBioPublic' => ['sometimes', 'boolean'],
            'privacy.showMajorPublic' => ['sometimes', 'boolean'],
            'privacy.requireGuardianConsentForExternal' => ['sometimes', 'boolean'],
        ]);

        DB::transaction(function () use ($profile, $data) {
            $profile->fill([
                'display_name' => $data['displayName'] ?? $profile->display_name,
                'major' => $data['major'] ?? $profile->major,
                'grade' => $data['grade'] ?? $profile->grade,
                'graduation_year' => $data['graduationYear'] ?? $profile->graduation_year,
                'bio' => array_key_exists('bio', $data) ? $data['bio'] : $profile->bio,
            ]);

            foreach ($data['privacy'] ?? [] as $key => $value) {
                $column = match ($key) {
                    'showBioPublic' => 'show_bio_public',
                    'showMajorPublic' => 'show_major_public',
                    'requireGuardianConsentForExternal' => 'require_guardian_consent_for_external',
                };
                $profile->{$column} = (bool) $value;
            }

            $profile->save();
        });

        $this->audit->record($request->user(), 'student', $request->user()->id, $profile->display_name, 'Memperbarui profil siswa', 'Recorded', 'Pembaruan profil oleh pemilik akun.');

        return $this->success(new StudentResource($profile->fresh(['user', 'latestVerification'])), 'Profil diperbarui.');
    }

    /** GET /api/student/verification */
    public function verification(Request $request): JsonResponse
    {
        if ($denied = $this->ensureStudent($request)) {
            return $denied;
        }

        $profile = $request->user()->studentProfile;
        $latest = $profile->latestVerification;

        return $this->success([
            'status' => $latest?->status ?? 'Awaiting School Validation',
            'note' => $latest?->note,
            'schoolValidatedBy' => $latest?->school_validated_by,
            'schoolValidatedAt' => $latest?->school_validated_at?->toIso8601String(),
            'adminApprovedBy' => $latest?->admin_approved_by,
            'adminApprovedAt' => $latest?->admin_approved_at?->toIso8601String(),
            'emailVerified' => $request->user()->email_verified_at !== null,
            'accountStatus' => $request->user()->account_status,
            'canSubmitProject' => DomainGuard::canStudentSubmitProject($profile)->allowed,
            'history' => $profile->verifications()->get()->map(fn ($v) => [
                'status' => $v->status,
                'note' => $v->note,
                'schoolValidatedAt' => $v->school_validated_at?->toIso8601String(),
                'adminApprovedAt' => $v->admin_approved_at?->toIso8601String(),
                'createdAt' => $v->created_at?->toIso8601String(),
            ])->values(),
        ]);
    }

    /** GET /api/student/teams */
    public function teams(Request $request): JsonResponse
    {
        if ($denied = $this->ensureStudent($request)) {
            return $denied;
        }

        $teams = Team::query()
            ->whereHas('members', fn ($q) => $q->where('user_id', $request->user()->id)->where('active', true))
            ->with(['members.user.studentProfile', 'leader'])
            ->latest('created_at')
            ->get();

        return $this->success(TeamResource::collection($teams));
    }

    /** POST /api/student/teams */
    public function createTeam(Request $request): JsonResponse
    {
        if ($denied = $this->ensureStudent($request)) {
            return $denied;
        }

        $data = $request->validate([
            'name' => ['required', 'string', 'min:3', 'max:160'],
            'teamType' => ['required', Rule::in(['permanent', 'flexible_project'])],
            'description' => ['nullable', 'string', 'max:2000'],
            'inviteStudentId' => ['nullable', 'string', 'exists:users,id'],
        ]);

        $user = $request->user();
        $profile = $user->studentProfile;

        $team = DB::transaction(function () use ($user, $profile, $data) {
            $team = Team::create([
                'name' => $data['name'],
                'team_type' => $data['teamType'],
                'description' => $data['description'] ?? null,
                'leader_user_id' => $user->id,
            ]);

            $team->members()->create([
                'user_id' => $user->id,
                'team_role' => 'Team Leader',
                'joined_at' => now()->toDateString(),
                'active' => true,
            ]);

            if (! empty($data['inviteStudentId']) && $data['inviteStudentId'] !== $user->id) {
                $invitee = User::findOrFail($data['inviteStudentId']);
                TeamInvitation::create([
                    'team_id' => $team->id,
                    'invited_user_id' => $invitee->id,
                    'invited_by_user_id' => $user->id,
                    'status' => 'Pending',
                    'sent_at' => now(),
                ]);

                $this->notifications->toUser(
                    $invitee,
                    'Undangan tim baru',
                    "{$profile->display_name} mengundang Anda bergabung ke tim \"{$team->name}\".",
                );
            }

            $this->audit->record(
                $user,
                'team',
                $team->id,
                $team->name,
                'Pembuatan tim',
                'Created',
                $data['teamType'] === 'permanent' ? 'Permanent team dibuat.' : 'Flexible project team dibuat.',
            );

            return $team;
        });

        return $this->created(new TeamResource($team->fresh(['members.user.studentProfile', 'leader'])), 'Tim berhasil dibuat.');
    }

    /** PUT /api/student/teams/{team} */
    public function updateTeam(Request $request, Team $team): JsonResponse
    {
        if ($denied = $this->ensureStudent($request)) {
            return $denied;
        }

        $this->authorize('manage', $team);

        $data = $request->validate([
            'name' => ['sometimes', 'string', 'min:3', 'max:160'],
            'description' => ['sometimes', 'nullable', 'string', 'max:2000'],
        ]);

        $team->update($data);

        return $this->success(new TeamResource($team->fresh(['members.user.studentProfile', 'leader'])), 'Tim diperbarui.');
    }

    /** POST /api/student/teams/{team}/invitations */
    public function inviteToTeam(Request $request, Team $team): JsonResponse
    {
        if ($denied = $this->ensureStudent($request)) {
            return $denied;
        }

        $this->authorize('manage', $team);

        $data = $request->validate([
            'invitedUserId' => ['required', 'string', 'exists:users,id'],
        ]);

        if ($team->members()->where('user_id', $data['invitedUserId'])->where('active', true)->exists()) {
            return $this->error('Pengguna tersebut sudah menjadi anggota aktif tim.', 422);
        }

        $alreadyPending = TeamInvitation::query()
            ->where('team_id', $team->id)
            ->where('invited_user_id', $data['invitedUserId'])
            ->where('status', 'Pending')
            ->exists();

        if ($alreadyPending) {
            return $this->error('Undangan yang sama masih menunggu respons.', 422);
        }

        $invitation = TeamInvitation::create([
            'team_id' => $team->id,
            'invited_user_id' => $data['invitedUserId'],
            'invited_by_user_id' => $request->user()->id,
            'status' => 'Pending',
            'sent_at' => now(),
        ]);

        $invitee = User::findOrFail($data['invitedUserId']);
        $this->notifications->toUser($invitee, 'Undangan tim baru', "Anda diundang bergabung ke tim \"{$team->name}\".");

        return $this->created(new TeamInvitationResource($invitation->fresh(['team.leader'])), 'Undangan terkirim.');
    }

    /** GET /api/student/invitations */
    public function invitations(Request $request): JsonResponse
    {
        if ($denied = $this->ensureStudent($request)) {
            return $denied;
        }

        $invitations = TeamInvitation::query()
            ->where('invited_user_id', $request->user()->id)
            ->with(['team.leader'])
            ->latest('sent_at')
            ->get();

        return $this->success(TeamInvitationResource::collection($invitations));
    }

    /** POST /api/student/invitations/{invitation}/respond */
    public function respondInvitation(Request $request, TeamInvitation $invitation): JsonResponse
    {
        if ($denied = $this->ensureStudent($request)) {
            return $denied;
        }

        if ($invitation->invited_user_id !== $request->user()->id) {
            return $this->error('Undangan ini bukan milik Anda.', 403);
        }

        if ($invitation->status !== 'Pending') {
            return $this->error('Undangan ini sudah direspons.', 422);
        }

        $data = $request->validate([
            'accept' => ['required', 'boolean'],
        ]);

        DB::transaction(function () use ($invitation, $data, $request) {
            $invitation->update([
                'status' => $data['accept'] ? 'Accepted' : 'Declined',
                'responded_at' => now(),
            ]);

            if ($data['accept']) {
                $invitation->team->members()->updateOrCreate(
                    ['user_id' => $request->user()->id],
                    ['team_role' => 'Member', 'joined_at' => now()->toDateString(), 'active' => true],
                );
            }

            $this->audit->record(
                $request->user(),
                'team',
                $invitation->team_id,
                $invitation->team->name,
                $data['accept'] ? 'Menerima undangan tim' : 'Menolak undangan tim',
                $data['accept'] ? 'Approved' : 'Rejected',
                'Respons anggota terhadap undangan tim (keanggotaan tim terpisah dari kontribusi proyek).',
            );
        });

        return $this->success(
            new TeamInvitationResource($invitation->fresh(['team.leader'])),
            $data['accept'] ? 'Undangan diterima.' : 'Undangan ditolak.',
        );
    }

    /** GET /api/student/projects */
    public function projects(Request $request): JsonResponse
    {
        if ($denied = $this->ensureStudent($request)) {
            return $denied;
        }

        $projects = $request->user()->ownedProjects()
            ->with(['category', 'tags', 'contributors', 'readinessReviews.evidence', 'team'])
            ->latest('created_at')
            ->get();

        return $this->success(ProjectResource::collection($projects));
    }
}