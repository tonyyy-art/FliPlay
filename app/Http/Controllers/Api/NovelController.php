<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Http\Requests\StoreNovelRequest;
use App\Http\Requests\UpdateNovelRequest;
use App\Http\Resources\NovelResource;
use App\Models\Novel;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Storage;

class NovelController extends Controller
{
    // GET /api/novels
    public function index(Request $request)
    {
        $query = Novel::query();

        if ($request->filled('search')) {
            $query->where(
                'title',
                'like',
                '%' . $request->search . '%'
            );
        }

        return NovelResource::collection(
            $query->latest()->get()
        );
    }

    // GET /api/novels/{novel}
    public function show(Novel $novel)
    {
        $novel->load('users');

        return new NovelResource($novel);
    }

    // POST /api/novels
    public function store(StoreNovelRequest $request)
    {
        $data = $request->validated();

        if ($request->hasFile('file_path')) {
            $data['file_path'] = $request->file('file_path')
                ->store('thumbnails/novels', 'public');
        }

        $novel = Novel::create($data);

        return (new NovelResource($novel))
            ->response()
            ->setStatusCode(201);
    }

    // PUT/PATCH /api/novels/{novel}
    public function update(
        UpdateNovelRequest $request,
        Novel $novel
    ) {
        $data = $request->validated();

        if ($request->hasFile('file_path')) {
            $oldFile = $novel->file_path;

            $data['file_path'] = $request->file('file_path')
                ->store('thumbnails/novels', 'public');

            if ($oldFile) {
                Storage::disk('public')->delete($oldFile);
            }
        }

        $novel->update($data);

        return new NovelResource($novel);
    }

    // DELETE /api/novels/{novel}
    public function destroy(Novel $novel)
    {
        if ($novel->file_path) {
            Storage::disk('public')->delete($novel->file_path);
        }

        $novel->delete();

        return response()->json([
            'message' => 'Novel berhasil dihapus.'
        ]);
    }
}
