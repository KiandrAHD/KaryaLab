<?php

namespace App\Services;

use App\Enums\UserRole;
use App\Models\AppNotification;
use App\Models\User;

class NotificationService
{
    public function toUser(User $user, string $title, string $body): AppNotification
    {
        return AppNotification::create([
            'user_id' => $user->id,
            'title' => $title,
            'body' => $body,
        ]);
    }

    /** Notifikasi antrean kerja untuk semua pemegang role tertentu. */
    public function toRole(UserRole|string $role, string $title, string $body): void
    {
        $name = $role instanceof UserRole ? $role->value : $role;

        User::query()
            ->whereHas('roles', fn ($q) => $q->where('name', $name))
            ->each(fn (User $user) => $this->toUser($user, $title, $body));
    }

    public function markRead(User $user, ?string $notificationId = null): int
    {
        $query = $user->appNotifications()->whereNull('read_at');

        if ($notificationId !== null) {
            $query->where('id', $notificationId);
        }

        return $query->update(['read_at' => now()]);
    }

    public function unreadCount(User $user): int
    {
        return $user->appNotifications()->whereNull('read_at')->count();
    }
}
