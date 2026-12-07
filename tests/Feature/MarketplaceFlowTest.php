<?php

namespace Tests\Feature;

use App\Models\Product;
use App\Models\User;
use Database\Seeders\DatabaseSeeder;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\Hash;
use Illuminate\Support\Facades\Storage;
use Tests\TestCase;

class MarketplaceFlowTest extends TestCase
{
    use RefreshDatabase;

    public function test_public_catalog_only_shows_published_approved_products(): void
    {
        $creator = User::factory()->create(['role' => 'creator']);
        Product::factory()->create(['creator_id' => $creator->id, 'status' => 'Disetujui', 'published' => true, 'title' => 'Materi Terbit']);
        Product::factory()->create(['creator_id' => $creator->id, 'status' => 'Draft', 'published' => false, 'title' => 'Draft Rahasia']);

        $this->getJson('/marketplace/data')
            ->assertOk()
            ->assertJsonCount(1, 'products')
            ->assertJsonPath('products.0.title', 'Materi Terbit');
    }

    public function test_registration_rejects_admin_role_and_login_checks_password_and_role(): void
    {
        $this->postJson('/auth/register', ['name' => 'A', 'email' => 'a@example.com', 'password' => 'password123', 'role' => 'admin'])
            ->assertUnprocessable()
            ->assertJsonValidationErrors('role');
        $this->assertDatabaseMissing('users', ['email' => 'a@example.com']);

        $user = User::factory()->create(['email' => 'teacher@example.com', 'password' => 'secret123', 'role' => 'creator']);
        $this->postJson('/auth/login', ['email' => $user->email, 'password' => 'wrong123', 'role' => 'creator'])
            ->assertUnprocessable();
        $this->postJson('/auth/login', ['email' => $user->email, 'password' => 'secret123', 'role' => 'admin'])
            ->assertUnprocessable();
        $this->postJson('/auth/login', ['email' => $user->email, 'password' => 'secret123', 'role' => 'creator'])
            ->assertOk()
            ->assertJsonPath('user.role', 'creator');
    }

    public function test_creator_owns_drafts_and_admin_controls_review_and_publication(): void
    {
        $creator = User::factory()->create(['role' => 'creator']);
        $otherCreator = User::factory()->create(['role' => 'creator']);
        $admin = User::factory()->create(['role' => 'admin', 'is_admin' => true]);
        $draft = $this->actingAs($creator)->postJson('/creator/products', [
            'title' => 'LKPD Baru', 'level' => 'SMP', 'type' => 'LKPD Interaktif',
            'access' => 'Gratis', 'price' => 0, 'status' => 'Draft', 'editable' => false,
        ])->assertCreated()->json('product');
        $this->assertDatabaseHas('products', ['id' => $draft['id'], 'creator_id' => $creator->id, 'status' => 'Draft']);

        $this->actingAs($otherCreator)->putJson('/creator/products/'.$draft['id'], [
            'title' => 'Curi Produk', 'level' => 'SMP', 'type' => 'LKPD Interaktif',
            'access' => 'Gratis', 'price' => 0, 'status' => 'Draft', 'editable' => false,
        ])->assertNotFound();

        $pending = Product::factory()->create(['creator_id' => $creator->id, 'status' => 'Menunggu Kurasi']);
        $this->actingAs($creator)->postJson('/admin/products/'.$pending->id.'/review', [
            'decision' => 'Disetujui', 'note' => 'Layak terbit',
        ])->assertForbidden();
        $this->actingAs($admin)->postJson('/admin/products/'.$pending->id.'/review', [
            'decision' => 'Disetujui', 'note' => 'Layak terbit',
        ])->assertOk()->assertJsonPath('product.status', 'Disetujui');
        $this->assertDatabaseHas('curation_events', ['product_id' => $pending->id, 'decision' => 'Disetujui']);
        $this->actingAs($admin)->putJson('/admin/products/'.$pending->id.'/publication', ['published' => true])
            ->assertOk()->assertJsonPath('product.published', true);
    }

