<?php

namespace App\Http\Resources;

use Illuminate\Http\Request;

/** @mixin \App\Models\AbuseReport */
class AbuseReportResource extends BaseResource
{
    public function toArray(Request $request): array
    {
        return [
            'id' => $this->id,
            'reportedAt' => $this->created_at?->toIso8601String(),
            'reporterRole' => $this->reporter_role,
            'targetType' => $this->target_type,
            'targetId' => $this->target_id,
            'targetLabel' => $this->target_label,
            'category' => $this->category,
            'details' => (string) $this->details,
            'status' => $this->status,
            'resolutionNote' => $this->resolution_note,
        ];
    }
}
