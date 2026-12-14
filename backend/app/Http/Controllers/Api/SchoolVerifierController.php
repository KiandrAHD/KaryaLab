<?php

namespace App\Http\Controllers\Api;

use App\Enums\StudentVerificationStatus;
use App\Http\Resources\StudentResource;
use App\Models\StudentProfile;
use App\Models\StudentVerification;
use App\Services\AuditService;
use App\Services\NotificationService;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Illuminate\Validation\Rule;

/**
 * School Verifier API: antrean verifikasi, detail siswa dengan akses minimum,
 * approve, reject, request revision, dan riwayat verifikasi.
 */
class SchoolVerifierController extends ApiController
{
    public function __construct(
        private readonly AuditService $audit,
        private readonly NotificationService $notifications,
    ) {}

    /** GET /api/verifier/queue */
    public function queue(Request $request): JsonResponse
    {
        $query = StudentProfile::query()
            ->with(['user', 'latestVerification'])
            ->whereHas('user', fn ($q) => $q->whereNotNull('email_verified_at'))
            ->whereHas('latestVerification', fn ($q) => $q->whereIn('status', [
                StudentVerificationStatus::AwaitingSchoolValidation->value,
                StudentVerificationStatus::RevisionRequired->value,
            ]))
            ->orderBy('created_at');

        if ($search = trim((string) $request->query('q', ''))) {
            $query->where(function ($q) use ($search) {
                $q->where('display_name', 'like', "%{$search}%")
                    ->orWhere('major', 'like', "%{$search}%")
                    ->orWhere('school_reference_code', 'like', "%{$search}%");
            });
        }

        return $this->paginated(StudentResource::collection($query->paginate($this->perPage($request, 20))));
    }

    /** GET /api/verifier/students/{profile} */
    public function show(StudentProfile $profile): JsonResponse
    {
        $profile->load(['user', 'latestVerification']);

        return $this->success(new StudentResource($profile));
    }

    /** POST /api/verifier/students/{profile}/decision */
    public function decide(Request $request, StudentProfile $profile): JsonResponse
    {
        $data = $request->validate([
            'decision' => ['required', Rule::in([
                StudentVerificationStatus::AwaitingFinalApproval->value,
                StudentVerificationStatus::RevisionRequired->value,
                StudentVerificationStatus::SchoolRejected->value,
            ])],
            'reason' => ['required', 'string', 'min:10', 'max:2000'],
        ]);

        if ($profile->user?->email_verified_at === null) {
            return $this->error('Siswa belum menyelesaikan verifikasi email.', 422);
        }

        $current = $profile->latestVerification;

        if ($current === null || ! in_array($current->status, [
            StudentVerificationStatus::AwaitingSchoolValidation->value,
            StudentVerificationStatus::RevisionRequired->value,
        ], true)) {
            return $this->error('Status verifikasi siswa tidak dapat diproses oleh School Verifier saat ini.', 422);
        }

        $verification = DB::transaction(function () use ($profile, $data, $request) {
            $verification = $profile->verifications()->create([
                'status' => $data['decision'],
                'note' => $data['reason'],
                'school_validated_by' => $request->user()->id,
                'school_validated_at' => now(),
            ]);

            $outcome = match ($data['decision']) {
                StudentVerificationStatus::AwaitingFinalApproval->value => 'Approved',
                StudentVerificationStatus::RevisionRequired->value => 'Revision',
                default => 'Rejected',
            };

            $this->audit->record(
                $request->user(),
                'student',
                $profile->user_id,
                $profile->display_name,
                "Validasi sekolah -> {$data['decision']}",
                $outcome,
                $data['reason'],
            );

            if ($data['decision'] === StudentVerificationStatus::AwaitingFinalApproval->value) {
                $this->notifications->toRole('admin', "Siap Final Approval: {$profile->display_name}", 'Identitas siswa telah divalidasi School Verifier dan siap persetujuan akhir Admin.');
            }

            $this->notifications->toUser($profile->user, "Hasil Validasi Sekolah: {$data['decision']}", $data['reason']);

            return $verification;
        });

        return $this->success([
            'status' => $verification->status,
            'note' => $verification->note,
            'schoolValidatedAt' => $verification->school_validated_at?->toIso8601String(),
        ], "Keputusan \"{$data['decision']}\" dicatat.");
    }

    /** GET /api/verifier/history */
    public function history(Request $request): JsonResponse
    {
        $verifications = StudentVerification::query()
            ->whereNotNull('school_validated_by')
            ->with(['studentProfile.user'])
            ->latest('school_validated_at')
            ->paginate($this->perPage($request, 20));

        return response()->json([
            'data' => collect($verifications->items())->map(fn (StudentVerification $v) => [
                'id' => $v->id,
                'status' => $v->status,
                'note' => $v->note,
                'studentName' => $v->studentProfile?->display_name,
                'studentMajor' => $v->studentProfile?->major,
                'schoolValidatedAt' => $v->school_validated_at?->toIso8601String(),
                'adminApprovedAt' => $v->admin_approved_at?->toIso8601String(),
            ])->values(),
            'meta' => [
                'currentPage' => $verifications->currentPage(),
                'perPage' => $verifications->perPage(),
                'total' => $verifications->total(),
                'lastPage' => $verifications->lastPage(),
            ],
        ]);
    }
}