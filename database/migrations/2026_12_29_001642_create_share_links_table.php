<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('share_links', function (Blueprint $table) {
            $table->id();

            // Pemilik tautan
            $table->foreignId('user_id')
                ->constrained()
                ->cascadeOnDelete();

            // Jenis media
            $table->string('media_type');

            // ID media dari tabel terkait
            $table->unsignedBigInteger('media_id');

            // Token unik yang disimpan dalam bentuk hash
            $table->string('token_hash', 64)->unique();

            // Masa berlaku tautan
            $table->timestamp('expires_at');

            // Waktu pencabutan tautan
            $table->timestamp('revoked_at')->nullable();

            $table->timestamps();

            $table->index(['media_type', 'media_id']);
            $table->index(['user_id', 'created_at']);
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('share_links');
    }
};
