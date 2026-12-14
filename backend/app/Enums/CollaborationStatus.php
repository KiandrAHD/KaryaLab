<?php

namespace App\Enums;

enum CollaborationStatus: string
{
    case Draft = 'Draft';
    case Submitted = 'Submitted';
    case UnderReview = 'Under Review';
    case PendingResponse = 'Pending Response';
    case Clarification = 'Clarification';
    case Accepted = 'Accepted';
    case PendingConsent = 'Pending Consent';
    case Authorized = 'Authorized';
    case InProgress = 'In Progress';
    case OnHold = 'On Hold';
    case Completed = 'Completed';
    case Declined = 'Declined';
    case Cancelled = 'Cancelled';
    case Disputed = 'Disputed';

    public function isTerminal(): bool
    {
        return in_array($this, [self::Completed, self::Declined, self::Cancelled], true);
    }

    /** @return list<string> */
    public static function values(): array
    {
        return array_map(fn (self $s) => $s->value, self::cases());
    }
}
