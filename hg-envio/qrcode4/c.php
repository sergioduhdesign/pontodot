<?php
// qrcode4.fun — redirecionador do QR dinâmico.  https://qrcode4.fun/c/<código>  ->  destino atual.
// Caminho quente: responde o redirecionamento primeiro e só depois registra a leitura.
// Se o banco cair, usa a última rota válida guardada em disco (o QR impresso nunca para por isso).
// Nada aqui depende da HostGator: na AWS é o mesmo arquivo, com a pasta sd-private ao lado.
$cfg = __DIR__ . '/../sd-private/sd-config.php';
if (is_file($cfg)) require_once $cfg;

$s = (string)($_GET['s'] ?? '');
if (!preg_match('/^[A-Za-z0-9]{4,12}$/', $s)) qr_pagina(404, 'Código não encontrado', 'Confira se o QR foi lido inteiro e tente de novo.');

$dir = sys_get_temp_dir() . '/qr4';
if (!is_dir($dir)) @mkdir($dir, 0700, true);
$cache = $dir . '/' . $s . '.json';
$rota = null; $fresca = false;
$raw = @file_get_contents($cache);
if ($raw) { $rota = json_decode($raw, true); $fresca = is_array($rota) && (time() - (int)($rota['t'] ?? 0)) < 30; }

if (!$fresca && defined('SD_SUPABASE_URL') && defined('SD_SECRET_KEY')) {
    $ch = curl_init(SD_SUPABASE_URL . '/rest/v1/qr_codigos?slug=eq.' . rawurlencode($s) . '&select=id,destino,status&limit=1');
    curl_setopt_array($ch, [CURLOPT_RETURNTRANSFER => true, CURLOPT_TIMEOUT => 4, CURLOPT_CONNECTTIMEOUT => 2,
        CURLOPT_HTTPHEADER => ['apikey: ' . SD_SECRET_KEY, 'Authorization: Bearer ' . SD_SECRET_KEY]]);
    $body = curl_exec($ch); $code = (int)curl_getinfo($ch, CURLINFO_HTTP_CODE); curl_close($ch);
    if ($code === 200) {
        $j = json_decode((string)$body, true);
        if (is_array($j) && isset($j[0]['id'])) {
            $rota = ['t' => time(), 'id' => $j[0]['id'], 'destino' => (string)$j[0]['destino'], 'status' => (string)$j[0]['status']];
            @file_put_contents($cache, json_encode($rota), LOCK_EX);
        } elseif (is_array($j)) {
            @unlink($cache); $rota = null;
        }
    }
    // erro do banco: fica com a rota guardada (mesmo velha)
}

if (!$rota || empty($rota['id'])) qr_pagina(404, 'Código não encontrado', 'Este QR não existe ou foi digitado errado.');
if ($rota['status'] === 'bloqueado') qr_pagina(410, 'Link bloqueado', 'Este QR foi desativado por segurança.');
if ($rota['status'] !== 'ativo') qr_pagina(200, 'Este QR está em pausa', 'O responsável pela peça foi avisado. Tente de novo mais tarde.');
$dest = (string)$rota['destino'];
if (!preg_match('~^https?://~i', $dest)) qr_pagina(404, 'Código não encontrado', 'Este QR está sem destino.');

header('Cache-Control: no-store, max-age=0');
header('Referrer-Policy: no-referrer');
header('X-Robots-Tag: noindex');
header('Location: ' . $dest, true, 302);
echo '';
if (function_exists('fastcgi_finish_request')) fastcgi_finish_request();
elseif (function_exists('litespeed_finish_request')) litespeed_finish_request();
else { @ob_end_flush(); @flush(); }

// ---- leitura (depois da resposta) -------------------------------------------------
$ua = (string)($_SERVER['HTTP_USER_AGENT'] ?? '');
if ($ua === '' || preg_match('/bot|crawl|spider|slurp|preview|facebookexternalhit|whatsapp|telegram|slack|discord|skype|linkedin|embedly|curl|wget|python|headless|monitor|uptime/i', $ua)) exit;
if (($_SERVER['REQUEST_METHOD'] ?? 'GET') === 'HEAD') exit;
$so = preg_match('/iphone|ipad|ipod/i', $ua) ? 'ios' : (preg_match('/android/i', $ua) ? 'android' : (preg_match('/windows/i', $ua) ? 'windows' : (preg_match('/mac os/i', $ua) ? 'mac' : (preg_match('/linux|cros/i', $ua) ? 'linux' : 'outro'))));
$ap = preg_match('/ipad|tablet/i', $ua) || ($so === 'android' && !preg_match('/mobile/i', $ua)) ? 'tablet' : (preg_match('/mobi|iphone|ipod|android/i', $ua) ? 'celular' : 'computador');
$ip = (string)($_SERVER['REMOTE_ADDR'] ?? '');
$vis = substr(hash('sha256', $ip . '|' . $ua . '|' . gmdate('Y-m-d') . '|' . (defined('SD_SECRET_KEY') ? substr(SD_SECRET_KEY, -12) : 'qr4')), 0, 20);
if (defined('SD_SUPABASE_URL') && defined('SD_SECRET_KEY')) {
    $ch = curl_init(SD_SUPABASE_URL . '/rest/v1/rpc/qr_registrar_leitura');
    curl_setopt_array($ch, [CURLOPT_RETURNTRANSFER => true, CURLOPT_TIMEOUT => 6, CURLOPT_POST => true,
        CURLOPT_HTTPHEADER => ['apikey: ' . SD_SECRET_KEY, 'Authorization: Bearer ' . SD_SECRET_KEY, 'Content-Type: application/json'],
        CURLOPT_POSTFIELDS => json_encode(['p_id' => $rota['id'], 'p_aparelho' => $ap, 'p_so' => $so, 'p_visitante' => $vis])]);
    curl_exec($ch); curl_close($ch);
}
exit;

function qr_pagina($code, $tit, $txt) {
    http_response_code($code);
    header('Content-Type: text/html; charset=utf-8'); header('Cache-Control: no-store'); header('X-Robots-Tag: noindex');
    $e = function ($x) { return htmlspecialchars($x, ENT_QUOTES, 'UTF-8'); };
    echo '<!doctype html><html lang="pt-BR"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>' . $e($tit) . ' · qrcode4.fun</title>'
       . '<style>html,body{margin:0;height:100%;background:#0B0C0B;color:#fff;font:16px/1.5 -apple-system,BlinkMacSystemFont,"Segoe UI",Roboto,sans-serif}main{min-height:100%;display:flex;flex-direction:column;align-items:center;justify-content:center;padding:32px 22px;text-align:center}h1{font-size:26px;font-weight:600;margin:0 0 8px;letter-spacing:-.01em;text-wrap:balance}p{margin:0;color:rgba(255,255,255,.6);max-width:30ch;text-wrap:pretty}a{color:#fff;margin-top:28px;font-size:13px;opacity:.55;text-decoration:none}</style></head>'
       . '<body><main><h1>' . $e($tit) . '</h1><p>' . $e($txt) . '</p><a href="https://qrcode4.fun/">qrcode4.fun</a></main></body></html>';
    exit;
}
