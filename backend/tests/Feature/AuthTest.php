<?php

namespace Tests\Feature;

use App\Models\Role;
use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\Hash;
use Illuminate\Support\Facades\Notification;
use Illuminate\Support\Facades\URL;
use Illuminate\Auth\Notifications\ResetPassword;
use Illuminate\Auth\Notifications\VerifyEmail;
use Tests\TestCase;

class AuthTest extends TestCase
{
    use RefreshDatabase;

    private function role(string $name): Role
    {
        return Role::firstOrCreate(['name' => $name], ['label' => ucfirst($name)]);
    }

    private function userWithRole(string $role, array $attributes = []): User
    {
        $user = User::create(array_merge([
            'name' => 'Test '.$role,
            'email' => $role.'-'.uniqid().'@karyalab.test',
            'password' => 'Password123!',
            'account_status' => 'Active',
            'email_verified_at' => now(),
        ], $attributes));
        $user->roles()->attach($this->role($role));

        return $user;
    }

    public function test_student_can_register_with_real_password_and_gets_pending_verification(): void
    {
        Notification::fake();

        $response = $this->postJson('/api/auth/register/student', [
            'name' => 'Ayu Pratama',
            'email' => 'ayu@karyalab.test',
            'password' => 'Password123!',
            'password_confirmation' => 'Password123!',
            'display_name' => 'Ayu Pratama',
            'major' => 'XI PPLG',
            'grade' => 'Kelas 11',
            'school_reference_code' => 'SMK-TELKOM-2026-001',
            'bio' => 'Siswa pengembang aplikasi.',
        ]);

        $response->assertCreated()
            ->assertJsonPath('user.email', 'ayu@karyalab.test')
            ->assertJsonPath('user.account_status', 'Pending')
            ->assertJsonPath('user.email_verified', false)
            // Resource domain memakai camelCase agar konsisten dengan tipe frontend.
            ->assertJsonPath('user.student_profile.displayName', 'Ayu Pratama')
            ->assertJsonPath('user.student_profile.verificationStatus', 'Awaiting School Validation');

        $this->assertDatabaseHas('users', [
            'email' => 'ayu@karyalab.test',
            'account_status' => 'Pending',
        ]);
        $this->assertDatabaseHas('student_profiles', [
            'display_name' => 'Ayu Pratama',
            'major' => 'XI PPLG',
        ]);
        $this->assertDatabaseHas('student_verifications', [
            'status' => 'Awaiting School Validation',
        ]);

        $user = User::where('email', 'ayu@karyalab.test')->firstOrFail();
        $this->assertTrue(Hash::check('Password123!', $user->password));
        $this->assertFalse($user->hasRole('admin'));
        $this->assertTrue($user->hasRole('student'));
        Notification::assertSentTo($user, VerifyEmail::class);

        // Registrasi SPA membuka sesi web langsung.
        $this->assertAuthenticatedAs($user);
        $this->getJson('/api/auth/user')->assertOk()->assertJsonPath('user.email', 'ayu@karyalab.test');
    }

    public function test_registration_rejects_duplicate_email_and_weak_password(): void
    {
        $this->userWithRole('student', ['email' => 'taken@karyalab.test']);

        $this->postJson('/api/auth/register/student', [
            'name' => 'Duplicate',
            'email' => 'taken@karyalab.test',
            'password' => '123',
            'password_confirmation' => '123',
            'display_name' => 'Duplicate',
            'major' => 'XI PPLG',
            'grade' => 'Kelas 11',
            'school_reference_code' => 'SMK-001',
        ])->assertStatus(422)
            ->assertJsonValidationErrors(['email', 'password']);
    }

    public function test_partner_registration_creates_organization_pending_review(): void
    {
        Notification::fake();

        $response = $this->postJson('/api/auth/register/partner', [
            'name' => 'Rina Wati',
            'email' => 'rina@umkm.test',
            'password' => 'Password123!',
            'password_confirmation' => 'Password123!',
            'organization_name' => 'UMKM Kopi Banyumas',
            'sector' => 'Industri Pangan UMKM',
            'location' => 'Purwokerto, Banyumas',
            'representative_name' => 'Rina Wati',
            'representative_role' => 'Pemilik',
            'description' => 'Kedai kopi lokal.',
            'evidence_summary' => 'NIB dan foto usaha.',
        ]);

        $response->assertCreated()
            ->assertJsonPath('user.primary_role', 'partner');

        $this->assertDatabaseHas('partner_organizations', [
            'name' => 'UMKM Kopi Banyumas',
            'verification_status' => 'Pending Review',
        ]);
        $this->assertDatabaseHas('partner_representatives', [
            'name' => 'Rina Wati',
            'email' => 'rina@umkm.test',
        ]);

        $user = User::where('email', 'rina@umkm.test')->firstOrFail();
        $this->assertTrue($user->hasRole('partner'));
        $this->assertNull($user->studentProfile);
    }

