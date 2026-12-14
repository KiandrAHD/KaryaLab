<?php

namespace App\Http\Middleware;

use Closure;
use Illuminate\Http\Request;
use Symfony\Component\HttpFoundation\Response;

/**
 * Membatasi endpoint berdasarkan role yang tersimpan di database.
 * Role TIDAK pernah dibaca dari input client.
 */
class EnsureRole
{
    public function handle(Request $request, Closure $next, string ...$roles): Response
    {
        $user = $request->user();

        if (! $user) {
            return response()->json(['message' => 'Tidak terautentikasi.'], 401);
        }

        if ($user->account_status === 'Suspended') {
            return response()->json(['message' => 'Akun ditangguhkan.'], 403);
        }

        if (! $user->hasAnyRole($roles)) {
            return response()->json([
                'message' => 'Akses ditolak untuk peran Anda.',
                'required_roles' => $roles,
            ], 403);
        }

        return $next($request);
    }
}
