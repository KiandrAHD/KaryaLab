<?php

namespace App\Services;

use App\Models\AuditLog;
use App\Models\User;

/**
 * Audit trail append-only. Tidak ada endpoint update/delete untuk audit log.
 */
class AuditService
{
    public function record(
        ?User $actor,
        string $objectType,
        string $objectId,
        string $objectLabel,
        string $action,
        string $outcome,
        string $reason,
        array $metadata = [],
        ?string $actorName = null,
        ?string $actorRole = null,
    ): AuditLog {
        return AuditLog::create([
            'occurred_at' => now(),
            'actor_user_id' => $actor?->id,
            'actor_name' => $actorName ?? $actor?->name ?? 'Sistem KaryaLab',
            'actor_role' => $actorRole ?? $actor?->primaryRole() ?? 'system',
            'object_type' => $objectType,
            'object_id' => $objectId,
            'object_label' => $objectLabel,
            'action' => $action,
            'outcome' => $outcome,
            'reason' => $reason,
            'metadata' => $metadata ?: null,
        ]);
    }
}
