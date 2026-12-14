<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Concerns\HasUlids;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\HasMany;
use Illuminate\Database\Eloquent\Relations\HasOne;

class StudentProfile extends Model
{
    use HasUlids;

    protected $fillable = [
        'user_id', 'display_name', 'major', 'grade', 'graduation_year', 'bio',
        'school_reference_code', 'show_bio_public', 'show_major_public',
        'require_guardian_consent_for_external',
    ];

    protected $hidden = ['school_reference_code'];

    protected function casts(): array
    {
        return [
            'show_bio_public' => 'boolean',
            'show_major_public' => 'boolean',
            'require_guardian_consent_for_external' => 'boolean',
        ];
    }

    public function user(): BelongsTo
    {
        return $this->belongsTo(User::class);
    }

    public function verifications(): HasMany
    {
        return $this->hasMany(StudentVerification::class)->latest('created_at');
    }

    public function latestVerification(): HasOne
    {
        return $this->hasOne(StudentVerification::class)->latestOfMany();
    }
}
