<?php

namespace App\Http\Resources;

use Illuminate\Http\Request;

/** @mixin \App\Models\Project */
class ProjectResource extends BaseResource
{
    public function toArray(Request $request): array
    {
        return [
            'id' => $this->id,
            'slug' => $this->slug,
            'title' => $this->title,
            'tagline' => $this->tagline,
            'ownershipType' => $this->ownership_type,
            'ownerStudentId' => $this->owner_user_id,
            'ownerTeamId' => $this->owner_team_id,
            'ownerTeamType' => $this->team?->team_type,
            'ownerDisplayName' => $this->owner_display_name,
            'projectLeaderName' => (string) $this->project_leader_name,
            'major' => $this->major,
            'year' => (int) $this->year,
            'categoryId' => $this->category_id,
            'tags' => $this->tags->pluck('name')->values(),
            'problemStatement' => (string) $this->problem_statement,
            'solutionSummary' => (string) $this->solution_summary,
            'targetUsers' => (string) $this->target_users,
            'uniqueValue' => (string) $this->unique_value,
            'technologies' => $this->technologies ?? [],
            'demoUrl' => $this->demo_url,
            'repositoryUrl' => $this->repository_url,
            'documentationSummary' => (string) $this->documentation_summary,
            'contributors' => $this->contributors
                ->filter(fn ($c) => $c->active && ($c->confirmed_by_contributor || $this->viewerCanManage($request)))
                ->map(fn ($c) => [
                    'studentId' => $c->user_id,
                    'displayName' => $c->display_name,
                    'major' => (string) $c->major,
                    'projectRole' => $c->project_role,
                    'contributionSummary' => (string) $c->contribution_summary,
                    'confirmedByContributor' => (bool) $c->confirmed_by_contributor,
                    'active' => (bool) $c->active,
                ])->values(),
            'ipDeclaration' => [
                'ownershipStatement' => (string) $this->ip_ownership_statement,
                'thirdPartyAssets' => (string) $this->ip_third_party_assets,
                'defaultRightsNotice' => (string) $this->ip_default_rights_notice,
            ],
            'selfReadinessLevel' => (int) $this->self_readiness_level,
            'selfEvidenceSummary' => (string) $this->self_evidence_summary,
            'verifiedReadinessLevel' => $this->verified_readiness_level !== null ? (int) $this->verified_readiness_level : null,
            'readinessStatus' => $this->readiness_status,
            'readinessFeedback' => $this->readiness_feedback,
            'readinessHistory' => $this->readinessReviews
                ->map(fn ($review) => [
                    'id' => $review->id,
                    'recordedAt' => $review->created_at?->toIso8601String(),
                    'actorName' => $review->actor_name,
                    'actorRole' => $review->actor_role,
                    'kind' => $review->kind,
                    'level' => (int) $review->level,
                    'rubricVersion' => $review->rubric_version,
                    'feedback' => (string) $review->feedback,
                ])->values(),
            'status' => $this->status,
            'moderationNote' => $this->moderation_note,
            'publishedAt' => $this->published_at?->toIso8601String(),
            'isDemoSample' => (bool) $this->is_demo_sample,
        ];
    }

    private function viewerCanManage(Request $request): bool
    {
        $user = $request->user();

        return $user !== null
            && ($user->id === $this->owner_user_id || $user->hasAnyRole(['admin', 'curator']));
    }
}
