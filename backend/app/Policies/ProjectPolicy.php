<?php

namespace App\Policies;

use App\Models\Project;
use App\Models\User;

class ProjectPolicy
{
    /** Publik hanya melihat karya Published; pemilik, kurator, dan admin melihat miliknya/semua. */
    public function view(?User $user, Project $project): bool
    {
        if ($project->status === 'Published') {
            return true;
        }

        return $user !== null && (
            $user->id === $project->owner_user_id
            || $user->hasAnyRole(['curator', 'admin'])
        );
    }

    public function update(User $user, Project $project): bool
    {
        return $user->id === $project->owner_user_id || $user->isAdmin();
    }

    public function submit(User $user, Project $project): bool
    {
        return $user->id === $project->owner_user_id;
    }

    /** Kurator menilai readiness; admin memoderasi publikasi. */
    public function reviewReadiness(User $user, Project $project): bool
    {
        return $user->isCurator() || $user->isAdmin();
    }

    public function moderate(User $user, Project $project): bool
    {
        return $user->isAdmin();
    }
}
