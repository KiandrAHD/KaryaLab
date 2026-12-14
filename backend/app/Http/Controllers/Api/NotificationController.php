<?php

namespace App\Http\Controllers\Api;

use App\Http\Resources\NotificationResource;
use App\Models\AppNotification;
use App\Services\NotificationService;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

/**
 * Notifications API: persistent, user-specific, unread count, mark as read.
 * Setiap pengguna hanya dapat mengakses notifikasinya sendiri.
 */
class NotificationController extends ApiController
{
    public function __construct(private readonly NotificationService $notifications) {}

    /** GET /api/notifications */
    public function index(Request $request): JsonResponse
    {
        $query = $request->user()->appNotifications();

        if ($request->boolean('unreadOnly')) {
            $query->whereNull('read_at');
        }

        $paginated = $query->paginate($this->perPage($request, 30));

        return response()->json([
            'data' => NotificationResource::collection($paginated->items())->resolve(),
            'meta' => [
                'currentPage' => $paginated->currentPage(),
                'perPage' => $paginated->perPage(),
                'total' => $paginated->total(),
                'lastPage' => $paginated->lastPage(),
                'unreadCount' => $this->notifications->unreadCount($request->user()),
            ],
        ]);
    }

    /** GET /api/notifications/unread-count */
    public function unreadCount(Request $request): JsonResponse
    {
        return $this->success(['unreadCount' => $this->notifications->unreadCount($request->user())]);
    }

    /** POST /api/notifications/{notification}/read */
    public function markRead(Request $request, AppNotification $notification): JsonResponse
    {
        if ($notification->user_id !== $request->user()->id) {
            return $this->error('Data tidak ditemukan.', 404);
        }

        if ($notification->read_at === null) {
            $notification->update(['read_at' => now()]);
        }

        return $this->success(
            new NotificationResource($notification->fresh()),
            'Notifikasi ditandai sudah dibaca.',
        );
    }

    /** POST /api/notifications/read-all */
    public function markAllRead(Request $request): JsonResponse
    {
        $count = $this->notifications->markRead($request->user());

        return $this->success(['updated' => $count], 'Semua notifikasi ditandai sudah dibaca.');
    }
}