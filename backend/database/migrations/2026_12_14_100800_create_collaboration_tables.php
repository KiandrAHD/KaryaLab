<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('collaboration_requests', function (Blueprint $table) {
            $table->ulid('id')->primary();
            $table->foreignUlid('project_id')->constrained()->cascadeOnDelete();
            $table->foreignUlid('partner_organization_id')->constrained()->cascadeOnDelete();
            $table->foreignUlid('need_id')->nullable()->constrained('partner_needs')->nullOnDelete();
            $table->foreignUlid('requested_by')->constrained('users')->cascadeOnDelete();
            $table->string('type', 64); // Project Interest | Custom Project Request | Testing & Validation | Implementation & Adoption
            $table->text('scope_description');
            $table->string('duration', 120);
            $table->text('commercial_transparency');
            $table->json('requested_permissions');
            // Draft, Submitted, Under Review, Pending Response, Clarification, Accepted,
            // Pending Consent, Authorized, In Progress, On Hold, Completed, Declined, Cancelled, Disputed
            $table->string('status', 48)->default('Draft');
            $table->text('progress_note')->nullable();
            $table->timestamps();

            $table->index('status');
            $table->index('project_id');
            $table->index('partner_organization_id');
        });

        Schema::create('collaboration_status_history', function (Blueprint $table) {
            $table->ulid('id')->primary();
            $table->foreignUlid('collaboration_request_id')->constrained()->cascadeOnDelete();
            $table->string('status', 48);
            $table->foreignUlid('actor_user_id')->nullable()->constrained('users')->nullOnDelete();
            $table->string('actor_name', 160);
            $table->text('note');
            $table->timestamp('occurred_at');
            $table->timestamps();

            $table->index(['collaboration_request_id', 'occurred_at'], 'collab_history_request_time_idx');
        });

        Schema::create('collaboration_consents', function (Blueprint $table) {
            $table->ulid('id')->primary();
            $table->foreignUlid('collaboration_request_id')->constrained()->cascadeOnDelete();
            $table->foreignUlid('project_id')->constrained()->cascadeOnDelete();
            $table->foreignUlid('grantor_user_id')->constrained('users')->cascadeOnDelete();
            $table->string('grantor_name', 160);
            $table->string('grantor_authority', 200);
            $table->string('recipient_org_name', 200);
            $table->text('scope_summary');
            $table->timestamp('expires_at');
            $table->string('terms_version', 64);
            $table->timestamp('granted_at');
            $table->timestamp('revoked_at')->nullable();
            $table->text('revoked_reason')->nullable();
            $table->timestamps();

            $table->index(['collaboration_request_id', 'revoked_at']);
        });

        Schema::create('collaboration_consent_permissions', function (Blueprint $table) {
            $table->id();
            $table->foreignUlid('collaboration_consent_id')
                ->constrained('collaboration_consents', 'id', 'consent_perm_consent_fk')
                ->cascadeOnDelete();
            $table->string('permission', 64); // demo_access | testing | modification | source_code_access | commercial_usage
            $table->unique(['collaboration_consent_id', 'permission'], 'consent_permission_unique');
        });

        Schema::create('collaboration_progress', function (Blueprint $table) {
            $table->ulid('id')->primary();
            $table->foreignUlid('collaboration_request_id')->constrained()->cascadeOnDelete();
            $table->foreignUlid('actor_user_id')->nullable()->constrained('users')->nullOnDelete();
            $table->string('status', 48);
            $table->text('note');
            $table->timestamp('occurred_at');
            $table->timestamps();
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('collaboration_progress');
        Schema::dropIfExists('collaboration_consent_permissions');
        Schema::dropIfExists('collaboration_consents');
        Schema::dropIfExists('collaboration_status_history');
        Schema::dropIfExists('collaboration_requests');
    }
};
