<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Builder;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\HasMany;

class Cat extends Model
{
    protected $fillable = [
        'name',
        'model_key',
        'model_path',
        'thumbnail_path',
        'base_stats',
        'is_active',
    ];

    protected $casts = [
        'base_stats' => 'array',
        'is_active'  => 'boolean',
    ];

    // -------------------------------------------------------------------------
    // Relations
    // -------------------------------------------------------------------------

    /** Semua kucing kustom milik user yang merujuk template ini. */
    public function userCats(): HasMany
    {
        return $this->hasMany(UserCat::class);
    }

    // -------------------------------------------------------------------------
    // Scopes
    // -------------------------------------------------------------------------

    public function scopeActive(Builder $query): Builder
    {
        return $query->where('is_active', true);
    }
}
