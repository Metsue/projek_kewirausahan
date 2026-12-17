<?php

namespace Database\Seeders;

use App\Models\Product;
use App\Models\User;
use Illuminate\Database\Seeder;
use Illuminate\Support\Facades\Storage;
use RuntimeException;

class EducationalContentSeeder extends Seeder
{
    public function run(): void
    {
        $creator = User::query()->where('email', 'creator@edukitbanua.id')->firstOrFail();
        $lessons = json_decode(file_get_contents(database_path('seeders/edukit-lessons.json')), true, flags: JSON_THROW_ON_ERROR);

        foreach ($lessons as $lesson) {
            $product = Product::query()
                ->where('creator_id', $creator->id)
                ->where('title', $lesson['title'])
                ->first();

            if (! $product) {
                if (! isset($lesson['description'], $lesson['type'], $lesson['level'], $lesson['subject'], $lesson['topic'], $lesson['palette'], $lesson['access'])) {
                    continue;
                }

                $product = Product::create([
                    'creator_id' => $creator->id,
                    'title' => $lesson['title'],
                    'status' => 'Disetujui',
                    'published' => true,
                    'data' => $this->newProductData($lesson),
                ]);
            }

            $details = $product->data ?? [];
            $path = 'products/'.$creator->id.'/main/edukit-'.$product->id.'.html';
            if (! empty($details['mainPath']) && $details['mainPath'] !== $path) {
                continue;
            }

            $details['learningContent'] = $lesson['sections'];
            $details['type'] = $lesson['type'] ?? $details['type'];
            $details['description'] = $lesson['description'] ?? $details['description'];
            $details['access'] = $lesson['access'];
            $details['price'] = $lesson['price'];
            $details['pages'] = count($lesson['sections']);
            $content = view('material', [
                'title' => $product->title,
                'subject' => $details['subject'] ?? 'Materi Pembelajaran',
                'level' => $details['level'] ?? '',
                'sections' => $lesson['sections'],
            ])->render();

            if (! Storage::exists($path) || Storage::get($path) !== $content) {
                if (! Storage::put($path, $content)) {
                    throw new RuntimeException('Tidak dapat menyimpan materi '.$product->title);
                }
            }

            $details['mainPath'] = $path;
            $details['mainFile'] = 'materi-edukit-'.$product->id.'.html';
            $details['mainSize'] = number_format(strlen($content) / 1024, 1, ',', '').' KB';
            $details['format'] = 'HTML';
            $product->data = $details;
            if ($product->isDirty()) {
                $product->save();
            }
        }
    }

    /**
     * @param  array<string, mixed>  $lesson
     * @return array<string, mixed>
     */
    private function newProductData(array $lesson): array
    {
        return [
            'description' => $lesson['description'],
            'level' => $lesson['level'],
            'subject' => $lesson['subject'],
            'topic' => $lesson['topic'],
            'type' => $lesson['type'],
            'format' => 'HTML',
            'access' => $lesson['access'],
            'price' => $lesson['price'],
            'submitted' => now()->locale('id')->translatedFormat('j F Y'),
            'palette' => $lesson['palette'],
            'pages' => count($lesson['sections']),
            'mainFile' => '',
            'mainSize' => '',
            'previewFile' => '',
            'previewSize' => '',
            'editable' => true,
            'objective' => 'Peserta didik memahami konsep '.$lesson['topic'].' dan menerapkannya melalui aktivitas.',
            'usage' => 'Baca konsep inti, kerjakan aktivitas, lalu bahas refleksi bersama kelas.',
            'curriculum' => 'Dapat disesuaikan dengan tujuan pembelajaran dan kurikulum satuan pendidikan.',
            'tpack' => 'Materi digital dapat diedit dan dipakai untuk diskusi maupun belajar mandiri.',
            'license' => 'Materi contoh EduKit Banua untuk penggunaan pendidikan. Boleh diadaptasi dengan atribusi.',
        ];
    }
}
