<?php

namespace App\Http\Resources;

use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;

/** @mixin \App\Models\PartnerOrganization */
class PartnerOrganizationResource extends JsonResource
{
    public function toArray(Request $request): array
    {
        return [
            'id' => $this->id,
            'name' => $this->name,
            'sector' => $this->sector,
            'location' => $this->location,
            'description' => $this->description,
            'verification_status' => $this->verification_status,
            'account_status' => $this->account_status,
            'verified_at' => $this->verified_at?->toIso8601String(),
        ];
    }
}
