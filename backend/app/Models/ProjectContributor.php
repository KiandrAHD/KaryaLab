<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Concerns\HasUlids;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

class ProjectContributor extends Model
{
    use HasUlids;

    protected $fillable = [
        'project_id', 'user_id', 'display_name', 'major', 'project_role',
        'contribution_summary', 'confirmed_by_contributor', 'active',
    ];

    protected function casts(): array
    {
        return ['confirmed_by_contributor' => 'boolean', 'active' => 'boolean'];
    }

    public function project(): BelongsTo
    {
        return $this->belongsTo(Project::class);
    }
}
