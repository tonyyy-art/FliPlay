<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Http\Resources\UserResource;
use App\Models\User;
use App\Models\Anime;
use App\Models\Manga;
use App\Models\Drama;
use App\Models\Novel;

class CollectionController extends Controller
{
    // GET: Menampilkan koleksi member
    public function show(User $user)
    {
        $user->load(['animes', 'mangas', 'dramas', 'novels']);

        return new UserResource($user);
    }

    // POST: Menambahkan anime ke koleksi
    public function addAnime(User $user, Anime $anime)
    {
        if ($user->animes()->whereKey($anime->id)->exists()) {
            return response()->json([
                'message' => 'Anime sudah ada di koleksi member.'
            ], 409);
        }

        $user->animes()->attach($anime->id);

        return response()->json([
            'message' => 'Anime berhasil ditambahkan ke koleksi.',
            'member_id' => $user->id,
            'anime_id' => $anime->id
        ], 201);
    }

    // DELETE: Menghapus anime dari koleksi
    public function removeAnime(User $user, Anime $anime)
    {
        $deleted = $user->animes()->detach($anime->id);

        if ($deleted === 0) {
            return response()->json([
                'message' => 'Anime tidak ditemukan dalam koleksi member.'
            ], 404);
        }

        return response()->json([
            'message' => 'Anime berhasil dihapus dari koleksi.'
        ]);
    }

    // POST: Menambahkan manga ke koleksi
    public function addManga(User $user, Manga $manga)
    {
        if ($user->mangas()->whereKey($manga->id)->exists()) {
            return response()->json([
                'message' => 'Manga sudah ada di koleksi member.'
            ], 409);
        }

        $user->mangas()->attach($manga->id);

        return response()->json([
            'message' => 'Manga berhasil ditambahkan ke koleksi.',
            'member_id' => $user->id,
            'manga_id' => $manga->id
        ], 201);
    }

    // DELETE: Menghapus manga dari koleksi
    public function removeManga(User $user, Manga $manga)
    {
        $deleted = $user->mangas()->detach($manga->id);

        if ($deleted === 0) {
            return response()->json([
                'message' => 'Manga tidak ditemukan dalam koleksi member.'
            ], 404);
        }

        return response()->json([
            'message' => 'Manga berhasil dihapus dari koleksi.'
        ]);
    }

    public function addDrama(User $user, Drama $drama)
    {
        if ($user->dramas()->whereKey($drama->id)->exists()) {
            return response()->json([
                'message' => 'Drama sudah ada di koleksi member.'
            ], 409);
        }

        $user->dramas()->attach($drama->id);

        return response()->json([
            'message' => 'Drama berhasil ditambahkan ke koleksi.',
            'member_id' => $user->id,
            'drama_id' => $drama->id
        ], 201);
    }

    // POST: Menambahkan novel ke koleksi
    public function addNovel(User $user, Novel $novel)
    {
        if ($user->novels()->whereKey($novel->id)->exists()) {
            return response()->json([
                'message' => 'Novel sudah ada di koleksi member.'
            ], 409);
        }

        $user->novels()->attach($novel->id);

        return response()->json([
            'message' => 'Novel berhasil ditambahkan ke koleksi.',
            'member_id' => $user->id,
            'novel_id' => $novel->id
        ], 201);
    }

    // DELETE: Menghapus drama dari koleksi
    public function removeDrama(User $user, Drama $drama)
    {
        if (!$user->dramas()->whereKey($drama->id)->exists()) {
            return response()->json([
                'message' => 'Drama tidak ditemukan dalam koleksi member.'
            ], 404);
        }

        $user->dramas()->detach($drama->id);

        return response()->json([
            'message' => 'Drama berhasil dihapus dari koleksi.',
            'member_id' => $user->id,
            'drama_id' => $drama->id
        ], 200);
    }

    // DELETE: Menghapus novel dari koleksi
    public function removeNovel(User $user, Novel $novel)
    {
        if (!$user->novels()->whereKey($novel->id)->exists()) {
            return response()->json([
                'message' => 'Novel tidak ditemukan dalam koleksi member.'
            ], 404);
        }

        $user->novels()->detach($novel->id);

        return response()->json([
            'message' => 'Novel berhasil dihapus dari koleksi.',
            'member_id' => $user->id,
            'novel_id' => $novel->id
        ], 200);
    }
}
