<?php

use App\Http\Controllers\Api\AbuseReportController;
use App\Http\Controllers\Api\AdminController;
use App\Http\Controllers\Api\AuthController;
use App\Http\Controllers\Api\CollaborationController;
use App\Http\Controllers\Api\ConsentController;
use App\Http\Controllers\Api\CuratorController;
use App\Http\Controllers\Api\MatchmakerController;
use App\Http\Controllers\Api\NotificationController;
use App\Http\Controllers\Api\PartnerController;
use App\Http\Controllers\Api\ProjectController;
use App\Http\Controllers\Api\PublicCatalogController;
use App\Http\Controllers\Api\SchoolVerifierController;
use App\Http\Controllers\Api\StudentController;
use App\Http\Controllers\Api\WorkspaceController;
use Illuminate\Support\Facades\Route;

/*
|--------------------------------------------------------------------------
| Auth (publik + sesi)
|--------------------------------------------------------------------------
*/
Route::prefix('auth')->group(function () {
    Route::post('register/student', [AuthController::class, 'registerStudent'])->middleware('throttle:10,1');
    Route::post('register/partner', [AuthController::class, 'registerPartner'])->middleware('throttle:10,1');
    Route::post('login', [AuthController::class, 'login']);
    Route::post('forgot-password', [AuthController::class, 'forgotPassword'])->middleware('throttle:5,1');
    Route::post('reset-password', [AuthController::class, 'resetPassword'])->middleware('throttle:5,1');

    Route::get('email/verify/{id}/{hash}', [AuthController::class, 'verifyEmail'])
        ->middleware('signed')
        ->name('verification.verify');

    Route::middleware('auth:sanctum')->group(function () {
        Route::get('user', [AuthController::class, 'user']);
        Route::post('logout', [AuthController::class, 'logout']);
        Route::post('email/verification-notification', [AuthController::class, 'resendVerification'])
            ->middleware('throttle:3,1');
    });
});

/*
|--------------------------------------------------------------------------
| Katalog publik (tanpa autentikasi)
|--------------------------------------------------------------------------
*/
Route::prefix('catalog')->group(function () {
    Route::get('projects', [PublicCatalogController::class, 'projects']);
    Route::get('projects/{slug}', [PublicCatalogController::class, 'project']);
    Route::get('categories', [PublicCatalogController::class, 'categories']);
    Route::get('needs', [PublicCatalogController::class, 'needs']);
    Route::get('partners', [PublicCatalogController::class, 'partners']);
});

Route::get('categories', [PublicCatalogController::class, 'categories']);
Route::get('matchmaker/config', [MatchmakerController::class, 'config']);

