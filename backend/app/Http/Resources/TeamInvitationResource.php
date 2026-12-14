<?php

namespace App\Http\Resources;

use Illuminate\Http\Request;

/** @mixin \App\Models\TeamInvitation */
class TeamInvitationResource extends BaseResource
{
    public function toArray(Request $request): array
    {
        return [
            'id' => $this->id,
            'teamId' => $this->team_id,
            'teamName' => $this->team?->name ?? '',
            'invitedStudentId' => $this->invited_user_id,
            'invitedByName' => $this->team?->leader?->name ?? '',
            'status' => $this->status,
            'sentAt' => $this->sent_at?->toIso8601String(),
        ];
    }
}
