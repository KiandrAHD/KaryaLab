<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('student_profiles', function (Blueprint $table) {
            $table->ulid('id')->primary();
            $table->foreignUlid('user_id')->unique()->constrained()->cascadeOnDelete();
            $table->string('display_name', 160);
            $table->string('major', 96);
            $table->string('grade', 32);
            $table->unsignedSmallInteger('graduation_year');
            $table->text('bio')->nullable();
            // Kode pembanding sekolah; tidak pernah ditampilkan publik.
            $table->string('school_reference_code', 64);
            $table->boolean('show_bio_public')->default(true);
            $table->boolean('show_major_public')->default(true);
            $table->boolean('require_guardian_consent_for_external')->default(true);
            $table->timestamps();

            $table->index('display_name');
        });

        Schema::create('student_verifications', function (Blueprint $table) {
            $table->ulid('id')->primary();
            $table->foreignUlid('student_profile_id')->constrained()->cascadeOnDelete();
            // Awaiting School Validation, Revision Required, School Rejected,
            // Awaiting Final Approval, Approved, Rejected
            $table->string('status', 64)->index();
            $table->text('note')->nullable();
            $table->foreignUlid('school_validated_by')->nullable()->constrained('users')->nullOnDelete();
            $table->timestamp('school_validated_at')->nullable();
            $table->foreignUlid('admin_approved_by')->nullable()->constrained('users')->nullOnDelete();
            $table->timestamp('admin_approved_at')->nullable();
            $table->timestamps();

            $table->index(['student_profile_id', 'status']);
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('student_verifications');
        Schema::dropIfExists('student_profiles');
    }
};