    public function test_login_creates_session_and_returns_role_from_database(): void
    {
        $student = $this->userWithRole('student');

        $this->withHeader('Origin', 'http://localhost:5173')
            ->postJson('/api/auth/login', [
                'email' => $student->email,
                'password' => 'Password123!',
            ])
            ->assertOk()
            ->assertJsonPath('user.id', $student->id)
            ->assertJsonPath('user.primary_role', 'student')
            ->assertJsonPath('user.roles.0', 'student');

        $this->assertAuthenticatedAs($student);
    }

    public function test_login_rejects_invalid_credentials_and_suspended_accounts(): void
    {
        $student = $this->userWithRole('student');

        $this->postJson('/api/auth/login', [
            'email' => $student->email,
            'password' => 'WrongPassword!',
        ])->assertStatus(422)->assertJsonValidationErrors('email');

        $suspended = $this->userWithRole('student', [
            'email' => 'suspended@karyalab.test',
            'account_status' => 'Suspended',
        ]);

        $this->postJson('/api/auth/login', [
            'email' => $suspended->email,
            'password' => 'Password123!',
        ])->assertForbidden();

        $this->assertGuest();
    }

    public function test_authenticated_user_endpoint_requires_session(): void
    {
        $this->getJson('/api/auth/user')->assertUnauthorized();

        $student = $this->userWithRole('student');

        $this->actingAs($student)
            ->getJson('/api/auth/user')
            ->assertOk()
            ->assertJsonPath('user.email', $student->email);
    }

    public function test_logout_invalidates_session(): void
    {
        $student = $this->userWithRole('student');

        $this->postJson('/api/auth/login', [
            'email' => $student->email,
            'password' => 'Password123!',
        ])->assertOk();

        $this->assertAuthenticatedAs($student);

        $this->postJson('/api/auth/logout')->assertNoContent();
        // Session cookie telah dihapus dari browser; tanpa cookie ini user tidak dikenali.
        $this->app['auth']->forgetGuards();
        $this->assertGuest();

        $this->getJson('/api/auth/user')->assertUnauthorized();
    }

    public function test_email_verification_signed_link_verifies_user(): void
    {
        Notification::fake();

        $student = $this->userWithRole('student', [
            'email' => 'verify@karyalab.test',
            'email_verified_at' => null,
        ]);

        $url = URL::temporarySignedRoute('verification.verify', now()->addMinutes(60), [
            'id' => $student->id,
            'hash' => sha1($student->email),
        ]);

        $this->getJson($url)
            ->assertOk()
            ->assertJsonPath('verified', true);

        $this->assertNotNull($student->fresh()->email_verified_at);
    }

    public function test_email_verification_rejects_invalid_signature(): void
    {
        $student = $this->userWithRole('student', ['email_verified_at' => null]);

        $this->getJson('/api/auth/email/verify/'.$student->id.'/'.sha1($student->email))
            ->assertForbidden();

        $this->assertNull($student->fresh()->email_verified_at);
    }

    public function test_can_resend_email_verification(): void
    {
        Notification::fake();

        $student = $this->userWithRole('student', ['email_verified_at' => null]);

        $this->actingAs($student)
            ->postJson('/api/auth/email/verification-notification')
            ->assertOk();

        Notification::assertSentTo($student, VerifyEmail::class);
    }

    public function test_password_reset_flow_updates_password_with_valid_token(): void
    {
        Notification::fake();

        $student = $this->userWithRole('student', ['email' => 'reset@karyalab.test']);

        $this->postJson('/api/auth/forgot-password', ['email' => 'reset@karyalab.test'])
            ->assertOk();

        $token = null;
        Notification::assertSentTo($student, ResetPassword::class, function ($notification) use ($student, &$token) {
            $token = $notification->token;

            return true;
        });

        $this->postJson('/api/auth/reset-password', [
            'email' => 'reset@karyalab.test',
            'token' => $token,
            'password' => 'NewPassword123!',
            'password_confirmation' => 'NewPassword123!',
        ])->assertOk();

        $this->assertTrue(Hash::check('NewPassword123!', $student->fresh()->password));
    }

    public function test_forgot_password_does_not_reveal_unknown_email(): void
    {
        Notification::fake();

        $this->postJson('/api/auth/forgot-password', ['email' => 'nobody@karyalab.test'])
            ->assertOk()
            ->assertJsonPath('message', 'Jika email terdaftar, tautan reset telah dikirim.');
    }

    public function test_registration_must_use_strong_password(): void
    {
        $this->postJson('/api/auth/register/student', [
            'name' => 'Weak',
            'email' => 'weak@karyalab.test',
            'password' => 'password',
            'password_confirmation' => 'password',
            'display_name' => 'Weak',
            'major' => 'XI',
            'grade' => 'Kelas 11',
            'school_reference_code' => 'SMK-002',
        ])->assertStatus(422)->assertJsonValidationErrors('password');
    }
}
