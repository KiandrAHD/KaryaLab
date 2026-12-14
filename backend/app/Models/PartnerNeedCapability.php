<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

class PartnerNeedCapability extends Model
{
    public $timestamps = false;

    protected $fillable = ['partner_need_id', 'capability'];

    public function need(): BelongsTo
    {
        return $this->belongsTo(PartnerNeed::class, 'partner_need_id');
    }
}
