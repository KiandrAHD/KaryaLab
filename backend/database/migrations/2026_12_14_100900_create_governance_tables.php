<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('audit_logs', function (Blueprint $table) {
            $table->ulid('id')->primary();
            $table->timestamp('occurred_at')->index();
            $table->foreignUlid('actor_user_id')->nullable()->constrained('users')->nullOnDelete();
            $table->string('actor_name', 160);
            $table->string('actor_role', 48);
            $table->string('object_type', 48);
            $table->string('object_id', 64);
            $table->string('object_label', 200);
            $table->string('action', 200);
            $table->string('outcome', 32);
            $table->text('reason');
            $table->json('metadata')->nullable();
            $table->timestamps();

            $table->index(['object_type', 'object_id']);
            $table->index(['actor_user_id', 'occurred_at']);
        });

        Schema::create('app_notifications', function (Blueprint $table) {
            $table->ulid('id')->primary();
            $table->foreignUlid('user_id')->nullable()->constrained()->cascadeOnDelete();
            // Role broadcast (dipakai antrean kerja peran); tetap diperiksa saat dibaca.
            $table->string('target_role', 48)->nullable();
            $table->string('title', 200);
            $table->text('body');
            $table->timestamp('read_at')->nullable();
            $table->timestamps();

            $table->index(['user_id', 'read_at']);
            $table->index(['target_role', 'read_at']);
        });

        Schema::create('abuse_reports', function (Blueprint $table) {
            $table->ulid('id')->primary();
            $table->foreignUlid('reported_by')->nullable()->constrained('users')->nullOnDelete();
            $table->string('reporter_role', 48);
            $table->string('target_type', 32); // project | need | collaboration
            $table->string('target_id', 64);
            $table->string('target_label', 200);
            $table->string('category', 80);
            $table->text('details');
            $table->string('status', 32)->default('Open')->index(); // Open | Under Review | Resolved
            $table->text('resolution_note')->nullable();
            $table->foreignUlid('resolved_by')->nullable()->constrained('users')->nullOnDelete();
            $table->timestamp('resolved_at')->nullable();
            $table->timestamps();
        });

        Schema::create('moderation_reviews', function (Blueprint $table) {
            $table->ulid('id')->primary();
            $table->string('reviewable_type', 32); // project | partner_need
            $table->string('reviewable_id', 64);
            $table->foreignUlid('reviewer_user_id')->nullable()->constrained('users')->nullOnDelete();
            $table->string('decision', 32); // Published | Revision Required | Rejected
            $table->text('reason');
            $table->timestamp('occurred_at');
            $table->timestamps();

            $table->index(['reviewable_type', 'reviewable_id']);
        });

        Schema::create('system_settings', function (Blueprint $table) {
            $table->string('key', 96)->primary();
            $table->json('value');
            $table->timestamps();
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('system_settings');
        Schema::dropIfExists('moderation_reviews');
        Schema::dropIfExists('abuse_reports');
        Schema::dropIfExists('app_notifications');
        Schema::dropIfExists('audit_logs');
    }
};
