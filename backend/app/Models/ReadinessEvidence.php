<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Concerns\HasUlids;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

class ReadinessEvidence extends Model
{
    use HasUlids;

    protected $fillable = [
        'readiness_review_id', 'summary', 'url', 'storage_disk', 'storage_path', 'visibility',
    ];

    public function review(): BelongsTo
    {
        return $this->belongsTo(ReadinessReview::class, 'readiness_review_id');
    }
}
