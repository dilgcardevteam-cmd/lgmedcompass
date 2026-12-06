<?php

namespace App\Http\Requests;

use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Validation\Rule;

class UpdateUserAccountRequest extends FormRequest
{
    public function authorize(): bool
    {
        return $this->user()?->role === 'Admin';
    }

    /**
     * @return array<string, array<mixed>|string>
     */
    public function rules(): array
    {
        return [
            'first_name' => ['required', 'string', 'max:255'],
            'last_name' => ['required', 'string', 'max:255'],
            'username' => ['required', 'string', 'max:255', Rule::unique('users')->ignore($this->route('user'))],
            'email' => ['required', 'string', 'email', 'max:255', Rule::unique('users')->ignore($this->route('user'))],
            'position' => ['nullable', 'string', 'max:255'],
            'birthdate' => ['nullable', 'date', 'before:today'],
            'nickname' => ['nullable', 'string', 'max:255'],
            'section_id' => ['nullable', 'exists:sections,id'],
            'role' => ['required', 'in:Admin,Employee,Technical Inspector'],
            'confirm_admin_transfer' => ['sometimes', 'boolean'],
            'password' => ['required', 'string', 'current_password'],
        ];
    }

    /**
     * @return array<string, string>
     */
    public function messages(): array
    {
        return [
            'role.required' => 'Please select a role before updating the account.',
            'role.in' => 'The selected role must be Admin, Employee, or Technical Inspector.',
            'password.required' => 'Please enter your password to confirm the changes.',
            'password.current_password' => 'The password you entered is incorrect.',
        ];
    }
}
