<?php

namespace App\Policies;

use App\Models\CollaborationRequest;
use App\Models\User;

class CollaborationRequestPolicy
{
    public function view(User $user, CollaborationRequest $collaboration): bool
    {
        return $this->isProjectOwner($user, $collaboration)
            || $this->isPartnerParty($user, $collaboration)
            || $user->hasAnyRole(['admin', 'curator']);
    }

    /** Hanya pemilik karya yang boleh menerima/menolak/meminta klarifikasi. */
    public function respond(User $user, CollaborationRequest $collaboration): bool
    {
        return $this->isProjectOwner($user, $collaboration);
    }

    /** Consent hak pakai hanya boleh diberikan oleh pemilik karya (pihak pemberi). */
    public function grant(User $user, CollaborationRequest $collaboration): bool
    {
        return $this->isProjectOwner($user, $collaboration);
    }

    public function revoke(User $user, CollaborationRequest $collaboration): bool
    {
        return $this->isProjectOwner($user, $collaboration);
    }

    /** Progres operasional dijalankan kedua belah pihak yang terlibat. */
    public function updateProgress(User $user, CollaborationRequest $collaboration): bool
    {
        return $this->isProjectOwner($user, $collaboration) || $this->isPartnerParty($user, $collaboration);
    }

    private function isProjectOwner(User $user, CollaborationRequest $collaboration): bool
    {
        return $collaboration->project?->owner_user_id === $user->id;
    }

    private function isPartnerParty(User $user, CollaborationRequest $collaboration): bool
    {
        return $user->partnerOrganization()?->id === $collaboration->partner_organization_id;
    }
}
