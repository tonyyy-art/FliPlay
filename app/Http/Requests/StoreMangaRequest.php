<?php

namespace App\Http\Requests;

use Illuminate\Contracts\Validation\ValidationRule;
use Illuminate\Foundation\Http\FormRequest;

class StoreMangaRequest extends FormRequest
{
    public function authorize(): bool
    {
        return true;
    }

    public function rules(): array
    {
        return [
            'title' => 'required|string|max:255|unique:mangas,title',
            'genre' => 'required|string|max:100',
            'synopsis' => 'nullable|string',
            'total_chapter' => 'required|integer|min:0',
            'release_year' => 'nullable|integer|min:1900|max:2100',

            'file_path' => 'nullable|image|mimes:jpg,jpeg,png,webp|max:10240',
        ];
    }
}
