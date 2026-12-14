<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use Illuminate\Foundation\Auth\Access\AuthorizesRequests;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Resources\Json\JsonResource;
use Illuminate\Http\Resources\Json\ResourceCollection;

/**
 * Base controller untuk seluruh API domain KaryaLab.
 * Menyediakan envelope respons konsisten: { data, meta, message }.
 */
abstract class ApiController extends Controller
{
    use AuthorizesRequests;
    protected function success(mixed $data = null, string $message = '', int $status = 200): JsonResponse
    {
        $payload = ['data' => $data];

        if ($message !== '') {
            $payload['message'] = $message;
        }

        return response()->json($payload, $status);
    }

    protected function created(mixed $data = null, string $message = ''): JsonResponse
    {
        return $this->success($data, $message, 201);
    }

    protected function error(string $message, int $status = 422, array $errors = []): JsonResponse
    {
        $payload = ['message' => $message];

        if ($errors !== []) {
            $payload['errors'] = $errors;
        }

        return response()->json($payload, $status);
    }

    protected function paginated(ResourceCollection $collection, array $extraMeta = []): JsonResponse
    {
        $resource = $collection->resource;

        return response()->json([
            'data' => $collection->collection,
            'meta' => array_merge([
                'currentPage' => $resource->currentPage(),
                'perPage' => $resource->perPage(),
                'total' => $resource->total(),
                'lastPage' => $resource->lastPage(),
                'from' => $resource->firstItem(),
                'to' => $resource->lastItem(),
            ], $extraMeta),
        ]);
    }

    protected function authorizeOrFail(string $ability, mixed $arguments = null): void
    {
        $this->authorize($ability, $arguments);
    }

    /** Per-page aman (1..100, default 15). */
    protected function perPage(\Illuminate\Http\Request $request, int $default = 15): int
    {
        return max(1, min(100, (int) $request->query('perPage', $default)));
    }
}