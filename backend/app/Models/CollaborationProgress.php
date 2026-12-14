<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Concerns\HasUlids;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

class CollaborationProgress extends Model
{
    use HasUlids;

    /** Nama tabel ditetapkan migration (singular), bukan 'collaboration_progresses'. */
    protected $table = 'collaboration_progress';

    protected $fillable = ['collaboration_request_id', 'actor_user_id', 'status', 'note', 'occurred_at'];

    protected function casts(): array
    {
        return ['occurred_at' => 'datetime'];
    }

    public function request(): BelongsTo
    {
        return $this->belongsTo(CollaborationRequest::class, 'collaboration_request_id');
    }
}
