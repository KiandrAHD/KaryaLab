<?php

namespace App\Http\Resources;

use Illuminate\Http\Request;

/** @mixin \App\Models\Team */
class TeamResource extends BaseResource
{
    public function toArray(Request $request): array
    {
        return [
            'id' => $this->id,
            'name' => $this->name,
            'teamType' => $this->team_type,
            'description' => (string) $this->description,
            'leaderStudentId' => $this->leader_user_id,
            'members' => $this->members
                ->map(fn ($member) => [
                    'studentId' => $member->user_id,
                    'displayName' => $member->user?->studentProfile?->display_name ?? $member->user?->name ?? '',
                    'teamRole' => $member->team_role,
                    'joinedAt' => $member->joined_at?->toDateString(),
                    'active' => (bool) $member->active,
                ])->values(),
        ];
    }
}
