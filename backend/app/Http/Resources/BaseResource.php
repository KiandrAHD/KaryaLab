<?php

namespace App\Http\Resources;

use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;

/**
 * Semua resource domain memakai camelCase agar konsisten dengan tipe TypeScript
 * di frontend (src/domain/types.ts), sehingga UI existing tidak perlu diubah.
 */
abstract class BaseResource extends JsonResource
{
    protected function viewerIsStaff(Request $request): bool
    {
        $user = $request->user();

        return $user !== null && $user->hasAnyRole(['school_verifier', 'admin', 'curator']);
    }

    protected function iso(?\DateTimeInterface $value): ?string
    {
        return $value?->format(\DateTimeInterface::ATOM);
    }
}
