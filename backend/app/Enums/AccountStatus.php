<?php

namespace App\Enums;

enum AccountStatus: string
{
    case Pending = 'Pending';
    case Active = 'Active';
    case Suspended = 'Suspended';
    case Deactivated = 'Deactivated';

    /** @return list<string> */
    public static function values(): array
    {
        return array_map(fn (self $s) => $s->value, self::cases());
    }
}
