<?php

namespace App\Http\Requests;

use Illuminate\Foundation\Http\FormRequest;

class UpdateUserCatRequest extends FormRequest
{
    public function authorize(): bool
    {
        return true; // Policy dicek di controller
    }

    public function rules(): array
    {
        return [
            'cat_name'             => ['sometimes', 'string', 'max:100'],
            'fur_color'            => ['nullable', 'array'],
            'fur_color.primary'    => ['nullable', 'string', 'max:20'],
            'fur_color.secondary'  => ['nullable', 'string', 'max:20'],
            'fur_pattern'          => ['nullable', 'string', 'max:50'],
            'eye_color'            => ['nullable', 'string', 'max:50'],
            'customization_data'   => ['nullable', 'array'],
        ];
    }
}
