<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Concerns\HasUlids;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

class StudentVerification extends Model
{
    use HasUlids;

    protected $fillable = [
        'student_profile_id', 'status', 'note', 'school_validated_by',
        'school_validated_at', 'admin_approved_by', 'admin_approved_at',
    ];

    protected function casts(): array
    {
        return [
            'school_validated_at' => 'datetime',
            'admin_approved_at' => 'datetime',
        ];
    }

    public function studentProfile(): BelongsTo
    {
        return $this->belongsTo(StudentProfile::class);
    }
}
