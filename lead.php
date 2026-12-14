<?php
// Pontodot — PRÉ-CADASTRO das LPs e sites da casa (lead quente).
//   POST { funil, nome, email, doc, whatsapp, aceite:true, interesse?, conversa?, lang?, utm?, ref?, site:"" } -> { ok, ja? }
// A pessoa conversa com a Gigi no site e deixa nome, e-mail, CPF ou CNPJ e WhatsApp para a equipe retornar.
// O cadastro vai para o CRM da casa (Vendas › Pessoas), num lote por funil, e a equipe é avisada por push e por alarme,
// do mesmo jeito que os leads dos formulários da Meta.
require_once __DIR__ . '/sd-auth.php';
require_once __DIR__ . '/pd-lib.php';
require_once __DIR__ . '/pd-pessoas-lib.php';
require_once __DIR__ . '/pd-beta-lib.php';
const LEAD_FUNIS = ['autoria' => 'Autoria (SD)', 'pontodot' => 'Pontodot', 'strat' => 'Stratesign', 'qrcode4' => 'qrcode4.fun'];
const LEAD_ORIGENS = ['https://sd.sergioduh.com', 'https://sergioduh.com', 'https://www.sergioduh.com', 'https://pontodot.dev', 'https://www.pontodot.dev',
    'https://pontodot.com.br', 'https://www.pontodot.com.br', 'https://pontodot.ai', 'https://www.pontodot.ai', 'https://stratesign.com.br', 'https://www.stratesign.com.br', 'https://qrcode4.fun', 'https://www.qrcode4.fun'];
