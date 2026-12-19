<?php

namespace Tests\Feature;

use App\Models\Product;
use App\Models\User;
use Database\Seeders\DatabaseSeeder;
use Database\Seeders\EducationalContentSeeder;
use Database\Seeders\OriginalMaterialSeeder;
use Illuminate\Foundation\Http\Middleware\PreventRequestForgery;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\Hash;
use Illuminate\Support\Facades\Http;
use Illuminate\Support\Facades\Storage;
use Tests\TestCase;

class MarketplaceFlowTest extends TestCase
{
    use RefreshDatabase;

    public function test_original_file_preview_is_available_only_for_published_products(): void
    {
        Storage::fake();
        $product = Product::factory()->create([
            'status' => 'Disetujui',
            'published' => true,
            'data' => ['mainPath' => 'products/original.pdf', 'mainFile' => 'original.pdf', 'previewPageCount' => 2],
        ]);
        $preview = file_get_contents(database_path('seeders/assets/Infografik Siklus Air.png'));
        Storage::put('products/'.$product->creator_id.'/preview/preview-'.$product->id.'-1.png', $preview);
        Storage::put('products/'.$product->creator_id.'/preview/preview-'.$product->id.'-2.png', $preview);

        $this->getJson('/marketplace/data')->assertJsonPath('products.0.hasFilePreview', true);
        $this->get('/products/'.$product->id.'/preview/1')->assertOk()->assertHeader('Content-Type', 'image/png');
        $this->get('/products/'.$product->id.'/preview/2')->assertOk();
        $this->get('/products/'.$product->id.'/preview/3')->assertNotFound();
        $this->get('/products/'.$product->id.'/preview')->assertNotFound();

        $product->update(['published' => false]);
        $this->get('/products/'.$product->id.'/preview/1')->assertNotFound();
    }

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
            'title' => 'Modul Baru', 'level' => 'SMP', 'type' => 'Modul',
            'access' => 'Gratis', 'price' => 0, 'status' => 'Draft', 'editable' => false,
        ])->assertCreated()->json('product');
        $this->assertDatabaseHas('products', ['id' => $draft['id'], 'creator_id' => $creator->id, 'status' => 'Draft']);
        $this->assertSame('Modul', $draft['type']);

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

    public function test_local_premium_subscription_grants_only_its_monthly_module_quota(): void
    {
        Storage::fake('local');
        $user = User::factory()->create(['role' => 'user']);
        $otherUser = User::factory()->create(['role' => 'user']);
        $modules = collect(range(1, 4))->map(function (int $number): Product {
            $path = 'products/premium-module-'.$number.'.pdf';
            Storage::put($path, 'Isi modul '.$number);

            return Product::factory()->create([
                'status' => 'Disetujui',
                'published' => true,
                'data' => ['type' => 'Modul', 'access' => 'Pay-per-download', 'mainPath' => $path, 'mainFile' => 'modul-'.$number.'.pdf'],
            ]);
        });
        $worksheet = Product::factory()->create([
            'status' => 'Disetujui',
            'published' => true,
            'data' => ['type' => 'LKPD Interaktif', 'access' => 'Pay-per-download', 'mainPath' => 'products/worksheet.pdf'],
        ]);
        Storage::put('products/worksheet.pdf', 'Isi LKPD');
        $this->withoutMiddleware(PreventRequestForgery::class);

        $this->actingAs($user)->postJson('/premium/activate', ['plan' => 'Bulanan'])->assertForbidden();
        $this->actingAs($user)->putJson('/account/state', ['premiumSubscription' => ['limit' => 999]])->assertOk();
        $this->assertArrayNotHasKey('premiumSubscription', $user->fresh()->state ?? []);

        app()->instance('env', 'local');
        try {
            $this->actingAs($user)->postJson('/premium/activate', ['plan' => 'Bulanan'])
                ->assertOk()->assertJsonPath('subscription.limit', 3)
                ->assertJsonPath('subscription.price', 90000);
            $this->postJson('/premium/activate', ['plan' => 'Bulanan'])->assertStatus(409);
            $this->postJson('/products/'.$worksheet->id.'/premium-access')->assertNotFound();
            $this->get('/products/'.$modules[0]->id.'/download')->assertForbidden();
            foreach ($modules->take(3) as $module) {
                $this->actingAs($user->fresh())->postJson('/products/'.$module->id.'/premium-access')->assertOk();
            }
            $this->actingAs($user->fresh())->postJson('/products/'.$modules[0]->id.'/premium-access')
                ->assertOk()->assertJsonCount(3, 'subscription.productIds');
            $this->actingAs($user->fresh())->postJson('/products/'.$modules[3]->id.'/premium-access')->assertForbidden();
            $this->actingAs($user->fresh())->get('/products/'.$modules[0]->id.'/download')->assertOk()->assertDownload('modul-1.pdf');
            $this->actingAs($otherUser)->get('/products/'.$modules[0]->id.'/download')->assertForbidden();

            $state = $user->fresh()->state;
            $state['premiumSubscription']['month'] = now()->subMonth()->format('Y-m');
            $user->state = $state;
            $user->save();
            $this->actingAs($user->fresh())->postJson('/products/'.$modules[3]->id.'/premium-access')
                ->assertOk()->assertJsonCount(1, 'subscription.productIds');
            $this->actingAs($user->fresh())->get('/products/'.$modules[0]->id.'/download')->assertOk();

            $state = $user->fresh()->state;
            $state['premiumSubscription']['expiresAt'] = now()->subDay()->toIso8601String();
            $user->state = $state;
            $user->save();
            $this->actingAs($user->fresh())->get('/products/'.$modules[0]->id.'/download')->assertForbidden();
        } finally {
            app()->instance('env', 'testing');
        }

        $this->actingAs($user->fresh())->get('/products/'.$modules[0]->id.'/download')->assertForbidden();
    }

    public function test_annual_premium_has_a_distinct_module_quota(): void
    {
        $user = User::factory()->create(['role' => 'user']);
        $this->withoutMiddleware(PreventRequestForgery::class);

        app()->instance('env', 'local');
        try {
            $this->actingAs($user)->postJson('/premium/activate', ['plan' => 'Tahunan'])
                ->assertOk()->assertJsonPath('subscription.limit', 12)
                ->assertJsonPath('subscription.price', 899000);
        } finally {
            app()->instance('env', 'testing');
        }
    }

    public function test_admin_can_delete_non_admin_accounts_and_their_products(): void
    {
        Storage::fake('local');
        $admin = User::factory()->create(['role' => 'admin', 'is_admin' => true]);
        $creator = User::factory()->create(['name' => 'editor', 'role' => 'creator']);
        $buyer = User::factory()->create(['role' => 'user']);
        $product = Product::factory()->create(['creator_id' => $creator->id, 'status' => 'Menunggu Kurasi', 'title' => 'Produk Editor']);
        Storage::put('products/'.$creator->id.'/main/editor.pdf', 'Isi editor');

        $this->actingAs($creator)->deleteJson('/admin/users/'.$buyer->id)->assertForbidden();
        $this->actingAs($admin)->deleteJson('/admin/users/'.$admin->id)->assertForbidden();
        $this->getJson('/marketplace/data')->assertJsonFragment(['creatorName' => 'editor']);
        $this->getJson('/admin/users')->assertOk()->assertJsonFragment(['productCount' => 1]);

        $this->deleteJson('/admin/users/'.$buyer->id)->assertOk()->assertJsonPath('deletedId', $buyer->id);
        $this->assertDatabaseMissing('users', ['id' => $buyer->id]);
        $this->deleteJson('/admin/users/'.$creator->id)->assertOk()->assertJsonPath('deletedProducts', 1);
        $this->assertDatabaseMissing('products', ['id' => $product->id]);
        $this->assertDatabaseMissing('users', ['id' => $creator->id]);
        Storage::assertMissing('products/'.$creator->id.'/main/editor.pdf');
    }

    public function test_local_demo_purchase_grants_download_without_enabling_it_in_production(): void
    {
        Storage::fake('local');
        $user = User::factory()->create(['role' => 'user']);
        $product = Product::factory()->create([
            'status' => 'Disetujui',
            'published' => true,
            'data' => ['access' => 'Pay-per-download', 'mainPath' => 'products/demo.pdf', 'mainFile' => 'demo.pdf'],
        ]);
        Storage::put('products/demo.pdf', 'isi materi');
        $this->withoutMiddleware(PreventRequestForgery::class);

        $this->actingAs($user)->get('/products/'.$product->id.'/download')->assertForbidden();
        $this->postJson('/products/'.$product->id.'/demo-purchase')->assertForbidden();

        app()->instance('env', 'local');
        try {
            $this->postJson('/products/'.$product->id.'/demo-purchase')->assertOk()->assertJsonPath('library.0', $product->id);
            $this->actingAs($user->fresh())->get('/products/'.$product->id.'/download')->assertOk()->assertDownload('demo.pdf');
        } finally {
            app()->instance('env', 'testing');
        }

        $this->get('/products/'.$product->id.'/download')->assertForbidden();
    }

    public function test_sandbox_qris_grants_access_only_after_verified_settlement(): void
    {
        $user = User::factory()->create(['role' => 'user']);
        $product = Product::factory()->create([
            'status' => 'Disetujui', 'published' => true,
            'data' => ['access' => 'Pay-per-download', 'price' => 35000],
        ]);
        $this->withoutMiddleware(PreventRequestForgery::class);
        config(['services.midtrans.sandbox_server_key' => 'SB-Mid-server-test']);
        $orderId = '';
        $status = 'pending';
        Http::fake(function ($request) use (&$orderId, &$status) {
            if (str_ends_with($request->url(), '/charge')) {
                $orderId = $request['transaction_details']['order_id'];

                return Http::response(['actions' => [['name' => 'generate-qr-code', 'url' => 'https://api.sandbox.midtrans.com/v2/qris/example/qr-code']]], 201);
            }

            return Http::response(['order_id' => $orderId, 'gross_amount' => '35000.00', 'transaction_status' => $status]);
        });

        app()->instance('env', 'local');
        try {
            config(['services.midtrans.sandbox_server_key' => '']);
            $this->actingAs($user)->postJson('/products/'.$product->id.'/sandbox-payment')->assertStatus(503);
            config(['services.midtrans.sandbox_server_key' => 'SB-Mid-server-test']);
            $this->actingAs($user)->postJson('/products/'.$product->id.'/sandbox-payment')->assertOk()->assertJsonPath('orderId', $orderId);
            $this->actingAs($user->fresh())->getJson('/sandbox-payments/'.$orderId)->assertOk()->assertJsonPath('status', 'pending')->assertJsonCount(0, 'library');
            $status = 'settlement';
            $this->actingAs($user->fresh())->getJson('/sandbox-payments/'.$orderId)->assertOk()->assertJsonPath('library.0', $product->id);
            $otherUser = User::factory()->create(['role' => 'user']);
            $this->actingAs($otherUser)->getJson('/sandbox-payments/'.$orderId)->assertNotFound();
        } finally {
            app()->instance('env', 'testing');
        }
    }

    public function test_module_cannot_be_submitted_as_free(): void
    {
        $creator = User::factory()->create(['role' => 'creator']);

        $this->actingAs($creator)->postJson('/creator/products', [
            'title' => 'Modul Gratis',
            'level' => 'SMP',
            'type' => 'Modul',
            'access' => 'Gratis',
            'price' => 0,
            'status' => 'Menunggu Kurasi',
            'editable' => true,
        ])->assertUnprocessable()->assertJsonValidationErrors('access');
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
        $this->assertArrayNotHasKey('learningContent', $product->data);
        $this->assertSame('PDF', $product->data['format']);
        $this->assertFalse($product->data['editable']);
        $this->assertSame('Modul', $product->data['type']);
        $this->assertSame('Pay-per-download', $product->data['access']);
        $this->assertSame(55000, $product->data['price']);
        Storage::assertExists($product->data['mainPath']);

        $catalog = Product::query()->where('status', 'Disetujui')->where('published', true)->get();
        $this->assertCount(12, $catalog);
        $this->assertCount(2, $catalog->filter(fn (Product $item): bool => $item->data['access'] === 'Gratis'));
        $this->assertTrue($catalog->every(fn (Product $item): bool => $item->data['access'] === 'Gratis'
            ? $item->data['price'] === 0
            : $item->data['price'] >= 25000 && $item->data['price'] <= 70000));
        $this->assertTrue($catalog->filter(fn (Product $item): bool => $item->data['type'] === 'Modul')
            ->every(fn (Product $item): bool => $item->data['access'] === 'Pay-per-download'));

        $response = $this->getJson('/marketplace/data')
            ->assertOk()
            ->assertJsonCount(12, 'products');
        $publicModule = collect($response->json('products'))->firstWhere('title', $product->title);
        $this->assertTrue($publicModule['hasFilePreview']);
        $this->assertSame(1, $publicModule['previewPageCount']);
        $this->assertFalse($publicModule['editable']);
        $designModule = collect($response->json('products'))->firstWhere('title', 'Modul Dasar Desain Produk Digital');
        $this->assertSame('Modul Pelatihan Digital & Teknologi', $designModule['fileTitle']);
        $this->assertSame('Modul', $designModule['type']);
        $this->get('/products/'.$product->id.'/preview/1')->assertOk();
        $this->get('/products/'.$product->id.'/preview/2')->assertNotFound();

        $this->postJson('/auth/login', [
            'email' => 'admin@edukitbanua.test',
            'password' => 'admin123',
            'role' => 'admin',
        ])->assertOk()->assertJsonPath('user.role', 'admin');

        $user = User::query()->where('email', 'user@edukitbanua.id')->firstOrFail();
        $freeProduct = Product::query()->where('title', 'Infografik Siklus Air')->firstOrFail();
        $this->assertSame(file_get_contents(database_path('seeders/assets/Infografik Siklus Air.png')), $this->get('/products/'.$freeProduct->id.'/preview/1')->assertOk()->streamedContent());
        $this->actingAs($user)->putJson('/account/state', [
            'favorites' => [],
            'library' => [$product->id, $freeProduct->id],
        ])->assertOk();
        $this->get('/products/'.$product->id.'/download')->assertForbidden();
        $response = $this->get('/products/'.$freeProduct->id.'/download')->assertOk()->assertDownload($freeProduct->data['mainFile']);
        $this->assertSame(file_get_contents(database_path('seeders/assets/Infografik Siklus Air.pdf')), $response->streamedContent());
    }

    public function test_original_material_seeder_uses_local_ids_and_preserves_uploaded_replacements(): void
    {
        Storage::fake('local');
        User::factory()->create();
        $creator = User::factory()->create(['email' => 'creator@edukitbanua.id', 'role' => 'creator']);
        Product::factory()->create();
        $product = Product::factory()->create([
            'creator_id' => $creator->id,
            'title' => 'LKPD Interaktif Sistem Pencernaan',
            'data' => [],
        ]);
        $uploaded = Product::factory()->create([
            'creator_id' => $creator->id,
            'title' => 'Poster Edukasi Perubahan Iklim',
            'data' => ['mainPath' => 'products/'.$creator->id.'/main/uploaded.pdf'],
        ]);
        $module = Product::factory()->create([
            'creator_id' => $creator->id,
            'title' => 'Modul Pecahan dalam Kehidupan Sehari-hari',
            'data' => ['type' => 'LKPD Interaktif'],
        ]);

        $this->seed(OriginalMaterialSeeder::class);
        $this->seed(OriginalMaterialSeeder::class);

        $product->refresh();
        $this->assertSame('products/'.$creator->id.'/main/original-'.$product->id.'.pdf', $product->data['mainPath']);
        $this->assertSame(3, $product->data['previewPageCount']);
        Storage::assertExists($product->data['mainPath']);
        Storage::assertExists('products/'.$creator->id.'/preview/preview-'.$product->id.'-3.png');
        $this->assertSame(['mainPath' => 'products/'.$creator->id.'/main/uploaded.pdf'], $uploaded->fresh()->data);
        $this->assertSame('Modul', $module->fresh()->data['type']);
    }

    public function test_demo_material_upgrade_replaces_old_content_and_download_together(): void
    {
        Storage::fake('local');
        $creator = User::factory()->create(['email' => 'creator@edukitbanua.id', 'role' => 'creator']);
        $product = Product::factory()->create([
            'creator_id' => $creator->id,
            'title' => 'Modul Pecahan dalam Kehidupan Sehari-hari',
            'status' => 'Disetujui',
            'published' => true,
        ]);
        $path = 'products/'.$creator->id.'/main/edukit-'.$product->id.'.html';
        $product->update(['data' => array_merge($product->data, [
            'mainPath' => $path,
            'learningContent' => [['title' => 'Isi lama', 'body' => 'Ringkasan lama']],
        ])]);
        Storage::put($path, '<p>Ringkasan lama</p>');

        $this->seed(EducationalContentSeeder::class);

        $this->actingAs($creator)->getJson('/marketplace/data')->assertOk()->assertJsonFragment([
            'prompt' => 'Hitung 1/3 + 1/4.',
            'answer' => 'Gunakan penyebut 12: 1/3 = 4/12 dan 1/4 = 3/12. Hasilnya 7/12.',
        ]);
        $this->assertStringContainsString('Hasilnya 7/12.', Storage::get($path));
    }

    public function test_demo_material_upgrade_preserves_a_creators_uploaded_replacement(): void
    {
        Storage::fake('local');
        $creator = User::factory()->create(['email' => 'creator@edukitbanua.id', 'role' => 'creator']);
        $path = 'products/'.$creator->id.'/main/uploaded-module.pdf';
        $details = [
            'mainPath' => $path,
            'format' => 'PDF',
            'learningContent' => [['title' => 'Materi kreator', 'body' => 'Isi yang telah diperbarui kreator.']],
        ];
        $product = Product::factory()->create([
            'creator_id' => $creator->id,
            'title' => 'Modul Pecahan dalam Kehidupan Sehari-hari',
            'data' => $details,
        ]);
        Storage::put($path, 'Original uploaded contents');

        $this->seed(EducationalContentSeeder::class);

        $this->assertSame($details, $product->fresh()->data);
        $this->assertSame('Original uploaded contents', Storage::get($path));
    }
}
