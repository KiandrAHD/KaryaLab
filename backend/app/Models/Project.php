<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Builder;
use Illuminate\Database\Eloquent\Concerns\HasUlids;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\BelongsToMany;
use Illuminate\Database\Eloquent\Relations\HasMany;

class Project extends Model
{
    use HasUlids;

    protected $fillable = [
        'slug', 'title', 'tagline', 'ownership_type', 'owner_user_id', 'owner_team_id',
        'project_leader_user_id', 'owner_display_name', 'project_leader_name', 'major', 'year',
        'category_id', 'problem_statement', 'solution_summary', 'target_users', 'unique_value',
        'technologies', 'demo_url', 'repository_url', 'documentation_summary',
        'ip_ownership_statement', 'ip_third_party_assets', 'ip_default_rights_notice',
        'self_readiness_level', 'self_evidence_summary', 'verified_readiness_level',
        'readiness_status', 'readiness_feedback', 'status', 'moderation_note',
        'published_at', 'is_demo_sample',
    ];

    protected function casts(): array
    {
        return [
            'technologies' => 'array',
            'year' => 'integer',
            'self_readiness_level' => 'integer',
            'verified_readiness_level' => 'integer',
            'published_at' => 'datetime',
            'is_demo_sample' => 'boolean',
        ];
    }

    public function owner(): BelongsTo
    {
        return $this->belongsTo(User::class, 'owner_user_id');
    }

    public function team(): BelongsTo
    {
        return $this->belongsTo(Team::class, 'owner_team_id');
    }

    public function category(): BelongsTo
    {
        return $this->belongsTo(Category::class);
    }

    public function tags(): BelongsToMany
    {
        return $this->belongsToMany(Tag::class);
    }

    public function contributors(): HasMany
    {
        return $this->hasMany(ProjectContributor::class);
    }

    public function readinessReviews(): HasMany
    {
        return $this->hasMany(ReadinessReview::class)->orderBy('created_at');
    }

    public function media(): HasMany
    {
        return $this->hasMany(ProjectMedia::class);
    }

    public function scopePublished(Builder $query): Builder
    {
        return $query->where('status', \App\Enums\ProjectStatus::Published->value);
    }
}
