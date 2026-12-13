<?php
// API de Conversões da Meta para o site da Pontodot (pixel 1623018029577518).
// Recebe do navegador { event_name, event_id, url, fbp, fbc, test_code? } e reenvia do servidor,
// com o mesmo event_id do pixel (a Meta desduplica). O token NÃO fica no código:
// define('PD_META_CAPI_TOKEN', '...') em sd-private/sd-config.php (fora do site).
require_once __DIR__ . '/../sd-private/sd-config.php';
header('Content-Type: application/json; charset=utf-8');
header('X-Content-Type-Options: nosniff');
header('Cache-Control: no-store');
function out($a, $c = 200) { http_response_code($c); echo json_encode($a, JSON_UNESCAPED_UNICODE); exit; }
const PIXEL = '1623018029577518';
const HOSTS = ['pontodot.dev', 'pontodot.com.br'];
if (($_SERVER['REQUEST_METHOD'] ?? '') !== 'POST') out(['erro' => 'metodo'], 405);
if (!(defined('PD_META_CAPI_TOKEN') && PD_META_CAPI_TOKEN)) out(['erro' => 'sem token'], 503);
// só aceita chamadas vindas do próprio site
$o = (string)parse_url((string)($_SERVER['HTTP_ORIGIN'] ?? $_SERVER['HTTP_REFERER'] ?? ''), PHP_URL_HOST);
if (!in_array($o, HOSTS, true)) out(['erro' => 'origem'], 403);
// freio por IP: 60 eventos a cada 10 min
$ip = $_SERVER['REMOTE_ADDR'] ?? '0'; $f = sys_get_temp_dir() . '/capi-pd-' . md5($ip) . '.json'; $now = time(); $d = ['t' => $now, 'n' => 0];
$raw = @file_get_contents($f); if ($raw) { $j = json_decode($raw, true); if (is_array($j) && ($now - (int)$j['t']) < 600) $d = $j; }
$d['n']++; @file_put_contents($f, json_encode($d), LOCK_EX);
if ($d['n'] > 60) out(['erro' => 'limite'], 429);
$b = json_decode((string)file_get_contents('php://input'), true) ?: [];
$nome = (string)($b['event_name'] ?? '');
if (!in_array($nome, ['ViewContent', 'Lead', 'Contact'], true)) out(['erro' => 'evento'], 422);
$id = substr(preg_replace('/[^A-Za-z0-9._-]/', '', (string)($b['event_id'] ?? '')), 0, 64);
$url = (string)($b['url'] ?? ''); if (!in_array((string)parse_url($url, PHP_URL_HOST), HOSTS, true)) $url = 'https://' . $o . '/';
$ud = ['client_ip_address' => $ip, 'client_user_agent' => substr((string)($_SERVER['HTTP_USER_AGENT'] ?? ''), 0, 400)];
foreach (['fbp', 'fbc'] as $k) { $v = substr(trim((string)($b[$k] ?? '')), 0, 200); if ($v !== '' && preg_match('/^fb\.\d\.\d+\.[A-Za-z0-9_.-]+$/', $v)) $ud[$k] = $v; }
$ev = ['event_name' => $nome, 'event_time' => $now, 'action_source' => 'website', 'event_source_url' => $url, 'user_data' => $ud];
if ($id !== '') $ev['event_id'] = $id;
$corpo = ['data' => json_encode([$ev]), 'access_token' => PD_META_CAPI_TOKEN];
$tc = preg_replace('/[^A-Za-z0-9]/', '', (string)($b['test_code'] ?? '')); if ($tc !== '') $corpo['test_event_code'] = substr($tc, 0, 40);
$ch = curl_init('https://graph.facebook.com/v21.0/' . PIXEL . '/events');
curl_setopt_array($ch, [CURLOPT_POST => true, CURLOPT_POSTFIELDS => http_build_query($corpo), CURLOPT_RETURNTRANSFER => true, CURLOPT_TIMEOUT => 8]);
$r = curl_exec($ch); $http = (int)curl_getinfo($ch, CURLINFO_HTTP_CODE); curl_close($ch);
if ($http !== 200) out(['erro' => 'meta', 'http' => $http], 502);
out(['ok' => true]);
