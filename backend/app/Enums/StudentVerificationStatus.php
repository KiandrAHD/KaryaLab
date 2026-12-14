<?php

namespace App\Enums;

enum StudentVerificationStatus: string
{
    case AwaitingSchoolValidation = 'Awaiting School Validation';
    case RevisionRequired = 'Revision Required';
    case SchoolRejected = 'School Rejected';
    case AwaitingFinalApproval = 'Awaiting Final Approval';
    case Approved = 'Approved';
    case Rejected = 'Rejected';

    /** @return list<string> */
    public static function values(): array
    {
        return array_map(fn (self $s) => $s->value, self::cases());
    }
}
