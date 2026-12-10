<?php
// =====================================================================
// Pontodot — CAPA DO DIA (pública, sem login). A imagem da página comercial troca todo dia.
// As imagens vivem numa pasta do Drive (a "pasta das capas"); o site só lê.
//   GET ?info=1          -> {total, hoje:{n,nome,src}, regra}
//   GET ?w=1200[&n=3]    -> a imagem do dia (ou a de número n), leve (WebP ou JPEG), com cache. Larguras: 480, 800, 1200, 1600, 2000
// Regra: ordem pelo nome do arquivo (01-, 02-, ...), uma por dia a partir de PD_CAPA_INICIO.
// Enquanto a coleção cresce, repete as que já existem. Depois de PD_CAPA_CICLO dias, sorteia (o mesmo sorteio o dia inteiro).
// Sem Drive ou sem imagem, cai nas capas locais da Escola: a home nunca fica sem imagem.
// =====================================================================
require_once __DIR__ . '/sd-auth.php';
require_once __DIR__ . '/pd-lib.php';
const PD_CAPA_PASTA  = '1QT829fcd5B8CqXLOvenLBFm2V_uZX4ml';
const PD_CAPA_INICIO = '2026-12-08';
const PD_CAPA_CICLO  = 28;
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
function capaDoDia($total) {   // índice (0..total-1) da imagem de hoje
    if ($total < 1) return -1;
    $tz = new DateTimeZone('America/Sao_Paulo'); $hoje = new DateTime('today', $tz);
    $dia = (int)floor(($hoje->getTimestamp() - (new DateTime(PD_CAPA_INICIO, $tz))->getTimestamp()) / 86400); if ($dia < 0) $dia = 0;
    if ($dia < max(PD_CAPA_CICLO, $total)) return $dia % $total;                 // primeiro mês (ou até mostrar todas): em ordem, uma por dia
    mt_srand((int)$hoje->format('Ymd')); $i = mt_rand(0, $total - 1); mt_srand(); return $i;   // depois: sorteio do dia
}
function capaLocal() { $ls = glob(__DIR__ . '/pd/escola/capa-*-1800.jpg') ?: []; if (!$ls) return null; sort($ls); $tz = new DateTimeZone('America/Sao_Paulo'); return $ls[((int)(new DateTime('today', $tz))->format('z')) % count($ls)]; }

$lista = capaLista(); $total = count($lista);
$n = isset($_GET['n']) ? max(1, (int)$_GET['n']) - 1 : capaDoDia($total); if ($total) $n = max(0, min($total - 1, $n));
if ($total && isset($_GET['r']) && !isset($_GET['n'])) { mt_srand((int)preg_replace('/\D/', '', (string)$_GET['r'])); $n = mt_rand(0, $total - 1); mt_srand(); }   // ?r=<número>: sorteio (o banner troca de imagem a cada entrada)
if (isset($_GET['lista'])) { header('Content-Type: application/json; charset=utf-8'); echo json_encode(array_map(fn($x) => $x['nome'], $lista), JSON_UNESCAPED_UNICODE); exit; }
if (isset($_GET['info'])) {
    header('Content-Type: application/json; charset=utf-8'); header('Cache-Control: public, max-age=600');
    echo json_encode(['total' => $total, 'hoje' => $total ? ['n' => $n + 1, 'nome' => $lista[$n]['nome'], 'src' => '/pd-capa.php?n=' . ($n + 1)] : null,
        'regra' => 'uma por dia, em ordem de nome, a partir de ' . PD_CAPA_INICIO . '; depois de ' . PD_CAPA_CICLO . ' dias, sorteio diário'], JSON_UNESCAPED_UNICODE | JSON_UNESCAPED_SLASHES); exit;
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
    if (is_file($red)) $manda($red, (isset($_GET['n']) || isset($_GET['r'])) ? 604800 : 3600);
}
$loc = capaLocal(); if ($loc) $manda($loc, 600);
http_response_code(404);
