<!doctype html>
<html lang="id">
<head>
    <meta charset="utf-8">
    <meta name="viewport" content="width=device-width, initial-scale=1">
    <title>{{ $title }} | EduKit Banua</title>
    <style>
        * { box-sizing: border-box; }
        body { margin: 0; padding: 32px 20px; background: #edf2ee; color: #263d36; font: 16px/1.75 system-ui, sans-serif; }
        .document-heading, .page { max-width: 800px; margin: 0 auto 28px; }
        .document-heading { padding: 28px; background: #174f46; color: white; border-radius: 16px; }
        h1 { font-size: 30px; line-height: 1.3; }
        h2 { font-size: 25px; line-height: 1.4; }
        h3 { font-size: 18px; }
        .page { padding: 42px; background: white; border: 1px solid #dce6e1; border-radius: 12px; }
        .page-header, .page-footer { display: flex; justify-content: space-between; gap: 20px; font-size: 12px; color: #596f66; }
        .page-header { padding-bottom: 16px; border-bottom: 2px solid #174f46; }
        .page-footer { margin-top: 30px; padding-top: 14px; border-top: 1px solid #dce6e1; }
        .chapter { margin-top: 24px; color: #916713; font-size: 13px; font-weight: 700; letter-spacing: .08em; }
        .callout { margin: 22px 0; padding: 18px 22px; border-left: 3px solid #d6ad4d; background: #fbf6e9; }
        .activity, .answer { background: #edf5ef; border-color: #174f46; }
        .callout p { margin-bottom: 0; }
        table { width: 100%; border-collapse: collapse; margin: 22px 0; font-size: 14px; }
        caption { text-align: left; margin-bottom: 8px; color: #596f66; }
        th, td { border: 1px solid #dce6e1; padding: 12px; text-align: left; vertical-align: top; }
        th { background: #edf5ef; }
        li { padding-left: 4px; margin-bottom: 10px; }
        .notice { max-width: 800px; margin: auto; color: #596f66; font-size: 14px; }
        @media (max-width: 560px) { body { padding: 14px; } .page { padding: 22px; } .page-header { flex-direction: column; gap: 4px; } h1 { font-size: 25px; } }
        @page { size: A4; margin: 18mm; }
        @media print {
            body { padding: 0; background: white; font-size: 11pt; }
            .document-heading { padding: 0; background: white; color: #174f46; }
            .page { border: 0; border-radius: 0; padding: 0; margin: 0; break-after: page; }
            .page:last-of-type { break-after: auto; }
            .callout, tr { break-inside: avoid; }
            h2, h3 { break-after: avoid; }
            .notice { margin-top: 24px; }
        }
    </style>
</head>
<body>
    <header class="document-heading">
        <span>EDUKIT BANUA · {{ $subject }} · {{ $level }}</span>
        <h1>{{ $title }}</h1>
        <p>{{ count($sections) }} bagian pembelajaran · konsep, kegiatan, dan pembahasan</p>
    </header>
    <main>
        @foreach ($sections as $section)
            <article class="page">
                <header class="page-header"><strong>EDUKIT BANUA</strong><span>{{ $subject }} · {{ $level }}</span></header>
                <p class="chapter">BAGIAN {{ str_pad($loop->iteration, 2, '0', STR_PAD_LEFT) }}</p>
                <h2>{{ $section['title'] }}</h2>
                @foreach (explode("\n\n", $section['body']) as $paragraph)
                    <p>{{ $paragraph }}</p>
                @endforeach
                @if (! empty($section['points']))
                    <ul>@foreach ($section['points'] as $point)<li>{{ $point }}</li>@endforeach</ul>
                @endif
                @if (isset($section['table']))
                    <table>
                        <caption>{{ $section['title'] }}: ringkasan</caption>
                        <thead><tr>@foreach ($section['table']['headers'] as $heading)<th scope="col">{{ $heading }}</th>@endforeach</tr></thead>
                        <tbody>@foreach ($section['table']['rows'] as $row)<tr>@foreach ($row as $cell)<td>{{ $cell }}</td>@endforeach</tr>@endforeach</tbody>
                    </table>
                @endif
                @if (isset($section['example']))
                    <aside class="callout"><strong>{{ $section['example']['title'] }}</strong><p>{{ $section['example']['text'] }}</p></aside>
                @endif
                @if (isset($section['activity']))
                    <aside class="callout activity"><strong>Ayo praktik</strong><p>{{ $section['activity'] }}</p></aside>
                @endif
                @if (! empty($section['questions']))
                    <h3>Latihan mandiri</h3>
                    <ol>@foreach ($section['questions'] as $question)<li>{{ $question['prompt'] }}</li>@endforeach</ol>
                    <aside class="callout answer">
                        <strong>Pembahasan — baca setelah mengerjakan</strong>
                        <ol>@foreach ($section['questions'] as $question)<li>{{ $question['answer'] }}</li>@endforeach</ol>
                    </aside>
                @endif
                @if (isset($section['takeaway']))
                    <aside class="callout"><strong>Ingat kembali</strong><p>{{ $section['takeaway'] }}</p></aside>
                @endif
                <footer class="page-footer"><span>Materi pembelajaran EduKit Banua</span><span>Bagian {{ $loop->iteration }} / {{ count($sections) }}</span></footer>
            </article>
        @endforeach
    </main>
    <footer class="notice">Materi contoh buatan EduKit Banua untuk kegiatan pendidikan. Boleh diadaptasi dengan atribusi. Sesuaikan dengan tujuan pembelajaran dan kebutuhan kelas. Dokumen ini dapat dibaca tanpa internet dan dicetak melalui menu cetak browser.</footer>
</body>
</html>
