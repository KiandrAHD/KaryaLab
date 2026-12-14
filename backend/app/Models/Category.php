<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;

class Category extends Model
{
    protected $keyType = 'string';
    public $incrementing = false;

    protected $fillable = ['id', 'name', 'requires_repository', 'curator_focus', 'position'];

    protected function casts(): array
    {
        return ['requires_repository' => 'boolean'];
    }
}
