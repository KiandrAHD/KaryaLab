<?php

namespace App\Http\Controllers\Api;

use App\Http\Resources\AbuseReportResource;
use App\Models\AbuseReport;
use App\Services\AuditService;
use App\Services\NotificationService;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Illuminate\Validation\Rule;

/**
 * Abuse Reports API (submit oleh pengguna terautentikasi).
 * Peninjauan/penyelesaian oleh Admin melalui AdminController.
 */
class AbuseReportController extends ApiController
{
    public const CATEGORIES = [
        'Permintaan Kontak Pribadi',
        'Potensi Eksploitasi',
        'Pelanggaran Hak Karya',
        'Konten Tidak Pantas',
    ];

    public function __construct(
        private readonly AuditService $audit,
        private readonly NotificationService $notifications,
    ) {}

    /** GET /api/abuse-reports (hanya milik sendiri, admin melihat semua via /api/admin) */
    public function index(Request $request): JsonResponse
    {
        $query = AbuseReport::query()->where('reported_by', $request->user()->id);

        return $this->paginated(AbuseReportResource::collection($query->latest('created_at')->paginate($this->perPage($request))));
    }

    /** POST /api/abuse-reports */
    public function store(Request $request): JsonResponse
    {
        $data = $request->validate([
            'targetType' => ['required', Rule::in(['project', 'need', 'collaboration'])],
            'targetId' => ['required', 'string', 'max:64'],
            'targetLabel' => ['required', 'string', 'max:200'],
            'category' => ['required', Rule::in(self::CATEGORIES)],
            'details' => ['required', 'string', 'min:10', 'max:5000'],
        ]);

        $report = DB::transaction(function () use ($data, $request) {
            $report = AbuseReport::create([
                'reported_by' => $request->user()->id,
                'reporter_role' => $request->user()->primaryRole(),
                'target_type' => $data['targetType'],
                'target_id' => $data['targetId'],
                'target_label' => $data['targetLabel'],
                'category' => $data['category'],
                'details' => $data['details'],
                'status' => 'Open',
            ]);

            $this->audit->record(
                $request->user(),
                'report',
                $report->id,
                $data['targetLabel'],
                "Laporan keselamatan/penyalahgunaan ({$data['category']})",
                'Created',
                $data['details'],
            );

            $this->notifications->toRole('admin', "Laporan Baru: {$data['category']}", "Objek: {$data['targetLabel']}.");

            return $report;
        });

        return $this->created(new AbuseReportResource($report), 'Laporan tercatat dan diteruskan ke antrean keselamatan Platform Admin.');
    }
}