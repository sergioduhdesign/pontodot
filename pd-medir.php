<?php
// =====================================================================
// Pontodot — CONTADOR DE VISITAS dos sites próprios (público, só grava).
// Recebe de medir/pd-medir.js. Sem cookie; o IP nunca é guardado: vira um código que muda todo dia.
// =====================================================================
require_once __DIR__ . '/sd-base.php';
require_once __DIR__ . '/sd-auth.php';

const PD_MEDIR_SITES = ['sergioduh.com', 'pontodot.com.br', 'pontodot.dev', 'pontodot.app', 'pontodot.ai',
    'catum.world', 'catum.store', 'catum.work', 'qrcode4.fun', 'stratesign.com.br'];

function pdMedirFim($cod = 204) { http_response_code($cod); exit; }

if (($_SERVER['REQUEST_METHOD'] ?? '') !== 'POST') pdMedirFim(405);
$origem = preg_replace('/^www\./', '', (string)parse_url((string)($_SERVER['HTTP_ORIGIN'] ?? ''), PHP_URL_HOST));
if (!in_array($origem, PD_MEDIR_SITES, true)) pdMedirFim(403);

$ua = substr((string)($_SERVER['HTTP_USER_AGENT'] ?? ''), 0, 300);
if ($ua === '' || preg_match('/bot|crawl|spider|slurp|headless|lighthouse|preview|monitor|curl|wget|python|facebookexternalhit/i', $ua)) pdMedirFim();

$d = json_decode((string)file_get_contents('php://input', false, null, 0, 2000), true);
$id = is_array($d) ? (string)($d['i'] ?? '') : '';
if (!preg_match('/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i', $id)) pdMedirFim(400);

$dia = (new DateTime('now', new DateTimeZone('America/Sao_Paulo')))->format('Y-m-d');
$quem = substr(hash_hmac('sha256', $dia . '|' . ($_SERVER['REMOTE_ADDR'] ?? '') . '|' . $ua, SD_SECRET_KEY), 0, 24);
$txt = function ($v, $n) { $v = is_string($v) ? trim(preg_replace('/[\x00-\x1f]+/', ' ', $v)) : ''; return $v === '' ? null : mb_substr($v, 0, $n); };

if (!empty($d['u'])) {   // atualização: tempo na tela, interação e contato (só da própria visita)
    $m = ['segundos' => max(0, min(3600, (int)($d['t'] ?? 0))), 'interagiu' => !empty($d['x'])];
    if (in_array($d['a'] ?? '', ['whatsapp', 'formulario'], true)) $m['acao'] = $d['a'];
    sd_supabase('/rest/v1/pd_visitas?id=eq.' . $id . '&visitante=eq.' . $quem, 'PATCH', $m, ['Prefer: return=minimal']);
    pdMedirFim();
}

// freio: uma mesma pessoa não grava mais de 200 páginas no dia
$r = sd_supabase('/rest/v1/pd_visitas?visitante=eq.' . $quem . '&dia=eq.' . $dia . '&select=id&limit=200');
if (($r['code'] ?? 500) >= 300 || count((array)$r['body']) >= 200) pdMedirFim();

sd_supabase('/rest/v1/pd_visitas?on_conflict=id', 'POST', [
    'id' => $id, 'dia' => $dia, 'site' => $origem, 'visitante' => $quem,
    'pagina' => $txt($d['p'] ?? '', 200) ?: '/', 'origem' => $txt($d['r'] ?? '', 80), 'campanha' => $txt($d['c'] ?? '', 160),
    'aparelho' => preg_match('/Mobi|Android|iPhone|iPad/i', $ua) ? 'celular' : 'computador',
], ['Prefer: resolution=ignore-duplicates,return=minimal']);
pdMedirFim();
