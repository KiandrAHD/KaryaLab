<?php

namespace App\Http\Controllers\Api;

use App\Enums\UserRole;
use App\Http\Controllers\Controller;
use App\Http\Requests\Auth\LoginRequest;
use App\Http\Requests\Auth\RegisterPartnerRequest;
use App\Http\Requests\Auth\RegisterStudentRequest;
use App\Http\Resources\UserResource;
use App\Models\PartnerOrganization;
use App\Models\PartnerRepresentative;
use App\Models\Role;
use App\Models\StudentProfile;
use App\Models\User;
use App\Services\AuditService;
use App\Services\NotificationService;
use Illuminate\Auth\Events\PasswordReset;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Hash;
use Illuminate\Support\Facades\Password;
use Illuminate\Support\Facades\RateLimiter;
use Illuminate\Validation\ValidationException;

class AuthController extends Controller
{
    public function __construct(
        private readonly AuditService $audit,
        private readonly NotificationService $notifications,
    ) {}

    /**
     * Registrasi SPA langsung membuka sesi web, sehingga klien dapat masuk ke
     * workspace tanpa langkah login tambahan.
     */
    private function loginAfterRegistration(User $user): void
    {
        if (request()->hasSession()) {
            request()->session()->regenerate();
        }

        auth()->guard('web')->login($user);
    }

    public function registerStudent(RegisterStudentRequest $request): JsonResponse
    {
        $data = $request->validated();

        $user = DB::transaction(function () use ($data) {
            $user = User::create([
                'name' => $data['name'],
                'email' => $data['email'],
                'password' => $data['password'],
                'account_status' => 'Pending',
            ]);
            $user->roles()->attach(Role::firstOrCreate(
                ['name' => UserRole::Student->value],
                ['label' => UserRole::Student->label()],
            ));

            $profile = $user->studentProfile()->create([
                'display_name' => $data['display_name'],
                'major' => $data['major'],
                'grade' => $data['grade'],
                'graduation_year' => $data['graduation_year'] ?? now()->year,
                'bio' => $data['bio'] ?? null,
                'school_reference_code' => $data['school_reference_code'],
            ]);

            $profile->verifications()->create([
                'status' => 'Awaiting School Validation',
                'note' => 'Menunggu validasi sekolah.',
            ]);

            return $user;
        });

        $this->audit->record($user, 'user', $user->id, $data['display_name'], 'Mendaftar sebagai siswa', 'Sukses', 'Registrasi siswa');

        $this->notifications->toRole(
            UserRole::SchoolVerifier,
            'Validasi siswa baru',
            "{$data['display_name']} ({$data['major']}) menunggu validasi sekolah.",
        );

        $user->sendEmailVerificationNotification();
        $this->loginAfterRegistration($user);

        return response()->json([
            'user' => new UserResource($user->load('studentProfile.latestVerification', 'roles.permissions')),
        ], 201);
    }

    public function registerPartner(RegisterPartnerRequest $request): JsonResponse
    {
        $data = $request->validated();

        $user = DB::transaction(function () use ($data) {
            $user = User::create([
                'name' => $data['name'],
                'email' => $data['email'],
                'password' => $data['password'],
                'account_status' => 'Active',
            ]);
            $user->roles()->attach(Role::firstOrCreate(
                ['name' => UserRole::Partner->value],
                ['label' => UserRole::Partner->label()],
            ));

            $organization = PartnerOrganization::create([
                'name' => $data['organization_name'],
                'sector' => $data['sector'],
                'location' => $data['location'],
                'description' => $data['description'] ?? null,
                'evidence_summary' => $data['evidence_summary'] ?? null,
                'verification_status' => 'Pending Review',
            ]);

            $organization->representatives()->create([
                'user_id' => $user->id,
                'name' => $data['representative_name'],
                'role' => $data['representative_role'],
                'email' => $data['email'],
                'is_primary' => true,
            ]);

            $organization->verifications()->create([
                'status' => 'Pending Review',
                'note' => 'Menunggu peninjauan verifikasi mitra.',
            ]);

            return $user;
        });

        $this->audit->record($user, 'partner_organization', $user->id, $data['organization_name'], 'Mendaftar sebagai mitra', 'Sukses', 'Registrasi mitra');

        $this->notifications->toRole(
            UserRole::Admin,
            'Mitra baru menunggu verifikasi',
            "{$data['organization_name']} mendaftar sebagai mitra.",
        );

        $user->sendEmailVerificationNotification();
        $this->loginAfterRegistration($user);

        return response()->json([
            'user' => new UserResource($user->load('partnerRepresentative.organization', 'roles.permissions')),
        ], 201);
    }

