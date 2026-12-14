<?php

namespace App\Policies;

use App\Models\PartnerNeed;
use App\Models\User;

class PartnerNeedPolicy
{
    public function view(?User $user, PartnerNeed $need): bool
    {
        if ($need->status === 'Published') {
            return true;
        }

        return $user !== null && (
            $user->partnerOrganization()?->id === $need->partner_organization_id
            || $user->hasAnyRole(['curator', 'admin'])
            || $user->isVerifier()
        );
    }

    public function update(User $user, PartnerNeed $need): bool
    {
        return $user->partnerOrganization()?->id === $need->partner_organization_id || $user->isAdmin();
    }

    public function moderate(User $user, PartnerNeed $need): bool
    {
        return $user->isAdmin();
    }
}
