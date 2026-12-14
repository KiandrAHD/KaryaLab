<?php

use App\Http\Middleware\EnsurePermission;
use App\Http\Middleware\EnsureRole;
use Illuminate\Auth\AuthenticationException;
use Illuminate\Auth\Access\AuthorizationException;
use Illuminate\Database\Eloquent\ModelNotFoundException;
use Illuminate\Foundation\Application;
use Illuminate\Foundation\Configuration\Exceptions;
use Illuminate\Foundation\Configuration\Middleware;
use Illuminate\Http\Request;
use Illuminate\Validation\ValidationException;
use Symfony\Component\HttpKernel\Exception\HttpException;
use Symfony\Component\HttpKernel\Exception\NotFoundHttpException;

return Application::configure(basePath: dirname(__DIR__))
    ->withRouting(
        web: __DIR__.'/../routes/web.php',
        api: __DIR__.'/../routes/api.php',
        commands: __DIR__.'/../routes/console.php',
        health: '/up',
    )
    ->withMiddleware(function (Middleware $middleware): void {
        // Sanctum SPA: autentikasi berbasis cookie session untuk frontend first-party.
        $middleware->statefulApi();

        $middleware->alias([
            'role' => EnsureRole::class,
            'permission' => EnsurePermission::class,
        ]);

        $middleware->throttleApi('api');
    })
    ->withExceptions(function (Exceptions $exceptions): void {
        $exceptions->shouldRenderJsonWhen(
            fn (Request $request) => $request->is('api/*') || $request->expectsJson(),
        );

        // Response error konsisten untuk seluruh API; tanpa stack trace/secret.
        $exceptions->render(function (Throwable $e, Request $request) {
            if (! $request->is('api/*')) {
                return null;
            }

            $status = match (true) {
                $e instanceof ValidationException => 422,
                $e instanceof AuthenticationException => 401,
                $e instanceof AuthorizationException => 403,
                $e instanceof ModelNotFoundException, $e instanceof NotFoundHttpException => 404,
                $e instanceof HttpException => $e->getStatusCode(),
                default => 500,
            };

            $message = match (true) {
                $e instanceof ValidationException => 'Data yang dikirim tidak valid.',
                $e instanceof AuthenticationException => 'Tidak terautentikasi.',
                $e instanceof AuthorizationException => 'Aksi ini tidak diizinkan.',
                $e instanceof ModelNotFoundException, $e instanceof NotFoundHttpException => 'Data tidak ditemukan.',
                $e instanceof HttpException && $e->getMessage() !== '' => $e->getMessage(),
                default => 'Terjadi kesalahan pada server.',
            };

            $body = ['message' => $message];

            if ($e instanceof ValidationException) {
                $body['errors'] = $e->errors();
            }

            if (config('app.debug') && $status === 500) {
                $body['debug'] = $e->getMessage();
            }

            return response()->json($body, $status);
        });
    })->create();
