<?php
// qrcode4.fun — aviso do Stripe (webhook). Confere a assinatura do aviso e liga/desliga o plano da conta.
// Cada evento é gravado em qr4_pagamentos: o mesmo evento nunca muda o plano duas vezes.
$cfg = __DIR__ . '/../sd-private/sd-config.php';
if (is_file($cfg)) require_once $cfg;
// A chave do Stripe pode vir do sd-config ou, sem mexer em código, de sd-private/qr4-stripe.txt (só a chave colada).
$chaveArq = __DIR__ . '/../sd-private/qr4-stripe.txt';
if (!defined('QR4_STRIPE_SECRET') && is_file($chaveArq) && preg_match('/\b((?:sk|rk)_(?:live|test)_[A-Za-z0-9]+)/', (string)file_get_contents($chaveArq), $mc)) define('QR4_STRIPE_SECRET', $mc[1]);
header('Content-Type: application/json; charset=utf-8'); header('X-Robots-Tag: noindex');
function fim($c, $m = '') { http_response_code($c); echo json_encode(['ok' => $c < 300, 'm' => $m]); exit; }
if (($_SERVER['REQUEST_METHOD'] ?? '') !== 'POST') fim(405);
if (!defined('SD_SUPABASE_URL') || !defined('SD_SECRET_KEY') || !defined('QR4_STRIPE_SECRET') || !QR4_STRIPE_SECRET) fim(503, 'config');
function db($path, $m = 'GET', $body = null, $prefer = null) {
    $ch = curl_init(SD_SUPABASE_URL . $path);
    $h = ['apikey: ' . SD_SECRET_KEY, 'Authorization: Bearer ' . SD_SECRET_KEY, 'Content-Type: application/json']; if ($prefer) $h[] = 'Prefer: ' . $prefer;
    curl_setopt_array($ch, [CURLOPT_RETURNTRANSFER => true, CURLOPT_CUSTOMREQUEST => $m, CURLOPT_HTTPHEADER => $h, CURLOPT_TIMEOUT => 15]);
    if ($body !== null) curl_setopt($ch, CURLOPT_POSTFIELDS, json_encode($body));
    $raw = curl_exec($ch); $code = (int)curl_getinfo($ch, CURLINFO_HTTP_CODE); curl_close($ch);
    return ['code' => $code, 'body' => json_decode((string)$raw, true)];
}
function stripe($path) {
    $ch = curl_init('https://api.stripe.com/v1/' . $path);
    curl_setopt_array($ch, [CURLOPT_RETURNTRANSFER => true, CURLOPT_TIMEOUT => 20, CURLOPT_HTTPHEADER => ['Authorization: Bearer ' . QR4_STRIPE_SECRET, 'Stripe-Version: 2024-06-20']]);
    $raw = curl_exec($ch); curl_close($ch); return json_decode((string)$raw, true) ?: [];
}
$ids = db('/rest/v1/qr4_config?chave=eq.stripe&select=valor&limit=1')['body'][0]['valor'] ?? [];
$seg = $ids['webhook_segredo'] ?? ''; if (!$seg) fim(503, 'sem segredo');
$payload = (string)file_get_contents('php://input');
// confere a assinatura: t=...,v1=...  (HMAC-SHA256 de "t.payload"), tolerância de 5 minutos
$sig = $_SERVER['HTTP_STRIPE_SIGNATURE'] ?? ''; $t = 0; $v1 = [];
foreach (explode(',', $sig) as $par) { [$k, $v] = array_pad(explode('=', $par, 2), 2, ''); if ($k === 't') $t = (int)$v; if ($k === 'v1') $v1[] = $v; }
$calc = hash_hmac('sha256', $t . '.' . $payload, $seg); $ok = false; foreach ($v1 as $v) if (hash_equals($calc, $v)) $ok = true;
if (!$ok || abs(time() - $t) > 300) fim(400, 'assinatura');
$ev = json_decode($payload, true); if (!$ev || empty($ev['id'])) fim(400, 'evento');
$PLANO_DO_PRECO = array_flip($ids['precos'] ?? []);   // price_id -> pro|agencia
$ja = db('/rest/v1/qr4_pagamentos', 'POST', ['id' => $ev['id'], 'tipo' => $ev['type'] ?? '', 'dados' => ['obj' => $ev['data']['object']['id'] ?? null]], 'return=minimal');
if ($ja['code'] === 409) fim(200, 'repetido');
$o = $ev['data']['object'] ?? [];
// acha a conta: pelo id que mandamos (client_reference_id / metadata) ou pelo cliente do Stripe
function contaDe($o) {
    $id = $o['client_reference_id'] ?? ($o['metadata']['conta'] ?? ($o['subscription_details']['metadata']['conta'] ?? null));
    if ($id) return $id;
    $cli = $o['customer'] ?? ''; if (!$cli) return null;
    $r = db('/rest/v1/qr4_contas?stripe_cliente=eq.' . rawurlencode($cli) . '&select=id&limit=1'); return $r['body'][0]['id'] ?? null;
}
function aplica($conta, $sub, $PLANO_DO_PRECO) {
    if (!$conta || !$sub) return;
    $preco = $sub['items']['data'][0]['price']['id'] ?? ''; $st = $sub['status'] ?? '';
    $plano = in_array($st, ['active', 'trialing', 'past_due'], true) ? ($PLANO_DO_PRECO[$preco] ?? ($sub['metadata']['plano'] ?? 'pro')) : 'gratis';
    $ate = !empty($sub['current_period_end']) ? gmdate('c', (int)$sub['current_period_end']) : null;
    db('/rest/v1/qr4_contas?id=eq.' . rawurlencode($conta), 'PATCH', ['plano' => $plano, 'stripe_cliente' => $sub['customer'] ?? null, 'stripe_assinatura' => $sub['id'] ?? null, 'assinatura_status' => $st, 'plano_ate' => $ate]);
    db('/rest/v1/qr4_pagamentos?id=eq.' . rawurlencode($GLOBALS['ev']['id']), 'PATCH', ['conta_id' => $conta, 'dados' => ['plano' => $plano, 'status' => $st, 'ate' => $ate]]);
}
$tipo = $ev['type'] ?? '';
if ($tipo === 'checkout.session.completed' && ($o['mode'] ?? '') === 'subscription' && !empty($o['subscription'])) aplica(contaDe($o), stripe('subscriptions/' . $o['subscription']), $PLANO_DO_PRECO);
elseif (in_array($tipo, ['customer.subscription.created', 'customer.subscription.updated', 'customer.subscription.deleted'], true)) aplica(contaDe($o), $o, $PLANO_DO_PRECO);
elseif (in_array($tipo, ['invoice.paid', 'invoice.payment_failed'], true) && !empty($o['subscription'])) aplica(contaDe($o), stripe('subscriptions/' . $o['subscription']), $PLANO_DO_PRECO);
fim(200, $tipo);
