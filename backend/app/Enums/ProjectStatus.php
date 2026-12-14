<?php

namespace App\Enums;

enum ProjectStatus: string
{
    case Draft = 'Draft';
    case PendingReview = 'Pending Review';
    case Published = 'Published';
    case RevisionRequired = 'Revision Required';
    case Rejected = 'Rejected';
    case Unpublished = 'Unpublished';

    /** @return list<string> */
    public static function values(): array
    {
        return array_map(fn (self $s) => $s->value, self::cases());
    }
}
