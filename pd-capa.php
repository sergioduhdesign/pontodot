<?php
// =====================================================================
// Pontodot — CAPA DO DIA (pública, sem login). A imagem da página comercial troca todo dia.
// As imagens vivem numa pasta do Drive (a "pasta das capas"); o site só lê.
//   GET ?info=1          -> {total, hoje:{n,nome,src}, regra}
//   GET ?w=1200[&n=3]    -> a imagem do dia (ou a de número n), leve (WebP ou JPEG), com cache. Larguras: 480, 800, 1200, 1600, 2000
// Regra (guia "00 · LEIA PRIMEIRO" da pasta): a partir de PD_CAPA_INICIO, uma por dia: capa-01 a capa-28, depois as 7
// anteriores (01 a 07). Daí em diante, rodadas embaralhadas sem repetir na virada. Todos veem a mesma até o dia virar.
// Sem Drive ou sem imagem, cai nas capas locais da Escola: a home nunca fica sem imagem.
// =====================================================================
require_once __DIR__ . '/sd-auth.php';
require_once __DIR__ . '/pd-lib.php';
const PD_CAPA_PASTA  = '1QT829fcd5B8CqXLOvenLBFm2V_uZX4ml';
const PD_CAPA_INICIO = '2026-12-29';   // estreia da capa do dia na primeira dobra
const PD_CAPA_CACHE  = __DIR__ . '/.cache-capas';
@set_time_limit(60);
if (!is_dir(PD_CAPA_CACHE)) { @mkdir(PD_CAPA_CACHE, 0755, true); @file_put_contents(PD_CAPA_CACHE . '/.htaccess', "Deny from all\n"); }

function capaLista() {   // [{id,nome}] em ordem de nome; lista guardada por 1 hora
    $f = PD_CAPA_CACHE . '/lista-v2.json';
    if (is_file($f) && time() - filemtime($f) < 3600) { $l = json_decode((string)file_get_contents($f), true); if (is_array($l)) return $l; }
    $l = null;
    try { if (function_exists('ponte') && defined('SD_PONTE_URL') && defined('SD_PONTE_KEY') && SD_PONTE_KEY) {
        $arq = ponte('listar', ['folderId' => PD_CAPA_PASTA])['arquivos'] ?? []; $l = [];
        foreach ((array)$arq as $x) { $n = (string)($x['name'] ?? ''); if (preg_match('/^(capa-)?\d{2,3}-.+\.(png|jpe?g|webp)$/i', $n) && !empty($x['id']))   /* só as capas numeradas (01-..., capa-01-...); as fichas de personagem da pasta ficam de fora */ $l[] = ['id' => (string)$x['id'], 'nome' => $n]; }
        usort($l, fn($a, $b) => strnatcasecmp($a['nome'], $b['nome']));
    } } catch (Throwable $e) { $l = null; }
    if ($l === null || !$l) { $velha = is_file($f) ? json_decode((string)file_get_contents($f), true) : null; if (is_array($velha) && $velha) { @touch($f, time() - 3000); return $velha; } return []; }   // Drive fora do ar: segue com a última lista boa e tenta de novo em 10 min
    @file_put_contents($f, json_encode($l, JSON_UNESCAPED_UNICODE)); return $l;
}
function capaDoDia($lista) {   // índice (em $lista) da imagem de hoje
    $total = count($lista); if ($total < 1) return -1;
    $serie = []; $antes = []; foreach ($lista as $i => $x) { if (stripos($x['nome'], 'capa-') === 0) $serie[] = $i; else $antes[] = $i; }
    $ordem = array_merge($serie, $antes);
    $tz = new DateTimeZone('America/Sao_Paulo'); $ini = new DateTime(PD_CAPA_INICIO, $tz); $hoje = new DateTime('today', $tz);
    $dia = $hoje > $ini ? (int)$ini->diff($hoje)->days : 0;
    if ($dia < $total) return $ordem[$dia];                                  // estreia: todas, em ordem
    $rodada = intdiv($dia - $total, $total); $ult = end($ordem); $fila = $ordem;
    for ($r = 0; $r <= $rodada; $r++) {                                      // sorteio com semente: o servidor sempre chega à mesma fila
        mt_srand(20261229 + $r); $fila = $ordem;
        for ($i = $total - 1; $i > 0; $i--) { $j = mt_rand(0, $i); [$fila[$i], $fila[$j]] = [$fila[$j], $fila[$i]]; }
        if ($total > 1 && $fila[0] === $ult) [$fila[0], $fila[1]] = [$fila[1], $fila[0]];
        $ult = end($fila);
    }
    mt_srand(); return $fila[($dia - $total) % $total];
}
function capaAlt($nome) {   // texto alternativo de cada cena: {"pt":…,"en":…}
    $a = json_decode((string)@file_get_contents(__DIR__ . '/pd/capa-alt.json'), true);
    return $a[pathinfo($nome, PATHINFO_FILENAME)] ?? ['pt' => 'Cena de Catum', 'en' => 'A scene from Catum'];
}
function capaLocal() { $ls = glob(__DIR__ . '/pd/escola/capa-*-1800.jpg') ?: []; if (!$ls) return null; sort($ls); $tz = new DateTimeZone('America/Sao_Paulo'); return $ls[((int)(new DateTime('today', $tz))->format('z')) % count($ls)]; }

