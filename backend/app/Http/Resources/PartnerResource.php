<?php

namespace App\Http\Resources;

use Illuminate\Http\Request;

/** @mixin \App\Models\PartnerOrganization */
class PartnerResource extends BaseResource
{
    public function toArray(Request $request): array
    {
        $canSeePrivate = $this->viewerIsStaff($request)
            || ($request->user() !== null && $request->user()->partnerOrganization()?->id === $this->id);
        $primary = $this->primaryRepresentative;
        $verification = $this->verifications->first();

        return [
            'id' => $this->id,
            'name' => $this->name,
            'sector' => $this->sector,
            'location' => $this->location,
            'representativeName' => $primary?->name ?? '',
            'representativeRole' => $primary?->role ?? '',
            'privateEmail' => $canSeePrivate ? ($primary?->email ?? '') : '',
            'description' => (string) $this->description,
            'verificationScopeNote' => (string) $this->verification_scope_note,
            'evidenceSummary' => $canSeePrivate ? (string) $this->evidence_summary : '',
            'accountStatus' => $this->account_status,
            'verificationStatus' => $this->verification_status,
            'verificationNote' => $verification?->note,
            'verifiedAt' => $this->verified_at?->toIso8601String(),
        ];
    }
}
