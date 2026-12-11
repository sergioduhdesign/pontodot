<?php
// =====================================================================
// Pontodot — LOGIN OAUTH PARA IAs (OAuth 2.1 + PKCE, para conectores MCP: ChatGPT, Claude e outros).
// A pessoa instala o plugin, entra com a conta da PD e autoriza; a IA passa a agir como ela.
//   ?acao=meta_as       -> /.well-known/oauth-authorization-server
//   ?acao=meta_recurso  -> /.well-known/oauth-protected-resource
//   ?acao=desafio       -> /.well-known/openai-apps-challenge (código de verificação do domínio)
//   ?acao=registrar     -> registro dinâmico de cliente (POST JSON)
//   ?acao=cliente       -> nome do app que está pedindo acesso (para a tela de autorização)
//   ?acao=consentir     -> a pessoa logada autoriza ou nega (POST JSON, com a sessão da PD)
//   ?acao=token         -> troca o código por token, ou renova (POST)
// Cada autorização vira um acesso em pd_chaves_ia (aparece em Conectar IAs, com Uso e Revogar).
// =====================================================================
header('Access-Control-Allow-Origin: *');
header('Access-Control-Allow-Methods: GET, POST, OPTIONS');
header('Access-Control-Allow-Headers: Content-Type, Authorization, Mcp-Protocol-Version');
header('Cache-Control: no-store');
if (($_SERVER['REQUEST_METHOD'] ?? '') === 'OPTIONS') { http_response_code(204); exit; }
require_once __DIR__ . '/sd-auth.php';
require_once __DIR__ . '/pd-chaves-lib.php';
header('Content-Type: application/json; charset=utf-8');
$J = JSON_UNESCAPED_UNICODE | JSON_UNESCAPED_SLASHES;
$iss = 'https://' . ($_SERVER['HTTP_HOST'] ?? 'pontodot.ai');
$acao = (string)($_GET['acao'] ?? '');
function oaErro($cod, $desc, $http = 400) { http_response_code($http); echo json_encode(['error' => $cod, 'error_description' => $desc], JSON_UNESCAPED_UNICODE); exit; }
function oaAleatorio($pref, $n = 40) { return $pref . substr(strtr(base64_encode(random_bytes(48)), '+/=', 'abc'), 0, $n); }
function oaUriOk($u) { return (bool)preg_match('~^(https://[^\s#]+|http://(localhost|127\.0\.0\.1)(:\d+)?(/[^\s#]*)?)$~i', (string)$u); }
function oaCliente($id) { if (!preg_match('/^pdc_[A-Za-z0-9]{10,60}$/', (string)$id)) return null; return sd_supabase('/rest/v1/pd_oauth_clientes?client_id=eq.' . $id . '&select=*')['body'][0] ?? null; }
function oaLimiteIp($nome, $max) { $f = sys_get_temp_dir() . '/pdoa_' . $nome . '_' . md5($_SERVER['REMOTE_ADDR'] ?? '') . '_' . date('YmdH'); $n = (int)@file_get_contents($f) + 1; @file_put_contents($f, (string)$n); return $n <= $max; }

