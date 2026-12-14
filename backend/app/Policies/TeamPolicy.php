<?php

namespace App\Policies;

use App\Models\Team;
use App\Models\User;

class TeamPolicy
{
    /** Tim hanya terlihat oleh anggota aktif dan pengelola platform. */
    public function view(User $user, Team $team): bool
    {
        return $user->hasAnyRole(['admin', 'curator'])
            || $team->members()->where('user_id', $user->id)->where('active', true)->exists();
    }

    public function manage(User $user, Team $team): bool
    {
        return $user->id === $team->leader_user_id || $user->isAdmin();
    }
}
