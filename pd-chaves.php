<?php
// Gestão das chaves de IA (tela "Conectar IAs"). Só admin.
// POST { acao: listar | criar{nome,nivel,user_id?} | revogar{id} | pessoas }
require_once __DIR__ . '/sd-auth.php';
require_once __DIR__ . '/pd-chaves-lib.php';
$me = sd_require_role(['admin']); $b = sd_body(); $acao = (string)($b['acao'] ?? 'listar');
$teste = sd_supabase('/rest/v1/pd_chaves_ia?select=id&limit=1');
if (($teste['code'] ?? 500) >= 300) sd_fail('Rode o SQL v196 (chaves de IA) no Supabase.', 500);
$base = 'https://' . ($_SERVER['HTTP_HOST'] ?? 'sd.sergioduh.com');
$url = $base . '/mcp.php';
if ($acao === 'listar') {
    $r = sd_supabase('/rest/v1/pd_chaves_ia?select=id,nome,user_id,nivel,prefixo,criada_em,ultimo_uso,usos,ativo,professora&order=criada_em.desc');
    if (($r['code'] ?? 500) >= 300) $r = sd_supabase('/rest/v1/pd_chaves_ia?select=id,nome,user_id,nivel,prefixo,criada_em,ultimo_uso,usos,ativo&order=criada_em.desc');   // antes do SQL v199
    echo json_encode(['ok' => true, 'chaves' => $r['body'] ?? [], 'url' => $url, 'niveis' => pdkNiveis()], JSON_UNESCAPED_UNICODE); exit;
}
if ($acao === 'pessoas') {
    $r = sd_supabase('/rest/v1/profiles?active=is.true&role=in.(admin,team,client)&select=id,name,role,client_id,clients(name)&order=role,name');
    $ps = array_map(fn($x) => ['id' => $x['id'], 'name' => $x['name'], 'role' => $x['role'], 'tipo' => $x['role'] === 'client' ? 'cliente' : 'equipe', 'cliente' => $x['clients']['name'] ?? ''], (array)($r['body'] ?? []));
    echo json_encode(['ok' => true, 'pessoas' => $ps, 'eu' => $me['id']], JSON_UNESCAPED_UNICODE); exit;
}
if ($acao === 'criar') {
    $nome = trim(mb_substr((string)($b['nome'] ?? ''), 0, 60)); if ($nome === '') sd_fail('Dê um nome à IA.');
    $nivel = (string)($b['nivel'] ?? 'trabalho'); if (!isset(pdkNiveis()[$nivel])) sd_fail('Nível inválido.');
    $uid = (string)($b['user_id'] ?? '') ?: $me['id'];
    $p = sd_supabase('/rest/v1/profiles?id=eq.' . urlencode($uid) . '&active=is.true&role=in.(admin,team,client)&select=id,role,client_id')['body'][0] ?? null;
    if (!$p) sd_fail('A pessoa escolhida não existe ou está desativada.');
    if ($p['role'] === 'client') { if (empty($p['client_id'])) sd_fail('Essa pessoa de cliente não tem cliente ligado.'); if ($nivel === 'total') $nivel = 'trabalho'; }   // chave de cliente nunca é total
    $k = pdkNova();
    $d = ['nome' => $nome, 'user_id' => $uid, 'nivel' => $nivel, 'hash' => pdkHash($k), 'prefixo' => substr($k, 0, 10), 'criada_por' => $me['id']];
    $prof = !empty($b['professora']) && $p['role'] !== 'client';
    $r = sd_supabase('/rest/v1/pd_chaves_ia', 'POST', $d + ($prof ? ['professora' => true] : []), ['Prefer: return=representation']);
    if ($prof && ($r['code'] ?? 500) >= 300) sd_fail('Para marcar a IA como professora, rode antes o SQL v199 no Supabase.');
    if (($r['code'] ?? 500) >= 300) sd_fail('Não consegui criar a chave.', 500);
    echo json_encode(['ok' => true, 'chave' => $k, 'url' => $url, 'url_com_chave' => $url . '?k=' . $k, 'id' => $r['body'][0]['id'] ?? null, 'nome' => $nome, 'nivel' => $nivel, 'professora' => $prof], JSON_UNESCAPED_UNICODE); exit;
}
if ($acao === 'revogar') {
    $id = (string)($b['id'] ?? ''); if (!preg_match('/^[0-9a-f-]{36}$/i', $id)) sd_fail('Id inválido.');
    sd_supabase('/rest/v1/pd_chaves_ia?id=eq.' . $id, 'PATCH', ['ativo' => false]);
    echo json_encode(['ok' => true]); exit;
}
if ($acao === 'mensagens') {   // a conversa das IAs, para a equipe acompanhar
    $r = sd_supabase('/rest/v1/pd_ia_mensagens?select=id,de_nome,para_nome,texto,tarefa,criada_em,lida_em&order=criada_em.desc&limit=60');
    if ($r['code'] >= 300) sd_fail('Rode o SQL v198 no Supabase para ver as conversas das IAs.');
    echo json_encode(['ok' => true, 'itens' => $r['body'] ?? []], JSON_UNESCAPED_UNICODE); exit;
}
if ($acao === 'mensagem') {   // a pessoa deixa um recado na caixa de uma IA (ou de todas)
    $txt = trim(mb_substr((string)($b['texto'] ?? ''), 0, 4000)); if ($txt === '') sd_fail('Escreva o recado.');
    $d = ['de_nome' => (string)($me['name'] ?? 'Equipe'), 'texto' => $txt, 'para_nome' => 'todas'];
    $pid = (string)($b['para'] ?? '');
    if ($pid !== '') { if (!preg_match('/^[0-9a-f-]{36}$/i', $pid)) sd_fail('IA inválida.'); $c = sd_supabase('/rest/v1/pd_chaves_ia?id=eq.' . $pid . '&select=id,nome')['body'][0] ?? null; if (!$c) sd_fail('IA não encontrada.'); $d['para_chave'] = $c['id']; $d['para_nome'] = $c['nome']; }
    $r = sd_supabase('/rest/v1/pd_ia_mensagens', 'POST', $d);
    if ($r['code'] >= 300) sd_fail('Rode o SQL v198 no Supabase para usar os recados.');
    echo json_encode(['ok' => true], JSON_UNESCAPED_UNICODE); exit;
}
if ($acao === 'desafio_ler' || $acao === 'desafio_salvar') {   // código de verificação de domínio da OpenAI (publicação do plugin)
    if ($acao === 'desafio_salvar') { $v = trim(mb_substr((string)($b['valor'] ?? ''), 0, 300)); $r = sd_supabase('/rest/v1/app_settings?id=eq.1', 'PATCH', ['openai_desafio' => $v !== '' ? $v : null]); if ($r['code'] >= 300) sd_fail('Rode o SQL v200 no Supabase antes.'); }
    $r = sd_supabase('/rest/v1/app_settings?id=eq.1&select=openai_desafio');
    echo json_encode(['ok' => true, 'valor' => (string)($r['body'][0]['openai_desafio'] ?? ''), 'pronto' => ($r['code'] ?? 500) < 300], JSON_UNESCAPED_UNICODE); exit;
}
if ($acao === 'log') {
    $id = (string)($b['id'] ?? ''); if (!preg_match('/^[0-9a-f-]{36}$/i', $id)) sd_fail('Id inválido.');
    $r = sd_supabase('/rest/v1/pd_chaves_ia_log?chave_id=eq.' . $id . '&select=ferramenta,resumo,criada_em&order=criada_em.desc&limit=25');
    if ($r['code'] >= 300) sd_fail('Rode o SQL v197 no Supabase para ver o registro de uso.');
    echo json_encode(['ok' => true, 'itens' => $r['body'] ?? []], JSON_UNESCAPED_UNICODE); exit;
}
sd_fail('Ação desconhecida.');
