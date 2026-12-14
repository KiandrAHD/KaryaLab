<?php

namespace App\Http\Resources;

use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;

/** @mixin \App\Models\User */
class UserResource extends JsonResource
{
    public function toArray(Request $request): array
    {
        return [
            'id' => $this->id,
            'name' => $this->name,
            'email' => $this->email,
            'account_status' => $this->account_status,
            'email_verified' => $this->email_verified_at !== null,
            'roles' => $this->roleNames(),
            'primary_role' => $this->primaryRole(),
            'permissions' => $this->permissionNames(),
            'student_profile' => $this->whenLoaded('studentProfile', fn () => $this->studentProfile ? new StudentProfileResource($this->studentProfile) : null),
            'partner_organization' => $this->whenLoaded('partnerRepresentative', fn () => $this->partnerRepresentative?->organization
                ? new PartnerOrganizationResource($this->partnerRepresentative->organization)
                : null),
        ];
    }
}
