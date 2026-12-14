<?php

namespace App\Models;

use App\Enums\PermissionScope;
use Illuminate\Database\Eloquent\Concerns\HasUlids;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\HasMany;

class CollaborationConsent extends Model
{
    use HasUlids;

    protected $fillable = [
        'collaboration_request_id', 'project_id', 'grantor_user_id', 'grantor_name',
        'grantor_authority', 'recipient_org_name', 'scope_summary', 'expires_at',
        'terms_version', 'granted_at', 'revoked_at', 'revoked_reason',
        'granted_permissions',
    ];

    protected $appends = ['granted_permissions'];

    protected function casts(): array
    {
        return [
            'expires_at' => 'datetime',
            'granted_at' => 'datetime',
            'revoked_at' => 'datetime',
        ];
    }

    public function permissions(): HasMany
    {
        return $this->hasMany(CollaborationConsentPermission::class);
    }

    public function request(): BelongsTo
    {
        return $this->belongsTo(CollaborationRequest::class, 'collaboration_request_id');
    }

    /** @return list<string> */
    public function getGrantedPermissionsAttribute(): array
    {
        if (array_key_exists('granted_permissions', $this->attributes)) {
            return (array) $this->attributes['granted_permissions'];
        }

        return $this->permissions->pluck('permission')->all();
    }

    public function isActive(): bool
    {
        return $this->revoked_at === null && $this->expires_at->isFuture();
    }

    public function permits(PermissionScope $scope): bool
    {
        return $this->isActive() && in_array($scope->value, $this->granted_permissions, true);
    }
}
