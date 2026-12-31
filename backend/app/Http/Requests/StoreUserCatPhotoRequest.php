<?php

namespace App\Http\Requests;

use Illuminate\Foundation\Http\FormRequest;

class StoreUserCatPhotoRequest extends FormRequest
{
    public function authorize(): bool
    {
        return true; // Policy dicek di controller
    }

    public function rules(): array
    {
        return [
            // Validasi server-side: tipe, ukuran, dan ekstensi (bukan sekadar MIME browser).
            'photo' => [
                'required',
                'file',
                'image',
                'mimes:jpg,jpeg,png,webp',
                'max:4096', // 4 MB
            ],
        ];
    }
}
