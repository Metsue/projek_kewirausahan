<?php

namespace Database\Factories;

use App\Models\Product;
use App\Models\User;
use Illuminate\Database\Eloquent\Factories\Factory;

/**
 * @extends Factory<Product>
 */
class ProductFactory extends Factory
{
    /**
     * Define the model's default state.
     *
     * @return array<string, mixed>
     */
    public function definition(): array
    {
        return [
            'creator_id' => User::factory()->state(['role' => 'creator']),
            'title' => fake()->sentence(4),
            'status' => 'Draft',
            'published' => false,
            'data' => [
                'description' => fake()->sentence(),
                'level' => 'SMP',
                'subject' => 'IPA',
                'topic' => 'Ekosistem',
                'type' => 'LKPD Interaktif',
                'format' => 'PDF',
                'access' => 'Gratis',
                'price' => 0,
                'palette' => 'mint',
                'pages' => 12,
                'mainFile' => '',
                'mainSize' => '',
                'previewFile' => '',
                'previewSize' => '',
                'editable' => true,
                'objective' => '',
                'usage' => '',
                'curriculum' => '',
                'tpack' => '',
                'license' => '',
                'submitted' => 'Belum diajukan',
            ],
        ];
    }
}
