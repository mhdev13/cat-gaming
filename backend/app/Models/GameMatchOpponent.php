<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

class GameMatchOpponent extends Model
{
    protected $fillable = [
        'game_match_id',
        'bot_key',
        'bot_name',
        'difficulty',
        'final_score',
        'food_progress',
        'final_rank',
        'performance_data',
    ];

    protected $casts = [
        'final_score'      => 'integer',
        'food_progress'    => 'float',
        'final_rank'       => 'integer',
        'performance_data' => 'array',
    ];

    // -------------------------------------------------------------------------
    // Relations
    // -------------------------------------------------------------------------

    public function gameMatch(): BelongsTo
    {
        return $this->belongsTo(GameMatch::class);
    }
}
