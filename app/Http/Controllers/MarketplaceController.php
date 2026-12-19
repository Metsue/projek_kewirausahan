<?php

namespace App\Http\Controllers;

use App\Models\CurationEvent;
use App\Models\Product;
use App\Models\User;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Storage;

class MarketplaceController extends Controller
{
    public function index(Request $request): JsonResponse
    {
        $user = $request->user();
        $query = Product::query()->with('creator')->orderBy('id');

        if ($user?->role === 'creator') {
            $query->where('creator_id', $user->id);
        } elseif ($user?->role !== 'admin') {
            $query->where('status', 'Disetujui')->where('published', true);
        }

        $products = $query->get();
        $history = [];
        if (in_array($user?->role, ['admin', 'creator'], true)) {
            $history = CurationEvent::with('product')
                ->whereIn('product_id', $products->pluck('id'))
                ->latest('id')
                ->get()
                ->map(fn (CurationEvent $event): array => $event->forMarketplace())
                ->all();
        }

        return response()->json([
            'user' => $user ? ['id' => $user->id, 'name' => $user->name, 'email' => $user->email, 'role' => $user->role] : null,
            'products' => $products->map(function (Product $product) use ($user): array {
                $details = $product->forMarketplace();
                $previewCount = min(5, max(0, (int) ($details['previewPageCount'] ?? 0)));
                $mainPath = $details['mainPath'] ?? null;
                $previewPath = is_string($mainPath) && strtolower(pathinfo($mainPath, PATHINFO_EXTENSION)) === 'png'
                    ? $mainPath
                    : 'products/'.$product->creator_id.'/preview/preview-'.$product->id.'-1.png';
                $details['hasFilePreview'] = $previewCount > 0 && Storage::exists($previewPath);
                $details['previewPageCount'] = $details['hasFilePreview'] ? $previewCount : 0;
                if (! in_array($user?->role, ['admin', 'creator'], true)
                    && ($details['access'] ?? null) === 'Pay-per-download'
                    && ! empty($details['learningContent'])) {
                    $details['totalSections'] = count($details['learningContent']);
                    $details['learningContent'] = array_slice($details['learningContent'], 0, 1);
                    $details['sampleOnly'] = true;
                }

                return $details;
            })->all(),
            'history' => $history,
            'sales' => $user?->role === 'creator'
                && $user->email === 'creator@edukitbanua.id'
                ? json_decode(file_get_contents(database_path('seeders/edukit-fixtures.json')), true, flags: JSON_THROW_ON_ERROR)['sales']
                : [],
            'creatorCount' => $user?->role === 'admin' ? User::query()->where('role', 'creator')->count() : 0,
            'state' => $user?->state ?? [],
            'premiumDemoAvailable' => app()->environment('local'),
        ]);
    }
}
