<?php

namespace Tests\Feature;

use App\Models\Role;
use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\Route;
use Tests\TestCase;

class RbacTest extends TestCase
{
    use RefreshDatabase;

    protected function setUp(): void
    {
        parent::setUp();

        // Route probe: hanya tersedia selama test untuk memverifikasi middleware.
        Route::middleware(['api', 'auth:sanctum', 'role:admin'])->get('/api/_probe/admin', fn () => ['ok' => true]);
        Route::middleware(['api', 'auth:sanctum', 'role:admin'])->post('/api/_probe/admin', fn () => ['ok' => true]);
        Route::middleware(['api', 'auth:sanctum', 'permission:readiness.review'])->get('/api/_probe/curator', fn () => ['ok' => true]);
    }

    private function userWithRole(string $roleName): User
    {
        $user = User::create([
            'name' => 'User '.$roleName,
            'email' => $roleName.'-'.uniqid().'@karyalab.test',
            'password' => 'Password123!',
            'account_status' => 'Active',
            'email_verified_at' => now(),
        ]);
        $user->roles()->attach(Role::firstOrCreate(['name' => $roleName], ['label' => $roleName]));

        return $user;
    }

    public function test_guest_cannot_access_protected_route(): void
    {
        $this->getJson('/api/_probe/admin')->assertUnauthorized();
    }

    public function test_student_is_forbidden_from_admin_route(): void
    {
        $this->actingAs($this->userWithRole('student'))
            ->getJson('/api/_probe/admin')
            ->assertForbidden();
    }

    public function test_admin_can_access_admin_route(): void
    {
        $this->actingAs($this->userWithRole('admin'))
            ->getJson('/api/_probe/admin')
            ->assertOk();
    }

    public function test_curator_permission_grants_access_but_student_permission_does_not(): void
    {
        $this->seed(\Database\Seeders\RolePermissionSeeder::class);

        $this->actingAs($this->userWithRole('curator'))
            ->getJson('/api/_probe/curator')
            ->assertOk();

        $this->actingAs($this->userWithRole('student'))
            ->getJson('/api/_probe/curator')
            ->assertForbidden();
    }

    public function test_role_claimed_in_request_body_is_ignored(): void
    {
        $student = $this->userWithRole('student');

        $this->actingAs($student)
            ->getJson('/api/_probe/admin?role=admin', ['X-Role' => 'admin'])
            ->assertForbidden();

        $this->postJson('/api/_probe/admin', ['role' => 'admin'])->assertForbidden();
    }

    public function test_suspended_account_is_blocked_even_with_admin_role(): void
    {
        $admin = $this->userWithRole('admin');
        $admin->update(['account_status' => 'Suspended']);

        $this->actingAs($admin->fresh())
            ->getJson('/api/_probe/admin')
            ->assertForbidden();
    }
}
