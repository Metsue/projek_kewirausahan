<?php

namespace Database\Seeders;

use App\Models\User;
use Illuminate\Database\Seeder;

class AdminSeeder extends Seeder
{
    public function run(): void
    {
        $existing = User::where('email', 'admin@edukitbanua.test')->first();
        if ($existing) {
            if ($existing->is_admin) {
                $existing->role = 'admin';
                $existing->save();
            }

            return;
        }

        $admin = new User;
        $admin->name = 'Admin EduKit Banua';
        $admin->email = 'admin@edukitbanua.test';
        $admin->password = 'admin123';
        $admin->is_admin = true;
        $admin->role = 'admin';
        $admin->email_verified_at = now();
        $admin->save();
    }
}
