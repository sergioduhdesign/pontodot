<?php
// Pontodot Beta — adesão ao termo de compromisso da Vila dos Criadores (página /invite).
// POST { nome, email, whatsapp, marca, perfil, aceite:true, site:"" }  ->  { ok, ja?, gigi? }
// Registra na lista de espera (origem "beta") e, quando é adesão nova, a Gigi chama a pessoa no WhatsApp oficial.
require_once __DIR__ . '/../sd-auth.php';
require_once __DIR__ . '/../pd-lib.php';
require_once __DIR__ . '/../pd-beta-lib.php';
header('Content-Type: application/json; charset=utf-8'); header('X-Content-Type-Options: nosniff'); header('Cache-Control: no-store');
$sai = function ($a, $c = 200) { http_response_code($c); echo json_encode($a, JSON_UNESCAPED_UNICODE); exit; };
if (($_SERVER['REQUEST_METHOD'] ?? '') !== 'POST') $sai(['erro' => 'metodo'], 405);
$b = json_decode((string)file_get_contents('php://input'), true) ?: [];
if (trim((string)($b['site'] ?? '')) !== '') $sai(['ok' => true]);   // armadilha de robô
// freio por IP: 4 adesões por hora
$ip = $_SERVER['REMOTE_ADDR'] ?? '0'; $f = sys_get_temp_dir() . '/pd-beta-ad-' . md5($ip) . '.json'; $now = time(); $d = ['t' => $now, 'n' => 0];
$raw = @file_get_contents($f); if ($raw) { $j = json_decode($raw, true); if (is_array($j) && ($now - (int)$j['t']) < 3600) $d = $j; }
$d['n']++; @file_put_contents($f, json_encode($d), LOCK_EX);
if ($d['n'] > 4) $sai(['erro' => 'Muitas tentativas. Tente de novo mais tarde.'], 429);
$nome = trim(mb_substr((string)($b['nome'] ?? ''), 0, 120)); $email = strtolower(trim(mb_substr((string)($b['email'] ?? ''), 0, 160)));
$zap = preg_replace('/\D/', '', mb_substr((string)($b['whatsapp'] ?? ''), 0, 30));
if (mb_strlen($nome) < 2) $sai(['erro' => 'Falta a sua assinatura.'], 422);
if (!filter_var($email, FILTER_VALIDATE_EMAIL)) $sai(['erro' => 'Confira seu e-mail.'], 422);
if (strlen($zap) < 10 || strlen($zap) > 15) $sai(['erro' => 'Informe seu WhatsApp com DDD.'], 422);
if (empty($b['aceite'])) $sai(['erro' => 'Marque a caixa de consentimento para aderir.'], 422);
$perfil = strtolower(trim((string)($b['perfil'] ?? ''))); if (!in_array($perfil, ['creator', 'estudio', 'agencia', 'outro'], true)) $perfil = 'outro';
$marca = trim(mb_substr((string)($b['marca'] ?? ''), 0, 120));
$lg = (string)($b['lang'] ?? 'pt'); if (!in_array($lg, ['pt', 'en', 'es', 'fr', 'ar'], true)) $lg = 'pt';
$linha = ['nome' => $nome, 'email' => $email, 'whatsapp' => '+' . $zap, 'perfil' => $perfil,
    'motivo' => mb_substr('beta | termo de compromisso assinado' . ($marca !== '' ? ' | marca: ' . $marca : ''), 0, 1500), 'consentimento' => true,
    'consentimento_texto' => 'Assinou o termo de compromisso da Vila dos Criadores e concordou em ser contatado pela Pontodot, conforme a Política de Privacidade e os Termos.', 'origem' => 'beta · termo · ' . $lg];
$r = sd_supabase('/rest/v1/pd_lista_espera', 'POST', $linha);
$code = (int)($r['code'] ?? 500);
if ($code === 409) $sai(['ok' => true, 'ja' => true]);   // já estava na lista: não chama de novo
if ($code >= 300) $sai(['erro' => 'Não deu para registrar agora. Tente de novo em instantes.'], 502);
try { pdBetaAvisaAdmins('Beta: ' . mb_substr($nome, 0, 60) . ' assinou o termo', trim($marca . ' · ' . $perfil, ' ·'), $zap); } catch (Throwable $e) {}
// a Gigi chama: no máximo 60 chamadas por dia (mensagem que abre conversa tem custo)
$gigi = false;
try {
    $g = sd_supabase('/rest/v1/pd_avisos_log?origem=eq.ia&ref=eq.' . PD_BETA_REF . '&assunto=eq.chamada&criado_em=gte.' . rawurlencode(gmdate('c', time() - 86400)) . '&select=id&limit=61');
    if (($g['code'] ?? 500) >= 300 || count((array)$g['body']) < 60) $gigi = pdBetaChamar($zap, $nome, $lg);
} catch (Throwable $e) { error_log('beta aderir: ' . $e->getMessage()); }
$sai(['ok' => true, 'gigi' => $gigi]);
