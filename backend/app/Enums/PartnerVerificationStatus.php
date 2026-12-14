<?php

namespace App\Enums;

enum PartnerVerificationStatus: string
{
    case Draft = 'Draft';
    case PendingReview = 'Pending Review';
    case UnderVerification = 'Under Verification';
    case RevisionRequired = 'Revision Required';
    case Verified = 'Verified';
    case Rejected = 'Rejected';
    case Suspended = 'Suspended';

    /** @return list<string> */
    public static function values(): array
    {
        return array_map(fn (self $s) => $s->value, self::cases());
    }
}
