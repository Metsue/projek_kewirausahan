<!doctype html>
<html lang="id">
<head>
    <meta charset="utf-8">
    <meta name="viewport" content="width=device-width, initial-scale=1">
    <meta name="csrf-token" content="{{ csrf_token() }}">
    <meta name="description" content="EduKit Banua: media pembelajaran terkurasi dari pendidik untuk pendidik.">
    <link rel="icon" type="image/png" href="{{ asset('favicon.png') }}">
    <title>EduKit Banua</title>
    @viteReactRefresh
    @vite('resources/js/main.tsx')
</head>
<body>
    <div id="root"></div>
</body>
</html>
