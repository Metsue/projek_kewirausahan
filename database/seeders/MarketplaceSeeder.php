<?php

namespace Database\Seeders;

use App\Models\CurationEvent;
use App\Models\Product;
use App\Models\User;
use Illuminate\Database\Seeder;

class MarketplaceSeeder extends Seeder
{
    public function run(): void
    {
        if (Product::query()->exists()) {
            return;
        }

        $creator = User::firstOrCreate(
            ['email' => 'creator@edukitbanua.id'],
            ['name' => 'Nadia Rahmawati', 'password' => 'creator123', 'role' => 'creator'],
        );

        User::firstOrCreate(
            ['email' => 'user@edukitbanua.id'],
            ['name' => 'Rina Pratiwi', 'password' => 'user12345', 'role' => 'user'],
        );

        $fixtures = json_decode(file_get_contents(database_path('seeders/edukit-fixtures.json')), true, flags: JSON_THROW_ON_ERROR);
        foreach ($fixtures['products'] as $item) {
            Product::create([
                'creator_id' => $creator->id,
                'title' => $item['title'],
                'status' => $item['status'],
                'published' => $item['published'],
                'data' => collect($item)->except(['id', 'title', 'status', 'published'])->all(),
            ]);
        }

        $admin = User::where('email', 'admin@edukitbanua.test')->first();
        foreach ($fixtures['history'] as $entry) {
            CurationEvent::create([
                'product_id' => $entry['productId'],
                'reviewer_id' => $admin?->id,
                'decision' => $entry['decision'],
                'note' => $entry['note'],
                'submitted_label' => $entry['submitted'],
                'reviewed_label' => $entry['reviewed'],
                'reviewer_name' => $entry['reviewer'],
            ]);
        }
    }
}
