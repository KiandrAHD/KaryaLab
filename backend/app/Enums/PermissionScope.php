<?php

namespace App\Enums;

enum PermissionScope: string
{
    case DemoAccess = 'demo_access';
    case Testing = 'testing';
    case Modification = 'modification';
    case SourceCodeAccess = 'source_code_access';
    case CommercialUsage = 'commercial_usage';

    public function label(): string
    {
        return match ($this) {
            self::DemoAccess => 'Demo Access',
            self::Testing => 'Testing & Validation',
            self::Modification => 'Modification',
            self::SourceCodeAccess => 'Source Code Access',
            self::CommercialUsage => 'Commercial Usage',
        };
    }

    /** @return list<string> */
    public static function values(): array
    {
        return array_map(fn (self $s) => $s->value, self::cases());
    }
}
