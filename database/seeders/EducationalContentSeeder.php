<?php

namespace Database\Seeders;

use App\Models\Product;
use App\Models\User;
use Illuminate\Database\Seeder;
use Illuminate\Support\Facades\Storage;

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
                $product = Product::create([
                    'creator_id' => $creator->id,
                    'title' => $lesson['title'],
                    'status' => 'Disetujui',
                    'published' => true,
                    'data' => $this->newProductData($lesson),
                ]);
            }

            $details = $product->data ?? [];
            if (! isset($details['learningContent'])) {
                $details['learningContent'] = $lesson['sections'];
            }

            $path = $details['mainPath'] ?? null;
            if (! $path || ! Storage::exists($path)) {
                $path = 'products/'.$creator->id.'/main/edukit-'.$product->id.'.html';
                $content = $this->materialHtml($product, $lesson['sections']);
                Storage::put($path, $content);
                $details['mainPath'] = $path;
                $details['mainFile'] = 'materi-edukit-'.$product->id.'.html';
                $details['mainSize'] = number_format(strlen($content) / 1024, 1, ',', '').' KB';
                $details['format'] = 'HTML';
            }

            $product->data = $details;
            $product->save();
        }
    }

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
            'price' => 0,
            'submitted' => now()->locale('id')->translatedFormat('j F Y'),
            'palette' => $lesson['palette'],
            'pages' => 3,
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

    private function materialHtml(Product $product, array $sections): string
    {
        $title = e($product->title);
        $subject = e($product->data['subject'] ?? 'Materi Pembelajaran');
        $level = e($product->data['level'] ?? '');
        $body = collect($sections)->map(function (array $section): string {
            return '<section><h2>'.e($section['title']).'</h2><p>'.e($section['body']).'</p></section>';
        })->implode('');

        return '<!doctype html><html lang="id"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>'.$title.'</title><style>body{font:17px/1.75 Arial,sans-serif;max-width:760px;margin:50px auto;padding:0 24px;color:#173d35;background:#fafcf9}header{padding:34px;border-radius:22px;background:#174f46;color:white}header p{color:#e7d48d}section{margin:22px 0;padding:24px 30px;border:1px solid #dce6e1;border-radius:16px;background:white}h1{line-height:1.2}h2{font-size:21px}footer{margin:36px 0;color:#6c8178;font-size:13px}</style></head><body><header><p>EDUKIT BANUA • '.$subject.' • '.$level.'</p><h1>'.$title.'</h1></header>'.$body.'<footer>Materi pembelajaran contoh EduKit Banua. Silakan sesuaikan dengan kebutuhan kelas dan cantumkan atribusi.</footer></body></html>';
    }
}
