<?php

namespace App\Http\Resources;

use Illuminate\Http\Request;

/** @mixin \App\Models\AuditLog */
class AuditLogResource extends BaseResource
{
    public function toArray(Request $request): array
    {
        return [
            'id' => $this->id,
            'occurredAt' => $this->occurred_at?->toIso8601String(),
            'actorName' => $this->actor_name,
            'actorRole' => $this->actor_role,
            'objectType' => $this->object_type,
            'objectId' => $this->object_id,
            'objectLabel' => $this->object_label,
            'action' => $this->action,
            'outcome' => $this->outcome,
            'reason' => (string) $this->reason,
        ];
    }
}
