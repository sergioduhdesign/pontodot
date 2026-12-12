<?php
// Pontodot — FILA "FIQUE SABENDO ANTES" dos sites novos (catum.store, catum.work, catum.world, pontodot.app, qrcode4.fun).
//   POST { lista, nome, email, whatsapp, aceite:true, lang, site:"" , utm?, ref? } -> { ok, ja?, entrar? }
// Um endpoint só: a pessoa vai para (1) a lista de espera da PD (pd_lista_espera, com o texto de consentimento) e
// (2) o CRM da casa (Vendas/Pessoas), com origem e lote "Fila · <lista>", para a equipe falar com ela depois.
// Quem já estava na lista ganha só a nova lista na origem (um e-mail = uma pessoa).
require_once __DIR__ . '/sd-auth.php';
require_once __DIR__ . '/pd-lib.php';
require_once __DIR__ . '/pd-pessoas-lib.php';
require_once __DIR__ . '/pd-beta-lib.php';
const FILA_LISTAS = ['store' => 'Catum Store', 'work' => 'Catum Work', 'world' => 'Catum World', 'app' => 'Pontodot App', 'qrcode' => 'QR Code 4 Fun'];
const FILA_ORIGENS = ['https://catum.store', 'https://www.catum.store', 'https://catum.work', 'https://www.catum.work', 'https://catum.world', 'https://www.catum.world',
    'https://pontodot.app', 'https://www.pontodot.app', 'https://pontodot.dev', 'https://www.pontodot.dev', 'https://qrcode4.fun', 'https://www.qrcode4.fun', 'https://pontodot.ai', 'https://pontodot.com.br'];
$o = $_SERVER['HTTP_ORIGIN'] ?? '';
if ($o !== '' && in_array($o, FILA_ORIGENS, true)) { header('Access-Control-Allow-Origin: ' . $o); header('Vary: Origin'); header('Access-Control-Allow-Headers: Content-Type'); header('Access-Control-Allow-Methods: POST, OPTIONS'); }
header('Content-Type: application/json; charset=utf-8'); header('X-Content-Type-Options: nosniff'); header('Cache-Control: no-store');
$sai = function ($a, $c = 200) { http_response_code($c); echo json_encode($a, JSON_UNESCAPED_UNICODE); exit; };
$metodo = $_SERVER['REQUEST_METHOD'] ?? ''; if ($metodo === 'OPTIONS') $sai([], 204); if ($metodo !== 'POST') $sai(['erro' => 'metodo'], 405);
if ($o !== '' && !in_array($o, FILA_ORIGENS, true)) $sai(['erro' => 'origem'], 403);
$b = json_decode((string)file_get_contents('php://input'), true) ?: [];
if (trim((string)($b['site'] ?? '')) !== '') $sai(['ok' => true]);   // armadilha de robô
$lg = (string)($b['lang'] ?? 'pt'); if (!in_array($lg, ['pt', 'en', 'es', 'fr', 'ar'], true)) $lg = 'pt';
$MSG = [
 'nome' => ['pt' => 'Escreva seu nome.', 'en' => 'Please enter your name.', 'es' => 'Escribe tu nombre.', 'fr' => 'Indiquez votre nom.', 'ar' => 'اكتب اسمك.'],
 'email' => ['pt' => 'Confira seu e-mail.', 'en' => 'Please check your email.', 'es' => 'Revisa tu correo.', 'fr' => 'Vérifiez votre e-mail.', 'ar' => 'تحقق من بريدك الإلكتروني.'],
 'zap' => ['pt' => 'Informe um WhatsApp que funcione, com DDD.', 'en' => 'Enter a WhatsApp number that works, with country code.', 'es' => 'Indica un WhatsApp que funcione, con prefijo.', 'fr' => 'Indiquez un WhatsApp valide, avec indicatif.', 'ar' => 'أدخل رقم واتساب يعمل مع رمز الدولة.'],
 'ck' => ['pt' => 'Marque a caixa de consentimento para continuar.', 'en' => 'Please tick the consent box to continue.', 'es' => 'Marca la casilla de consentimiento para continuar.', 'fr' => 'Cochez la case de consentement pour continuer.', 'ar' => 'ضع علامة على مربع الموافقة للمتابعة.'],
 'many' => ['pt' => 'Muitas tentativas. Tente de novo mais tarde.', 'en' => 'Too many attempts. Please try again later.', 'es' => 'Demasiados intentos. Inténtalo más tarde.', 'fr' => 'Trop de tentatives. Réessayez plus tard.', 'ar' => 'محاولات كثيرة. حاول لاحقًا.'],
 'down' => ['pt' => 'Não deu para registrar agora. Tente de novo em instantes.', 'en' => 'We could not save this now. Please try again shortly.', 'es' => 'No pudimos registrar ahora. Inténtalo en unos instantes.', 'fr' => 'Impossible d\'enregistrer maintenant. Réessayez dans un instant.', 'ar' => 'تعذر التسجيل الآن. حاول بعد قليل.'],
];
$m = function ($k) use ($MSG, $lg) { return $MSG[$k][$lg]; };
$lista = (string)($b['lista'] ?? ''); if (!isset(FILA_LISTAS[$lista])) $sai(['erro' => 'lista'], 422);
$ip = $_SERVER['REMOTE_ADDR'] ?? '0'; $f = sys_get_temp_dir() . '/pd-fila-' . md5($ip) . '.json'; $now = time(); $d = ['t' => $now, 'n' => 0];
$raw = @file_get_contents($f); if ($raw) { $j = json_decode($raw, true); if (is_array($j) && ($now - (int)$j['t']) < 3600) $d = $j; }
$d['n']++; @file_put_contents($f, json_encode($d), LOCK_EX);
if ($d['n'] > 10) $sai(['erro' => $m('many')], 429);
$nome = trim(preg_replace('/\s+/u', ' ', mb_substr((string)($b['nome'] ?? ''), 0, 120)));
$email = strtolower(trim(mb_substr((string)($b['email'] ?? ''), 0, 160)));
$zap = preg_replace('/\D/', '', mb_substr((string)($b['whatsapp'] ?? ''), 0, 30));
if (mb_strlen($nome) < 2) $sai(['erro' => $m('nome')], 422);
if (!filter_var($email, FILTER_VALIDATE_EMAIL)) $sai(['erro' => $m('email')], 422);
if (strlen($zap) < 10 || strlen($zap) > 15) $sai(['erro' => $m('zap')], 422);
if (empty($b['aceite'])) $sai(['erro' => $m('ck')], 422);
$nl = FILA_LISTAS[$lista];
$cons = 'Concordou em informar nome, e-mail e WhatsApp para entrar na fila de aviso de ' . $nl . ' e em ser contatado pela Pontodot (e-mail e WhatsApp) sobre isso, conforme a Política de Privacidade e os Termos. Pode sair a qualquer momento. Idioma da página: ' . $lg . '.';
$utm = mb_substr(preg_replace('/[^a-zA-Z0-9_\-\.\| =&]/', '', (string)($b['utm'] ?? '')), 0, 160); $ref = mb_substr(preg_replace('/[^a-zA-Z0-9_\-\.\/:]/', '', (string)($b['ref'] ?? '')), 0, 120);
$tag = 'fila · ' . $lista . ' · ' . $lg;
$linha = ['nome' => $nome, 'email' => $email, 'whatsapp' => '+' . $zap, 'perfil' => 'outro',
    'motivo' => mb_substr('fila ' . $lista . ($utm !== '' ? ' | ' . $utm : '') . ($ref !== '' ? ' | ref ' . $ref : ''), 0, 600), 'consentimento' => true, 'consentimento_texto' => $cons, 'origem' => $tag];
