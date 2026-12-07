<?php

use Illuminate\Support\Facades\Route;
use App\Http\Controllers\Api\AnimeController;
use App\Http\Controllers\Api\MangaController;
use App\Http\Controllers\Api\CollectionController;
use App\Http\Controllers\Api\AuthController;

Route::prefix('auth')->group(function () {

    // Public routes
    Route::post('/register', [AuthController::class, 'register']);
    Route::post('/login', [AuthController::class, 'login']);

    // Protected routes
    Route::middleware('auth:api')->group(function () {
        Route::get('/me', [AuthController::class, 'me']);
        Route::post('/logout', [AuthController::class, 'logout']);
    });
});

Route::apiResource('animes', AnimeController::class);


Route::apiResource('mangas', MangaController::class);

Route::get(
    '/members/{user}/collections',
    [CollectionController::class, 'show']
);


Route::post(
    '/members/{user}/animes/{anime}',
    [CollectionController::class, 'addAnime']
);

Route::delete(
    '/members/{user}/animes/{anime}',
    [CollectionController::class, 'removeAnime']
);

// Manga Collection
Route::post(
    '/members/{user}/mangas/{manga}',
    [CollectionController::class, 'addManga']
);

Route::delete(
    '/members/{user}/mangas/{manga}',
    [CollectionController::class, 'removeManga']
);
