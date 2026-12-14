<?php

namespace App\Enums;

enum CollaborationType: string
{
    case ProjectInterest = 'Project Interest';
    case CustomProjectRequest = 'Custom Project Request';
    case TestingAndValidation = 'Testing & Validation';
    case ImplementationAndAdoption = 'Implementation & Adoption';

    /** @return list<string> */
    public static function values(): array
    {
        return array_map(fn (self $s) => $s->value, self::cases());
    }
}
