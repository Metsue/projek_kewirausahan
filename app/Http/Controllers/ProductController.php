<?php

namespace App\Http\Controllers;

use App\Models\Product;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Arr;
use Illuminate\Support\Facades\Storage;
use Illuminate\Validation\ValidationException;
use Symfony\Component\HttpFoundation\StreamedResponse;

class ProductController extends Controller
{
    public function store(Request $request): JsonResponse
    {
        abort_unless($request->user()->role === 'creator', 403);
        $data = $this->validatedProduct($request);
        $status = $data['status'];
        abort_unless(in_array($status, ['Draft', 'Menunggu Kurasi'], true), 422);
        $this->validateSubmission($request, $data);

        $product = Product::create([
            'creator_id' => $request->user()->id,
            'title' => $data['title'],
            'status' => $status,
            'published' => false,
            'data' => $this->productData($data, $status),
        ]);

        return response()->json(['product' => $product->forMarketplace()], 201);
    }

    public function update(Request $request, Product $product): JsonResponse
    {
        abort_unless($request->user()->role === 'creator', 403);
        abort_unless($product->creator_id === $request->user()->id, 404);
        abort_unless(in_array($product->status, ['Draft', 'Memerlukan Revisi', 'Ditolak'], true), 409);

        $data = $this->validatedProduct($request);
        $this->validateSubmission($request, $data);
        $product->update([
            'title' => $data['title'],
            'status' => $data['status'],
            'published' => false,
            'data' => array_merge($product->data, $this->productData($data, $data['status'])),
        ]);

        return response()->json(['product' => $product->forMarketplace()]);
    }

    public function upload(Request $request): JsonResponse
    {
        abort_unless($request->user()->role === 'creator', 403);
        $data = $request->validate([
            'kind' => ['required', 'in:main,preview'],
            'file' => ['required', 'file', 'mimes:pdf,doc,docx,ppt,pptx,xlsx,zip,png,jpg,jpeg', 'extensions:pdf,doc,docx,ppt,pptx,xlsx,zip,png,jpg,jpeg', 'max:25600'],
        ]);

        $path = $data['file']->store('products/'.$request->user()->id.'/'.$data['kind']);

        return response()->json([
            'path' => $path,
            'name' => $data['file']->getClientOriginalName(),
            'size' => number_format($data['file']->getSize() / 1048576, 1, ',', '').' MB',
        ], 201);
    }

    public function preview(Product $product, int $page): StreamedResponse
    {
        abort_unless($product->published && $product->status === 'Disetujui', 404);

        $pageCount = min(5, (int) ($product->data['previewPageCount'] ?? 0));
        abort_unless($page >= 1 && $page <= $pageCount, 404);
        $mainPath = $product->data['mainPath'] ?? null;
        $isImage = is_string($mainPath) && strtolower(pathinfo($mainPath, PATHINFO_EXTENSION)) === 'png';
        $path = $isImage && $page === 1
            ? $mainPath
            : 'products/'.$product->creator_id.'/preview/preview-'.$product->id.'-'.$page.'.png';
        abort_unless(Storage::exists($path), 404);
        abort_unless(Storage::mimeType($path) === 'image/png', 404);

        return Storage::response($path, basename($path), [
            'Content-Type' => 'image/png',
            'X-Content-Type-Options' => 'nosniff',
            'Content-Security-Policy' => "default-src 'none'; style-src 'unsafe-inline'; sandbox",
        ]);
    }

    public function demoPurchase(Request $request, Product $product): JsonResponse
    {
        abort_unless(app()->environment('local') && $request->user()->role === 'user', 403);
        abort_unless($product->published && $product->status === 'Disetujui' && ($product->data['access'] ?? null) === 'Pay-per-download', 404);

        $user = $request->user();
        $state = $user->state ?? [];
        $state['demoPurchases'] = array_values(array_unique([...($state['demoPurchases'] ?? []), $product->id]));
        $state['library'] = array_values(array_unique([...($state['library'] ?? []), $product->id]));
        $user->state = $state;
        $user->save();

        return response()->json(['demoPurchases' => $state['demoPurchases'], 'library' => $state['library']]);
    }

