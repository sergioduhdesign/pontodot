<?php
/* GEO2030 · entrega a página com SEO configurável (conteudo/seo.json, escrito pela PD) e conteúdo publicado (conteudo/compromissos.json). */
$dir = __DIR__;
function gj($f) { $t = @file_get_contents($f); $j = $t ? json_decode($t, true) : null; return is_array($j) ? $j : []; }
function e($s) { return htmlspecialchars((string)$s, ENT_QUOTES | ENT_SUBSTITUTE, 'UTF-8'); }
$html = @file_get_contents($dir . '/index.html');
if ($html === false) { http_response_code(500); exit('index.html ausente'); }
$seo = gj($dir . '/conteudo/seo.json'); $cont = gj($dir . '/conteudo/compromissos.json');
$https = (!empty($_SERVER['HTTPS']) && $_SERVER['HTTPS'] !== 'off') || (($_SERVER['HTTP_X_FORWARDED_PROTO'] ?? '') === 'https');
$origem = ($https ? 'https://' : 'http://') . ($_SERVER['HTTP_HOST'] ?? 'geo2030.com.br');
$abs = function ($u) use ($origem) { $u = trim((string)$u); if ($u === '') return ''; return preg_match('#^https?://#i', $u) ? $u : $origem . '/' . ltrim($u, '/'); };

$titulo = trim($seo['title'] ?? '') ?: 'GEO2030 · Territórios que Cuidam';
$desc = trim($seo['description'] ?? '');
$canon = trim($seo['canonical'] ?? '') ?: $origem . '/';
/* endereços próprios (/compromissos/agua, /projeto...): cada um com título, descrição e imagem; quem abre no navegador segue para o site */
function limpo($s) { return trim(preg_replace('/\s+/u', ' ', str_replace('**', '', (string)$s))); }
function corta($s, $n) { $s = limpo($s); if (mb_strlen($s) <= $n) return $s; $c = mb_substr($s, 0, $n - 1); $p = mb_strrpos($c, ' '); return rtrim(mb_substr($c, 0, $p ?: $n - 1), ' ,;:.') . '…'; }
function slugc($s) { $s = strtr((string)$s, ['á'=>'a','à'=>'a','â'=>'a','ã'=>'a','ä'=>'a','é'=>'e','ê'=>'e','è'=>'e','í'=>'i','ó'=>'o','ô'=>'o','õ'=>'o','ö'=>'o','ú'=>'u','ü'=>'u','ç'=>'c','Á'=>'a','À'=>'a','Â'=>'a','Ã'=>'a','É'=>'e','Ê'=>'e','Í'=>'i','Ó'=>'o','Ô'=>'o','Õ'=>'o','Ú'=>'u','Ç'=>'c']); return trim(preg_replace('/[^a-z0-9]+/', '-', strtolower($s)), '-'); }
$rota = trim((string)($_GET['p'] ?? ''), '/'); $pagImg = ''; $rotaOk = false;
if ($rota !== '') {
  $fixas = ['projeto' => ['O projeto', 'O tempo encontra seu lugar em territórios que cuidam. A Serra da Canastra é o território inicial do GEO 2030, programa da Geoville com doze compromissos acompanhados até 2030.'],
            'participe' => ['Participe', 'Como pessoas, escolas, empresas e poder público podem participar do GEO 2030, Territórios que Cuidam.'],
            'manifesto' => ['Manifesto', 'Quem cria um lugar interfere em uma paisagem, participa de uma comunidade e deixa consequências para o futuro. O manifesto do GEO 2030.']];
  if (isset($fixas[$rota])) { $rotaOk = true; $titulo = $fixas[$rota][0] . ' · GEO2030'; $desc = $fixas[$rota][1]; }
  elseif (preg_match('#^compromissos/([a-z0-9-]+)$#', $rota, $mm)) {
    foreach (($cont['compromissos'] ?? []) as $c) {
      if (empty($c['name']) || slugc($c['name']) !== $mm[1]) continue;
      $rotaOk = true; $titulo = $c['name'] . ' · GEO2030';
      $desc = corta(trim(($c['why'] ?? '') . ' ' . preg_replace('/\s*ODS de referência.*$/us', '', (string)($c['now'] ?? ''))), 200);
      $pagImg = $c['fotos'][0]['big'] ?? ($c['gal'][0]['big'] ?? '');
      if ($pagImg !== '') { $jp = preg_replace('/\.webp$/i', '.jpg', $pagImg); if ($jp !== $pagImg && is_file($dir . '/' . $jp)) $pagImg = $jp; } break;
    }
  }
  if (!$rotaOk) { http_response_code(404); $rota = ''; } else { $canon = $origem . '/' . $rota; }
}
$robots = trim($seo['robots'] ?? '') ?: 'index,follow,max-image-preview:large';
$lang = trim($seo['lang'] ?? '') ?: 'pt-BR';
$og = $seo['og'] ?? []; $tw = $seo['twitter'] ?? [];

