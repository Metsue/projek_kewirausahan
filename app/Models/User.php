<?php

namespace App\Models;

// use Illuminate\Contracts\Auth\MustVerifyEmail;
use Database\Factories\UserFactory;
use Illuminate\Database\Eloquent\Attributes\Fillable;
use Illuminate\Database\Eloquent\Attributes\Hidden;
use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Relations\HasMany;
use Illuminate\Foundation\Auth\User as Authenticatable;
use Illuminate\Notifications\Notifiable;

#[Fillable(['name', 'email', 'password', 'role'])]
#[Hidden(['password', 'remember_token'])]
class User extends Authenticatable
{
    /** @use HasFactory<UserFactory> */
    use HasFactory, Notifiable;

    public function products(): HasMany
    {
        return $this->hasMany(Product::class, 'creator_id');
    }

    /** @return array<string, mixed>|null */
    public function activePremiumSubscription(): ?array
    {
        $subscription = $this->state['premiumSubscription'] ?? null;

        if (! is_array($subscription) || ! is_string($subscription['expiresAt'] ?? null)
            || now()->greaterThanOrEqualTo($subscription['expiresAt'])) {
            return null;
        }

        return $subscription;
    }

    /**
     * Get the attributes that should be cast.
     *
     * @return array<string, string>
     */
    protected function casts(): array
    {
        return [
            'email_verified_at' => 'datetime',
            'password' => 'hashed',
            'is_admin' => 'boolean',
            'state' => 'array',
        ];
    }
}
