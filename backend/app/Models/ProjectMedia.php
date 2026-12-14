<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Concerns\HasUlids;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

class ProjectMedia extends Model
{
    use HasUlids;

    protected $fillable = [
        'project_id', 'kind', 'title', 'storage_disk', 'storage_path',
        'mime_type', 'size_bytes', 'visibility',
    ];

    public function project(): BelongsTo
    {
        return $this->belongsTo(Project::class);
    }
}
