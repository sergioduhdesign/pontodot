<?php
// qrcode4.fun — API da área do cliente (conta própria, separada do login da PD).
// POST JSON { acao, ... }  ->  JSON.  Sessão por cookie HttpOnly no próprio qrcode4.fun.
// Ações: cadastrar, entrar, sair, eu, listar, criar, salvar, status, resumo  (interesse no Pro vai pelo pré-cadastro da casa: lead.php, funil qrcode4)
// Tudo passa por aqui com a chave de serviço; o navegador nunca fala direto com o banco.
$cfg = __DIR__ . '/../sd-private/sd-config.php';
if (is_file($cfg)) require_once $cfg;
header('Content-Type: application/json; charset=utf-8'); header('X-Content-Type-Options: nosniff'); header('Cache-Control: no-store'); header('X-Robots-Tag: noindex');
const QR4_ORIGENS = ['https://qrcode4.fun', 'https://www.qrcode4.fun'];
const QR4_LIMITE = ['gratis' => 1, 'pro' => 50, 'agencia' => 250];
const QR4_DIAS = ['gratis' => 7, 'pro' => 365, 'agencia' => 730];
function sai($a, $c = 200) { http_response_code($c); echo json_encode($a, JSON_UNESCAPED_UNICODE | JSON_UNESCAPED_SLASHES); exit; }
function erro($m, $c = 400) { sai(['erro' => $m], $c); }
if (($_SERVER['REQUEST_METHOD'] ?? '') !== 'POST') erro('método', 405);
$o = $_SERVER['HTTP_ORIGIN'] ?? '';
if ($o === '' || !in_array($o, QR4_ORIGENS, true)) erro('origem', 403);   // só a própria página chama (protege a sessão)
if (!defined('SD_SUPABASE_URL') || !defined('SD_SECRET_KEY')) erro('Servidor sem configuração.', 500);
$b = json_decode((string)file_get_contents('php://input', false, null, 0, 400000), true) ?: [];
$acao = (string)($b['acao'] ?? '');

// ---- banco (PostgREST com a chave de serviço)
function db($path, $m = 'GET', $body = null, $prefer = null) {
    $ch = curl_init(SD_SUPABASE_URL . $path);
    $h = ['apikey: ' . SD_SECRET_KEY, 'Authorization: Bearer ' . SD_SECRET_KEY, 'Content-Type: application/json']; if ($prefer) $h[] = 'Prefer: ' . $prefer;
    curl_setopt_array($ch, [CURLOPT_RETURNTRANSFER => true, CURLOPT_CUSTOMREQUEST => $m, CURLOPT_HTTPHEADER => $h, CURLOPT_TIMEOUT => 15]);
    if ($body !== null) curl_setopt($ch, CURLOPT_POSTFIELDS, json_encode($body));
    $raw = curl_exec($ch); $code = (int)curl_getinfo($ch, CURLINFO_HTTP_CODE); curl_close($ch);
    return ['code' => $code, 'body' => json_decode((string)$raw, true), 'raw' => (string)$raw];
}
// ---- freio por endereço (arquivo no tmp): N chamadas por janela
function freio($nome, $max, $jan) {
    $f = sys_get_temp_dir() . '/qr4-rl-' . $nome . '-' . md5($_SERVER['REMOTE_ADDR'] ?? '0') . '.json'; $t = time(); $d = ['t' => $t, 'n' => 0];
    $r = @file_get_contents($f); if ($r) { $j = json_decode($r, true); if (is_array($j) && $t - (int)$j['t'] < $jan) $d = $j; }
    $d['n']++; @file_put_contents($f, json_encode($d), LOCK_EX);
    if ($d['n'] > $max) erro('Muitas tentativas. Espere alguns minutos.', 429);
}
// ---- sessão
session_name('qr4s');
session_set_cookie_params(['lifetime' => 60 * 60 * 24 * 30, 'path' => '/', 'secure' => true, 'httponly' => true, 'samesite' => 'Lax']);
ini_set('session.gc_maxlifetime', (string)(60 * 60 * 24 * 30));
session_start();
function conta() { $id = $_SESSION['conta'] ?? ''; if (!$id) erro('Entre na sua conta.', 401);
    $r = db('/rest/v1/qr4_contas?id=eq.' . rawurlencode($id) . '&select=id,email,nome,plano&limit=1'); $c = $r['body'][0] ?? null; if (!$c) { $_SESSION = []; erro('Entre na sua conta.', 401); } return $c; }
