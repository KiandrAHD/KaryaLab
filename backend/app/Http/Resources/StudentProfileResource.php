<?php

namespace App\Http\Resources;

use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;

/** @mixin \App\Models\StudentProfile */
class StudentProfileResource extends JsonResource
{
    public function toArray(Request $request): array
    {
        return [
            'id' => $this->id,
            'display_name' => $this->display_name,
            'major' => $this->major,
            'grade' => $this->grade,
            'graduation_year' => $this->graduation_year,
            'bio' => $this->show_bio_public || $request->user()?->id === $this->user_id ? $this->bio : null,
            'show_bio_public' => $this->show_bio_public,
            'show_major_public' => $this->show_major_public,
            'require_guardian_consent_for_external' => $this->require_guardian_consent_for_external,
            'verification_status' => $this->whenLoaded('latestVerification', fn () => $this->latestVerification?->status),
        ];
    }
}
