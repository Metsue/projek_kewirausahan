<?php

namespace Database\Seeders;

use App\Models\Product;
use App\Models\User;
use Illuminate\Database\Seeder;
use Illuminate\Support\Facades\Storage;
use RuntimeException;

class OriginalMaterialSeeder extends Seeder
{
    public function run(): void
    {
        $creator = User::query()->where('email', 'creator@edukitbanua.id')->firstOrFail();
        $materials = json_decode(file_get_contents(database_path('seeders/original-materials.json')), true, flags: JSON_THROW_ON_ERROR);

        foreach ($materials as $material) {
            $product = Product::query()->where('creator_id', $creator->id)->where('title', $material['title'])->first();
            if (! $product) {
                continue;
            }

            $details = $product->data ?? [];
            $directory = 'products/'.$creator->id;
            $extension = strtolower($material['format']);
            $path = $directory.'/main/original-'.$product->id.'.'.$extension;
            $oldPath = $directory.'/main/edukit-'.$product->id.'.html';
            $previousImagePath = $directory.'/main/original-'.$product->id.'.png';
            if (! empty($details['mainPath']) && ! in_array($details['mainPath'], [$path, $oldPath, $previousImagePath], true)) {
                continue;
            }

            $source = database_path('seeders/assets/'.$material['filename']);
            $this->copyAsset($source, $path);
            if ($extension !== 'png') {
                for ($page = 1; $page <= $material['previewPages']; $page++) {
                    $sourcePreview = database_path('seeders/assets/preview-'.$material['assetId'].'-'.$page.'.png');
                    $this->copyAsset($sourcePreview, $directory.'/preview/preview-'.$product->id.'-'.$page.'.png');
                }
            }

            unset($details['learningContent']);
            $details['mainPath'] = $path;
            $details['mainFile'] = $material['filename'];
            $details['mainSize'] = number_format(filesize($source) / 1024, 1, ',', '').' KB';
            $details['format'] = $material['format'];
            if (str_starts_with($material['title'], 'Modul ')) {
                $details['type'] = 'Modul';
            }
            $details['editable'] = false;
            $details['pages'] = $material['pages'];
            $details['previewPageCount'] = $material['previewPages'];
            if ($material['title'] === 'Modul Dasar Desain Produk Digital') {
                $details['fileTitle'] = 'Modul Pelatihan Digital & Teknologi';
            }
            $product->update(['data' => $details]);
        }
    }

    private function copyAsset(string $source, string $destination): void
    {
        $stream = fopen($source, 'rb');
        if ($stream === false) {
            throw new RuntimeException('Tidak dapat membaca aset '.$source);
        }

        try {
            if (! Storage::put($destination, $stream)) {
                throw new RuntimeException('Tidak dapat menyimpan aset '.$destination);
            }
        } finally {
            fclose($stream);
        }
    }
}