    public function download(Request $request, Product $product): StreamedResponse
    {
        $state = $request->user()->state ?? [];
        $subscription = $request->user()->activePremiumSubscription();
        $hasPremiumAccess = app()->environment('local')
            && ($product->data['type'] ?? null) === 'Modul'
            && in_array($product->id, $subscription['claimedProductIds'] ?? [], true);
        $canDownload = $request->user()->role === 'admin'
            || $product->creator_id === $request->user()->id
            || ($product->published && $product->status === 'Disetujui' && (
                (($product->data['access'] ?? null) === 'Gratis' && in_array($product->id, $state['library'] ?? [], true))
                || (app()->environment('local') && in_array($product->id, $state['demoPurchases'] ?? [], true))
                || $hasPremiumAccess
            ));
        abort_unless($canDownload, 403);

        $path = $product->data['mainPath'] ?? null;
        abort_unless($path && Storage::exists($path), 404, 'File produk belum tersedia.');

        return Storage::download($path, $product->data['mainFile'] ?? basename($path));
    }

    private function validatedProduct(Request $request): array
    {
        return $request->validate([
            'title' => ['required', 'string', 'max:180'],
            'description' => ['nullable', 'string', 'max:5000'],
            'level' => ['required', 'in:SMP,SMA,SMK'],
            'subject' => ['nullable', 'string', 'max:120'],
            'topic' => ['nullable', 'string', 'max:120'],
            'type' => ['required', 'in:Modul,LKPD Interaktif,Slide Presentasi,Kuis,Poster Edukasi,Lainnya'],
            'format' => ['nullable', 'string', 'max:80'],
            'access' => ['required', 'in:Gratis,Pay-per-download'],
            'price' => ['required', 'integer', 'min:0', 'max:70000'],
            'status' => ['required', 'in:Draft,Menunggu Kurasi,Memerlukan Revisi'],
            'mainFile' => ['nullable', 'string', 'max:255'],
            'mainSize' => ['nullable', 'string', 'max:50'],
            'mainPath' => ['nullable', 'string', 'max:255'],
            'previewFile' => ['nullable', 'string', 'max:255'],
            'previewSize' => ['nullable', 'string', 'max:50'],
            'previewPath' => ['nullable', 'string', 'max:255'],
            'editable' => ['required', 'boolean'],
            'objective' => ['nullable', 'string', 'max:3000'],
            'usage' => ['nullable', 'string', 'max:3000'],
            'curriculum' => ['nullable', 'string', 'max:3000'],
            'tpack' => ['nullable', 'string', 'max:3000'],
            'license' => ['nullable', 'string', 'max:3000'],
            'palette' => ['nullable', 'string', 'max:30'],
            'pages' => ['nullable', 'integer', 'min:1', 'max:9999'],
        ]);
    }

    private function validateSubmission(Request $request, array $data): void
    {
        if ($data['status'] !== 'Menunggu Kurasi') {
            return;
        }

        if ($data['type'] === 'Modul' && $data['access'] === 'Gratis') {
            throw ValidationException::withMessages(['access' => 'Modul harus berbayar.']);
        }

        if ($data['access'] === 'Gratis' && $data['price'] !== 0) {
            throw ValidationException::withMessages(['price' => 'Harga produk gratis harus Rp0.']);
        }

        foreach (['description', 'subject', 'topic', 'objective', 'usage', 'curriculum', 'tpack', 'license', 'mainPath', 'previewPath'] as $field) {
            if (blank($data[$field] ?? null)) {
                throw ValidationException::withMessages([$field => 'Lengkapi semua informasi dan unggah file sebelum mengajukan kurasi.']);
            }
        }

        if (! $data['editable']) {
            throw ValidationException::withMessages(['editable' => 'File utama harus dapat diedit.']);
        }

        if ($data['access'] === 'Pay-per-download' && ($data['price'] < 25000 || $data['price'] > 70000)) {
            throw ValidationException::withMessages(['price' => 'Harga harus antara Rp25.000 dan Rp70.000.']);
        }

        foreach (['mainPath' => 'main', 'previewPath' => 'preview'] as $field => $kind) {
            if (! str_starts_with($data[$field], 'products/'.$request->user()->id.'/'.$kind.'/') || ! Storage::exists($data[$field])) {
                throw ValidationException::withMessages([$field => 'File yang diunggah tidak ditemukan.']);
            }
        }
    }

    private function productData(array $data, string $status): array
    {
        $details = Arr::except($data, ['title', 'status']);
        $details['submitted'] = $status === 'Draft' ? 'Belum diajukan' : now()->locale('id')->translatedFormat('j F Y');
        $details['palette'] = $details['palette'] ?? 'mint';
        $details['pages'] = $details['pages'] ?? 24;

        return $details;
    }
}
