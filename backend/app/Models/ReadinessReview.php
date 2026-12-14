<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Concerns\HasUlids;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\HasMany;

class ReadinessReview extends Model
{
    use HasUlids;

    protected $fillable = [
        'project_id', 'kind', 'level', 'rubric_version', 'actor_user_id',
        'actor_name', 'actor_role', 'feedback',
    ];

    protected function casts(): array
    {
        return ['level' => 'integer'];
    }

    public function project(): BelongsTo
    {
        return $this->belongsTo(Project::class);
    }

    public function evidence(): HasMany
    {
        return $this->hasMany(ReadinessEvidence::class);
    }
}
