<?php

namespace Database\Seeders;

use App\Enums\UserRole;
use App\Models\PartnerOrganization;
use App\Models\Role;
use App\Models\StudentProfile;
use App\Models\User;
use Illuminate\Database\Seeder;
use Illuminate\Support\Facades\Hash;

/**
 * Akun demo lokal. Password diambil dari DEMO_SEED_PASSWORD (default hanya untuk
 * pengembangan lokal). Jangan dipakai di produksi.
 */
class DemoAccountsSeeder extends Seeder
{
    public function run(): void
    {
        $password = Hash::make(env('DEMO_SEED_PASSWORD', 'KaryaLab#2026'));

        $make = function (string $name, string $email, UserRole $role, string $status = 'Active') use ($password): User {
            $user = User::updateOrCreate(['email' => $email], [
                'name' => $name,
                'password' => $password,
                'account_status' => $status,
                'email_verified_at' => now(),
            ]);
            $user->roles()->syncWithoutDetaching([Role::where('name', $role->value)->firstOrFail()->id]);

            return $user;
        };

        $admin = $make('Admin KaryaLab', 'admin@karyalab.test', UserRole::Admin);
        $verifier = $make('Verifikator Sekolah', 'verifier@karyalab.test', UserRole::SchoolVerifier);
        $make('Kurator Readiness', 'curator@karyalab.test', UserRole::Curator);

        $student = $make('Ayu Pratama', 'student@karyalab.test', UserRole::Student, 'Active');
        $profile = StudentProfile::updateOrCreate(['user_id' => $student->id], [
            'display_name' => 'Ayu Pratama',
            'major' => 'XI PPLG',
            'grade' => 'Kelas 11',
            'graduation_year' => now()->year + 1,
            'bio' => 'Siswa pengembang aplikasi produktivitas sekolah.',
            'school_reference_code' => 'SMK-TELKOM-2026-001',
        ]);
        if ($profile->verifications()->count() === 0) {
            $profile->verifications()->create([
                'status' => 'Approved',
                'note' => 'Terverifikasi sekolah dan disetujui admin (data demo).',
                'school_validated_by' => $verifier->id,
                'school_validated_at' => now(),
                'admin_approved_by' => $admin->id,
                'admin_approved_at' => now(),
            ]);
        }

        $partner = $make('Rina Wati', 'partner@karyalab.test', UserRole::Partner);
        $organization = PartnerOrganization::updateOrCreate(['name' => 'UMKM Kopi Banyumas'], [
            'sector' => 'Industri Pangan UMKM',
            'location' => 'Purwokerto, Banyumas',
            'description' => 'Kedai kopi lokal yang ingin mendigitalkan pencatatan stok.',
            'evidence_summary' => 'NIB, foto usaha, dan laporan penjualan sederhana.',
            'account_status' => 'Active',
            'verification_status' => 'Verified',
            'verified_at' => now(),
        ]);
        $organization->representatives()->updateOrCreate(
            ['user_id' => $partner->id],
            ['name' => 'Rina Wati', 'role' => 'Pemilik', 'email' => $partner->email, 'is_primary' => true],
        );
        if ($organization->verifications()->count() === 0) {
            $organization->verifications()->create([
                'status' => 'Verified',
                'note' => 'Verifikasi dokumen usaha lengkap (data demo).',
                'reviewed_by' => $admin->id,
                'reviewed_at' => now(),
            ]);
        }
    }
}