$o = $_SERVER['HTTP_ORIGIN'] ?? '';
if ($o !== '' && in_array($o, LEAD_ORIGENS, true)) { header('Access-Control-Allow-Origin: ' . $o); header('Vary: Origin'); header('Access-Control-Allow-Headers: Content-Type'); header('Access-Control-Allow-Methods: POST, OPTIONS'); }
header('Content-Type: application/json; charset=utf-8'); header('X-Content-Type-Options: nosniff'); header('Cache-Control: no-store');
$sai = function ($a, $c = 200) { http_response_code($c); echo json_encode($a, JSON_UNESCAPED_UNICODE); exit; };
$metodo = $_SERVER['REQUEST_METHOD'] ?? ''; if ($metodo === 'OPTIONS') $sai([], 204); if ($metodo !== 'POST') $sai(['erro' => 'metodo'], 405);
if ($o !== '' && !in_array($o, LEAD_ORIGENS, true)) $sai(['erro' => 'origem'], 403);
$b = json_decode((string)file_get_contents('php://input', false, null, 0, 20000), true) ?: [];
if (trim((string)($b['site'] ?? '')) !== '') $sai(['ok' => true]);   // armadilha de robô
$lg = (string)($b['lang'] ?? 'pt'); if (!in_array($lg, ['pt', 'en', 'es', 'fr', 'ar'], true)) $lg = 'pt';
$MSG = [
 'nome' => ['pt' => 'Escreva seu nome.', 'en' => 'Please enter your name.', 'es' => 'Escribe tu nombre.', 'fr' => 'Indiquez votre nom.', 'ar' => 'اكتب اسمك.'],
 'email' => ['pt' => 'Confira seu e-mail.', 'en' => 'Please check your email.', 'es' => 'Revisa tu correo.', 'fr' => 'Vérifiez votre e-mail.', 'ar' => 'تحقق من بريدك الإلكتروني.'],
 'doc' => ['pt' => 'Confira o CPF ou o CNPJ.', 'en' => 'Please check your company or tax ID.', 'es' => 'Revisa tu documento.', 'fr' => 'Vérifiez votre numéro d\'identification.', 'ar' => 'تحقق من رقم الهوية أو السجل.'],
 'zap' => ['pt' => 'Informe um WhatsApp que funcione, com DDD.', 'en' => 'Enter a WhatsApp number that works, with country code.', 'es' => 'Indica un WhatsApp que funcione, con prefijo.', 'fr' => 'Indiquez un WhatsApp valide, avec indicatif.', 'ar' => 'أدخل رقم واتساب يعمل مع رمز الدولة.'],
 'ck' => ['pt' => 'Marque a caixa de consentimento para continuar.', 'en' => 'Please tick the consent box to continue.', 'es' => 'Marca la casilla de consentimiento para continuar.', 'fr' => 'Cochez la case de consentement pour continuer.', 'ar' => 'ضع علامة على مربع الموافقة للمتابعة.'],
 'many' => ['pt' => 'Muitas tentativas. Tente de novo mais tarde.', 'en' => 'Too many attempts. Please try again later.', 'es' => 'Demasiados intentos. Inténtalo más tarde.', 'fr' => 'Trop de tentatives. Réessayez plus tard.', 'ar' => 'محاولات كثيرة. حاول لاحقًا.'],
 'down' => ['pt' => 'Não deu para registrar agora. Tente de novo em instantes.', 'en' => 'We could not save this now. Please try again shortly.', 'es' => 'No pudimos registrar ahora. Inténtalo en unos instantes.', 'fr' => 'Impossible d\'enregistrer maintenant. Réessayez dans un instant.', 'ar' => 'تعذر التسجيل الآن. حاول بعد قليل.'],
];
$m = function ($k) use ($MSG, $lg) { return $MSG[$k][$lg]; };
$funil = (string)($b['funil'] ?? ''); if (!isset(LEAD_FUNIS[$funil])) $sai(['erro' => 'funil'], 422);
$ip = $_SERVER['REMOTE_ADDR'] ?? '0'; $f = sys_get_temp_dir() . '/pd-lead-' . md5($ip) . '.json'; $now = time(); $d = ['t' => $now, 'n' => 0];
$raw = @file_get_contents($f); if ($raw) { $j = json_decode($raw, true); if (is_array($j) && ($now - (int)$j['t']) < 3600) $d = $j; }
$d['n']++; @file_put_contents($f, json_encode($d), LOCK_EX);
if ($d['n'] > 8) $sai(['erro' => $m('many')], 429);
$limpa = function ($s, $max) { return mb_substr(trim(preg_replace('/\s+/u', ' ', preg_replace('/[\x00-\x08\x0B\x0C\x0E-\x1F]/u', '', (string)$s))), 0, $max); };
$nome = $limpa($b['nome'] ?? '', 120);
$email = strtolower($limpa($b['email'] ?? '', 160));
$zap = preg_replace('/\D/', '', mb_substr((string)($b['whatsapp'] ?? ''), 0, 30));
$doc = strtoupper(preg_replace('/[^0-9A-Za-z]/', '', mb_substr((string)($b['doc'] ?? ''), 0, 30)));
if (mb_strlen($nome) < 2) $sai(['erro' => $m('nome')], 422);
if (!filter_var($email, FILTER_VALIDATE_EMAIL)) $sai(['erro' => $m('email')], 422);
// CPF: 11 dígitos com os dois verificadores certos. CNPJ: 14 caracteres (aceita o formato novo, com letras).
$cpfOk = function ($c) { if (!preg_match('/^\d{11}$/', $c) || preg_match('/^(\d)\1{10}$/', $c)) return false;
    for ($t = 9; $t < 11; $t++) { $s = 0; for ($i = 0; $i < $t; $i++) $s += (int)$c[$i] * (($t + 1) - $i); $dv = ((10 * $s) % 11) % 10; if ((int)$c[$t] !== $dv) return false; } return true; };
