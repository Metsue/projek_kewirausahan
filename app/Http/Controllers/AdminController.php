<?php

namespace App\Http\Controllers;

use App\Models\CurationEvent;
use App\Models\Product;
use App\Models\User;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Storage;
use Illuminate\Validation\ValidationException;

class AdminController extends Controller
{
    public function users(Request $request): JsonResponse
    {
        abort_unless($request->user()->role === 'admin', 403);

        return response()->json(['users' => User::query()->withCount('products')->orderBy('name')->get()->map(fn (User $user): array => [
            'id' => $user->id,
            'name' => $user->name,
            'email' => $user->email,
            'role' => $user->role,
            'date' => $user->created_at->locale('id')->translatedFormat('j M Y'),
            'status' => 'Aktif',
            'productCount' => $user->products_count,
        ])->all()]);
    }

    public function changeRole(Request $request, User $user): JsonResponse
    {
        abort_unless($request->user()->role === 'admin', 403);
        abort_if($user->is_admin || $user->role === 'admin', 403);
        $data = $request->validate(['role' => ['required', 'in:user,creator']]);
        $user->role = $data['role'];
        $user->save();

        return response()->json(['id' => $user->id, 'role' => $user->role]);
    }

    public function destroyUser(Request $request, User $user): JsonResponse
    {
        abort_unless($request->user()->role === 'admin', 403);
        abort_if($user->is_admin || $user->role === 'admin' || $request->user()->is($user), 403);

        $productCount = Product::query()->where('creator_id', $user->id)->count();
        $userId = $user->id;
        $user->delete();
        Storage::deleteDirectory('products/'.$userId);

        return response()->json(['deletedId' => $userId, 'deletedProducts' => $productCount]);
    }

    public function review(Request $request, Product $product): JsonResponse
    {
        abort_unless($request->user()->role === 'admin', 403);
        abort_unless(in_array($product->status, ['Menunggu Kurasi', 'Sedang Diperiksa'], true), 409);
        $data = $request->validate([
            'decision' => ['required', 'in:Disetujui,Memerlukan Revisi,Ditolak'],
            'note' => ['nullable', 'string', 'max:3000'],
        ]);
        if ($data['decision'] !== 'Disetujui' && mb_strlen(trim($data['note'] ?? '')) < 12) {
            throw ValidationException::withMessages(['note' => 'Alasan minimal 12 karakter wajib diisi.']);
        }

        $details = $product->data;
        $details['adminNote'] = $data['note'] ?? '';
        $product->update(['status' => $data['decision'], 'published' => false, 'data' => $details]);

        $event = CurationEvent::create([
            'product_id' => $product->id,
            'reviewer_id' => $request->user()->id,
            'decision' => $data['decision'],
            'note' => $data['note'] ?? '',
            'submitted_label' => $details['submitted'] ?? '',
            'reviewed_label' => now()->locale('id')->translatedFormat('j F Y'),
            'reviewer_name' => $request->user()->name,
        ]);
        $event->setRelation('product', $product);

        return response()->json(['product' => $product->forMarketplace(), 'history' => $event->forMarketplace()]);
    }

    public function publication(Request $request, Product $product): JsonResponse
    {
        abort_unless($request->user()->role === 'admin', 403);
        abort_unless($product->status === 'Disetujui', 409);
        $data = $request->validate(['published' => ['required', 'boolean']]);
        $product->update(['published' => $data['published']]);

        return response()->json(['product' => $product->forMarketplace()]);
    }
}