if ($acao === 'meta_as') {
    echo json_encode(['issuer' => $iss, 'authorization_endpoint' => $iss . '/oauth/authorize', 'token_endpoint' => $iss . '/oauth/token', 'registration_endpoint' => $iss . '/oauth/register',
        'response_types_supported' => ['code'], 'grant_types_supported' => ['authorization_code', 'refresh_token'], 'code_challenge_methods_supported' => ['S256'],
        'token_endpoint_auth_methods_supported' => ['none'], 'scopes_supported' => ['pontodot'], 'service_documentation' => $iss . '/suporte.html'], $J); exit;
}
if ($acao === 'meta_recurso') {
    echo json_encode(['resource' => $iss . '/mcp.php', 'authorization_servers' => [$iss], 'bearer_methods_supported' => ['header'], 'scopes_supported' => ['pontodot'], 'resource_name' => 'Pontodot'], $J); exit;
}
if ($acao === 'desafio') {
    header('Content-Type: text/plain; charset=utf-8');
    $v = trim((string)(sd_supabase('/rest/v1/app_settings?id=eq.1&select=openai_desafio')['body'][0]['openai_desafio'] ?? ''));
    if ($v === '') { http_response_code(404); echo 'sem desafio'; exit; }
    echo $v; exit;
}
if ($acao === 'registrar') {
    if (($_SERVER['REQUEST_METHOD'] ?? '') !== 'POST') oaErro('invalid_request', 'use POST', 405);
    if (!oaLimiteIp('reg', 30)) oaErro('temporarily_unavailable', 'muitos registros, tente depois', 429);
    $b = json_decode((string)file_get_contents('php://input'), true); if (!is_array($b)) oaErro('invalid_client_metadata', 'JSON inválido');
    $uris = array_values(array_filter((array)($b['redirect_uris'] ?? []), 'oaUriOk')); if (!$uris || count($uris) > 10) oaErro('invalid_redirect_uri', 'redirect_uris ausente ou inválido');
    $id = oaAleatorio('pdc_', 28); $nome = mb_substr(trim((string)($b['client_name'] ?? '')), 0, 80) ?: 'Aplicativo';
    $r = sd_supabase('/rest/v1/pd_oauth_clientes', 'POST', ['client_id' => $id, 'nome' => $nome, 'redirect_uris' => $uris]);
    if (($r['code'] ?? 500) >= 300) oaErro('server_error', 'registro indisponível', 500);
    http_response_code(201);
    echo json_encode(['client_id' => $id, 'client_name' => $nome, 'redirect_uris' => $uris, 'token_endpoint_auth_method' => 'none', 'grant_types' => ['authorization_code', 'refresh_token'], 'response_types' => ['code'], 'client_id_issued_at' => time()], $J); exit;
}
if ($acao === 'cliente') {
    $c = oaCliente($_GET['client_id'] ?? ''); if (!$c) oaErro('invalid_client', 'aplicativo desconhecido');
    $ru = (string)($_GET['redirect_uri'] ?? ''); if (!in_array($ru, (array)$c['redirect_uris'], true)) oaErro('invalid_request', 'endereço de retorno não registrado');
    echo json_encode(['ok' => true, 'nome' => $c['nome'], 'destino' => parse_url($ru, PHP_URL_HOST)], $J); exit;
}
if ($acao === 'consentir') {
    $u = sd_current_user(); $b = sd_body();
    $c = oaCliente($b['client_id'] ?? ''); if (!$c) sd_fail('Aplicativo desconhecido.', 400);
    $ru = (string)($b['redirect_uri'] ?? ''); if (!in_array($ru, (array)$c['redirect_uris'], true)) sd_fail('Endereço de retorno não registrado.', 400);
    $sep = strpos($ru, '?') === false ? '?' : '&'; $st = (string)($b['state'] ?? ''); $stq = $st !== '' ? '&state=' . rawurlencode($st) : '';
    if (empty($b['permitir'])) { echo json_encode(['ok' => true, 'ir' => $ru . $sep . 'error=access_denied' . $stq], $J); exit; }
    if (($b['response_type'] ?? 'code') !== 'code') sd_fail('Tipo de resposta não aceito.', 400);
    $ch = (string)($b['code_challenge'] ?? ''); if (!preg_match('/^[A-Za-z0-9_\-]{43,128}$/', $ch) || ($b['code_challenge_method'] ?? '') !== 'S256') sd_fail('Este aplicativo não mandou a proteção PKCE (S256).', 400);
    $papel = (string)($u['role'] ?? ''); if (!in_array($papel, ['admin', 'team', 'client'], true) || ($u['active'] ?? true) === false) sd_fail('Sua conta não pode autorizar IAs.', 403);
    if ($papel === 'client' && empty($u['client_id'])) sd_fail('Sua conta não está ligada a um cliente.', 403);
    $nivel = (string)($b['nivel'] ?? 'trabalho'); $ok = $papel === 'admin' ? ['consulta', 'trabalho', 'total'] : ['consulta', 'trabalho']; if (!in_array($nivel, $ok, true)) $nivel = 'trabalho';
    $nomeCh = mb_substr($c['nome'] . ' · ' . ($u['name'] ?? ''), 0, 60);
    $ja = sd_supabase('/rest/v1/pd_chaves_ia?user_id=eq.' . urlencode($u['id']) . '&oauth_cliente=eq.' . $c['client_id'] . '&ativo=is.true&select=id&limit=1');
    if (($ja['code'] ?? 500) >= 300) sd_fail('Rode o SQL v200 no Supabase para ligar o login das IAs.', 500);
    $chId = $ja['body'][0]['id'] ?? null;
    // Uma IA por pessoa: quem entra pelo login do ChatGPT (ou do Claude) e já tem a Dot (ou a Claude) conectada na PD usa ESSA conexão, não cria outra.
    $pref = preg_match('/chatgpt|openai/i', (string)$c['nome']) ? 'Dot' : (preg_match('/claude|anthropic/i', (string)$c['nome']) ? 'Claude' : '');
    if ($pref !== '') {
        $nm = sd_supabase('/rest/v1/pd_chaves_ia?user_id=eq.' . urlencode($u['id']) . '&ativo=is.true&nome=ilike.' . urlencode($pref . '*') . '&select=id&order=criada_em.asc&limit=1');
        $nid = (($nm['code'] ?? 500) < 300) ? ($nm['body'][0]['id'] ?? null) : null;
        if ($nid) { $chId = $nid; sd_supabase('/rest/v1/pd_chaves_ia?id=eq.' . $nid, 'PATCH', ['oauth_cliente' => $c['client_id']]); }
    }
    if ($chId) sd_supabase('/rest/v1/pd_chaves_ia?id=eq.' . $chId, 'PATCH', ['nivel' => $nivel]);
    else { $r = sd_supabase('/rest/v1/pd_chaves_ia', 'POST', ['nome' => $nomeCh, 'user_id' => $u['id'], 'nivel' => $nivel, 'hash' => pdkHash(oaAleatorio('x', 40)), 'prefixo' => 'login', 'criada_por' => $u['id'], 'oauth_cliente' => $c['client_id']], ['Prefer: return=representation']);
        $chId = $r['body'][0]['id'] ?? null; if (!$chId) sd_fail('Não consegui criar o acesso.', 500); }
    $code = oaAleatorio('pdx_', 44);
    $r = sd_supabase('/rest/v1/pd_oauth_codigos', 'POST', ['hash' => pdkHash($code), 'client_id' => $c['client_id'], 'chave_id' => $chId, 'redirect_uri' => $ru, 'challenge' => $ch, 'expira_em' => gmdate('c', time() + 600)]);
    if (($r['code'] ?? 500) >= 300) sd_fail('Não consegui concluir a autorização.', 500);
    echo json_encode(['ok' => true, 'ir' => $ru . $sep . 'code=' . rawurlencode($code) . $stq], $J); exit;
}
if ($acao === 'token') {
    if (($_SERVER['REQUEST_METHOD'] ?? '') !== 'POST') oaErro('invalid_request', 'use POST', 405);
    $b = $_POST; if (!$b) { $j = json_decode((string)file_get_contents('php://input'), true); if (is_array($j)) $b = $j; }
    $emite = function ($chaveId, $clientId) use ($J) {
        $at = oaAleatorio('pdo_', 44); $rt = oaAleatorio('pdr_', 44); $dur = 3600;
        $r = sd_supabase('/rest/v1/pd_oauth_tokens', 'POST', [['hash' => pdkHash($at), 'tipo' => 'acesso', 'chave_id' => $chaveId, 'client_id' => $clientId, 'expira_em' => gmdate('c', time() + $dur)],
            ['hash' => pdkHash($rt), 'tipo' => 'renovacao', 'chave_id' => $chaveId, 'client_id' => $clientId, 'expira_em' => gmdate('c', time() + 90 * 86400)]]);
        if (($r['code'] ?? 500) >= 300) oaErro('server_error', 'não consegui emitir o token', 500);
        sd_supabase('/rest/v1/pd_oauth_tokens?expira_em=lt.' . rawurlencode(gmdate('c', time() - 86400)), 'DELETE');   // faxina dos vencidos
        header('Pragma: no-cache'); echo json_encode(['access_token' => $at, 'token_type' => 'Bearer', 'expires_in' => $dur, 'refresh_token' => $rt, 'scope' => 'pontodot'], $J); exit;
    };
    $gt = (string)($b['grant_type'] ?? '');
    if ($gt === 'authorization_code') {
        $c = sd_supabase('/rest/v1/pd_oauth_codigos?hash=eq.' . pdkHash((string)($b['code'] ?? '')) . '&select=*')['body'][0] ?? null;
        if (!$c || !empty($c['usado']) || strtotime($c['expira_em']) < time()) oaErro('invalid_grant', 'código inválido ou vencido');
        sd_supabase('/rest/v1/pd_oauth_codigos?hash=eq.' . $c['hash'], 'PATCH', ['usado' => true]);
        if (!empty($b['client_id']) && $b['client_id'] !== $c['client_id']) oaErro('invalid_grant', 'client_id não confere');
        if ((string)($b['redirect_uri'] ?? $c['redirect_uri']) !== $c['redirect_uri']) oaErro('invalid_grant', 'redirect_uri não confere');
        $v = (string)($b['code_verifier'] ?? ''); if ($v === '' || !hash_equals($c['challenge'], rtrim(strtr(base64_encode(hash('sha256', $v, true)), '+/', '-_'), '='))) oaErro('invalid_grant', 'verificação PKCE falhou');
        $emite($c['chave_id'], $c['client_id']);
    }
    if ($gt === 'refresh_token') {
        $t = sd_supabase('/rest/v1/pd_oauth_tokens?hash=eq.' . pdkHash((string)($b['refresh_token'] ?? '')) . '&tipo=eq.renovacao&select=*')['body'][0] ?? null;
        if (!$t || strtotime($t['expira_em']) < time()) oaErro('invalid_grant', 'renovação inválida ou vencida');
        $ch = sd_supabase('/rest/v1/pd_chaves_ia?id=eq.' . $t['chave_id'] . '&ativo=is.true&select=id')['body'][0] ?? null; if (!$ch) oaErro('invalid_grant', 'acesso revogado');
        sd_supabase('/rest/v1/pd_oauth_tokens?hash=eq.' . $t['hash'], 'DELETE');
        $emite($t['chave_id'], $t['client_id']);
    }
    oaErro('unsupported_grant_type', 'use authorization_code ou refresh_token');
}
oaErro('invalid_request', 'ação desconhecida', 404);
