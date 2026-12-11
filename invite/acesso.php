<?php
// Pontodot — cadastro de ACESSO ANTECIPADO (página /invite). Nome + WhatsApp + CPF, confirmado pelo WhatsApp da casa.
//   POST { acao:"iniciar", nome, whatsapp, cpf, aceite:true, lang, site:"" } -> { ok, id, codigo, link } | { ok, ja, link }
//   GET  ?acao=status&id=<uuid>                                               -> { status:"pendente"|"confirmado"|"expirado" }
// A pessoa manda o código à Gigi (número oficial da Pontodot); o webhook (wa-webhook.php) confirma (pdAcessoConfirmar).
require_once __DIR__ . '/../sd-auth.php';
require_once __DIR__ . '/../pd-lib.php';
require_once __DIR__ . '/../pd-beta-lib.php';
header('Content-Type: application/json; charset=utf-8'); header('X-Content-Type-Options: nosniff'); header('Cache-Control: no-store');
$sai = function ($a, $c = 200) { http_response_code($c); echo json_encode($a, JSON_UNESCAPED_UNICODE); exit; };
const PD_ACESSO_ZAP = '5511976163494';   // zap da casa (Pontodot). Nunca o pessoal.
$link = function ($cod, $lg) { return 'https://wa.me/' . PD_ACESSO_ZAP . '?text=' . rawurlencode(pdAcessoTextoZap($cod, $lg)); };
$metodo = $_SERVER['REQUEST_METHOD'] ?? '';

if ($metodo === 'GET') {
    $id = (string)($_GET['id'] ?? ''); if (!preg_match('/^[0-9a-f-]{36}$/i', $id)) $sai(['erro' => 'id'], 422);
    $r = sd_supabase('/rest/v1/pd_acesso_antecipado?id=eq.' . $id . '&select=status,expira_em&limit=1');
    $x = $r['body'][0] ?? null; if (!$x) $sai(['status' => 'expirado']);
    if ($x['status'] === 'confirmado') $sai(['status' => 'confirmado']);
    $sai(['status' => strtotime((string)$x['expira_em']) < time() ? 'expirado' : 'pendente']);
}
if ($metodo !== 'POST') $sai(['erro' => 'metodo'], 405);
$b = json_decode((string)file_get_contents('php://input'), true) ?: [];
if (trim((string)($b['site'] ?? '')) !== '') $sai(['ok' => true]);   // armadilha de robô
$ip = $_SERVER['REMOTE_ADDR'] ?? '0'; $f = sys_get_temp_dir() . '/pd-acesso-' . md5($ip) . '.json'; $now = time(); $d = ['t' => $now, 'n' => 0];
$raw = @file_get_contents($f); if ($raw) { $j = json_decode($raw, true); if (is_array($j) && ($now - (int)$j['t']) < 3600) $d = $j; }
$d['n']++; @file_put_contents($f, json_encode($d), LOCK_EX);
if ($d['n'] > 8) $sai(['erro' => 'Muitas tentativas. Tente de novo mais tarde.'], 429);
$lg = (string)($b['lang'] ?? 'pt'); if (!in_array($lg, ['pt', 'en', 'es', 'fr', 'ar'], true)) $lg = 'pt';
$nome = trim(preg_replace('/\s+/u', ' ', mb_substr((string)($b['nome'] ?? ''), 0, 120)));
$zap = pdZapNormaliza(preg_replace('/\D/', '', mb_substr((string)($b['whatsapp'] ?? ''), 0, 30)));
$cpf = preg_replace('/\D/', '', mb_substr((string)($b['cpf'] ?? ''), 0, 20));
if (mb_strlen($nome) < 3 || strpos($nome, ' ') === false) $sai(['erro' => 'Escreva seu nome completo.'], 422);
if (strlen($zap) < 12 || strlen($zap) > 13 || strpos($zap, '55') !== 0) $sai(['erro' => 'Informe seu WhatsApp com DDD.'], 422);
if (!pdCpfValido($cpf)) $sai(['erro' => 'Confira o CPF.'], 422);
if (empty($b['aceite'])) $sai(['erro' => 'Marque a caixa de consentimento para continuar.'], 422);
// já confirmado (mesmo CPF ou mesmo WhatsApp): não cria de novo, leva à Gigi
$ja = sd_supabase('/rest/v1/pd_acesso_antecipado?status=eq.confirmado&or=(cpf.eq.' . $cpf . ',whatsapp.eq.' . $zap . ')&select=id&limit=1');
if (($ja['code'] ?? 500) === 404 || ($ja['code'] ?? 0) === 400) $sai(['erro' => 'Cadastro em preparação. Volte em alguns minutos.'], 503);
if (($ja['code'] ?? 500) >= 300) $sai(['erro' => 'Não deu para registrar agora. Tente de novo em instantes.'], 502);
if (!empty($ja['body'])) $sai(['ok' => true, 'ja' => true, 'link' => 'https://wa.me/' . PD_ACESSO_ZAP]);
// o mesmo WhatsApp não gera mais de 4 códigos por hora
$rec = sd_supabase('/rest/v1/pd_acesso_antecipado?whatsapp=eq.' . $zap . '&criado_em=gte.' . rawurlencode(gmdate('c', time() - 3600)) . '&select=id&limit=5');
if (count((array)($rec['body'] ?? [])) >= 4) $sai(['erro' => 'Muitas tentativas para este número. Tente de novo mais tarde.'], 429);
$al = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789'; $cod = ''; for ($i = 0; $i < 6; $i++) $cod .= $al[random_int(0, strlen($al) - 1)];
$lin = ['nome' => $nome, 'whatsapp' => $zap, 'cpf' => $cpf, 'codigo' => $cod, 'status' => 'pendente', 'lang' => $lg,
    'consentimento_texto' => 'Concordou em informar nome, WhatsApp e CPF para o acesso antecipado à Pontodot e em ser contatado pela Gigi no WhatsApp, conforme a Política de Privacidade e os Termos.',
    'expira_em' => gmdate('c', time() + 1800)];
$r = sd_supabase('/rest/v1/pd_acesso_antecipado', 'POST', $lin);
$code = (int)($r['code'] ?? 500);
if ($code >= 300) $sai(['erro' => 'Não deu para registrar agora. Tente de novo em instantes.'], $code === 404 ? 503 : 502);
$id = (string)($r['body'][0]['id'] ?? '');
if ($id === '') { $g = sd_supabase('/rest/v1/pd_acesso_antecipado?whatsapp=eq.' . $zap . '&codigo=eq.' . $cod . '&select=id&limit=1'); $id = (string)($g['body'][0]['id'] ?? ''); }
$sai(['ok' => true, 'id' => $id, 'codigo' => $cod, 'link' => $link($cod, $lg)]);
