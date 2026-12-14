<?php

namespace Tests\Concerns;

use App\Enums\AccountStatus;
use App\Enums\NeedStatus;
use App\Enums\PartnerVerificationStatus;
use App\Enums\ProjectStatus;
use App\Enums\ReadinessStatus;
use App\Models\Category;
use App\Models\PartnerNeed;
use App\Models\PartnerOrganization;
use App\Models\PartnerRepresentative;
use App\Models\Project;
use App\Models\Role;
use App\Models\StudentProfile;
use App\Models\User;
use Illuminate\Support\Facades\Hash;

/**
 * Fixture builder bersama untuk test domain. Membuat entitas nyata di database
 * pengujian (bukan mock) agar authorization & relasi teruji sungguhan.
 */
trait BuildsDomainFixtures
{
    private bool $referenceDataSeeded = false;

    /**
     * Data referensi (role+permission & kategori katalog) harus berasal dari seeder
     * asli, bukan dibuat manual, agar middleware permission teruji sebagaimana produksi.
     */
    private function seedReferenceData(): void
    {
        if ($this->referenceDataSeeded) {
            return;
        }

        $this->referenceDataSeeded = true;

        $this->seed([
            \Database\Seeders\RolePermissionSeeder::class,
            \Database\Seeders\CatalogSeeder::class,
        ]);
    }

    protected function roleId(string $name): string
    {
        $this->seedReferenceData();

        return Role::where('name', $name)->value('id')
            ?? Role::firstOrCreate(['name' => $name], ['label' => $name])->id;
    }

    protected function userWithRole(string $role, array $attributes = []): User
    {
        $user = User::create(array_merge([
            'name' => 'Test '.$role,
            'email' => $role.'-'.uniqid().'@karyalab.test',
            'password' => 'Password123!',
            'account_status' => AccountStatus::Active->value,
            'email_verified_at' => now(),
        ], $attributes));

        $user->roles()->attach($this->roleId($role));

        return $user->fresh(['roles.permissions']);
    }

    protected function admin(): User
    {
        return $this->userWithRole('admin');
    }

    protected function verifier(): User
    {
        return $this->userWithRole('school_verifier');
    }

    protected function curator(): User
    {
        return $this->userWithRole('curator');
    }

    /**
     * @param  array<string, mixed>  $profileAttributes
     */
    protected function student(array $profileAttributes = [], string $verificationStatus = 'Awaiting School Validation'): User
    {
        $user = $this->userWithRole('student');
        $profile = StudentProfile::create(array_merge([
            'user_id' => $user->id,
            'display_name' => 'Siswa '.uniqid(),
            'major' => 'XI PPLG',
            'grade' => 'Kelas 11',
            'graduation_year' => now()->year + 1,
            'bio' => 'Bio siswa pengujian.',
            'school_reference_code' => 'REF-'.uniqid(),
        ], $profileAttributes));

        $profile->verifications()->create([
            'status' => $verificationStatus,
            'note' => 'Catatan verifikasi pengujian.',
            ...($verificationStatus === 'Approved' ? [
                'school_validated_at' => now(),
                'admin_approved_at' => now(),
            ] : []),
        ]);

        return $user->fresh(['studentProfile.latestVerification', 'roles.permissions']);
    }

    protected function approvedStudent(): User
    {
        return $this->student([], 'Approved');
    }

    protected function partner(?PartnerOrganization $organization = null): User
    {
        $user = $this->userWithRole('partner');
        $organization ??= PartnerOrganization::create([
            'name' => 'Mitra '.uniqid(),
            'sector' => 'Industri Pangan UMKM',
            'location' => 'Purwokerto, Banyumas',
            'description' => 'Organisasi mitra pengujian.',
            'evidence_summary' => 'Bukti usaha pengujian.',
            'account_status' => AccountStatus::Active->value,
            'verification_status' => PartnerVerificationStatus::PendingReview->value,
        ]);

        PartnerRepresentative::create([
            'partner_organization_id' => $organization->id,
            'user_id' => $user->id,
            'name' => $user->name,
            'role' => 'Pemilik',
            'email' => $user->email,
            'is_primary' => true,
        ]);

        if ($organization->verifications()->count() === 0) {
            $organization->verifications()->create([
                'status' => $organization->verification_status,
                'note' => 'Verifikasi awal pengujian.',
            ]);
        }

        return $user->fresh(['partnerRepresentative.organization', 'roles.permissions']);
    }

