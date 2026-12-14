<?php

namespace Database\Seeders;

use App\Enums\RolePermission;
use App\Enums\UserRole;
use App\Models\Permission;
use App\Models\Role;
use Illuminate\Database\Seeder;

class RolePermissionSeeder extends Seeder
{
    /** @return array<string, list<RolePermission>> */
    private function mapping(): array
    {
        return [
            UserRole::Visitor->value => [],
            UserRole::Student->value => [
                RolePermission::ProjectCreate,
                RolePermission::CollaborationCreate,
                RolePermission::ConsentGrant,
            ],
            UserRole::Partner->value => [
                RolePermission::PartnerProfileUpdate,
                RolePermission::NeedCreate,
                RolePermission::CollaborationCreate,
                RolePermission::CollaborationManage,
            ],
            UserRole::SchoolVerifier->value => [
                RolePermission::StudentProfileRead,
                RolePermission::StudentVerify,
            ],
            UserRole::Curator->value => [
                RolePermission::ProjectReadAll,
                RolePermission::ReadinessReview,
            ],
            UserRole::Admin->value => RolePermission::cases(),
        ];
    }

    public function run(): void
    {
        $permissions = collect(RolePermission::cases())->mapWithKeys(fn (RolePermission $permission) => [
            $permission->value => Permission::firstOrCreate(
                ['name' => $permission->value],
                ['label' => $permission->value],
            ),
        ]);

        foreach ($this->mapping() as $roleName => $granted) {
            $role = Role::firstOrCreate(
                ['name' => $roleName],
                ['label' => UserRole::from($roleName)->label()],
            );

            $role->permissions()->sync(
                collect($granted)->map(fn (RolePermission $permission) => $permissions[$permission->value]->id)->all(),
            );
        }
    }
}
