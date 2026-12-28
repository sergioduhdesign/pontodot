<?php
// =====================================================================
// Pontodot: a MINIATURA das imagens. Foto de perfil e logo de 700 KB para aparecer com 32 px,
// ou a peça inteira de 1,2 MB na grade, pesavam a tela. Aqui sai do tamanho certo, em WebP, com cópia em disco.
//   /mini.php?w=96|192|480&u=<endereço público do nosso armazenamento, ou caminho local de avatar>
// Só reduz imagem que já é pública. Qualquer falha devolve a original.
// =====================================================================
const MINI_NOSSO = 'https://ibkflplbraltewsjjsqm.supabase.co/storage/v1/object/public/';
const MINI_PASTAS = ['avatares', 'avatars', 'assets', 'uploads'];
const MINI_CACHE = __DIR__ . '/.cache-capas';
const MINI_TETO = 15728640;

$u = (string)($_GET['u'] ?? '');
$w = (int)($_GET['w'] ?? 96);
if (!in_array($w, [96, 192, 480], true)) $w = 96;

$nosso = strncmp($u, MINI_NOSSO, strlen(MINI_NOSSO)) === 0 && strpos($u, '..') === false;
$local = false;
if (!$nosso) {
    $p = parse_url($u);
    $cam = isset($p['scheme']) || isset($p['host']) ? '' : ltrim((string)($p['path'] ?? ''), '/');
    $raiz = strtok($cam, '/');
    if ($cam !== '' && strpos($cam, '..') === false && in_array($raiz, MINI_PASTAS, true) && preg_match('/\.(png|jpe?g|webp|gif)$/i', $cam)) $local = $cam;
    else { http_response_code(400); exit('endereço não aceito'); }
}
$original = $nosso ? $u : '/' . $local;
$volta = function () use ($original) { header('Cache-Control: public, max-age=300'); header('Location: ' . $original, true, 302); exit; };

$webp = function_exists('imagewebp');
$ext = $webp ? 'webp' : 'png';
if (!is_dir(MINI_CACHE)) { @mkdir(MINI_CACHE, 0755, true); @file_put_contents(MINI_CACHE . '/.htaccess', "Deny from all\n"); }
$arq = MINI_CACHE . '/mini-' . sha1($u) . '-' . $w . '.' . $ext;

if (!is_file($arq) || !filesize($arq)) {
    if (!function_exists('imagecreatefromstring')) $volta();
    $bytes = false;
    if ($local && is_file(__DIR__ . '/' . $local)) $bytes = filesize(__DIR__ . '/' . $local) <= MINI_TETO ? file_get_contents(__DIR__ . '/' . $local) : false;
    elseif (function_exists('curl_init')) {
        $ch = curl_init($nosso ? $u : 'https://pontodot.ai/' . $local);
        curl_setopt_array($ch, [CURLOPT_RETURNTRANSFER => true, CURLOPT_TIMEOUT => 12, CURLOPT_FOLLOWLOCATION => false,
            CURLOPT_NOPROGRESS => false, CURLOPT_PROGRESSFUNCTION => function ($c, $total, $baixado) { return $baixado > MINI_TETO ? 1 : 0; }]);
        $r = curl_exec($ch); if (curl_getinfo($ch, CURLINFO_HTTP_CODE) === 200) $bytes = $r; curl_close($ch);
    }
    if (!$bytes) $volta();
    $info = @getimagesizefromstring($bytes);
    if (!$info || $info[0] * $info[1] > 40000000) $volta();
    @ini_set('memory_limit', '256M');
    $im = @imagecreatefromstring($bytes);
    if (!$im) $volta();
    // foto de celular vem deitada com a orientação anotada: respeita
    if (function_exists('exif_read_data') && $info[2] === IMAGETYPE_JPEG) {
        $x = @exif_read_data('data://image/jpeg;base64,' . base64_encode($bytes));
        $gira = [3 => 180, 6 => -90, 8 => 90][(int)($x['Orientation'] ?? 0)] ?? 0;
        if ($gira) $im = imagerotate($im, $gira, 0);
    }
    $ow = imagesx($im); $oh = imagesy($im); $nw = min($w, $ow); $nh = max(1, (int)round($oh * $nw / $ow));
    $d = imagecreatetruecolor($nw, $nh);
    imagealphablending($d, false); imagesavealpha($d, true);
    imagefill($d, 0, 0, imagecolorallocatealpha($d, 255, 255, 255, 127));
    imagecopyresampled($d, $im, 0, 0, 0, 0, $nw, $nh, $ow, $oh);
    $tmp = $arq . '.' . getmypid();
    $ok = $webp ? @imagewebp($d, $tmp, 78) : @imagepng($d, $tmp, 8);
    imagedestroy($d); imagedestroy($im);
    if (!$ok || !filesize($tmp)) { @unlink($tmp); $volta(); }
    @rename($tmp, $arq);
}
header('Content-Type: image/' . $ext);
header('Cache-Control: public, max-age=2592000');
header('Content-Length: ' . filesize($arq));
readfile($arq);