    public function test_user_state_is_private_and_persists(): void
    {
        $user = User::factory()->create(['role' => 'user']);
        $otherUser = User::factory()->create(['role' => 'user']);
        $product = Product::factory()->create(['status' => 'Disetujui', 'published' => true]);

        $this->actingAs($user)->putJson('/account/state', ['favorites' => [$product->id], 'library' => [], 'recentViewedId' => $product->id, 'premium' => false])
            ->assertOk()->assertJsonPath('state.favorites.0', $product->id);
        $this->assertSame([$product->id], $user->fresh()->state['favorites']);
        $this->assertSame($product->id, $user->fresh()->state['recentViewedId']);
        $this->actingAs($otherUser)->getJson('/marketplace/data')->assertJsonPath('state', []);
    }

    public function test_profile_and_password_changes_persist_for_the_signed_in_user(): void
    {
        $user = User::factory()->create(['role' => 'creator', 'password' => 'oldpassword123']);

        $this->actingAs($user)->putJson('/account/profile', [
            'name' => 'Guru Banua',
            'email' => 'guru@example.com',
            'profession' => 'Guru IPA',
            'bio' => 'Membuat materi ajar.',
        ])->assertOk()->assertJsonPath('user.name', 'Guru Banua');
        $this->assertSame('Guru IPA', $user->fresh()->state['profession']);

        $this->putJson('/account/password', [
            'current_password' => 'salah',
            'password' => 'newpassword123',
            'password_confirmation' => 'newpassword123',
        ])->assertUnprocessable();

        $this->putJson('/account/password', [
            'current_password' => 'oldpassword123',
            'password' => 'newpassword123',
            'password_confirmation' => 'newpassword123',
        ])->assertOk();
        $this->assertTrue(Hash::check('newpassword123', $user->fresh()->password));
    }

    public function test_paid_product_cannot_be_downloaded_from_demo_library(): void
    {
        Storage::fake('local');
        $user = User::factory()->create(['role' => 'user']);
        $product = Product::factory()->create([
            'status' => 'Disetujui',
            'published' => true,
            'data' => ['access' => 'Pay-per-download', 'mainPath' => 'products/1/main/sample.pdf'],
        ]);
        $user->state = ['library' => [$product->id]];
        $user->save();

        $this->actingAs($user)->get('/products/'.$product->id.'/download')->assertForbidden();
    }

    public function test_home_renders_the_react_application(): void
    {
        $response = $this->get('/');

        $response->assertOk()->assertSee('id="root"', false);
    }

    public function test_demo_catalog_materials_have_content_and_can_be_seeded_twice(): void
    {
        Storage::fake('local');

        $this->seed(DatabaseSeeder::class);
        $firstCount = Product::query()->count();
        $this->seed(DatabaseSeeder::class);

        $this->assertSame(16, $firstCount);
        $this->assertSame($firstCount, Product::query()->count());

        $product = Product::query()->where('title', 'Modul Pecahan dalam Kehidupan Sehari-hari')->firstOrFail();
        $this->assertCount(3, $product->data['learningContent']);
        Storage::assertExists($product->data['mainPath']);

        $this->getJson('/marketplace/data')
            ->assertOk()
            ->assertJsonCount(12, 'products');

        $this->postJson('/auth/login', [
            'email' => 'admin@edukitbanua.test',
            'password' => 'admin123',
            'role' => 'admin',
        ])->assertOk()->assertJsonPath('user.role', 'admin');

        $user = User::query()->where('email', 'user@edukitbanua.id')->firstOrFail();
        $this->actingAs($user)->putJson('/account/state', [
            'favorites' => [],
            'library' => [$product->id],
            'premium' => false,
        ])->assertOk();
        $this->get('/products/'.$product->id.'/download')->assertOk();
    }
}
