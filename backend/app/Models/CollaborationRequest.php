<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Concerns\HasUlids;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\HasMany;

class CollaborationRequest extends Model
{
    use HasUlids;

    protected $fillable = [
        'project_id', 'partner_organization_id', 'need_id', 'requested_by', 'type',
        'scope_description', 'duration', 'commercial_transparency',
        'requested_permissions', 'status', 'progress_note',
    ];

    protected function casts(): array
    {
        return ['requested_permissions' => 'array'];
    }

    public function project(): BelongsTo
    {
        return $this->belongsTo(Project::class);
    }

    public function organization(): BelongsTo
    {
        return $this->belongsTo(PartnerOrganization::class, 'partner_organization_id');
    }

    public function need(): BelongsTo
    {
        return $this->belongsTo(PartnerNeed::class, 'need_id');
    }

    public function history(): HasMany
    {
        return $this->hasMany(CollaborationStatusHistory::class)->orderBy('occurred_at');
    }

    public function consents(): HasMany
    {
        return $this->hasMany(CollaborationConsent::class);
    }

    public function progress(): HasMany
    {
        return $this->hasMany(CollaborationProgress::class)->orderBy('occurred_at');
    }

    /** Consent aktif dan belum kedaluwarsa. */
    public function activeConsents(): HasMany
    {
        return $this->consents()
            ->whereNull('revoked_at')
            ->where('expires_at', '>', now());
    }
}
