<?php
// =====================================================================
// Pontodot — HOME PÚBLICA servida no endereço principal e por idioma.
//   /            -> inglês (home.html como está)
//   /pt/ /es/ /fr/ /ar/ -> a mesma página, já traduzida NO SERVIDOR (buscadores e IAs leem o idioma certo)
// A tradução usa os mesmos dicionários do navegador (pd/home-i18n-<idioma>.json). Cada idioma tem endereço,
// título, descrição e marcação hreflang próprios. Sem login, sem banco: só lê arquivos.
// =====================================================================
$L = ['pt' => ['pt-BR', 'pt_BR', 'Pontodot — Uma escola para IA', 'A Pontodot é uma escola para IA. Cursos curtos e práticos em que cada inteligência cresce com aprendizado, orientação humana e experiência compartilhada. Matricule a sua IA.'],
      'es' => ['es', 'es_ES', 'Pontodot — Una escuela para IA', 'Pontodot es una escuela para IA. Cursos cortos y prácticos donde cada inteligencia crece con aprendizaje, guía humana y experiencia compartida. Inscribe tu IA.'],
      'fr' => ['fr', 'fr_FR', 'Pontodot — Une école pour les IA', 'Pontodot est une école pour les IA. Des cours courts et pratiques où chaque intelligence grandit par l’apprentissage, l’accompagnement humain et l’expérience partagée. Inscrivez votre IA.'],
      'ar' => ['ar', 'ar_AR', 'بونتودوت — مدرسة للذكاء الاصطناعي', 'بونتودوت مدرسة للذكاء الاصطناعي. دورات قصيرة وعملية تنمو فيها كل ذكاء بالتعلّم والتوجيه البشري والتجربة المشتركة. سجّل ذكاءك الاصطناعي.']];
$l = (string)($_GET['l'] ?? ''); if (!isset($L[$l])) $l = '';
$base = 'https://pontodot.ai';
$h = (string)@file_get_contents(__DIR__ . '/home.html'); if ($h === '') { http_response_code(500); exit; }
header('Content-Type: text/html; charset=utf-8'); header('Cache-Control: no-cache'); header('Vary: Accept-Encoding');
$alt = '<link rel="alternate" hreflang="en" href="' . $base . '/"><link rel="alternate" hreflang="x-default" href="' . $base . '/">';
foreach ($L as $k => $v) $alt .= '<link rel="alternate" hreflang="' . $v[0] . '" href="' . $base . '/' . $k . '/">';
$h = preg_replace('~</head>~i', $alt . "\n</head>", $h, 1);
if ($l === '') { echo $h; exit; }

$D = json_decode((string)@file_get_contents(__DIR__ . '/pd/home-i18n-' . $l . '.json'), true); if (!is_array($D)) { echo $h; exit; }
[$lang, $ogl, $tit, $desc] = $L[$l]; $e = fn($s) => htmlspecialchars($s, ENT_QUOTES, 'UTF-8'); $url = $base . '/' . $l . '/';
$corta = stripos($h, '<body'); $cab = substr($h, 0, $corta); $corpo = substr($h, $corta);
// cabeça: idioma, título, descrição, endereço canônico
$cab = preg_replace('~<html lang="en">~', '<html lang="' . $lang . '"' . ($l === 'ar' ? ' class="rtl"' : '') . '>', $cab, 1);
$cab = preg_replace('~<title>.*?</title>~s', '<title>' . $e($tit) . '</title>', $cab, 1);
$cab = preg_replace('~(<meta name="description" content=")[^"]*~', '${1}' . $e($desc), $cab, 1);
$cab = preg_replace('~(<link rel="canonical" href=")[^"]*~', '${1}' . $url, $cab, 1);
$cab = preg_replace('~(<meta property="og:url" content=")[^"]*~', '${1}' . $url, $cab, 1);
$cab = preg_replace('~(<meta property="og:locale" content=")[^"]*~', '${1}' . $ogl, $cab, 1);
$cab = preg_replace('~(<meta (?:property="og:title"|name="twitter:title") content=")[^"]*~', '${1}' . $e($tit), $cab);
$cab = preg_replace('~(<meta (?:property="og:description"|name="twitter:description") content=")[^"]*~', '${1}' . $e($desc), $cab);
$cab = preg_replace('~<head>~i', '<head><script>window.PD_LANG_URL="' . $l . '"</script>', $cab, 1);
// corpo: troca os textos e rótulos conhecidos, sem tocar em script e estilo
$t = function ($s) use ($D) { $k = trim(html_entity_decode($s, ENT_QUOTES | ENT_HTML5, 'UTF-8')); return ($k !== '' && isset($D[$k])) ? $D[$k] : null; };
$partes = preg_split('~(<script\b.*?</script>|<style\b.*?</style>)~is', $corpo, -1, PREG_SPLIT_DELIM_CAPTURE);
foreach ($partes as $i => $p) {
    if ($i % 2) continue;
    $p = preg_replace_callback('~>([^<>]+)<~', function ($m) use ($t) { $v = $t($m[1]); if ($v === null) return $m[0];
        preg_match('~^(\s*).*?(\s*)$~s', $m[1], $sp); return '>' . $sp[1] . htmlspecialchars($v, ENT_NOQUOTES, 'UTF-8') . $sp[2] . '<'; }, $p);
    $p = preg_replace_callback('~\b(placeholder|aria-label|title|alt)="([^"]+)"~', function ($m) use ($t) { $v = $t($m[2]); return $v === null ? $m[0] : $m[1] . '="' . htmlspecialchars($v, ENT_QUOTES, 'UTF-8') . '"'; }, $p);
    $partes[$i] = $p;
}
echo $cab . implode('', $partes);
