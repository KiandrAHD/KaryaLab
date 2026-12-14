<?php

namespace App\Enums;

enum UserRole: string
{
    case Visitor = 'visitor';
    case Student = 'student';
    case Partner = 'partner';
    case SchoolVerifier = 'school_verifier';
    case Curator = 'curator';
    case Admin = 'admin';

    public function label(): string
    {
        return match ($this) {
            self::Visitor => 'Pengunjung',
            self::Student => 'Siswa',
            self::Partner => 'Mitra',
            self::SchoolVerifier => 'School Verifier',
            self::Curator => 'Readiness Curator',
            self::Admin => 'Platform Admin',
        };
    }

    /** @return list<string> */
    public static function values(): array
    {
        return array_map(fn (self $r) => $r->value, self::cases());
    }
}
