<?php

namespace App\Http\Requests;

use Illuminate\Foundation\Http\FormRequest;

class StoreDramaRequest extends FormRequest
{
    public function authorize(): bool
    {
        return true;
    }

    public function rules(): array
    {
        return [
            'title' => 'required|string|max:255|unique:dramas,title',
            'genre' => 'required|string|max:100',
            'synopsis' => 'nullable|string',
            'total_episode' => 'required|integer|min:0',
            'country' => 'nullable|string|max:100',
            'release_year' => 'nullable|integer|min:1900|max:2100',
            'file_path' => 'nullable|image|mimes:jpg,jpeg,png,webp|max:10240',
        ];
    }
}
