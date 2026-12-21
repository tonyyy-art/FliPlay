<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsToMany;

class Novel extends Model
{
    protected $fillable = [
        'title',
        'genre',
        'synopsis',
        'total_chapter',
        'author',
        'release_year',
        'file_path',
    ];

    public function users(): BelongsToMany
    {
        return $this->belongsToMany(User::class)
            ->withTimestamps();
    }
}
