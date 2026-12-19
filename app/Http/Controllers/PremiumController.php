<?php

namespace App\Http\Controllers;

use App\Models\Product;
use App\Models\User;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Storage;

class PremiumController extends Controller
{
    public function activate(Request $request): JsonResponse
    {
        abort_unless(app()->environment('local') && $request->user()->role === 'user', 403);
        $data = $request->validate(['plan' => ['required', 'in:Bulanan,Tahunan']]);

        $subscription = DB::transaction(function () use ($request, $data): array {
            $user = User::query()->lockForUpdate()->findOrFail($request->user()->id);
            abort_if($user->activePremiumSubscription() !== null, 409, 'Langganan Premium masih aktif.');

            $isAnnual = $data['plan'] === 'Tahunan';
            $subscription = [
                'plan' => $data['plan'],
                'price' => $isAnnual ? 899000 : 90000,
                'limit' => $isAnnual ? 12 : 3,
                'startedAt' => now()->toIso8601String(),
                'expiresAt' => ($isAnnual ? now()->addYear() : now()->addMonthNoOverflow())->toIso8601String(),
                'month' => now()->format('Y-m'),
                'productIds' => [],
                'claimedProductIds' => [],
            ];
            $state = $user->state ?? [];
            $state['premiumSubscription'] = $subscription;
            unset($state['premium']);
            $user->state = $state;
            $user->save();

            return $subscription;
        });

        return response()->json(['subscription' => $subscription]);
    }

    public function access(Request $request, Product $product): JsonResponse
    {
        abort_unless(app()->environment('local') && $request->user()->role === 'user', 403);
        abort_unless($product->published && $product->status === 'Disetujui'
            && ($product->data['type'] ?? null) === 'Modul'
            && ($product->data['access'] ?? null) === 'Pay-per-download', 404);
        abort_unless(Storage::exists($product->data['mainPath'] ?? ''), 404, 'Berkas modul belum tersedia.');

        $result = DB::transaction(function () use ($request, $product): array {
            $user = User::query()->lockForUpdate()->findOrFail($request->user()->id);
            $subscription = $user->activePremiumSubscription();
            abort_unless($subscription !== null, 403, 'Langganan Premium tidak aktif.');

            $month = now()->format('Y-m');
            if ($subscription['month'] !== $month) {
                $subscription['month'] = $month;
                $subscription['productIds'] = [];
            }

            if (! in_array($product->id, $subscription['claimedProductIds'], true)) {
                abort_if(count($subscription['productIds']) >= $subscription['limit'], 403, 'Kuota modul Premium bulan ini sudah habis.');
                $subscription['productIds'][] = $product->id;
                $subscription['claimedProductIds'][] = $product->id;
            }

            $state = $user->state ?? [];
            $state['premiumSubscription'] = $subscription;
            $state['library'] = array_values(array_unique([...($state['library'] ?? []), $product->id]));
            $user->state = $state;
            $user->save();

            return ['subscription' => $subscription, 'library' => $state['library']];
        });

        return response()->json($result);
    }
}
