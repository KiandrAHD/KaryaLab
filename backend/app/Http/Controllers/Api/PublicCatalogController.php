<?php

namespace App\Http\Controllers\Api;

use App\Enums\NeedStatus;
use App\Enums\ProjectStatus;
use App\Http\Resources\CategoryResource;
use App\Http\Resources\NeedResource;
use App\Http\Resources\PartnerResource;
use App\Http\Resources\ProjectResource;
use App\Models\Category;
use App\Models\PartnerNeed;
use App\Models\PartnerOrganization;
use App\Models\Project;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

/**
 * Public catalog API (tanpa autentikasi). Hanya menampilkan data Published.
 * Tidak pernah mengembalikan email privat, kode referensi sekolah, atau data privat lain.
 */
class PublicCatalogController extends ApiController
{
    /** GET /api/catalog/projects */
    public function projects(Request $request): JsonResponse
    {
        $query = Project::query()
            ->where('status', ProjectStatus::Published->value)
            ->whereNotNull('published_at')
            ->with(['category', 'tags', 'contributors', 'team']);

        if ($categoryId = $request->query('categoryId')) {
            $query->where('category_id', $categoryId);
        }

        if ($major = trim((string) $request->query('major', ''))) {
            $query->where('major', 'like', "%{$major}%");
        }

        // Readiness filter memakai Verified RL bila ada, selain itu Self-Assessed RL.
        if ($minRl = $request->query('minReadinessLevel')) {
            $query->whereRaw('COALESCE(verified_readiness_level, self_readiness_level) >= ?', [(int) $minRl]);
        }

        if ($verifiedOnly = $request->boolean('verifiedOnly')) {
            $query->whereNotNull('verified_readiness_level');
        }

        if ($search = trim((string) $request->query('q', ''))) {
            $query->where(function ($q) use ($search) {
                $q->where('title', 'like', "%{$search}%")
                    ->orWhere('tagline', 'like', "%{$search}%")
                    ->orWhere('problem_statement', 'like', "%{$search}%")
                    ->orWhere('solution_summary', 'like', "%{$search}%");
            });
        }

        $paginated = $query->orderByDesc('published_at')->paginate($this->perPage($request, 12));

        return response()->json([
            'data' => ProjectResource::collection($paginated->items())->resolve(),
            'meta' => [
                'currentPage' => $paginated->currentPage(),
                'perPage' => $paginated->perPage(),
                'total' => $paginated->total(),
                'lastPage' => $paginated->lastPage(),
            ],
        ]);
    }

    /** GET /api/catalog/projects/{slug} */
    public function project(Request $request, string $slug): JsonResponse
    {
        $project = Project::query()
            ->where('slug', $slug)
            ->with(['category', 'tags', 'contributors', 'readinessReviews.evidence', 'team'])
            ->firstOrFail();

        if (! $request->user()?->can('view', $project)) {
            return $this->error('Data tidak ditemukan.', 404);
        }

        return $this->success(new ProjectResource($project));
    }

    /** GET /api/catalog/categories */
    public function categories(): JsonResponse
    {
        return $this->success(CategoryResource::collection(Category::query()->orderBy('position')->get()));
    }

    /** GET /api/catalog/needs */
    public function needs(Request $request): JsonResponse
    {
        $query = PartnerNeed::query()
            ->where('status', NeedStatus::Published->value)
            ->with(['organization', 'category', 'capabilities', 'technologies']);

        if ($categoryId = $request->query('categoryId')) {
            $query->where('category_id', $categoryId);
        }

        if ($minRl = $request->query('minReadinessLevel')) {
            $query->where('min_readiness_level', '<=', (int) $minRl);
        }

        if ($priority = $request->query('priority')) {
            $query->where('priority', $priority);
        }

        if ($search = trim((string) $request->query('q', ''))) {
            $query->where(function ($q) use ($search) {
                $q->where('title', 'like', "%{$search}%")
                    ->orWhere('problem_statement', 'like', "%{$search}%");
            });
        }

        $paginated = $query->orderByDesc('published_at')->paginate($this->perPage($request, 12));

        return response()->json([
            'data' => NeedResource::collection($paginated->items())->resolve(),
            'meta' => [
                'currentPage' => $paginated->currentPage(),
                'perPage' => $paginated->perPage(),
                'total' => $paginated->total(),
                'lastPage' => $paginated->lastPage(),
            ],
        ]);
    }

    /** GET /api/catalog/partners */
    public function partners(Request $request): JsonResponse
    {
        $query = PartnerOrganization::query()
            ->where('verification_status', \App\Enums\PartnerVerificationStatus::Verified->value)
            ->with(['primaryRepresentative', 'verifications']);

        if ($sector = $request->query('sector')) {
            $query->where('sector', $sector);
        }

        if ($search = trim((string) $request->query('q', ''))) {
            $query->where('name', 'like', "%{$search}%");
        }

        return $this->paginated(PartnerResource::collection($query->latest('verified_at')->paginate($this->perPage($request, 12))));
    }
}