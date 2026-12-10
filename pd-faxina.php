<?php
// Pontodot — FAXINA DE ARQUIVOS TEMPORÁRIOS (pastas .cache-* deste servidor). Só admin.
// Tudo aqui é cópia de trabalho que a plataforma refaz sozinha quando precisar (capas, miniaturas, prévias, respostas guardadas).
// Nada de cliente mora aqui: originais ficam no Supabase e no Drive.
// POST {acao:'listar'} | {acao:'ver', pasta, dias} | {acao:'arquivo', pasta, nome} (devolve a imagem) | {acao:'liberar', pasta, dias}
require_once __DIR__ . '/sd-auth.php';
$u = sd_current_user(); if (($u['role'] ?? '') !== 'admin') sd_fail('Só o admin.', 403);
$b = sd_body(); $acao = (string)($b['acao'] ?? 'listar'); @set_time_limit(60);
$ROT = ['.cache-capas' => 'Capas e imagens de abertura', '.cache-pd' => 'Respostas e prévias guardadas', '.cache-midia' => 'Miniaturas de fotos e vídeos', '.cache-artes' => 'Prévias de artes'];
$pastas = []; foreach (glob(__DIR__ . '/.cache-*', GLOB_ONLYDIR) ?: [] as $d) if (!is_link($d)) $pastas[basename($d)] = $d;
$arquivos = function ($dir) { $o = []; if (!is_dir($dir)) return $o;
    $it = new RecursiveIteratorIterator(new RecursiveDirectoryIterator($dir, FilesystemIterator::SKIP_DOTS));
    foreach ($it as $f) { if (!$f->isFile() || $f->isLink()) continue; $n = $f->getFilename(); if ($n === '.htaccess' || $n === 'index.html') continue;
        $o[] = ['nome' => ltrim(str_replace($dir, '', $f->getPathname()), '/'), 'bytes' => $f->getSize(), 'quando' => $f->getMTime(), 'caminho' => $f->getPathname()]; }
    return $o; };
$pasta = (string)($b['pasta'] ?? ''); $dias = max(0, min(3650, (int)($b['dias'] ?? 30))); $corte = time() - $dias * 86400;
header('Content-Type: application/json; charset=utf-8');
if ($acao === 'listar') {
    $o = []; foreach ($pastas as $k => $d) { $fs = $arquivos($d); $tam = array_sum(array_column($fs, 'bytes')); $q = array_column($fs, 'quando');
        $o[] = ['pasta' => $k, 'rotulo' => $ROT[$k] ?? $k, 'arquivos' => count($fs), 'bytes' => $tam, 'mais_antigo' => $q ? gmdate('c', min($q)) : null,
            'com_30_dias' => count(array_filter($q, fn($x) => $x < time() - 30 * 86400))]; }
    $liv = @disk_free_space(__DIR__); $tot = @disk_total_space(__DIR__);
    echo json_encode(['pastas' => $o, 'disco_livre' => $liv ?: null, 'disco_total' => $tot ?: null], JSON_UNESCAPED_UNICODE); exit;
}
if (!isset($pastas[$pasta])) sd_fail('Pasta desconhecida.');
$dir = $pastas[$pasta];
if ($acao === 'ver') {
    $fs = array_values(array_filter($arquivos($dir), fn($f) => $f['quando'] < $corte)); usort($fs, fn($a, $c) => $a['quando'] <=> $c['quando']);
    echo json_encode(['total' => count($fs), 'bytes' => array_sum(array_column($fs, 'bytes')),
        'arquivos' => array_map(fn($f) => ['nome' => $f['nome'], 'bytes' => $f['bytes'], 'quando' => gmdate('c', $f['quando']), 'imagem' => (bool)preg_match('/\.(jpe?g|png|webp|gif)$/i', $f['nome'])], array_slice($fs, 0, 120))], JSON_UNESCAPED_UNICODE); exit;
}
if ($acao === 'arquivo') {
    $real = realpath($dir . '/' . (string)($b['nome'] ?? '')); $base = realpath($dir);
    if (!$real || !$base || strpos($real, $base . DIRECTORY_SEPARATOR) !== 0 || !is_file($real) || !preg_match('/\.(jpe?g|png|webp|gif)$/i', $real, $m)) sd_fail('Arquivo não encontrado.', 404);
    if (filesize($real) > 6 * 1048576) sd_fail('Imagem grande demais para a prévia.', 413);
    $tp = ['jpg' => 'image/jpeg', 'jpeg' => 'image/jpeg', 'png' => 'image/png', 'webp' => 'image/webp', 'gif' => 'image/gif'][strtolower($m[1])];
    header('Content-Type: ' . $tp); header('X-Content-Type-Options: nosniff'); header('Cache-Control: private, max-age=300'); readfile($real); exit;
}
if ($acao === 'liberar') {
    $n = 0; $bytes = 0; $base = realpath($dir);
    foreach ($arquivos($dir) as $f) { if ($f['quando'] >= $corte) continue; $real = realpath($f['caminho']);
        if (!$real || !$base || strpos($real, $base . DIRECTORY_SEPARATOR) !== 0) continue;
        if (@unlink($real)) { $n++; $bytes += $f['bytes']; } }
    error_log('pd-faxina: ' . ($u['name'] ?? '') . ' liberou ' . $n . ' arquivo(s) de ' . $pasta . ' com mais de ' . $dias . ' dia(s)');
    echo json_encode(['ok' => true, 'apagados' => $n, 'bytes' => $bytes], JSON_UNESCAPED_UNICODE); exit;
}
sd_fail('Ação desconhecida.');
