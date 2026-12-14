<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('partner_organizations', function (Blueprint $table) {
            $table->ulid('id')->primary();
            $table->string('name', 200);
            $table->string('sector', 120);
            $table->string('location', 160);
            $table->text('description')->nullable();
            $table->text('verification_scope_note')->nullable();
            $table->text('evidence_summary')->nullable();
            $table->string('account_status', 32)->default('Active')->index();
            // Draft, Pending Review, Under Verification, Revision Required,
            // Verified, Rejected, Suspended
            $table->string('verification_status', 64)->default('Pending Review')->index();
            $table->timestamp('verified_at')->nullable();
            $table->timestamps();

            $table->index('name');
        });

        Schema::create('partner_representatives', function (Blueprint $table) {
            $table->ulid('id')->primary();
            $table->foreignUlid('partner_organization_id')->constrained()->cascadeOnDelete();
            $table->foreignUlid('user_id')->nullable()->constrained()->nullOnDelete();
            $table->string('name', 160);
            $table->string('role', 120);
            $table->string('email', 190);
            $table->boolean('is_primary')->default(true);
            $table->timestamps();
        });

        Schema::create('partner_verifications', function (Blueprint $table) {
            $table->ulid('id')->primary();
            $table->foreignUlid('partner_organization_id')->constrained()->cascadeOnDelete();
            $table->string('status', 64)->index();
            $table->text('note')->nullable();
            $table->foreignUlid('reviewed_by')->nullable()->constrained('users')->nullOnDelete();
            $table->timestamp('reviewed_at')->nullable();
            $table->timestamps();
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('partner_verifications');
        Schema::dropIfExists('partner_representatives');
        Schema::dropIfExists('partner_organizations');
    }
};
