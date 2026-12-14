<?php

namespace App\Enums;

enum ReadinessStatus: string
{
    case NotSubmitted = 'Not Submitted';
    case PendingCuratorReview = 'Pending Curator Review';
    case Verified = 'Verified';
    case RevisionRequired = 'Revision Required';

    /** @return list<string> */
    public static function values(): array
    {
        return array_map(fn (self $s) => $s->value, self::cases());
    }
}
