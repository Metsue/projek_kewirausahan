<?php

namespace App\Http\Controllers;

use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

class UserStateController extends Controller
{
    public function update(Request $request): JsonResponse
    {
        abort_unless($request->user()->role === 'user', 403);

        $data = $request->validate([
            'favorites' => ['sometimes', 'array', 'max:1000'],
            'favorites.*' => ['integer', 'exists:products,id'],
            'library' => ['sometimes', 'array', 'max:1000'],
            'library.*' => ['integer', 'exists:products,id'],
            'recentViewedId' => ['sometimes', 'nullable', 'integer', 'exists:products,id'],
            'transactions' => ['sometimes', 'array', 'max:1000'],
            'transactions.*.id' => ['required', 'string', 'max:50'],
            'transactions.*.productId' => ['nullable', 'integer', 'exists:products,id'],
            'transactions.*.item' => ['required', 'string', 'max:255'],
            'transactions.*.date' => ['required', 'string', 'max:50'],
            'transactions.*.amount' => ['required', 'integer', 'min:0'],
            'transactions.*.status' => ['required', 'in:Berhasil,Menunggu,Gagal'],
            'transactions.*.kind' => ['required', 'in:Produk,Premium'],
            'reviews' => ['sometimes', 'array', 'max:1000'],
            'reviews.*.id' => ['required', 'integer'],
            'reviews.*.productId' => ['required', 'integer', 'exists:products,id'],
            'reviews.*.author' => ['required', 'string', 'max:120'],
            'reviews.*.rating' => ['required', 'integer', 'between:1,5'],
            'reviews.*.text' => ['required', 'string', 'max:2000'],
            'reviews.*.date' => ['required', 'string', 'max:50'],
            'premium' => ['sometimes', 'boolean'],
        ]);

        $user = $request->user();
        $user->state = array_merge($user->state ?? [], $data);
        $user->save();

        return response()->json(['state' => $user->state]);
    }
}
