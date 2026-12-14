<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Concerns\HasUlids;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\HasMany;
use Illuminate\Database\Eloquent\Relations\HasOne;

class PartnerOrganization extends Model
{
    use HasUlids;

    protected $fillable = [
        'name', 'sector', 'location', 'description', 'verification_scope_note',
        'evidence_summary', 'account_status', 'verification_status', 'verified_at',
    ];

    protected function casts(): array
    {
        return ['verified_at' => 'datetime'];
    }

    public function representatives(): HasMany
    {
        return $this->hasMany(PartnerRepresentative::class);
    }

    public function primaryRepresentative(): HasOne
    {
        return $this->hasOne(PartnerRepresentative::class)->where('is_primary', true);
    }

    public function verifications(): HasMany
    {
        return $this->hasMany(PartnerVerification::class)->latest('created_at');
    }

    public function needs(): HasMany
    {
        return $this->hasMany(PartnerNeed::class);
    }
}
