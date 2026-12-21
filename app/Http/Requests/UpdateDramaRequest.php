<?php

namespace App\Http\Requests;

use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Validation\Rule;

class UpdateDramaRequest extends FormRequest
{
    public function authorize(): bool
    {
        return true;
    }

    public function rules(): array
    {
        $drama = $this->route('drama');

        return [
            'title' => [
                'sometimes',
                'required',
                'string',
                'max:255',
                Rule::unique('dramas', 'title')->ignore($drama),
            ],
            'genre' => 'sometimes|required|string|max:100',
            'synopsis' => 'sometimes|nullable|string',
            'total_episode' => 'sometimes|required|integer|min:0',
            'country' => 'sometimes|nullable|string|max:100',
            'release_year' => 'sometimes|nullable|integer|min:1900|max:2100',
            'file_path' => 'sometimes|nullable|image|mimes:jpg,jpeg,png,webp|max:10240',
        ];
    }
}
