<?php

namespace App\Http\Requests;

use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Validation\Rule;

class UpdateNovelRequest extends FormRequest
{
    public function authorize(): bool
    {
        return true;
    }

    public function rules(): array
    {
        $novel = $this->route('novel');

        return [
            'title' => [
                'sometimes',
                'required',
                'string',
                'max:255',
                Rule::unique('novels', 'title')->ignore($novel),
            ],
            'genre' => 'sometimes|required|string|max:100',
            'synopsis' => 'sometimes|nullable|string',
            'total_chapter' => 'sometimes|required|integer|min:0',
            'author' => 'sometimes|nullable|string|max:255',
            'release_year' => 'sometimes|nullable|integer|min:1900|max:2100',
            'file_path' => 'sometimes|nullable|image|mimes:jpg,jpeg,png,webp|max:10240',
        ];
    }
}