$h = [];
$h[] = '<link rel="canonical" href="' . e($canon) . '">';
if (!is_file($dir . '/favicon.ico')) $h[] = '<link rel="icon" href="data:image/svg+xml,%3Csvg xmlns=%27http://www.w3.org/2000/svg%27 viewBox=%270 0 32 32%27%3E%3Ccircle cx=%2716%27 cy=%2716%27 r=%2715%27 fill=%27%23E8D16F%27/%3E%3Ccircle cx=%2716%27 cy=%2717.5%27 r=%2711%27 fill=%27%2341A27F%27/%3E%3Ccircle cx=%2716%27 cy=%2719%27 r=%277%27 fill=%27%23193C3D%27/%3E%3C/svg%3E">';
$h[] = '<meta name="robots" content="' . e($robots) . '">';
if (!empty($seo['theme_color'])) $h[] = '<meta name="theme-color" content="' . e($seo['theme_color']) . '">';
$ogT = ($rota === '' ? trim($og['title'] ?? '') : '') ?: $titulo; $ogD = ($rota === '' ? trim($og['description'] ?? '') : '') ?: $desc;
$ogI = $abs($pagImg) ?: $abs($og['image'] ?? '') ?: (is_file($dir . '/img/og-12anos.jpg') ? $origem . '/img/og-12anos.jpg' : '');
$h[] = '<meta property="og:type" content="' . e($og['type'] ?? 'website') . '">';
$h[] = '<meta property="og:site_name" content="' . e($og['site_name'] ?? 'GEO2030') . '">';
$h[] = '<meta property="og:locale" content="' . e($og['locale'] ?? 'pt_BR') . '">';
$h[] = '<meta property="og:url" content="' . e($canon) . '">';
$h[] = '<meta property="og:title" content="' . e($ogT) . '">';
if ($ogD !== '') $h[] = '<meta property="og:description" content="' . e($ogD) . '">';
if ($ogI !== '') $h[] = '<meta property="og:image" content="' . e($ogI) . '">';
$h[] = '<meta name="twitter:card" content="' . e($tw['card'] ?? ($ogI !== '' ? 'summary_large_image' : 'summary')) . '">';
$h[] = '<meta name="twitter:title" content="' . e(($rota === '' ? trim($tw['title'] ?? '') : '') ?: $ogT) . '">';
$twD = ($rota === '' ? trim($tw['description'] ?? '') : '') ?: $ogD; if ($twD !== '') $h[] = '<meta name="twitter:description" content="' . e($twD) . '">';
$twI = ($pagImg !== '' ? $ogI : '') ?: $abs($tw['image'] ?? '') ?: $ogI; if ($twI !== '') $h[] = '<meta name="twitter:image" content="' . e($twI) . '">';
if (!empty($seo['verificacoes']['google'])) $h[] = '<meta name="google-site-verification" content="' . e($seo['verificacoes']['google']) . '">';
if (!empty($seo['verificacoes']['bing'])) $h[] = '<meta name="msvalidate.01" content="' . e($seo['verificacoes']['bing']) . '">';
foreach (preg_split('/\r?\n/', (string)($seo['head_extra'] ?? '')) as $l) { $l = trim($l); if ($l !== '' && preg_match('/^<(meta|link)\b[^<>]*>$/i', $l) && !preg_match('/on\w+\s*=|javascript:/i', $l)) $h[] = $l; }
/* dados estruturados: os que a PD mandar, ou Organization + WebSite a partir dos dados da organização */
$ld = [];
foreach (($seo['jsonld'] ?? []) as $o) if (is_array($o) && !empty($o['@type'])) $ld[] = $o + ['@context' => 'https://schema.org'];
if (!$ld) {
  $org = $seo['organizacao'] ?? [];
  if (!empty($org['nome'])) {
    $o = ['@context' => 'https://schema.org', '@type' => 'Organization', 'name' => $org['nome'], 'url' => $org['url'] ?? $origem . '/'];
    if (!empty($org['logo'])) $o['logo'] = $abs($org['logo']);
    if (!empty($org['sameAs'])) $o['sameAs'] = array_values((array)$org['sameAs']);
    $ld[] = $o;
  }
  $ld[] = $rota === '' ? ['@context' => 'https://schema.org', '@type' => 'WebSite', 'name' => $titulo, 'url' => $canon, 'inLanguage' => $lang]
    : ['@context' => 'https://schema.org', '@type' => 'WebPage', 'name' => $titulo, 'description' => $desc, 'url' => $canon, 'inLanguage' => $lang, 'isPartOf' => ['@type' => 'WebSite', 'name' => 'GEO2030 · Territórios que Cuidam', 'url' => $origem . '/']];
}
foreach ($ld as $o) $h[] = '<script type="application/ld+json">' . json_encode($o, JSON_UNESCAPED_UNICODE | JSON_UNESCAPED_SLASHES | JSON_HEX_TAG | JSON_HEX_AMP) . '</script>';
if ($rota !== '') { $h[] = '<base href="/">'; $h[] = '<script>location.replace("/#/' . $rota . '");</script>'; }
if ($cont) $h[] = '<script>window.GEO_CONTENT=' . json_encode($cont, JSON_UNESCAPED_UNICODE | JSON_UNESCAPED_SLASHES | JSON_HEX_TAG | JSON_HEX_AMP | JSON_HEX_APOS) . ';</script>';

