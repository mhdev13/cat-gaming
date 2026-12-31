<?php

namespace App\Policies;

use App\Models\User;
use App\Models\UserCat;

class UserCatPolicy
{
    public function view(User $user, UserCat $userCat): bool
    {
        return $user->id === $userCat->user_id;
    }

    public function update(User $user, UserCat $userCat): bool
    {
        return $user->id === $userCat->user_id;
    }

    public function delete(User $user, UserCat $userCat): bool
    {
        return $user->id === $userCat->user_id;
    }

    public function select(User $user, UserCat $userCat): bool
    {
        return $user->id === $userCat->user_id;
    }
}
