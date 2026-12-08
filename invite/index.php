<?php
// =====================================================================
// Pontodot — CONVITE (/invite), servido por idioma.
//   /invite/                    -> português (index.html como está)
//   /invite/en/ es/ fr/ ar/     -> a mesma página, traduzida NO SERVIDOR (buscadores e IAs leem o idioma certo)
// Os textos vêm dos dicionários invite/i18n-<idioma>.json (chave = o texto em português). O mesmo dicionário
// vai para o navegador (window.BETA_D) para os textos montados por script. Sem login, sem banco: só lê arquivos.
// PD_INVITE_INDEXAR: enquanto for false, a página fica fora dos buscadores (material de pré-lançamento).
// =====================================================================
const PD_INVITE_INDEXAR = false;
$L = ['en' => ['en', 'en_US'], 'es' => ['es', 'es_ES'], 'fr' => ['fr', 'fr_FR'], 'ar' => ['ar', 'ar_AR']];
$l = (string)($_GET['l'] ?? ''); if (!isset($L[$l])) $l = '';
$base = 'https://pontodot.ai/invite/';
$h = (string)@file_get_contents(__DIR__ . '/index.html'); if ($h === '') { http_response_code(500); exit; }
header('Content-Type: text/html; charset=utf-8'); header('Cache-Control: no-cache'); header('Vary: Accept-Encoding');
header('Referrer-Policy: strict-origin-when-cross-origin'); header('X-Content-Type-Options: nosniff');
header("Permissions-Policy: camera=(), microphone=(), geolocation=(), payment=()");
if (!PD_INVITE_INDEXAR) header('X-Robots-Tag: noindex, nofollow');
$alt = '<link rel="alternate" hreflang="pt-BR" href="' . $base . '"><link rel="alternate" hreflang="x-default" href="' . $base . '">';
foreach ($L as $k => $v) $alt .= '<link rel="alternate" hreflang="' . $v[0] . '" href="' . $base . $k . '/">';
$h = preg_replace('~</head>~i', $alt . "\n</head>", $h, 1);
if (PD_INVITE_INDEXAR) $h = preg_replace('~<meta name="robots" content="[^"]*">~', '<meta name="robots" content="index,follow,max-image-preview:large">', $h, 1);
if ($l === '') { echo $h; exit; }

$D = json_decode((string)@file_get_contents(__DIR__ . '/i18n-' . $l . '.json'), true); if (!is_array($D)) { echo $h; exit; }
[$lang, $ogl] = $L[$l]; $e = fn($s) => htmlspecialchars($s, ENT_QUOTES, 'UTF-8'); $url = $base . $l . '/';
$t = function ($s) use ($D) { $k = trim(preg_replace('/\s+/u', ' ', html_entity_decode($s, ENT_QUOTES | ENT_HTML5, 'UTF-8'))); return ($k !== '' && isset($D[$k])) ? $D[$k] : null; };
$corta = stripos($h, '<body'); $cab = substr($h, 0, $corta); $corpo = substr($h, $corta);
// cabeça: idioma, direção, título, descrição, endereço canônico
$cab = preg_replace('~<html lang="pt-BR">~', '<html lang="' . $lang . '"' . ($l === 'ar' ? ' dir="rtl"' : '') . '>', $cab, 1);
$cab = preg_replace_callback('~<title>(.*?)</title>~s', function ($m) use ($t, $e) { $p = explode(' | ', html_entity_decode($m[1], ENT_QUOTES | ENT_HTML5, 'UTF-8')); $v = $t($p[0]); return '<title>' . $e(($v ?? $p[0]) . ' | Pontodot') . '</title>'; }, $cab, 1);
$cab = preg_replace_callback('~(<meta (?:name|property)="(?:description|og:title|og:description|og:image:alt|twitter:title|twitter:description)" content=")([^"]*)~', function ($m) use ($t, $e) { $v = $t($m[2]); return $m[1] . ($v === null ? $m[2] : $e($v)); }, $cab);
$cab = preg_replace('~(<link rel="canonical" href=")[^"]*~', '${1}' . $url, $cab, 1);
$cab = preg_replace('~(<meta property="og:url" content=")[^"]*~', '${1}' . $url, $cab, 1);
$cab = preg_replace('~(<meta property="og:locale" content=")[^"]*~', '${1}' . $ogl, $cab, 1);
$cab = preg_replace_callback('~(<script type="application/ld\+json">)(.*?)(</script>)~s', function ($m) use ($t, $url, $lang) { $j = json_decode($m[2], true); if (!is_array($j)) return $m[0];
    foreach (['name', 'description'] as $k) if (isset($j[$k])) { $v = $t($j[$k]); if ($v !== null) $j[$k] = $v; } $j['url'] = $url; $j['inLanguage'] = $lang;
    return $m[1] . json_encode($j, JSON_UNESCAPED_UNICODE | JSON_UNESCAPED_SLASHES) . $m[3]; }, $cab, 1);
$cab = preg_replace('~<head>~i', '<head><script>window.BETA_L=' . json_encode($l) . ';window.BETA_D=' . json_encode($D, JSON_UNESCAPED_UNICODE | JSON_HEX_TAG | JSON_HEX_AMP) . '</script>', $cab, 1);
// corpo: troca os textos e rótulos conhecidos, sem tocar em script e estilo
$partes = preg_split('~(<script\b.*?</script>|<style\b.*?</style>)~is', $corpo, -1, PREG_SPLIT_DELIM_CAPTURE);
foreach ($partes as $i => $p) {
    if ($i % 2) continue;
    $p = preg_replace_callback('~>([^<>]+)<~', function ($m) use ($t) { $v = $t($m[1]); if ($v === null) return $m[0];
        preg_match('~^(\s*).*?(\s*)$~s', $m[1], $sp); return '>' . $sp[1] . htmlspecialchars($v, ENT_NOQUOTES, 'UTF-8') . $sp[2] . '<'; }, $p);
    $p = preg_replace_callback('~\b(placeholder|aria-label|title|alt)="([^"]+)"~', function ($m) use ($t) { $v = $t($m[2]); return $v === null ? $m[0] : $m[1] . '="' . htmlspecialchars($v, ENT_QUOTES, 'UTF-8') . '"'; }, $p);
    $partes[$i] = $p;
}
echo $cab . implode('', $partes);
