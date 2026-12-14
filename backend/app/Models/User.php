<?php

namespace App\Models;

use App\Enums\UserRole;
use Illuminate\Contracts\Auth\MustVerifyEmail;
use Illuminate\Database\Eloquent\Concerns\HasUlids;
use Illuminate\Database\Eloquent\Relations\BelongsToMany;
use Illuminate\Database\Eloquent\Relations\HasMany;
use Illuminate\Database\Eloquent\Relations\HasOne;
use Illuminate\Foundation\Auth\User as Authenticatable;
use Illuminate\Notifications\Notifiable;
use Laravel\Sanctum\HasApiTokens;

class User extends Authenticatable implements MustVerifyEmail
{
    use HasApiTokens, HasUlids, Notifiable;

    protected $fillable = ['name', 'email', 'password', 'account_status', 'email_verified_at'];

    protected $hidden = ['password', 'remember_token'];

    protected function casts(): array
    {
        return [
            'email_verified_at' => 'datetime',
            'password' => 'hashed',
        ];
    }

    public function roles(): BelongsToMany
    {
        return $this->belongsToMany(Role::class);
    }

    public function studentProfile(): HasOne
    {
        return $this->hasOne(StudentProfile::class);
    }

    public function partnerRepresentative(): HasOne
    {
        return $this->hasOne(PartnerRepresentative::class);
    }

    public function appNotifications(): HasMany
    {
        return $this->hasMany(AppNotification::class)->latest('created_at');
    }

    public function teams(): BelongsToMany
    {
        return $this->belongsToMany(Team::class, 'team_members')->withPivot(['team_role', 'joined_at', 'active']);
    }

    public function ownedProjects(): HasMany
    {
        return $this->hasMany(Project::class, 'owner_user_id');
    }

    // --- Role & permission helpers (server-side authorization only) ---

    public function hasRole(UserRole|string $role): bool
    {
        $name = $role instanceof UserRole ? $role->value : $role;

        return $this->roles->contains(fn (Role $r) => $r->name === $name);
    }

    /** @param list<UserRole|string> $roles */
    public function hasAnyRole(array $roles): bool
    {
        foreach ($roles as $role) {
            if ($this->hasRole($role)) {
                return true;
            }
        }

        return false;
    }

    public function hasPermission(string $permission): bool
    {
        if ($this->hasRole(UserRole::Admin)) {
            return true;
        }

        return $this->roles
            ->flatMap(fn (Role $role) => $role->permissions->pluck('name'))
            ->contains($permission);
    }

    public function permissionNames(): array
    {
        if ($this->hasRole(UserRole::Admin)) {
            return \App\Enums\RolePermission::values();
        }

        return $this->roles
            ->flatMap(fn (Role $role) => $role->permissions->pluck('name'))
            ->unique()
            ->values()
            ->all();
    }

    public function roleNames(): array
    {
        return $this->roles->pluck('name')->all();
    }

    /** Peran utama untuk UI (prioritas paling tinggi bila multi-role). */
    public function primaryRole(): string
    {
        foreach ([UserRole::Admin, UserRole::Curator, UserRole::SchoolVerifier, UserRole::Student, UserRole::Partner] as $role) {
            if ($this->hasRole($role)) {
                return $role->value;
            }
        }

        return UserRole::Visitor->value;
    }

    public function partnerOrganization(): ?PartnerOrganization
    {
        return $this->partnerRepresentative?->organization;
    }

    public function isStudent(): bool
    {
        return $this->hasRole(UserRole::Student);
    }

    public function isPartner(): bool
    {
        return $this->hasRole(UserRole::Partner);
    }

    public function isAdmin(): bool
    {
        return $this->hasRole(UserRole::Admin);
    }

    public function isVerifier(): bool
    {
        return $this->hasRole(UserRole::SchoolVerifier);
    }

    public function isCurator(): bool
    {
        return $this->hasRole(UserRole::Curator);
    }
}
