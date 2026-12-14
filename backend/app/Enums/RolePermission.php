<?php

namespace App\Enums;

/**
 * Daftar permission granular yang dipakai server-side (Policies + middleware).
 * Role -> permission assignment didefinisikan di RolePermissionSeeder.
 */
enum RolePermission: string
{
    case StudentProfileRead = 'students.profile.read';
    case StudentProfileUpdate = 'students.profile.update';
    case StudentVerify = 'students.verify';
    case StudentApprove = 'students.approve';
    case PartnerProfileRead = 'partners.profile.read';
    case PartnerProfileUpdate = 'partners.profile.update';
    case PartnerVerify = 'partners.verify';
    case ProjectReadAll = 'projects.read.all';
    case ProjectCreate = 'projects.create';
    case ProjectUpdateAny = 'projects.update.any';
    case ProjectModerate = 'projects.moderate';
    case NeedCreate = 'needs.create';
    case NeedModerate = 'needs.moderate';
    case ReadinessReview = 'readiness.review';
    case CollaborationCreate = 'collaborations.create';
    case CollaborationManage = 'collaborations.manage';
    case ConsentGrant = 'consents.grant';
    case AdminDashboard = 'admin.dashboard';
    case UsersManage = 'users.manage';
    case AuditRead = 'audit.read';
    case ReportsModerate = 'reports.moderate';
    case MatchmakerConfigure = 'matchmaker.configure';

    /** @return list<string> */
    public static function values(): array
    {
        return array_map(fn (self $p) => $p->value, self::cases());
    }
}
