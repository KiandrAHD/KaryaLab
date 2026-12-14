<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('partner_needs', function (Blueprint $table) {
            $table->ulid('id')->primary();
            $table->foreignUlid('partner_organization_id')->constrained()->cascadeOnDelete();
            $table->foreignUlid('created_by')->constrained('users')->cascadeOnDelete();
            $table->string('title', 200);
            $table->text('problem_statement');
            $table->text('current_condition');
            $table->text('business_impact');
            $table->text('expected_outcome');
            $table->string('category_id', 64)->constrained('categories');
            $table->text('target_users');
            $table->string('priority', 16)->default('Sedang'); // Tinggi | Sedang | Rendah
            $table->string('estimated_timeline', 120);
            $table->unsignedTinyInteger('min_readiness_level')->default(1);
            $table->text('collaboration_readiness');
            // Draft, Pending Review, Published, Revision Required, Rejected, Closed
            $table->string('status', 48)->default('Draft');
            $table->text('moderation_note')->nullable();
            $table->timestamp('published_at')->nullable();
            $table->boolean('is_demo_sample')->default(false);
            $table->timestamps();

            $table->index(['status', 'partner_organization_id']);
            $table->index(['status', 'category_id']);
            $table->index(['status', 'published_at']);
        });

        Schema::create('partner_need_capabilities', function (Blueprint $table) {
            $table->id();
            $table->foreignUlid('partner_need_id')->constrained()->cascadeOnDelete();
            $table->string('capability', 200);
            $table->index('partner_need_id');
        });

        Schema::create('partner_need_technologies', function (Blueprint $table) {
            $table->id();
            $table->foreignUlid('partner_need_id')->constrained()->cascadeOnDelete();
            $table->string('technology', 120);
            $table->index('partner_need_id');
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('partner_need_technologies');
        Schema::dropIfExists('partner_need_capabilities');
        Schema::dropIfExists('partner_needs');
    }
};
