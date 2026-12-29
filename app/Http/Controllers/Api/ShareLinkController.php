<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\Anime;
use App\Models\Manga;
use App\Models\Drama;
use App\Models\Novel;
use App\Models\ShareLink;
use Illuminate\Http\Request;
use Illuminate\Support\Str;
use Illuminate\Support\Facades\Crypt;

class ShareLinkController extends Controller
{

    // GET /api/shares
    public function index()
    {
        // Mengambil tautan milik pengguna yang login
        $shares = ShareLink::where('user_id', auth()->id())
            ->latest()
            ->paginate(15);

        // Daftar model media
        $models = [
            'anime' => Anime::class,
            'manga' => Manga::class,
            'drama' => Drama::class,
            'novel' => Novel::class,
        ];

        // Mengolah setiap tautan
        $shares->getCollection()->transform(function ($share) use ($models) {

            // Mencari informasi media
            $model = $models[$share->media_type] ?? null;

            $media = $model
                ? $model::find($share->media_id)
                : null;

            // Menentukan status tautan
            if ($share->revoked_at !== null) {
                $status = 'revoked';
            } elseif (!$share->expires_at->isFuture()) {
                $status = 'expired';
            } else {
                $status = 'active';
            }

            // Mengambil kembali token terenkripsi
            $token = $share->encrypted_token
                ? \Illuminate\Support\Facades\Crypt::decryptString(
                    $share->encrypted_token
                )
                : null;

            return [
                'id' => $share->id,
                'media_type' => $share->media_type,
                'media_id' => $share->media_id,
                'media_title' => $media?->title,
                'share_url' => $token
                    ? url('/api/shares/' . $token)
                    : null,
                'status' => $status,
                'created_at' => $share->created_at,
                'expires_at' => $share->expires_at,
                'revoked_at' => $share->revoked_at,
            ];
        });

        return response()->json([
            'success' => true,
            'message' => 'Daftar tautan berhasil diambil.',
            'data' => $shares
        ]);
    }

    // POST /api/shares
    public function store(Request $request)
    {
        // Validasi input
        $validated = $request->validate([
            'media_type' => 'required|in:anime,manga,drama,novel',
            'media_id' => 'required|integer',
            'expires_in_days' => 'required|integer|in:1,7,30',
        ]);

        // Daftar model media
        $models = [
            'anime' => Anime::class,
            'manga' => Manga::class,
            'drama' => Drama::class,
            'novel' => Novel::class,
        ];

        // Cari media berdasarkan jenis dan ID
        $model = $models[$validated['media_type']];

        $media = $model::find($validated['media_id']);

        if (!$media) {
            return response()->json([
                'success' => false,
                'message' => 'Media tidak ditemukan.'
            ], 404);
        }

        // Membuat token unik
        $token = Str::random(64);

        // Menghitung masa berlaku
        $expiresAt = now()->addDays(
            $validated['expires_in_days']
        );

        // Simpan tautan
        $share = ShareLink::create([
            'user_id' => auth()->id(),
            'media_type' => $validated['media_type'],
            'media_id' => $media->id,
            'token_hash' => hash('sha256', $token),
            'encrypted_token' => Crypt::encryptString($token),
            'expires_at' => $expiresAt,
        ]);

        // Membuat URL berbagi
        $shareUrl = url('/api/shares/' . $token);

        return response()->json([
            'success' => true,
            'message' => 'Tautan berhasil dibuat.',
            'data' => [
                'id' => $share->id,
                'media_type' => $share->media_type,
                'media_id' => $share->media_id,
                'media_title' => $media->title,
                'share_url' => $shareUrl,
                'expires_at' => $share->expires_at,
            ]
        ], 201);
    }
}