    public function login(LoginRequest $request): JsonResponse
    {
        $data = $request->validated();
        $key = 'login:'.mb_strtolower($data['email']).'|'.$request->ip();

        if (RateLimiter::tooManyAttempts($key, 5)) {
            $seconds = RateLimiter::availableIn($key);

            throw ValidationException::withMessages([
                'email' => "Terlalu banyak percobaan masuk. Coba lagi dalam {$seconds} detik.",
            ]);
        }

        $user = User::where('email', $data['email'])->first();

        if (! $user || ! Hash::check($data['password'], $user->password)) {
            RateLimiter::hit($key, 60);

            throw ValidationException::withMessages([
                'email' => 'Email atau password salah.',
            ]);
        }

        if ($user->account_status === 'Suspended') {
            abort(403, 'Akun Anda ditangguhkan. Hubungi platform admin.');
        }

        RateLimiter::clear($key);

        if ($request->hasSession()) {
            $request->session()->regenerate();
        }
        auth()->guard('web')->login($user);

        $user->load('roles.permissions', 'studentProfile.latestVerification', 'partnerRepresentative.organization');

        return response()->json(['user' => new UserResource($user)]);
    }

    public function user(Request $request): JsonResponse
    {
        $user = $request->user()->load('roles.permissions', 'studentProfile.latestVerification', 'partnerRepresentative.organization');

        return response()->json(['user' => new UserResource($user)]);
    }

    public function logout(Request $request): JsonResponse
    {
        auth()->guard('web')->logout();
        if ($request->hasSession()) {
            $request->session()->invalidate();
            $request->session()->regenerateToken();
        }

        return response()->json(null, 204);
    }

    public function verifyEmail(Request $request, string $id, string $hash): JsonResponse
    {
        $user = User::findOrFail($id);

        if (! hash_equals($hash, sha1($user->getEmailForVerification()))) {
            abort(403, 'Tautan verifikasi tidak valid.');
        }

        if (! $user->hasVerifiedEmail()) {
            $user->markEmailAsVerified();
            event(new \Illuminate\Auth\Events\Verified($user));
        }

        return response()->json(['verified' => true]);
    }

    public function resendVerification(Request $request): JsonResponse
    {
        $user = $request->user();

        if ($user->hasVerifiedEmail()) {
            return response()->json(['message' => 'Email sudah terverifikasi.']);
        }

        $user->sendEmailVerificationNotification();

        return response()->json(['message' => 'Tautan verifikasi telah dikirim ulang.']);
    }

    public function forgotPassword(Request $request): JsonResponse
    {
        $request->validate(['email' => ['required', 'string', 'email']]);

        Password::sendResetLink($request->only('email'));

        return response()->json(['message' => 'Jika email terdaftar, tautan reset telah dikirim.']);
    }

    public function resetPassword(Request $request): JsonResponse
    {
        $data = $request->validate([
            'email' => ['required', 'string', 'email'],
            'token' => ['required', 'string'],
            'password' => ['required', 'confirmed', \Illuminate\Validation\Rules\Password::min(8)->letters()->mixedCase()->numbers()],
        ]);

        $status = Password::reset($data, function (User $user, string $password) {
            $user->forceFill(['password' => Hash::make($password)])->save();
            event(new PasswordReset($user));
        });

        if ($status !== Password::PASSWORD_RESET) {
            throw ValidationException::withMessages([
                'email' => 'Token reset tidak valid atau sudah kedaluwarsa.',
            ]);
        }

        return response()->json(['message' => 'Password berhasil diperbarui.']);
    }
}
