<?php
// Pontodot Beta — imagem de compartilhamento (og:image) da página /invite.
// Sorteia uma das cenas da pasta das capas (as IAs com Dot e Muse), sempre diferente da capa do dia,
// enquadra em 1200×630 e aplica o logo da Pontodot. Cada cena montada fica guardada; sem Drive, usa uma cena local.
$dir = __DIR__ . '/../.cache-capas'; if (!is_dir($dir)) @mkdir($dir, 0755, true);
$h = strtolower((string)($_SERVER['HTTP_HOST'] ?? '')); $base = 'https://' . (in_array($h, ['pontodot.ai', 'www.pontodot.ai', 'sd.sergioduh.com'], true) ? $h : 'pontodot.ai');   // só os endereços da casa: o cabeçalho Host não escolhe de onde a imagem vem
$manda = function ($arq) { header('Content-Type: image/jpeg'); header('Cache-Control: public, max-age=1800'); header('Content-Length: ' . filesize($arq)); readfile($arq); exit; };
$ctx = stream_context_create(['http' => ['timeout' => 25], 'ssl' => ['verify_peer' => true]]);
$total = 0; $hoje = 0;
$info = json_decode((string)@file_get_contents($base . '/pd-capa.php?info=1', false, $ctx), true);
if (is_array($info)) { $total = (int)($info['total'] ?? 0); $hoje = (int)($info['hoje']['n'] ?? 0); }
$n = 0; if ($total > 0) { $n = mt_rand(1, $total); if ($total > 1 && $n === $hoje) $n = $n % $total + 1; }
$pronta = $dir . '/og-beta-' . $n . '.jpg';
if (is_file($pronta) && filesize($pronta) > 0 && time() - filemtime($pronta) < 30 * 86400) $manda($pronta);
$bytes = $n ? @file_get_contents($base . '/pd-capa.php?w=1200&n=' . $n, false, $ctx) : false;
if (!$bytes) $bytes = @file_get_contents(__DIR__ . '/../pd/escola/capa-2-jardim-1800.jpg');
$im = $bytes ? @imagecreatefromstring($bytes) : null; if (!$im) { http_response_code(404); exit; }
$W = 1200; $H = 630; $ow = imagesx($im); $oh = imagesy($im);
$esc = max($W / $ow, $H / $oh); $cw = (int)round($W / $esc); $chh = (int)round($H / $esc);   // enquadra sem esticar, corte mínimo e centrado
$d = imagecreatetruecolor($W, $H); imagecopyresampled($d, $im, 0, 0, (int)(($ow - $cw) / 2), (int)(($oh - $chh) / 2), $W, $H, $cw, $chh); imagedestroy($im);
imagealphablending($d, true);
for ($y = 0; $y < 230; $y++) { $a = (int)round(127 - 78 * pow($y / 229, 1.6)); imagefilledrectangle($d, 0, $H - 230 + $y, $W, $H - 230 + $y, imagecolorallocatealpha($d, 0, 0, 0, $a)); }   // sombra suave na base, para o logo ler
$lg = @imagecreatefrompng(__DIR__ . '/img/logo-branco.png');
if ($lg) { $lw = 300; $lh = (int)round(imagesy($lg) * $lw / imagesx($lg)); imagecopyresampled($d, $lg, 56, $H - $lh - 46, 0, 0, $lw, $lh, imagesx($lg), imagesy($lg)); imagedestroy($lg); }
if ($n > 0) @imagejpeg($d, $pronta, 86);   // a cena local de reserva não fica guardada
if ($n > 0 && is_file($pronta) && filesize($pronta) > 0) { imagedestroy($d); $manda($pronta); }
header('Content-Type: image/jpeg'); header('Cache-Control: public, max-age=600'); imagejpeg($d, null, 86);
