<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

class CollaborationConsentPermission extends Model
{
    public $timestamps = false;

    protected $fillable = ['collaboration_consent_id', 'permission'];

    public function consent(): BelongsTo
    {
        return $this->belongsTo(CollaborationConsent::class, 'collaboration_consent_id');
    }
}
