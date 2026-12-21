<?php

use Illuminate\Support\Facades\Route;
use App\Http\Controllers\Api\AuthController;
use App\Http\Controllers\Api\AnimeController;
use App\Http\Controllers\Api\MangaController;
use App\Http\Controllers\Api\CollectionController;
use App\Http\Controllers\Api\DramaController;
use App\Http\Controllers\Api\NovelController;

// ======================================
// AUTHENTICATION
// ======================================

Route::prefix('auth')->group(function () {
    Route::post('/register', [AuthController::class, 'register']);
    Route::post('/login', [AuthController::class, 'login']);

    Route::middleware('auth:api')->group(function () {
        Route::get('/me', [AuthController::class, 'me']);
        Route::post('/logout', [AuthController::class, 'logout']);
    });
});

// ======================================
// PUBLIC CONTENT
// ======================================

// Anime: hanya melihat
Route::apiResource('animes', AnimeController::class)
    ->only(['index', 'show']);

// Drama: hanya melihat
Route::apiResource('dramas', DramaController::class)
    ->only(['index', 'show']);

// Novel: hanya melihat
Route::apiResource('novels', NovelController::class)
    ->only(['index', 'show']);

// Manga: hanya melihat
Route::apiResource('mangas', MangaController::class)
    ->only(['index', 'show']);

// ======================================
// CREATOR STUDIO
// ======================================

Route::middleware(['auth:api', 'role:creator'])
    ->group(function () {

        // CRUD Anime
        Route::apiResource('animes', AnimeController::class)
            ->except(['index', 'show']);

        // CRUD Manga
        Route::apiResource('mangas', MangaController::class)
            ->except(['index', 'show']);

        // CRUD Drama
        Route::apiResource('dramas', DramaController::class)
            ->except(['index', 'show']);

        // CRUD Novel
        Route::apiResource('novels', NovelController::class)
            ->except(['index', 'show']);
    });

// ======================================
// COLLECTION
// ======================================
Route::middleware(['auth:api', 'role:user'])
    ->group(function () {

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

        Route::post(
            '/members/{user}/mangas/{manga}',
            [CollectionController::class, 'addManga']
        );

        Route::delete(
            '/members/{user}/mangas/{manga}',
            [CollectionController::class, 'removeManga']
        );
    });
