<?php

namespace App\Http\Requests\Auth;

use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Validation\Rules\Password;

class RegisterPartnerRequest extends FormRequest
{
    public function authorize(): bool
    {
        return true;
    }

    public function rules(): array
    {
        return [
            'name' => ['required', 'string', 'max:160'],
            'email' => ['required', 'string', 'email', 'max:190', 'unique:users,email'],
            'password' => ['required', 'confirmed', Password::min(8)->letters()->mixedCase()->numbers()],
            'organization_name' => ['required', 'string', 'max:200'],
            'sector' => ['required', 'string', 'max:120'],
            'location' => ['required', 'string', 'max:160'],
            'description' => ['nullable', 'string', 'max:4000'],
            'representative_name' => ['required', 'string', 'max:160'],
            'representative_role' => ['required', 'string', 'max:120'],
            'evidence_summary' => ['nullable', 'string', 'max:4000'],
        ];
    }
}
