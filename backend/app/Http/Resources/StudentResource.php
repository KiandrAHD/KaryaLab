<?php

namespace App\Http\Resources;

use Illuminate\Http\Request;

/** @mixin \App\Models\StudentProfile */
class StudentResource extends BaseResource
{
    public function toArray(Request $request): array
    {
        $viewer = $request->user();
        $isSelf = $viewer !== null && $viewer->id === $this->user_id;
        $canSeePrivate = $isSelf || $this->viewerIsStaff($request);
        $verification = $this->latestVerification;

        return [
            'id' => $this->user_id,
            // Verifier & admin memakai id profil (bukan user) untuk route decision.
            'profileId' => $this->id,
            'displayName' => $this->display_name,
            'major' => $this->show_major_public || $canSeePrivate ? $this->major : '',
            'grade' => $this->grade,
            'graduationYear' => (int) $this->graduation_year,
            'bio' => $this->show_bio_public || $canSeePrivate ? (string) $this->bio : '',
            'privateEmail' => $canSeePrivate ? $this->user?->email : '',
            'schoolReferenceCode' => $canSeePrivate ? $this->school_reference_code : '',
            'emailStatus' => $this->user?->email_verified_at ? 'Verified' : 'Unverified',
            'accountStatus' => $this->user?->account_status ?? 'Pending',
            'verificationStatus' => $verification?->status ?? 'Awaiting School Validation',
            'verificationNote' => $verification?->note,
            'schoolValidatedBy' => $verification?->school_validated_by,
            'schoolValidatedAt' => $verification?->school_validated_at?->toIso8601String(),
            'adminApprovedBy' => $verification?->admin_approved_by,
            'adminApprovedAt' => $verification?->admin_approved_at?->toIso8601String(),
            'privacySettings' => [
                'showBioPublic' => (bool) $this->show_bio_public,
                'showMajorPublic' => (bool) $this->show_major_public,
                'requireGuardianConsentForExternal' => (bool) $this->require_guardian_consent_for_external,
            ],
        ];
    }
}