$lista = capaLista(); $total = count($lista);
$n = isset($_GET['n']) ? max(1, (int)$_GET['n']) - 1 : capaDoDia($lista); if ($total) $n = max(0, min($total - 1, $n));
if ($total && isset($_GET['r']) && !isset($_GET['n'])) { mt_srand((int)preg_replace('/\D/', '', (string)$_GET['r'])); $n = mt_rand(0, $total - 1); mt_srand(); }   // ?r=<número>: sorteio (o banner troca de imagem a cada entrada)
if (isset($_GET['lista'])) { header('Content-Type: application/json; charset=utf-8'); echo json_encode(array_map(fn($x) => $x['nome'], $lista), JSON_UNESCAPED_UNICODE); exit; }
if (isset($_GET['info'])) {
    header('Content-Type: application/json; charset=utf-8'); header('Cache-Control: public, max-age=300');
    echo json_encode(['total' => $total, 'hoje' => $total ? ['n' => $n + 1, 'nome' => $lista[$n]['nome'], 'src' => '/pd-capa.php?n=' . ($n + 1), 'alt' => capaAlt($lista[$n]['nome'])] : null,
        'regra' => 'uma por dia a partir de ' . PD_CAPA_INICIO . ': capa-01 a 28, depois 01 a 07, depois rodadas embaralhadas'], JSON_UNESCAPED_UNICODE | JSON_UNESCAPED_SLASHES); exit;
}
// LEVE: largura padrão 1200 (antes 1600); WebP para o navegador que aceita (quase todos), JPEG progressivo para o resto (prévia de link, e-mail).
$w = (int)($_GET['w'] ?? 1200); $w = in_array($w, [480, 800, 1200, 1600, 2000], true) ? $w : 1200;
$webp = function_exists('imagewebp') && stripos((string)($_SERVER['HTTP_ACCEPT'] ?? ''), 'image/webp') !== false && ($_GET['f'] ?? '') !== 'jpg';
$manda = function ($arq, $seg) { header('Content-Type: ' . (substr($arq, -5) === '.webp' ? 'image/webp' : 'image/jpeg')); header('Vary: Accept'); header('Cache-Control: public, max-age=' . $seg); header('Content-Length: ' . filesize($arq)); readfile($arq); exit; };
if ($total) {
    $id = preg_replace('/[^\w\-]/', '', $lista[$n]['id']); $orig = PD_CAPA_CACHE . '/' . $id; $red = $orig . '-' . $w . ($webp ? '-l.webp' : '-l.jpg');
    if (!is_file($red)) {
        if (!is_file($orig) || filesize($orig) === 0) { try { $r = ponte('baixar', ['fileId' => $id]); $by = base64_decode((string)($r['b64'] ?? ''), true); if ($by) @file_put_contents($orig, $by); } catch (Throwable $e) {} }
        if (is_file($orig) && filesize($orig) > 0 && function_exists('imagecreatefromstring') && ($im = @imagecreatefromstring((string)file_get_contents($orig)))) {
            $ow = imagesx($im); $oh = imagesy($im); $nw = min($w, $ow); $nh = (int)round($oh * $nw / $ow);
            $d = imagecreatetruecolor($nw, $nh); imagefill($d, 0, 0, imagecolorallocate($d, 255, 255, 255)); imagecopyresampled($d, $im, 0, 0, 0, 0, $nw, $nh, $ow, $oh);
            if ($webp) { if (!@imagewebp($d, $red, 76) || !@filesize($red)) { @unlink($red); $red = $orig . '-' . $w . '-l.jpg'; $webp = false; } }
            if (!$webp && !is_file($red)) { imageinterlace($d, true); imagejpeg($d, $red, 74); }
            imagedestroy($d); imagedestroy($im);
        }
    }
    if (is_file($red)) $manda($red, (isset($_GET['n']) || isset($_GET['r'])) ? 604800 : max(60, min(3600, strtotime('tomorrow America/Sao_Paulo') - time())));
}
$loc = capaLocal(); if ($loc) $manda($loc, 600);
http_response_code(404);
