<?php

namespace App\Support;

use App\Models\CollaborationRequest;
use App\Models\PartnerOrganization;
use App\Models\Project;
use App\Models\StudentProfile;
use App\Models\User;

/**
 * Port dari src/domain/guards.ts. Satu-satunya sumber aturan bisnis
 * yang membatasi aksi domain; controller tidak menduplikasi logika ini.
 */
class DomainGuard
{
    public static function canStudentSubmitProject(?StudentProfile $profile): GuardResult
    {
        if ($profile === null) {
            return GuardResult::deny('Profil siswa tidak ditemukan.');
        }
        if ($profile->user?->email_verified_at === null) {
            return GuardResult::deny('Email siswa belum diverifikasi.');
        }
        $status = $profile->latestVerification?->status ?? 'Awaiting School Validation';
        if ($status !== 'Approved') {
            return GuardResult::deny("Status verifikasi siswa masih \"{$status}\". Publikasi karya terbuka setelah validasi sekolah dan persetujuan akhir Admin.");
        }
        if ($profile->user?->account_status !== 'Active') {
            return GuardResult::deny("Status akun \"{$profile->user?->account_status}\" tidak dapat mengirim karya.");
        }

        return GuardResult::allow('Akun siswa aktif dan terverifikasi penuh.');
    }

    public static function canAdminFinalApproveStudent(?StudentProfile $profile): GuardResult
    {
        if ($profile === null) {
            return GuardResult::deny('Profil siswa tidak ditemukan.');
        }
        if ($profile->user?->email_verified_at === null) {
            return GuardResult::deny('Email siswa belum terverifikasi.');
        }
        if (($profile->latestVerification?->status ?? '') !== 'Awaiting Final Approval') {
            return GuardResult::deny('Persetujuan akhir Admin tidak dapat melompati validasi School Verifier.');
        }

        return GuardResult::allow('Validasi sekolah selesai, siap ditinjau Admin.');
    }

    public static function canPartnerSubmitNeedOrCollaboration(?PartnerOrganization $organization): GuardResult
    {
        if ($organization === null) {
            return GuardResult::deny('Organisasi mitra tidak ditemukan.');
        }
        if ($organization->account_status !== 'Active') {
            return GuardResult::deny("Akun mitra berstatus \"{$organization->account_status}\".");
        }
        if ($organization->verification_status !== 'Verified') {
            return GuardResult::deny("Status organisasi masih \"{$organization->verification_status}\". Hanya mitra terverifikasi yang dapat mempublikasikan kebutuhan atau mengajukan kolaborasi.");
        }

        return GuardResult::allow('Organisasi mitra terverifikasi.');
    }

    public static function canAuthorizeCollaboration(CollaborationRequest $request): GuardResult
    {
        $hasActive = $request->consents()
            ->whereNull('revoked_at')
            ->where('expires_at', '>', now())
            ->whereHas('permissions')
            ->exists();

        if (! $hasActive) {
            return GuardResult::deny('Kolaborasi tidak dapat berstatus Authorized sebelum catatan persetujuan hak (Consent Record) aktif direkam.');
        }

        return GuardResult::allow('Consent record aktif ditemukan.');
    }

    public static function isStudent(User $user): bool
    {
        return $user->hasRole('student');
    }
}
