<?php

use App\Http\Controllers\AccountController;
use App\Http\Controllers\AdminController;
use App\Http\Controllers\AuthController;
use App\Http\Controllers\MarketplaceController;
use App\Http\Controllers\PremiumController;
use App\Http\Controllers\ProductController;
use App\Http\Controllers\SandboxPaymentController;
use App\Http\Controllers\UserStateController;
use Illuminate\Support\Facades\Route;

Route::view('/', 'app')->name('home');
Route::get('/marketplace/data', [MarketplaceController::class, 'index'])->name('marketplace.data');
Route::get('/products/{product}/preview/{page}', [ProductController::class, 'preview'])->whereNumber('page')->name('products.preview');
Route::post('/auth/login', [AuthController::class, 'login'])->middleware('throttle:6,1')->name('auth.login');
Route::post('/auth/register', [AuthController::class, 'register'])->middleware('throttle:6,1')->name('auth.register');

Route::middleware('auth')->group(function (): void {
    Route::post('/auth/logout', [AuthController::class, 'logout'])->name('auth.logout');
    Route::put('/account/profile', [AccountController::class, 'update'])->name('account.profile.update');
    Route::put('/account/password', [AccountController::class, 'password'])->name('account.password.update');
    Route::put('/account/state', [UserStateController::class, 'update'])->name('account.state.update');
    Route::post('/creator/products', [ProductController::class, 'store'])->name('creator.products.store');
    Route::put('/creator/products/{product}', [ProductController::class, 'update'])->name('creator.products.update');
    Route::post('/admin/products/{product}/review', [AdminController::class, 'review'])->name('admin.products.review');
    Route::put('/admin/products/{product}/publication', [AdminController::class, 'publication'])->name('admin.products.publication');
    Route::get('/admin/users', [AdminController::class, 'users'])->name('admin.users.index');
    Route::put('/admin/users/{user}/role', [AdminController::class, 'changeRole'])->name('admin.users.role');
    Route::delete('/admin/users/{user}', [AdminController::class, 'destroyUser'])->name('admin.users.destroy');
    Route::post('/premium/activate', [PremiumController::class, 'activate'])->name('premium.activate');
    Route::post('/products/{product}/premium-access', [PremiumController::class, 'access'])->name('products.premium-access');
    Route::get('/products/{product}/download', [ProductController::class, 'download'])->name('products.download');
    Route::post('/products/{product}/demo-purchase', [ProductController::class, 'demoPurchase'])->name('products.demo-purchase');
    Route::post('/products/{product}/sandbox-payment', [SandboxPaymentController::class, 'store'])->name('sandbox-payment.store');
    Route::get('/sandbox-payments/{orderId}', [SandboxPaymentController::class, 'show'])->name('sandbox-payment.show');
    Route::post('/creator/uploads', [ProductController::class, 'upload'])->name('creator.uploads.store');
});
