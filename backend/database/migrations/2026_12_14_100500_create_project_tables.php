<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('projects', function (Blueprint $table) {
            $table->ulid('id')->primary();
            $table->string('slug', 200)->unique();
            $table->string('title', 200);
            $table->string('tagline', 255);
            $table->string('ownership_type', 32)->default('individual'); // individual | team
            $table->foreignUlid('owner_user_id')->constrained('users')->cascadeOnDelete();
            $table->foreignUlid('owner_team_id')->nullable()->constrained('teams')->nullOnDelete();
            $table->foreignUlid('project_leader_user_id')->nullable()->constrained('users')->nullOnDelete();
            $table->string('owner_display_name', 160);
            $table->string('project_leader_name', 160)->nullable();
            $table->string('major', 96);
            $table->unsignedSmallInteger('year');
            $table->string('category_id', 64)->constrained('categories');
            $table->text('problem_statement');
            $table->text('solution_summary');
            $table->text('target_users');
            $table->text('unique_value');
            $table->json('technologies');
            $table->string('demo_url', 500)->nullable();
            $table->string('repository_url', 500)->nullable();
            $table->text('documentation_summary');
            $table->text('ip_ownership_statement');
            $table->text('ip_third_party_assets');
            $table->text('ip_default_rights_notice');
            $table->unsignedTinyInteger('self_readiness_level')->default(1);
            $table->text('self_evidence_summary');
            $table->unsignedTinyInteger('verified_readiness_level')->nullable();
            // Not Submitted, Pending Curator Review, Verified, Revision Required
            $table->string('readiness_status', 48)->default('Not Submitted');
            $table->text('readiness_feedback')->nullable();
            // Draft, Pending Review, Published, Revision Required, Rejected, Unpublished
            $table->string('status', 48)->default('Draft');
            $table->text('moderation_note')->nullable();
            $table->timestamp('published_at')->nullable();
            $table->boolean('is_demo_sample')->default(false);
            $table->timestamps();

            $table->index(['status', 'category_id']);
            $table->index(['status', 'published_at']);
            $table->index('owner_user_id');
            $table->index('major');
        });

        Schema::create('project_tag', function (Blueprint $table) {
            $table->foreignUlid('project_id')->constrained()->cascadeOnDelete();
            $table->foreignUlid('tag_id')->constrained()->cascadeOnDelete();
            $table->primary(['project_id', 'tag_id']);
        });

        Schema::create('project_contributors', function (Blueprint $table) {
            $table->ulid('id')->primary();
            $table->foreignUlid('project_id')->constrained()->cascadeOnDelete();
            $table->foreignUlid('user_id')->nullable()->constrained()->nullOnDelete();
            $table->string('display_name', 160);
            $table->string('major', 96)->nullable();
            $table->string('project_role', 32); // Project Owner | Project Leader | Contributor
            $table->text('contribution_summary');
            $table->boolean('confirmed_by_contributor')->default(false);
            $table->boolean('active')->default(true);
            $table->timestamps();

            $table->index(['project_id', 'active']);
        });

        Schema::create('project_media', function (Blueprint $table) {
            $table->ulid('id')->primary();
            $table->foreignUlid('project_id')->constrained()->cascadeOnDelete();
            $table->string('kind', 48)->default('document'); // image | video | document | demo
            $table->string('title', 200)->nullable();
            $table->string('storage_disk', 48)->default('local');
            $table->string('storage_path');
            $table->string('mime_type', 120);
            $table->unsignedBigInteger('size_bytes');
            $table->string('visibility', 32)->default('private'); // public | restricted | private
            $table->timestamps();

            $table->index(['project_id', 'visibility']);
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('project_media');
        Schema::dropIfExists('project_contributors');
        Schema::dropIfExists('project_tag');
        Schema::dropIfExists('projects');
    }
};
