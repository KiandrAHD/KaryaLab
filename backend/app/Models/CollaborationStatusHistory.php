<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Concerns\HasUlids;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

class CollaborationStatusHistory extends Model
{
    use HasUlids;

    /** Nama tabel ditetapkan migration (singular), bukan bentuk jamak default Eloquent. */
    protected $table = 'collaboration_status_history';

    protected $fillable = [
        'collaboration_request_id', 'status', 'actor_user_id', 'actor_name', 'note', 'occurred_at',
    ];

    protected function casts(): array
    {
        return ['occurred_at' => 'datetime'];
    }

    public function request(): BelongsTo
    {
        return $this->belongsTo(CollaborationRequest::class, 'collaboration_request_id');
    }
}
