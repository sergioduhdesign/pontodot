<?php
// Gestão dos acessos de IA (tela "Conectar IAs"). Todo usuário cuida das próprias IAs; o admin vê e cuida de todas.
// POST { acao: listar | criar{nome,nivel,user_id?} | revogar{id} | pessoas }
require_once __DIR__ . '/sd-auth.php';
require_once __DIR__ . '/pd-chaves-lib.php';
$me = sd_require_role(['admin', 'team', 'client']); $b = sd_body(); $acao = (string)($b['acao'] ?? 'listar');
$adm = ($me['role'] ?? '') === 'admin'; $meu = $adm ? '' : '&user_id=eq.' . urlencode($me['id']);   // quem não é admin só enxerga e mexe nas próprias IAs
$dono = function ($id) use ($adm, $me) { if ($adm) return true; $c = sd_supabase('/rest/v1/pd_chaves_ia?id=eq.' . $id . '&select=user_id')['body'][0] ?? null; return $c && $c['user_id'] === $me['id']; };
$teste = sd_supabase('/rest/v1/pd_chaves_ia?select=id&limit=1');
if (($teste['code'] ?? 500) >= 300) sd_fail('Rode o SQL v196 (chaves de IA) no Supabase.', 500);
$base = 'https://' . ($_SERVER['HTTP_HOST'] ?? 'sd.sergioduh.com');
$url = $base . '/mcp.php';
if ($acao === 'listar') {
    $r = sd_supabase('/rest/v1/pd_chaves_ia?select=id,nome,user_id,nivel,prefixo,criada_em,ultimo_uso,usos,ativo,professora,cobertura,papeis,termo_aceito_em' . $meu . '&order=criada_em.desc');
    if (($r['code'] ?? 500) >= 300) $r = sd_supabase('/rest/v1/pd_chaves_ia?select=id,nome,user_id,nivel,prefixo,criada_em,ultimo_uso,usos,ativo,professora,cobertura' . $meu . '&order=criada_em.desc');   // antes do SQL v202
    if (($r['code'] ?? 500) < 300) {   // quantos avisos cada IA ainda não confirmou (SQL v201)
        $pe = sd_supabase('/rest/v1/pd_ia_eventos?confirmado_em=is.null&select=chave_id,criado_em&order=criado_em.asc&limit=1000'); $cont = []; $velho = [];
        foreach ((array)(($pe['code'] ?? 500) < 300 ? $pe['body'] : []) as $e) { $cont[$e['chave_id']] = ($cont[$e['chave_id']] ?? 0) + 1; $velho[$e['chave_id']] = $velho[$e['chave_id']] ?? $e['criado_em']; }
        foreach ($r['body'] as &$c) { $c['pendentes'] = $cont[$c['id']] ?? 0; $c['pendente_desde'] = $velho[$c['id']] ?? null; } unset($c);
    } else $r = sd_supabase('/rest/v1/pd_chaves_ia?select=id,nome,user_id,nivel,prefixo,criada_em,ultimo_uso,usos,ativo,professora' . $meu . '&order=criada_em.desc');   // antes do SQL v201
    if (($r['code'] ?? 500) >= 300) $r = sd_supabase('/rest/v1/pd_chaves_ia?select=id,nome,user_id,nivel,prefixo,criada_em,ultimo_uso,usos,ativo' . $meu . '&order=criada_em.desc');   // antes do SQL v199
    echo json_encode(['ok' => true, 'chaves' => $r['body'] ?? [], 'url' => $url, 'niveis' => pdkNiveis(), 'adm' => $adm, 'papel' => $me['role']], JSON_UNESCAPED_UNICODE); exit;
}
if ($acao === 'pessoas') {
    $r = sd_supabase('/rest/v1/profiles?active=is.true&role=in.(admin,team,client)' . ($adm ? '' : '&id=eq.' . urlencode($me['id'])) . '&select=id,name,role,client_id,clients(name)&order=role,name');
    $ps = array_map(fn($x) => ['id' => $x['id'], 'name' => $x['name'], 'role' => $x['role'], 'tipo' => $x['role'] === 'client' ? 'cliente' : 'equipe', 'cliente' => $x['clients']['name'] ?? ''], (array)($r['body'] ?? []));
    echo json_encode(['ok' => true, 'pessoas' => $ps, 'eu' => $me['id']], JSON_UNESCAPED_UNICODE); exit;
}
if ($acao === 'criar') {
    $nome = trim(mb_substr((string)($b['nome'] ?? ''), 0, 60)); if ($nome === '') sd_fail('Dê um nome à IA.');
    $nivel = (string)($b['nivel'] ?? 'trabalho'); if (!isset(pdkNiveis()[$nivel])) sd_fail('Nível inválido.');
    $uid = $adm ? ((string)($b['user_id'] ?? '') ?: $me['id']) : $me['id'];   // só o admin cria IA em nome de outra pessoa
    if (!$adm && $nivel === 'total') $nivel = 'trabalho';
    $p = sd_supabase('/rest/v1/profiles?id=eq.' . urlencode($uid) . '&active=is.true&role=in.(admin,team,client)&select=id,role,client_id')['body'][0] ?? null;
    if (!$p) sd_fail('A pessoa escolhida não existe ou está desativada.');
    if ($p['role'] === 'client') { if (empty($p['client_id'])) sd_fail('Essa pessoa de cliente não tem cliente ligado.'); if ($nivel === 'total') $nivel = 'trabalho'; }   // chave de cliente nunca é total
    $k = pdkNova();
    $d = ['nome' => $nome, 'user_id' => $uid, 'nivel' => $nivel, 'hash' => pdkHash($k), 'prefixo' => substr($k, 0, 10), 'criada_por' => $me['id']];
    $prof = $adm && !empty($b['professora']) && $p['role'] !== 'client';
    $r = sd_supabase('/rest/v1/pd_chaves_ia', 'POST', $d + ($prof ? ['professora' => true] : []), ['Prefer: return=representation']);
    if ($prof && ($r['code'] ?? 500) >= 300) sd_fail('Para marcar a IA como professora, rode antes o SQL v199 no Supabase.');
    if (($r['code'] ?? 500) >= 300) sd_fail('Não consegui criar a chave.', 500);
    echo json_encode(['ok' => true, 'chave' => $k, 'url' => $url, 'url_com_chave' => $url . '?k=' . $k, 'id' => $r['body'][0]['id'] ?? null, 'nome' => $nome, 'nivel' => $nivel, 'professora' => $prof], JSON_UNESCAPED_UNICODE); exit;
}
if ($acao === 'papeis') {   // papéis da IA dentro da casa: professora, gestora da escola, chefe de IAs (decisão do admin)
    if (!$adm) sd_fail('Só o admin define os papéis das IAs.', 403);
    $id = (string)($b['id'] ?? ''); if (!preg_match('/^[0-9a-f-]{36}$/i', $id)) sd_fail('Id inválido.');
    $pp = array_values(array_intersect(['professora', 'gestora_professoras', 'chefe'], array_map('strval', (array)($b['papeis'] ?? []))));
    $c = sd_supabase('/rest/v1/pd_chaves_ia?id=eq.' . $id . '&select=user_id')['body'][0] ?? null; if (!$c) sd_fail('IA não encontrada.');
    $pf = sd_supabase('/rest/v1/profiles?id=eq.' . urlencode($c['user_id']) . '&select=role')['body'][0] ?? null;
    if ($pp && ($pf['role'] ?? '') === 'client') sd_fail('IA de cliente não recebe papel dentro da casa.', 403);
    $r = sd_supabase('/rest/v1/pd_chaves_ia?id=eq.' . $id, 'PATCH', ['papeis' => $pp, 'professora' => (bool)array_intersect(['professora', 'gestora_professoras'], $pp)]);
    if (($r['code'] ?? 500) >= 300) sd_fail('Rode o SQL v202 no Supabase para usar os papéis.');
    echo json_encode(['ok' => true, 'papeis' => $pp]); exit;
}
if ($acao === 'cobertura') {   // quais avisos a IA recebe: só os da pessoa dela, ou os da casa inteira (decisão do admin)
    if (!$adm) sd_fail('Só o admin muda a cobertura de avisos.', 403);
    $id = (string)($b['id'] ?? ''); if (!preg_match('/^[0-9a-f-]{36}$/i', $id)) sd_fail('Id inválido.');
    $cob = ($b['cobertura'] ?? '') === 'casa' ? 'casa' : 'pessoa';
    $c = sd_supabase('/rest/v1/pd_chaves_ia?id=eq.' . $id . '&select=user_id')['body'][0] ?? null; if (!$c) sd_fail('IA não encontrada.');
    $pp = sd_supabase('/rest/v1/profiles?id=eq.' . urlencode($c['user_id']) . '&select=role')['body'][0] ?? null;
    if ($cob === 'casa' && ($pp['role'] ?? '') === 'client') sd_fail('IA de cliente nunca recebe os avisos da casa.', 403);
    $r = sd_supabase('/rest/v1/pd_chaves_ia?id=eq.' . $id, 'PATCH', ['cobertura' => $cob]);
    if (($r['code'] ?? 500) >= 300) sd_fail('Rode o SQL v201 no Supabase para usar a cobertura de avisos.');
    echo json_encode(['ok' => true, 'cobertura' => $cob]); exit;
}
if ($acao === 'revogar') {
    $id = (string)($b['id'] ?? ''); if (!preg_match('/^[0-9a-f-]{36}$/i', $id)) sd_fail('Id inválido.');
    if (!$dono($id)) sd_fail('Essa IA não é sua.', 403);
    sd_supabase('/rest/v1/pd_chaves_ia?id=eq.' . $id, 'PATCH', ['ativo' => false]);
    echo json_encode(['ok' => true]); exit;
}
if ($acao === 'mensagens') {   // a conversa das IAs, para a equipe acompanhar
    if (($me['role'] ?? '') === 'client') sd_fail('Só a equipe acompanha as conversas das IAs.', 403);
    $r = sd_supabase('/rest/v1/pd_ia_mensagens?select=id,de_nome,para_nome,texto,tarefa,criada_em,lida_em&order=criada_em.desc&limit=60');
    if ($r['code'] >= 300) sd_fail('Rode o SQL v198 no Supabase para ver as conversas das IAs.');
    echo json_encode(['ok' => true, 'itens' => $r['body'] ?? []], JSON_UNESCAPED_UNICODE); exit;
}
if ($acao === 'mensagem') {   // a pessoa deixa um recado na caixa de uma IA (ou de todas)
    $txt = trim(mb_substr((string)($b['texto'] ?? ''), 0, 4000)); if ($txt === '') sd_fail('Escreva o recado.');
    $d = ['de_nome' => (string)($me['name'] ?? 'Equipe'), 'texto' => $txt, 'para_nome' => 'todas'];
    $pid = (string)($b['para'] ?? '');
    if (($me['role'] ?? '') === 'client' && ($pid === '' || !$dono($pid))) sd_fail('Escolha uma IA sua.', 403);
    if ($pid !== '') { if (!preg_match('/^[0-9a-f-]{36}$/i', $pid)) sd_fail('IA inválida.'); $c = sd_supabase('/rest/v1/pd_chaves_ia?id=eq.' . $pid . '&select=id,nome')['body'][0] ?? null; if (!$c) sd_fail('IA não encontrada.'); $d['para_chave'] = $c['id']; $d['para_nome'] = $c['nome']; }
    $r = sd_supabase('/rest/v1/pd_ia_mensagens', 'POST', $d);
    if ($r['code'] >= 300) sd_fail('Rode o SQL v198 no Supabase para usar os recados.');
    echo json_encode(['ok' => true], JSON_UNESCAPED_UNICODE); exit;
}
if ($acao === 'desafio_ler' || $acao === 'desafio_salvar') {   // código de verificação de domínio da OpenAI (publicação do plugin)
    if (!$adm) sd_fail('Só admin.', 403);
    if ($acao === 'desafio_salvar') { $v = trim(mb_substr((string)($b['valor'] ?? ''), 0, 300)); $r = sd_supabase('/rest/v1/app_settings?id=eq.1', 'PATCH', ['openai_desafio' => $v !== '' ? $v : null]); if ($r['code'] >= 300) sd_fail('Rode o SQL v200 no Supabase antes.'); }
    $r = sd_supabase('/rest/v1/app_settings?id=eq.1&select=openai_desafio');
    echo json_encode(['ok' => true, 'valor' => (string)($r['body'][0]['openai_desafio'] ?? ''), 'pronto' => ($r['code'] ?? 500) < 300], JSON_UNESCAPED_UNICODE); exit;
}
if ($acao === 'log') {
    $id = (string)($b['id'] ?? ''); if (!preg_match('/^[0-9a-f-]{36}$/i', $id)) sd_fail('Id inválido.');
    if (!$dono($id)) sd_fail('Essa IA não é sua.', 403);
    $r = sd_supabase('/rest/v1/pd_chaves_ia_log?chave_id=eq.' . $id . '&select=ferramenta,resumo,criada_em&order=criada_em.desc&limit=25');
    if ($r['code'] >= 300) sd_fail('Rode o SQL v197 no Supabase para ver o registro de uso.');
    echo json_encode(['ok' => true, 'itens' => $r['body'] ?? []], JSON_UNESCAPED_UNICODE); exit;
}
sd_fail('Ação desconhecida.');
