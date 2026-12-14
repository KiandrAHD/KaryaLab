<?php

namespace App\Http\Resources;

use Illuminate\Http\Request;

/** @mixin \App\Models\PartnerNeed */
class NeedResource extends BaseResource
{
    public function toArray(Request $request): array
    {
        return [
            'id' => $this->id,
            'partnerId' => $this->partner_organization_id,
            'partnerName' => $this->organization?->name ?? '',
            'partnerLocation' => $this->organization?->location ?? '',
            'title' => $this->title,
            'problemStatement' => (string) $this->problem_statement,
            'currentCondition' => (string) $this->current_condition,
            'businessImpact' => (string) $this->business_impact,
            'expectedOutcome' => (string) $this->expected_outcome,
            'requiredCapabilities' => $this->capabilities->pluck('capability')->values(),
            'categoryId' => $this->category_id,
            'targetUsers' => (string) $this->target_users,
            'priority' => $this->priority,
            'estimatedTimeline' => (string) $this->estimated_timeline,
            'preferredTechnologies' => $this->technologies->pluck('technology')->values(),
            'minReadinessLevel' => (int) $this->min_readiness_level,
            'collaborationReadiness' => (string) $this->collaboration_readiness,
            'status' => $this->status,
            'moderationNote' => $this->moderation_note,
            'publishedAt' => $this->published_at?->toIso8601String(),
            'isDemoSample' => (bool) $this->is_demo_sample,
        ];
    }
}