$tipoDoc = $cpfOk($doc) ? 'CPF' : (preg_match('/^[0-9A-Z]{12}\d{2}$/', $doc) && !preg_match('/^(.)\1{13}$/', $doc) ? 'CNPJ' : '');
if ($lg === 'pt' && $tipoDoc === '') $sai(['erro' => $m('doc')], 422);
if ($lg !== 'pt' && $tipoDoc === '') { if (strlen($doc) < 5) $sai(['erro' => $m('doc')], 422); $tipoDoc = 'Documento'; }   // fora do Brasil: qualquer registro de empresa ou pessoa
if (strlen($zap) < 10 || strlen($zap) > 15) $sai(['erro' => $m('zap')], 422);
if (strlen($zap) <= 11 && $lg === 'pt') $zap = '55' . $zap;
if (empty($b['aceite'])) $sai(['erro' => $m('ck')], 422);
$nf = LEAD_FUNIS[$funil];
$interesse = $limpa($b['interesse'] ?? '', 300); $conversa = $limpa($b['conversa'] ?? '', 900);
$utm = mb_substr(preg_replace('/[^a-zA-Z0-9_\-\.\| =&]/', '', (string)($b['utm'] ?? '')), 0, 160); $ref = mb_substr(preg_replace('/[^a-zA-Z0-9_\-\.\/:]/', '', (string)($b['ref'] ?? '')), 0, 160);
$cons = 'Concordou em informar nome, e-mail, ' . $tipoDoc . ' e WhatsApp no pré-cadastro de ' . $nf . ' e em ser contatado pela equipe (e-mail e WhatsApp) sobre isso, conforme a Política de Privacidade. Pode pedir a exclusão a qualquer momento. Idioma da página: ' . $lg . '.';
$motivo = 'Pré-cadastro ' . $nf . ($interesse !== '' ? ' · quer: ' . $interesse : '') . ($utm !== '' ? ' · ' . $utm : '');
try {
    $r = vdPessoasGrava([['nome' => $nome, 'email' => $email, 'zap' => '+' . $zap, 'empresa' => 'Pré-cadastro ' . $nf, 'cargo' => 'Lead do site', 'nota' => 90, 'fonte_url' => 'lead:' . $funil . ($ref !== '' ? ' ' . $ref : ''),
        'motivo' => $motivo, 'perfil' => $conversa,
        'sinais_extra' => ['PRE_CADASTRO' => ['funil' => $funil, 'doc_tipo' => $tipoDoc, 'doc' => $doc, 'interesse' => $interesse, 'conversa' => $conversa, 'utm' => $utm, 'ref' => $ref, 'lang' => $lg, 'em' => gmdate('c')],
            'CONSENTIMENTO' => ['texto' => $cons, 'em' => gmdate('c'), 'ip' => hash('sha256', $ip . '|lead'), 'funil' => $funil, 'lang' => $lg]]]],
        'pré-cadastro ' . $funil, null, null, 'lead_site', 'Pré-cadastro · ' . $nf);
} catch (Throwable $e) { error_log('lead crm: ' . $e->getMessage()); $r = ['erro' => $e->getMessage()]; }
if (!empty($r['erro'])) { error_log('lead: ' . $r['erro']); $sai(['erro' => $m('down')], 502); }
$ja = empty($r['novos']);
// responde já para a pessoa; os avisos saem depois (o push pode levar alguns segundos)
http_response_code(200); echo json_encode(['ok' => true, 'ja' => $ja], JSON_UNESCAPED_UNICODE);
ignore_user_abort(true);
if (function_exists('litespeed_finish_request')) litespeed_finish_request(); elseif (function_exists('fastcgi_finish_request')) fastcgi_finish_request(); else { @ob_end_flush(); @flush(); }
// aviso à equipe: alarme na PD e push no app, como os leads da Meta
$tit = 'Lead quente · ' . $nf; $corpo = mb_substr($nome, 0, 60) . ' fez o pré-cadastro' . ($interesse !== '' ? ' (' . mb_substr($interesse, 0, 80) . ')' : '') . '. WhatsApp +' . $zap . '. Veja em Vendas › Pessoas, lote Pré-cadastro · ' . $nf . '.';
try { pdBetaAvisaAdmins($tit, $corpo, $zap); } catch (Throwable $e) {}
try { if (is_file(__DIR__ . '/push-lib.php')) { require_once __DIR__ . '/push-lib.php';
    if (function_exists('sd_push_usuario')) foreach ((array)(sd_supabase('/rest/v1/profiles?role=eq.admin&active=eq.true&select=id')['body'] ?? []) as $p) if (!empty($p['id'])) @sd_push_usuario($p['id'], $tit, $corpo, '/vendas.html', 'pd-lead'); } } catch (Throwable $e) { error_log('lead push: ' . $e->getMessage()); }
exit;
