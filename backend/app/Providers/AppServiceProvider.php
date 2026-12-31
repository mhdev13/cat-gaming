<?php

namespace App\Providers;

use App\Models\GameMatch;
use App\Models\UserCat;
use App\Policies\GameMatchPolicy;
use App\Policies\UserCatPolicy;
use Illuminate\Support\Facades\Gate;
use Illuminate\Support\ServiceProvider;

class AppServiceProvider extends ServiceProvider
{
    public function register(): void
    {
        //
    }

    public function boot(): void
    {
        Gate::policy(UserCat::class, UserCatPolicy::class);
        Gate::policy(GameMatch::class, GameMatchPolicy::class);
    }
}
