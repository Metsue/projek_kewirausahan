<?php

namespace App\Http\Controllers;

use App\Models\Product;
use Illuminate\Http\Client\ConnectionException;
use Illuminate\Http\Client\PendingRequest;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Http;
use Illuminate\Support\Str;

class SandboxPaymentController extends Controller
{
    public function store(Request $request, Product $product): JsonResponse
    {
        $this->ensureAvailable($request);
        abort_unless($product->published && $product->status === 'Disetujui' && ($product->data['access'] ?? null) === 'Pay-per-download', 404);
        $price = (int) ($product->data['price'] ?? 0);
        abort_unless($price > 0, 422, 'Harga produk tidak valid.');

        $orderId = 'EDU-'.Str::uuid();
        try {
            $response = $this->client()->post('https://api.sandbox.midtrans.com/v2/charge', [
                'payment_type' => 'qris',
                'transaction_details' => ['order_id' => $orderId, 'gross_amount' => $price],
                'qris' => ['acquirer' => 'gopay'],
            ]);
        } catch (ConnectionException) {
            abort(503, 'Tidak dapat menghubungi Midtrans Sandbox.');
        }

        $qrUrl = collect($response->json('actions', []))->firstWhere('name', 'generate-qr-code')['url'] ?? null;
        abort_unless($response->successful() && is_string($qrUrl) && parse_url($qrUrl, PHP_URL_SCHEME) === 'https' && parse_url($qrUrl, PHP_URL_HOST) === 'api.sandbox.midtrans.com', 502, 'Midtrans belum dapat membuat QRIS sandbox. Periksa konfigurasi akun.');

        $user = $request->user();
        $state = $user->state ?? [];
        $state['sandboxOrders'][$orderId] = ['productId' => $product->id, 'amount' => $price];
        $user->state = $state;
        $user->save();

        return response()->json(['orderId' => $orderId, 'qrUrl' => $qrUrl]);
    }

    public function show(Request $request, string $orderId): JsonResponse
    {
        $this->ensureAvailable($request);
        $user = $request->user();
        $state = $user->state ?? [];
        $order = $state['sandboxOrders'][$orderId] ?? null;
        abort_unless(is_array($order), 404);

        try {
            $response = $this->client()->get('https://api.sandbox.midtrans.com/v2/'.rawurlencode($orderId).'/status');
        } catch (ConnectionException) {
            abort(503, 'Tidak dapat memeriksa status Midtrans Sandbox.');
        }
        abort_unless($response->successful() && $response->json('order_id') === $orderId && (float) $response->json('gross_amount') === (float) $order['amount'], 502, 'Status transaksi tidak dapat diverifikasi.');
        $status = $response->json('transaction_status');
        if ($status === 'settlement') {
            $productId = (int) $order['productId'];
            $state['demoPurchases'] = array_values(array_unique([...($state['demoPurchases'] ?? []), $productId]));
            $state['library'] = array_values(array_unique([...($state['library'] ?? []), $productId]));
            $user->state = $state;
            $user->save();
        }

        return response()->json(['status' => $status, 'library' => $state['library'] ?? [], 'demoPurchases' => $state['demoPurchases'] ?? []]);
    }

    private function ensureAvailable(Request $request): void
    {
        abort_unless(app()->environment('local') && $request->user()->role === 'user', 403);
        abort_unless(is_string(config('services.midtrans.sandbox_server_key')) && config('services.midtrans.sandbox_server_key') !== '', 503, 'Server Key Midtrans Sandbox belum dikonfigurasi.');
    }

    private function client(): PendingRequest
    {
        $request = Http::withBasicAuth(config('services.midtrans.sandbox_server_key'), '')->acceptJson()->connectTimeout(5)->timeout(15);
        $caBundle = config('services.midtrans.ca_bundle');

        if (is_string($caBundle) && $caBundle !== '') {
            $request = $request->withOptions(['verify' => $caBundle]);
        }

        return $request;
    }
}
