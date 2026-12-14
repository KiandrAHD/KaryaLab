<?php

namespace App\Http\Resources;

use Illuminate\Http\Request;

/** @mixin \App\Models\AppNotification */
class NotificationResource extends BaseResource
{
    public function toArray(Request $request): array
    {
        return [
            'id' => $this->id,
            'targetRole' => $this->target_role ?? $request->user()?->primaryRole() ?? 'visitor',
            'title' => $this->title,
            'body' => (string) $this->body,
            'createdAt' => $this->created_at?->toIso8601String(),
            'read' => $this->read_at !== null,
        ];
    }
}
