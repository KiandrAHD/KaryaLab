<?php

namespace App\Http\Resources;

use Illuminate\Http\Request;

/** @mixin \App\Models\CollaborationRequest */
class CollaborationResource extends BaseResource
{
    public function toArray(Request $request): array
    {
        return [
            'id' => $this->id,
            'projectId' => $this->project_id,
            'projectTitle' => $this->project?->title ?? '',
            'needId' => $this->need_id,
            'partnerId' => $this->partner_organization_id,
            'partnerName' => $this->organization?->name ?? '',
            'ownerStudentId' => $this->project?->owner_user_id,
            'ownerDisplayName' => $this->project?->owner_display_name ?? '',
            'type' => $this->type,
            'scopeDescription' => (string) $this->scope_description,
            'duration' => (string) $this->duration,
            'commercialTransparency' => (string) $this->commercial_transparency,
            'requestedPermissions' => $this->requested_permissions ?? [],
            'status' => $this->status,
            'createdAt' => $this->created_at?->toIso8601String(),
            'consents' => $this->consents
                ->map(fn ($consent) => new ConsentResource($consent))
                ->values(),
            'history' => $this->history
                ->map(fn ($event) => [
                    'at' => $event->occurred_at?->toIso8601String(),
                    'status' => $event->status,
                    'actor' => $event->actor_name,
                    'note' => (string) $event->note,
                ])->values(),
            'progressNote' => $this->progress_note,
        ];
    }
}
