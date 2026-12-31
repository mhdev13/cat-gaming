<?php

namespace App\Http\Requests;

use Illuminate\Foundation\Http\FormRequest;

class StoreUserCatRequest extends FormRequest
{
    public function authorize(): bool
    {
        return true;
    }

    public function rules(): array
    {
        return [
            'cat_id'               => ['required', 'integer', 'exists:cats,id'],
            'cat_name'             => ['required', 'string', 'max:100'],
            'fur_color'            => ['nullable', 'array'],
            'fur_color.primary'    => ['nullable', 'string', 'max:20'],
            'fur_color.secondary'  => ['nullable', 'string', 'max:20'],
            'fur_pattern'          => ['nullable', 'string', 'max:50'],
            'eye_color'            => ['nullable', 'string', 'max:50'],
            'customization_data'   => ['nullable', 'array'],
        ];
    }
}