/*
|--------------------------------------------------------------------------
| Endpoint terautentikasi
|--------------------------------------------------------------------------
*/
Route::middleware('auth:sanctum')->group(function () {
    Route::get('workspace', [WorkspaceController::class, 'index']);

    // Notifikasi pengguna sendiri
    Route::get('notifications', [NotificationController::class, 'index']);
    Route::get('notifications/unread-count', [NotificationController::class, 'unreadCount']);
    Route::post('notifications/read-all', [NotificationController::class, 'markAllRead']);
    Route::post('notifications/{notification}/read', [NotificationController::class, 'markRead']);

    // Laporan penyalahgunaan
    Route::get('abuse-reports', [AbuseReportController::class, 'index']);
    Route::post('abuse-reports', [AbuseReportController::class, 'store']);

    // Matchmaker (semua peran terautentikasi)
    Route::get('matchmaker/rank', [MatchmakerController::class, 'rank']);

    /*
    | Student workspace
    */
    Route::prefix('student')->group(function () {
        Route::get('profile', [StudentController::class, 'profile']);
        Route::put('profile', [StudentController::class, 'updateProfile']);
        Route::get('verification', [StudentController::class, 'verification']);
        Route::get('teams', [StudentController::class, 'teams']);
        Route::post('teams', [StudentController::class, 'createTeam']);
        Route::put('teams/{team}', [StudentController::class, 'updateTeam']);
        Route::post('teams/{team}/invitations', [StudentController::class, 'inviteToTeam']);
        Route::get('invitations', [StudentController::class, 'invitations']);
        Route::post('invitations/{invitation}/respond', [StudentController::class, 'respondInvitation']);
        Route::get('projects', [StudentController::class, 'projects']);
    });

    /*
    | Partner workspace
    */
    Route::prefix('partner')->group(function () {
        Route::get('profile', [PartnerController::class, 'profile']);
        Route::put('profile', [PartnerController::class, 'updateProfile']);
        Route::get('verification', [PartnerController::class, 'verification']);
        Route::get('needs', [PartnerController::class, 'needs']);
        Route::post('needs', [PartnerController::class, 'createNeed']);
        Route::put('needs/{need}', [PartnerController::class, 'updateNeed']);
        Route::delete('needs/{need}', [PartnerController::class, 'deleteNeed']);
        Route::get('discovery', [PartnerController::class, 'discoverProjects']);
        Route::get('collaborations', [PartnerController::class, 'collaborations']);
        Route::get('categories', [PartnerController::class, 'categories']);
    });

    /*
    | Proyek (pemilik & kurator & admin)
    */
    Route::get('projects', [ProjectController::class, 'index']);
    Route::post('projects', [ProjectController::class, 'store']);
    Route::get('projects/{project}', [ProjectController::class, 'show']);
    Route::put('projects/{project}', [ProjectController::class, 'update']);
    Route::delete('projects/{project}', [ProjectController::class, 'destroy']);
    Route::get('projects/{project}/contributors', [ProjectController::class, 'contributors']);
    Route::post('projects/{project}/submit', [ProjectController::class, 'submit']);

    /*
    | Kolaborasi & consent
    */
    Route::get('collaborations', [CollaborationController::class, 'index']);
    Route::post('collaborations', [CollaborationController::class, 'store']);
    Route::get('collaborations/{collaboration}', [CollaborationController::class, 'show']);
    Route::post('collaborations/{collaboration}/respond', [CollaborationController::class, 'respond']);
    Route::post('collaborations/{collaboration}/progress', [CollaborationController::class, 'updateProgress']);
    Route::get('collaborations/{collaboration}/history', [CollaborationController::class, 'history']);

    Route::get('collaborations/{collaboration}/consents', [ConsentController::class, 'index']);
    Route::post('collaborations/{collaboration}/consents', [ConsentController::class, 'store']);
    Route::post('collaborations/{collaboration}/consents/{consent}/revoke', [ConsentController::class, 'revoke']);
    Route::get('collaborations/{collaboration}/authorization', [ConsentController::class, 'authorization']);

    /*
    | School Verifier
    */
    Route::prefix('verifier')
        ->middleware('role:school_verifier,admin')
        ->group(function () {
            Route::get('queue', [SchoolVerifierController::class, 'queue']);
            Route::get('history', [SchoolVerifierController::class, 'history']);
            Route::get('students/{profile}', [SchoolVerifierController::class, 'show']);
            Route::post('students/{profile}/decision', [SchoolVerifierController::class, 'decide']);
        });

    /*
    | Curator readiness
    */
    Route::prefix('curator')
        ->middleware('role:curator,admin')
        ->group(function () {
            Route::get('queue', [CuratorController::class, 'queue']);
            Route::get('history', [CuratorController::class, 'history']);
            Route::get('rubric', [CuratorController::class, 'rubric']);
            Route::get('projects/{project}', [CuratorController::class, 'show']);
            Route::post('projects/{project}/review', [CuratorController::class, 'review']);
        });

    /*
    | Admin
    */
    Route::prefix('admin')
        ->middleware('role:admin')
        ->group(function () {
            Route::get('dashboard', [AdminController::class, 'dashboard']);
            Route::get('users', [AdminController::class, 'users']);
            Route::patch('users/{user}/status', [AdminController::class, 'updateUserStatus']);

            Route::get('students/pending', [AdminController::class, 'pendingStudents']);
            Route::post('students/{profile}/final-approval', [AdminController::class, 'finalApproveStudent']);

            Route::get('partners', [AdminController::class, 'partners']);
            Route::post('partners/{organization}/verify', [AdminController::class, 'verifyPartner']);

            Route::get('projects', [AdminController::class, 'projects']);
            Route::post('projects/{project}/moderate', [AdminController::class, 'moderateProject']);

            Route::get('needs', [AdminController::class, 'needs']);
            Route::post('needs/{need}/moderate', [AdminController::class, 'moderateNeed']);

            Route::get('abuse-reports', [AdminController::class, 'abuseReports']);
            Route::post('abuse-reports/{report}/review', [AdminController::class, 'reviewAbuseReport']);

            Route::get('audit-logs', [AdminController::class, 'auditLogs']);

            Route::get('matchmaker-config', [AdminController::class, 'matchmakerConfig']);
            Route::put('matchmaker-config', [AdminController::class, 'updateMatchmakerConfig']);

            Route::get('categories', [AdminController::class, 'categories']);
        });
});