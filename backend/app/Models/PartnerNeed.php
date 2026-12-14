<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Builder;
use Illuminate\Database\Eloquent\Concerns\HasUlids;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\HasMany;

class PartnerNeed extends Model
{
    use HasUlids;

    protected $fillable = [
        'partner_organization_id', 'created_by', 'title', 'problem_statement',
        'current_condition', 'business_impact', 'expected_outcome', 'category_id',
        'target_users', 'priority', 'estimated_timeline', 'min_readiness_level',
        'collaboration_readiness', 'status', 'moderation_note', 'published_at', 'is_demo_sample',
    ];

    protected function casts(): array
    {
        return [
            'min_readiness_level' => 'integer',
            'published_at' => 'datetime',
            'is_demo_sample' => 'boolean',
        ];
    }

    public function organization(): BelongsTo
    {
        return $this->belongsTo(PartnerOrganization::class, 'partner_organization_id');
    }

    public function category(): BelongsTo
    {
        return $this->belongsTo(Category::class);
    }

    public function capabilities(): HasMany
    {
        return $this->hasMany(PartnerNeedCapability::class);
    }

    public function technologies(): HasMany
    {
        return $this->hasMany(PartnerNeedTechnology::class);
    }

    public function scopePublished(Builder $query): Builder
    {
        return $query->where('status', \App\Enums\NeedStatus::Published->value);
    }
}