/* título, descrição e idioma no lugar dos antigos */
$html = preg_replace('#<title>.*?</title>#is', '<title>' . e($titulo) . '</title>', $html, 1);
$descTag = $desc !== '' ? '<meta name="description" content="' . e($desc) . '">' : '';
$html = preg_match('#<meta\s+name="description"[^>]*>#i', $html) ? preg_replace('#<meta\s+name="description"[^>]*>#i', $descTag, $html, 1) : str_replace('</title>', '</title>' . $descTag, $html);
$html = preg_replace('#<html lang="[^"]*"#i', '<html lang="' . e($lang) . '"', $html, 1);

/* texto para quem não roda script (buscadores, leitores de tela) */
$sr = '<div class="sr-seo"><h1>' . e($titulo) . '</h1>' . ($desc !== '' ? '<p>' . e($desc) . '</p>' : '');
$cs = $cont['compromissos'] ?? [];
if ($cs) {
  ksort($cs, SORT_NUMERIC); $sr .= '<ul>';
  foreach ($cs as $n => $c) { if (empty($c['name'])) continue;
    $sr .= '<li><h2><a href="/compromissos/' . e(slugc($c['name'])) . '">' . e($c['name']) . '</a></h2>' . (!empty($c['why']) ? '<p>' . e($c['why']) . '</p>' : '') . (!empty($c['status']) ? '<p>' . e($c['status']) . (!empty($c['ver']) ? ' · ' . e($c['ver']) : '') . '</p>' : '');
    foreach (['resp', 'now', 'next'] as $k) if (!empty($c[$k])) $sr .= '<p>' . e(limpo($c[$k])) . '</p>';
    if (!empty($c['tl'])) { $sr .= '<ul>'; foreach ($c['tl'] as $t) if (!empty($t['t'])) $sr .= '<li>' . e(limpo($t['t'])) . '</li>'; $sr .= '</ul>'; }
    $sr .= '</li>'; }
  $sr .= '</ul>';
}
$sr .= '</div><noscript><p style="position:fixed;top:90px;left:20px;right:20px;z-index:9">Este site usa JavaScript para exibir o relógio dos doze compromissos.</p></noscript>';

$v = max(@filemtime($dir . '/assets/geo.css'), @filemtime($dir . '/assets/geo.js'), @filemtime($dir . '/assets/merge.js'));
$html = str_replace(['assets/geo.css"', 'assets/geo.js"', 'assets/merge.js"'], ['assets/geo.css?v=' . $v . '"', 'assets/geo.js?v=' . $v . '"', 'assets/merge.js?v=' . $v . '"'], $html);
$html = str_replace(['<!--GEO_HEAD-->', '<!--GEO_BODY-->'], [implode("\n", $h), $sr], $html);

$etag = '"' . md5($html) . '"';
header('Content-Type: text/html; charset=utf-8');
header('Cache-Control: public, max-age=60, must-revalidate');
header('ETag: ' . $etag);
if (stripos($robots, 'noindex') !== false) header('X-Robots-Tag: ' . $robots);
if (($_SERVER['HTTP_IF_NONE_MATCH'] ?? '') === $etag) { http_response_code(304); exit; }
echo $html;
