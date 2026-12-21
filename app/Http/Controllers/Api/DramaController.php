<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Http\Requests\StoreDramaRequest;
use App\Http\Requests\UpdateDramaRequest;
use App\Http\Resources\DramaResource;
use App\Models\Drama;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Storage;

class DramaController extends Controller
{
    // GET /api/dramas
    public function index(Request $request)
    {
        $query = Drama::query();

        if ($request->filled('search')) {
            $query->where(
                'title',
                'like',
                '%' . $request->search . '%'
            );
        }

        return DramaResource::collection(
            $query->latest()->get()
        );
    }

    // GET /api/dramas/{drama}
    public function show(Drama $drama)
    {
        $drama->load('users');

        return new DramaResource($drama);
    }

    // POST /api/dramas
    public function store(StoreDramaRequest $request)
    {
        $data = $request->validated();

        if ($request->hasFile('file_path')) {
            $data['file_path'] = $request->file('file_path')
                ->store('thumbnails/dramas', 'public');
        }

        $drama = Drama::create($data);

        return (new DramaResource($drama))
            ->response()
            ->setStatusCode(201);
    }

    // PUT/PATCH /api/dramas/{drama}
    public function update(
        UpdateDramaRequest $request,
        Drama $drama
    ) {
        $data = $request->validated();

        if ($request->hasFile('file_path')) {
            $oldFile = $drama->file_path;

            $data['file_path'] = $request->file('file_path')
                ->store('thumbnails/dramas', 'public');

            if ($oldFile) {
                Storage::disk('public')->delete($oldFile);
            }
        }

        $drama->update($data);

        return new DramaResource($drama);
    }

    // DELETE /api/dramas/{drama}
    public function destroy(Drama $drama)
    {
        if ($drama->file_path) {
            Storage::disk('public')->delete($drama->file_path);
        }

        $drama->delete();

        return response()->json([
            'message' => 'Drama berhasil dihapus.'
        ]);
    }
}
