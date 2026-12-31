<?php

namespace App\Http\Requests;

use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Validation\Rule;

class CompleteMatchRequest extends FormRequest
{
    public function authorize(): bool
    {
        return true; // Policy dicek di controller
    }

    public function rules(): array
    {
        return [
            // Hasil pemain
            'player_score'    => ['required', 'integer', 'min:0'],
            'player_progress' => ['required', 'numeric', 'min:0', 'max:100'],
            'player_rank'     => ['required', 'integer', 'min:1', 'max:4'],
            'duration_seconds'=> ['required', 'integer', 'min:1', 'max:300'],

            // Hasil lawan (array of 3)
            'opponents'                       => ['required', 'array', 'size:3'],
            'opponents.*.bot_key'             => ['required', 'string', 'max:50'],
            'opponents.*.bot_name'            => ['required', 'string', 'max:100'],
            'opponents.*.difficulty'          => ['required', Rule::in(['easy', 'normal', 'hard'])],
            'opponents.*.final_score'         => ['required', 'integer', 'min:0'],
            'opponents.*.food_progress'       => ['required', 'numeric', 'min:0', 'max:100'],
            'opponents.*.final_rank'          => ['required', 'integer', 'min:1', 'max:4'],
            'opponents.*.performance_data'    => ['nullable'], // objek metrik bebas (JSON)
        ];
    }
}