$r = sd_supabase('/rest/v1/pd_lista_espera', 'POST', $linha); $code = (int)($r['code'] ?? 500); $ja = false;
if ($code === 409) {   // já era da lista: junta o novo interesse na origem
    $ja = true; $g = sd_supabase('/rest/v1/pd_lista_espera?email=ilike.' . rawurlencode($email) . '&select=id,origem&limit=1'); $x = $g['body'][0] ?? null;
    if ($x && strpos((string)$x['origem'], 'fila · ' . $lista) === false) sd_supabase('/rest/v1/pd_lista_espera?id=eq.' . $x['id'], 'PATCH', ['origem' => mb_substr((string)$x['origem'] . ' + ' . $tag, 0, 400)], ['Prefer: return=minimal']);
} elseif ($code >= 300) $sai(['erro' => $m('down')], 502);
// CRM da casa (Vendas › Pessoas): fica à vista da equipe, com origem e lote por lista
try {
    vdPessoasGrava([['nome' => $nome, 'email' => $email, 'zap' => '+' . $zap, 'empresa' => 'Fila ' . $nl, 'cargo' => 'Quer saber antes', 'nota' => 75, 'fonte_url' => 'fila:' . $lista,
        'motivo' => 'Entrou na fila de ' . $nl . ' (' . $lg . ')' . ($utm !== '' ? ' · ' . $utm : ''), 'sinais_extra' => ['CONSENTIMENTO' => ['texto' => $cons, 'em' => gmdate('c'), 'ip' => hash('sha256', $ip . '|fila'), 'lista' => $lista, 'lang' => $lg]]]],
        'fila ' . $lista, null, null, 'fila', 'Fila · ' . $nl);
} catch (Throwable $e) { error_log('fila crm: ' . $e->getMessage()); }
// aviso à equipe: no máximo um por lista a cada 30 min (dia de campanha não vira enxurrada); o detalhe está no CRM
$fa = sys_get_temp_dir() . '/pd-fila-aviso-' . $lista; if (!$ja && (!file_exists($fa) || time() - filemtime($fa) > 1800)) { @touch($fa); try { pdBetaAvisaAdmins('Fila ' . $nl . ': chegou gente nova', mb_substr($nome, 0, 60) . ' · ' . $lg . ' (veja em Vendas › Pessoas, lote Fila · ' . $nl . ')', $zap); } catch (Throwable $e) {} }
$sai(['ok' => true, 'ja' => $ja]);
