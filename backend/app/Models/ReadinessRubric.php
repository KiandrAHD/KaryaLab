<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;

/**
 * Rubrik readiness versioned (KL-RL-x.y). Satu versi aktif pada satu waktu.
 */
class ReadinessRubric extends Model
{
    protected $primaryKey = 'version';

    protected $keyType = 'string';

    public $incrementing = false;

    protected $fillable = ['version', 'levels', 'notes', 'is_active'];

    protected function casts(): array
    {
        return ['levels' => 'array', 'is_active' => 'boolean'];
    }
}