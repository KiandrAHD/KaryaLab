<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('readiness_rubrics', function (Blueprint $table) {
            $table->string('version', 32)->primary(); // e.g. KL-RL-0.9
            $table->json('levels')->nullable();
            $table->text('notes')->nullable();
            $table->boolean('is_active')->default(true);
            $table->timestamps();
        });

        Schema::create('readiness_reviews', function (Blueprint $table) {
            $table->ulid('id')->primary();
            $table->foreignUlid('project_id')->constrained()->cascadeOnDelete();
            // self_assessment | curator_verified | revision_requested
            $table->string('kind', 32);
            $table->unsignedTinyInteger('level');
            $table->string('rubric_version', 32)->default('KL-RL-0.9');
            $table->foreignUlid('actor_user_id')->nullable()->constrained('users')->nullOnDelete();
            $table->string('actor_name', 160);
            $table->string('actor_role', 48);
            $table->text('feedback');
            $table->timestamps();

            $table->index(['project_id', 'created_at']);
        });

        Schema::create('readiness_evidence', function (Blueprint $table) {
            $table->ulid('id')->primary();
            $table->foreignUlid('readiness_review_id')->constrained()->cascadeOnDelete();
            $table->string('summary', 500);
            $table->string('url', 500)->nullable();
            $table->string('storage_disk', 48)->nullable();
            $table->string('storage_path')->nullable();
            $table->string('visibility', 32)->default('curator_only');
            $table->timestamps();
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('readiness_evidence');
        Schema::dropIfExists('readiness_reviews');
        Schema::dropIfExists('readiness_rubrics');
    }
};
