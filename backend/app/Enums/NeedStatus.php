<?php

namespace App\Enums;

enum NeedStatus: string
{
    case Draft = 'Draft';
    case PendingReview = 'Pending Review';
    case Published = 'Published';
    case RevisionRequired = 'Revision Required';
    case Rejected = 'Rejected';
    case Closed = 'Closed';

    /** @return list<string> */
    public static function values(): array
    {
        return array_map(fn (self $s) => $s->value, self::cases());
    }
}
