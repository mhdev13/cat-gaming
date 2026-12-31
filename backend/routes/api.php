<?php

use App\Http\Controllers\AuthController;
use App\Http\Controllers\GameMatchController;
use App\Http\Controllers\UserCatController;
use Illuminate\Support\Facades\Route;

/*
|--------------------------------------------------------------------------
| API Routes
|--------------------------------------------------------------------------
| Prefix: /api  (otomatis dari bootstrap/app.php)
| Auth: Laravel Sanctum token-based
*/

// Public endpoints
Route::post('/register', [AuthController::class, 'register']);
Route::post('/login',    [AuthController::class, 'login']);

// Protected endpoints — wajib bearer token
Route::middleware('auth:sanctum')->group(function () {
    // Auth
    Route::post('/logout',  [AuthController::class, 'logout']);
    Route::get('/profile',  [AuthController::class, 'profile']);

    // Kucing milik user
    Route::get('/cats',               [UserCatController::class, 'index']);
    Route::post('/cats',              [UserCatController::class, 'store']);
    Route::get('/cats/{userCat}',     [UserCatController::class, 'show']);
    Route::put('/cats/{userCat}',     [UserCatController::class, 'update']);
    Route::delete('/cats/{userCat}',  [UserCatController::class, 'destroy']);
    Route::post('/cats/{userCat}/select', [UserCatController::class, 'select']);

    // Katalog template kucing (sumber pilihan customizer)
    Route::get('/cat-templates', [UserCatController::class, 'templates']);

    // Foto referensi kucing — upload dibatasi rate limiting
    Route::post('/cats/{userCat}/photo', [UserCatController::class, 'storePhoto'])
        ->middleware('throttle:6,1');
    Route::get('/cats/{userCat}/photo', [UserCatController::class, 'showPhoto']);

    // Pertandingan
    Route::post('/matches',                       [GameMatchController::class, 'store']);
    Route::post('/matches/{match}/complete',      [GameMatchController::class, 'complete']);
    Route::get('/matches/history',                [GameMatchController::class, 'history']);
    Route::get('/matches/stats',                  [GameMatchController::class, 'stats']);
    Route::get('/matches/{match}',                [GameMatchController::class, 'show']);
});