$limpa = function ($s, $max) { return mb_substr(trim(preg_replace('/\s+/u', ' ', preg_replace('/[\x00-\x1F\x7F]/u', '', (string)$s))), 0, $max); };
function destino($u) {
    $u = trim((string)$u); if ($u !== '' && !preg_match('~^https?://~i', $u)) $u = 'https://' . $u;
    $p = parse_url($u); if (!$p || empty($p['host']) || !in_array(strtolower($p['scheme'] ?? ''), ['http', 'https'], true) || strpos($p['host'], '.') === false || strlen($u) > 2000 || preg_match('/\s/', $u)) erro('Confira o link de destino.');
    if (preg_match('/(^|\.)qrcode4\.fun$/i', $p['host'])) erro('O destino não pode ser outro QR do qrcode4.fun.');
    return $u;
}
function meuQr($c, $id) { $r = db('/rest/v1/qr_codigos?id=eq.' . rawurlencode((string)$id) . '&conta_id=eq.' . rawurlencode($c['id']) . '&select=*&limit=1'); $q = $r['body'][0] ?? null; if (!$q) erro('QR não encontrado.', 404); return $q; }
if ($acao === 'cadastrar') {
    freio('cad', 6, 3600);
    if (trim((string)($b['site'] ?? '')) !== '') sai(['ok' => true]);   // armadilha de robô
    $email = strtolower($limpa($b['email'] ?? '', 160)); $nome = $limpa($b['nome'] ?? '', 120); $senha = (string)($b['senha'] ?? '');
    if (!filter_var($email, FILTER_VALIDATE_EMAIL)) erro('Confira seu e-mail.');
    if (mb_strlen($senha) < 8) erro('A senha precisa ter pelo menos 8 caracteres.');
    if (empty($b['aceite'])) erro('Marque que leu e aceita os termos.');
    $ja = db('/rest/v1/qr4_contas?email=eq.' . rawurlencode($email) . '&select=id&limit=1'); if (!empty($ja['body'][0])) erro('Esse e-mail já tem conta. Entre com ele.');
    $r = db('/rest/v1/qr4_contas', 'POST', ['email' => $email, 'nome' => $nome ?: null, 'senha_hash' => password_hash($senha, PASSWORD_DEFAULT)], 'return=representation');
    if ($r['code'] >= 300 || empty($r['body'][0]['id'])) erro('Não deu para criar a conta agora. Tente de novo.', 500);
    session_regenerate_id(true); $_SESSION['conta'] = $r['body'][0]['id'];
    sai(['ok' => true, 'conta' => ['email' => $email, 'nome' => $nome, 'plano' => 'gratis', 'limite' => QR4_LIMITE['gratis'], 'dias' => 7, 'pro' => false, 'studio' => false]]);
}
if ($acao === 'entrar') {
    freio('ent', 12, 900);
    $email = strtolower($limpa($b['email'] ?? '', 160)); $senha = (string)($b['senha'] ?? '');
    $r = db('/rest/v1/qr4_contas?email=eq.' . rawurlencode($email) . '&select=id,email,nome,plano,senha_hash&limit=1'); $c = $r['body'][0] ?? null;
    if (!$c || !password_verify($senha, (string)$c['senha_hash'])) erro('E-mail ou senha não conferem.', 401);
    session_regenerate_id(true); $_SESSION['conta'] = $c['id'];
    db('/rest/v1/qr4_contas?id=eq.' . rawurlencode($c['id']), 'PATCH', ['ultimo_login' => gmdate('c')]);
    sai(['ok' => true, 'conta' => ['email' => $c['email'], 'nome' => $c['nome'], 'plano' => $c['plano'], 'limite' => QR4_LIMITE[$c['plano']] ?? 1, 'dias' => QR4_DIAS[$c['plano']] ?? 7, 'pro' => in_array($c['plano'], ['pro', 'agencia'], true), 'studio' => $c['plano'] === 'agencia']]);
}
if ($acao === 'sair') { $_SESSION = []; session_destroy(); sai(['ok' => true]); }
$c = conta();
$P = $c['plano']; $PRO = in_array($P, ['pro', 'agencia'], true); $STUDIO = $P === 'agencia';
$lim = QR4_LIMITE[$P] ?? 1; $diasMax = QR4_DIAS[$P] ?? 7;
$info = ['email' => $c['email'], 'nome' => $c['nome'], 'plano' => $P, 'limite' => $lim, 'dias' => $diasMax, 'pro' => $PRO, 'studio' => $STUDIO];
$campos = 'id,slug,nome,destino,pasta,cliente,status,estilo,leituras,ultima_leitura,criado_em,atualizado_em';
$so = function ($q) use ($campos) { return array_intersect_key($q, array_flip(explode(',', $campos))); };
$ativos = function () use ($c) { $n = db('/rest/v1/qr_codigos?conta_id=eq.' . rawurlencode($c['id']) . '&status=in.(ativo,pausado)&select=id'); return count($n['body'] ?? []); };
$linhaQr = function ($b) use ($c, $limpa, $PRO, $STUDIO) {
    $est = is_array($b['estilo'] ?? null) ? $b['estilo'] : []; if (strlen(json_encode($est)) > 300000) erro('O logo está grande demais. Envie uma versão menor.');
    return ['conta_id' => $c['id'], 'nome' => $limpa($b['nome'] ?? '', 120) ?: 'Meu QR', 'destino' => destino($b['destino'] ?? ''),
        'pasta' => $PRO ? ($limpa($b['pasta'] ?? '', 60) ?: null) : null, 'cliente' => $STUDIO ? ($limpa($b['cliente'] ?? '', 80) ?: null) : null, 'estilo' => $est];
};
if ($acao === 'eu') sai(['conta' => $info]);
if ($acao === 'listar') {
    $r = db('/rest/v1/qr_codigos?conta_id=eq.' . rawurlencode($c['id']) . '&status=neq.arquivado&select=' . $campos . '&order=atualizado_em.desc&limit=1000');
    sai(['qrs' => $r['body'] ?? [], 'conta' => $info]);
}
if ($acao === 'painel') {
    $r = db('/rest/v1/rpc/qr4_painel', 'POST', ['p_conta' => $c['id'], 'p_dias' => min(30, $diasMax)]);
    sai(['painel' => $r['body'] ?? null]);
}
if ($acao === 'criar') {
    freio('criar', 60, 3600);
    if ($ativos() >= $lim) erro($lim === 1 ? 'O Free tem 1 QR dinâmico. Arquive o atual ou passe para o Pro AI.' : 'Você chegou ao limite de QR do seu plano.', 402);
    $r = db('/rest/v1/qr_codigos', 'POST', $linhaQr($b), 'return=representation');
    if ($r['code'] >= 300 || empty($r['body'][0]['id'])) erro('Não deu para criar o QR agora.', 500);
    sai(['qr' => $so($r['body'][0])]);
}
if ($acao === 'criar_lote') {   // Pro AI e Studio AI: vários QR de uma vez (planilha)
    if (!$PRO) erro('Lote por planilha é do Pro AI e do Studio AI.', 402);
    freio('lote', 10, 3600);
    $itens = array_slice(array_values(array_filter((array)($b['itens'] ?? []), 'is_array')), 0, 250);
    if (!$itens) erro('A planilha veio vazia.');
    $livre = $lim - $ativos(); if (count($itens) > $livre) erro('Cabem mais ' . max(0, $livre) . ' QR no seu plano. A planilha tem ' . count($itens) . '.', 402);
    $est = is_array($b['estilo'] ?? null) ? $b['estilo'] : [];
    $ruins = [];   // confere todos os links antes de criar qualquer um (linha 1 da planilha é o cabeçalho)
    foreach ($itens as $i => $it) { $u = trim((string)($it['destino'] ?? '')); if ($u !== '' && !preg_match('~^https?://~i', $u)) $u = 'https://' . $u; $pp = parse_url($u); if (!$pp || empty($pp['host']) || strpos($pp['host'], '.') === false || preg_match('/(^|\.)qrcode4\.fun$/i', $pp['host'])) $ruins[] = $i + 2; }
    if ($ruins) erro('Confira o link nas linhas ' . implode(', ', array_slice($ruins, 0, 12)) . ' da planilha.');
    $linhas = []; foreach ($itens as $it) $linhas[] = $linhaQr($it + ['estilo' => $est]);
    $r = db('/rest/v1/qr_codigos', 'POST', $linhas, 'return=representation');
    if ($r['code'] >= 300) erro('Não deu para criar o lote agora.', 500);
    sai(['qrs' => array_map($so, $r['body'] ?? [])]);
}
if ($acao === 'salvar') {
    $q = meuQr($c, $b['id'] ?? ''); $d = [];
    if (array_key_exists('nome', $b)) $d['nome'] = $limpa($b['nome'], 120) ?: 'Meu QR';
    if (array_key_exists('destino', $b)) $d['destino'] = destino($b['destino']);
    if (array_key_exists('pasta', $b) && $PRO) $d['pasta'] = $limpa($b['pasta'], 60) ?: null;
    if (array_key_exists('cliente', $b) && $STUDIO) $d['cliente'] = $limpa($b['cliente'], 80) ?: null;
    if (array_key_exists('estilo', $b) && is_array($b['estilo'])) { if (strlen(json_encode($b['estilo'])) > 300000) erro('O logo está grande demais.'); $d['estilo'] = $b['estilo']; }
    if (!$d) sai(['qr' => $so($q)]);
    $r = db('/rest/v1/qr_codigos?id=eq.' . rawurlencode($q['id']), 'PATCH', $d, 'return=representation');
    if ($r['code'] >= 300) erro('Não deu para salvar.', 500);
    @unlink(sys_get_temp_dir() . '/qr4/' . $q['slug'] . '.json');   // o redirecionador pega o destino novo na hora
    sai(['qr' => $so($r['body'][0] ?? $q)]);
}
if ($acao === 'status') {
    $q = meuQr($c, $b['id'] ?? ''); $st = (string)($b['status'] ?? ''); if (!in_array($st, ['ativo', 'pausado', 'arquivado'], true) || $q['status'] === 'bloqueado') erro('Não permitido.');
    if ($st === 'ativo' && $q['status'] === 'arquivado' && $ativos() >= $lim) erro('Você chegou ao limite de QR do seu plano.', 402);
    db('/rest/v1/qr_codigos?id=eq.' . rawurlencode($q['id']), 'PATCH', ['status' => $st]);
    @unlink(sys_get_temp_dir() . '/qr4/' . $q['slug'] . '.json');
    sai(['ok' => true]);
}
if ($acao === 'resumo') {
    $q = meuQr($c, $b['id'] ?? ''); $dias = max(1, min($diasMax, (int)($b['dias'] ?? 30)));
    $r = db('/rest/v1/rpc/qr4_resumo', 'POST', ['p_qr' => $q['id'], 'p_dias' => $dias]);
    $h = $PRO ? (db('/rest/v1/qr_destinos?qr_id=eq.' . rawurlencode($q['id']) . '&select=destino,em&order=em.desc&limit=20')['body'] ?? []) : [];
    sai(['resumo' => $r['body'] ?? null, 'dias' => $dias, 'historico' => $h]);
}
erro('Ação desconhecida.');
