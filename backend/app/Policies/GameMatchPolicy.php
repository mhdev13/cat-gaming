<?php

namespace App\Policies;

use App\Models\GameMatch;
use App\Models\User;

class GameMatchPolicy
{
    public function view(User $user, GameMatch $match): bool
    {
        return $user->id === $match->user_id;
    }

    public function complete(User $user, GameMatch $match): bool
    {
        return $user->id === $match->user_id && $match->status === 'started';
    }
}
