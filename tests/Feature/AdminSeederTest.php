<?php

namespace Tests\Feature;

use App\Models\User;
use Database\Seeders\AdminSeeder;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\Hash;
use Tests\TestCase;

class AdminSeederTest extends TestCase
{
    use RefreshDatabase;

    public function test_admin_is_created_with_hashed_password_and_reseeding_preserves_password(): void
    {
        $this->seed(AdminSeeder::class);
        $admin = User::where('email', 'admin@edukitbanua.test')->firstOrFail();
        $this->assertTrue($admin->is_admin);
        $this->assertNotSame('admin123', $admin->password);
        $this->assertTrue(Hash::check('admin123', $admin->password));
        $admin->password = 'changed-password';
        $admin->save();

        $this->seed(AdminSeeder::class);
        $this->assertDatabaseCount('users', 1);
        $this->assertTrue(Hash::check('changed-password', $admin->fresh()->password));
    }

    public function test_existing_customer_is_not_promoted_by_seeding(): void
    {
        $customer = User::factory()->create(['email' => 'admin@edukitbanua.test']);
        $this->seed(AdminSeeder::class);
        $this->assertFalse($customer->fresh()->is_admin);
    }
}
