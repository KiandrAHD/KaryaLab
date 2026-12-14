<?php

namespace App\Http\Resources;

use Illuminate\Http\Request;

/** @mixin \App\Models\CollaborationConsent */
class ConsentResource extends BaseResource
{
    public function toArray(Request $request): array
    {
        return [
            'id' => $this->id,
            'collaborationId' => $this->collaboration_request_id,
            'projectId' => $this->project_id,
            'grantorName' => $this->grantor_name,
            'grantorAuthority' => $this->grantor_authority,
            'recipientOrgName' => $this->recipient_org_name,
            'grantedPermissions' => $this->granted_permissions,
            'scopeSummary' => (string) $this->scope_summary,
            'expiresAt' => $this->expires_at?->toIso8601String(),
            'termsVersion' => $this->terms_version,
            'grantedAt' => $this->granted_at?->toIso8601String(),
            'revoked' => $this->revoked_at !== null,
        ];
    }
}