    protected function verifiedPartner(): User
    {
        $organization = PartnerOrganization::create([
            'name' => 'Mitra Terverifikasi '.uniqid(),
            'sector' => 'Industri Pangan UMKM',
            'location' => 'Purwokerto, Banyumas',
            'description' => 'Organisasi mitra terverifikasi pengujian.',
            'evidence_summary' => 'Bukti usaha lengkap.',
            'account_status' => AccountStatus::Active->value,
            'verification_status' => PartnerVerificationStatus::Verified->value,
            'verified_at' => now(),
        ]);

        return $this->partner($organization);
    }

    protected function categoryId(string $id = 'software'): string
    {
        $this->seedReferenceData();

        return Category::firstOrCreate(['id' => $id], [
            'name' => 'Software & Aplikasi',
            'requires_repository' => false,
            'curator_focus' => 'Pengujian fitur inti.',
            'position' => 0,
        ])->id;
    }

    /**
     * @param  array<string, mixed>  $attributes
     */
    protected function publishedProject(User $owner, array $attributes = []): Project
    {
        $project = Project::create(array_merge([
            'slug' => 'karya-'.uniqid(),
            'title' => 'Karya Uji '.uniqid(),
            'tagline' => 'Tagline karya pengujian.',
            'ownership_type' => 'individual',
            'owner_user_id' => $owner->id,
            'project_leader_user_id' => $owner->id,
            'owner_display_name' => $owner->studentProfile?->display_name ?? $owner->name,
            'project_leader_name' => $owner->name,
            'major' => 'XI PPLG',
            'year' => (int) now()->year,
            'category_id' => $this->categoryId(),
            'problem_statement' => 'Masalah stok bahan baku UMKM pengujian.',
            'solution_summary' => 'Solusi pencatatan stok dan antrean pesanan pengujian.',
            'target_users' => 'Pelaku UMKM dan pembeli lokal',
            'unique_value' => 'Sederhana dan dapat dipakai di ponsel.',
            'technologies' => ['Laravel', 'MySQL'],
            'documentation_summary' => 'Dokumentasi pengujian lengkap.',
            'ip_ownership_statement' => 'Hak cipta pada pencipta.',
            'ip_third_party_assets' => 'Tidak ada aset pihak ketiga.',
            'ip_default_rights_notice' => 'Publikasi tidak mengalihkan hak cipta.',
            'self_readiness_level' => 5,
            'self_evidence_summary' => 'Bukti mandiri pengujian terperinci.',
            'verified_readiness_level' => null,
            'readiness_status' => ReadinessStatus::PendingCuratorReview->value,
            'status' => ProjectStatus::Published->value,
            'published_at' => now(),
            'is_demo_sample' => false,
        ], $attributes));

        $project->contributors()->create([
            'user_id' => $owner->id,
            'display_name' => $project->owner_display_name,
            'major' => $project->major,
            'project_role' => 'Project Owner',
            'contribution_summary' => 'Pemilik dan perancang inti.',
            'confirmed_by_contributor' => true,
            'active' => true,
        ]);

        $project->readinessReviews()->create([
            'kind' => 'self_assessment',
            'level' => $project->self_readiness_level,
            'rubric_version' => 'KL-RL-0.9',
            'actor_user_id' => $owner->id,
            'actor_name' => $project->owner_display_name,
            'actor_role' => 'student',
            'feedback' => 'Self-assessment pengujian.',
        ]);

        return $project->fresh(['category', 'tags', 'contributors', 'readinessReviews']);
    }

    protected function publishedNeed(User $partnerUser, array $attributes = []): PartnerNeed
    {
        $organization = $partnerUser->partnerOrganization();

        $need = PartnerNeed::create(array_merge([
            'partner_organization_id' => $organization->id,
            'created_by' => $partnerUser->id,
            'title' => 'Kebutuhan Uji '.uniqid(),
            'problem_statement' => 'Masalah pencatatan stok bahan baku pengujian.',
            'current_condition' => 'Pencatatan manual.',
            'business_impact' => 'Produksi tertunda.',
            'expected_outcome' => 'Pencatatan harian sederhana.',
            'category_id' => $this->categoryId(),
            'target_users' => 'Pelaku UMKM dan pembeli lokal',
            'priority' => 'Tinggi',
            'estimated_timeline' => '2 bulan',
            'min_readiness_level' => 4,
            'collaboration_readiness' => 'Siap uji coba.',
            'status' => NeedStatus::Published->value,
            'published_at' => now(),
            'is_demo_sample' => false,
        ], $attributes));

        $need->capabilities()->create(['capability' => 'pencatatan stok masuk keluar']);
        $need->technologies()->create(['technology' => 'Laravel']);

        return $need->fresh(['organization', 'category', 'capabilities', 'technologies']);
    }
}