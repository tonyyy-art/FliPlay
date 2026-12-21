<?php

namespace App\Http\Resources;

use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;

class DramaResource extends JsonResource
{
    public function toArray(Request $request): array
    {
        return [
            'id' => $this->id,
            'title' => $this->title,
            'genre' => $this->genre,
            'synopsis' => $this->synopsis,
            'total_episode' => $this->total_episode,
            'country' => $this->country,
            'release_year' => $this->release_year,
            'file_path' => $this->file_path,
            'file_url' => $this->file_path
                ? asset('storage/' . $this->file_path)
                : null,
            'users' => UserResource::collection(
                $this->whenLoaded('users')
            ),
            'created_at' => $this->created_at,
            'updated_at' => $this->updated_at,
        ];
    }
}
