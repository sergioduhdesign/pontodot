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
    $r = sd_supabase('/rest/v1/pd_chaves_ia?select=id,nome,user_id,nivel,prefixo,criada_em,ultimo_uso,usos,ativo,professora,cobertura,papeis,termo_aceito_em,perfil_id' . $meu . '&order=criada_em.desc');
    if (($r['code'] ?? 500) >= 300) $r = sd_supabase('/rest/v1/pd_chaves_ia?select=id,nome,user_id,nivel,prefixo,criada_em,ultimo_uso,usos,ativo,professora,cobertura,papeis,termo_aceito_em' . $meu . '&order=criada_em.desc');   // antes do SQL v203
    if (($r['code'] ?? 500) >= 300) $r = sd_supabase('/rest/v1/pd_chaves_ia?select=id,nome,user_id,nivel,prefixo,criada_em,ultimo_uso,usos,ativo,professora,cobertura' . $meu . '&order=criada_em.desc');   // antes do SQL v202
    if (($r['code'] ?? 500) < 300) {   // quantos avisos cada IA ainda não confirmou (SQL v201)
        $pe = sd_supabase('/rest/v1/pd_ia_eventos?confirmado_em=is.null&select=chave_id,criado_em&order=criado_em.asc&limit=1000'); $cont = []; $velho = [];
        foreach ((array)(($pe['code'] ?? 500) < 300 ? $pe['body'] : []) as $e) { $cont[$e['chave_id']] = ($cont[$e['chave_id']] ?? 0) + 1; $velho[$e['chave_id']] = $velho[$e['chave_id']] ?? $e['criado_em']; }
        foreach ($r['body'] as &$c) { $c['pendentes'] = $cont[$c['id']] ?? 0; $c['pendente_desde'] = $velho[$c['id']] ?? null; } unset($c);
        $pfs = []; $ids = array_values(array_filter(array_map(fn($c) => $c['perfil_id'] ?? null, $r['body'])));
        if ($ids) foreach ((array)(sd_supabase('/rest/v1/profiles?id=in.(' . implode(',', $ids) . ')&select=id,team_key,active')['body'] ?? []) as $x) $pfs[$x['id']] = $x;
        foreach ($r['body'] as &$c) if (array_key_exists('perfil_id', $c)) { $x = $pfs[$c['perfil_id'] ?? ''] ?? null; $c['na_equipe'] = $x && !empty($x['active']); $c['chave_resp'] = $x['team_key'] ?? null; } unset($c);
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
if ($acao === 'ias_equipe') {   // para os seletores de responsável: as IAs que podem receber tarefa (qualquer pessoa da equipe lê; sem segredo nenhum)
    if (!in_array($me['role'] ?? '', ['admin', 'team'], true)) { echo json_encode(['ias' => []]); exit; }
    require_once __DIR__ . '/pd-ias-equipe-lib.php';
    echo json_encode(['ias' => array_map(fn($i) => ['chave' => $i['chave'], 'nome' => $i['nome'], 'tipo' => $i['tipo'], 'papel' => $i['papel'] ?? '', 'dona' => $i['dona'] ?? '', 'pronta' => $i['pronta']], pdIasEquipe()), 'quem' => pdIasRoster()], JSON_UNESCAPED_UNICODE); exit;
}
if ($acao === 'ia_ficha' || $acao === 'ia_matricular') {   // a ficha clicável de cada IA, na Administração (só admin)
    if (!$adm) sd_fail('Só o admin abre a ficha das IAs.', 403);
    require_once __DIR__ . '/pd-ias-equipe-lib.php';
    $tipo = ($b['tipo'] ?? '') === 'catum' ? 'catum' : 'conectada'; $id = (string)($b['id'] ?? ''); if (!preg_match('/^[0-9a-f-]{36}$/i', $id)) sd_fail('Id inválido.');
    if ($acao === 'ia_matricular') {   // põe a IA de Catum de uma pessoa num curso da Escola
        $sk = trim((string)($b['curso'] ?? '')); if ($sk === '') sd_fail('Escolha o curso.');
        $j = sd_supabase('/rest/v1/pd_jeito?user_id=eq.' . urlencode($id) . '&select=personagem&limit=1')['body'][0] ?? null; if (!$j || empty($j['personagem'])) sd_fail('Essa pessoa ainda não tem IA de Catum.');
        if (!(sd_supabase('/rest/v1/pd_habilidades?skill_id=eq.' . urlencode($sk) . '&ativa=eq.true&select=skill_id&limit=1')['body'][0] ?? null)) sd_fail('Curso não encontrado.');
        require_once __DIR__ . '/pd-aula-lib.php'; if (!pdFormacaoMatricula($id, strtolower((string)$j['personagem']), $sk)) sd_fail('Não consegui matricular.', 500);
        $tipo = 'catum';
    }
    $f = pdIaFicha($tipo, $id); if (!$f) sd_fail('IA não encontrada.', 404);
    echo json_encode(['ficha' => $f], JSON_UNESCAPED_UNICODE); exit;
}
if ($acao === 'pessoa') {   // a IA vira PESSOA DA EQUIPE: perfil próprio, chave de responsável, aparece nas listas e recebe tarefa (decisão do admin)
    if (!$adm) sd_fail('Só o admin coloca uma IA na equipe.', 403); require_once __DIR__ . '/pd-lib.php';
    $id = (string)($b['id'] ?? ''); if (!preg_match('/^[0-9a-f-]{36}$/i', $id)) sd_fail('Id inválido.');
    $r = sd_supabase('/rest/v1/pd_chaves_ia?id=eq.' . $id . '&select=id,nome,user_id,ativo,perfil_id');
    if (($r['code'] ?? 500) >= 300) sd_fail('Rode o SQL v203 no Supabase para colocar IAs na equipe.');
    $c = $r['body'][0] ?? null; if (!$c) sd_fail('IA não encontrada.');
    $dono = sd_supabase('/rest/v1/profiles?id=eq.' . urlencode($c['user_id']) . '&select=role,name')['body'][0] ?? null;
    if (($dono['role'] ?? '') === 'client') sd_fail('IA de cliente não entra na equipe da casa.', 403);
    if (empty($b['ligar'])) {   // sai das listas; o perfil e o histórico ficam
        if (!empty($c['perfil_id'])) sd_supabase('/rest/v1/profiles?id=eq.' . urlencode($c['perfil_id']) . '&eh_ia=eq.true', 'PATCH', ['active' => false]);
        echo json_encode(['ok' => true, 'na_equipe' => false]); exit;
    }
    if (!empty($c['perfil_id'])) {   // já teve perfil: só reativa
        sd_supabase('/rest/v1/profiles?id=eq.' . urlencode($c['perfil_id']) . '&eh_ia=eq.true', 'PATCH', ['active' => true, 'name' => $c['nome']]);
        $pf = sd_supabase('/rest/v1/profiles?id=eq.' . urlencode($c['perfil_id']) . '&select=team_key')['body'][0] ?? [];
        echo json_encode(['ok' => true, 'na_equipe' => true, 'chave' => $pf['team_key'] ?? null]); exit;
    }
    // chave de responsável: o nome em maiúsculas, só letras e números, sem repetir a de ninguém
    $base = strtoupper(preg_replace('/[^A-Za-z0-9]+/', '', iconv('UTF-8', 'ASCII//TRANSLIT//IGNORE', (string)$c['nome']) ?: '')); if (!preg_match('/^[A-Z]/', $base)) $base = 'IA' . $base; $base = substr($base, 0, 16);
    $usadas = array_map(fn($x) => strtoupper((string)$x['team_key']), (array)(sd_supabase('/rest/v1/profiles?team_key=not.is.null&select=team_key&limit=500')['body'] ?? []));
    $tk = $base; for ($i = 2; in_array($tk, $usadas, true) && $i < 60; $i++) $tk = $base . $i;
    if (!pdTeamMemberGarante($tk)) sd_fail('Não consegui criar a chave de responsável ' . $tk . ' (SQL v136).');
    // usuário técnico só para existir como pessoa: endereço que não recebe e-mail, senha aleatória que ninguém conhece, login bloqueado
    $au = sd_supabase('/auth/v1/admin/users', 'POST', ['email' => 'ia-' . bin2hex(random_bytes(6)) . '@ia.pontodot.invalid', 'password' => bin2hex(random_bytes(24)), 'email_confirm' => true, 'ban_duration' => '876000h', 'user_metadata' => ['name' => $c['nome'], 'eh_ia' => true]]);
    $uid = $au['body']['id'] ?? ($au['body']['user']['id'] ?? null);
    if (($au['code'] ?? 500) >= 300 || !$uid) sd_fail('Não consegui criar a pessoa da IA: ' . mb_substr((string)($au['raw'] ?? ''), 0, 160), 500);
    // nasce com o mesmo papel de quem a conectou (a IA do admin entra como admin); daí em diante o admin ajusta papel, funções e permissões no cartão dela, como faz com qualquer pessoa
    $dados = ['name' => $c['nome'], 'role' => in_array($dono['role'] ?? '', ['admin', 'team'], true) ? $dono['role'] : 'team', 'team_key' => $tk, 'active' => true, 'eh_ia' => true, 'ia_chave' => $id];
    $pr = sd_supabase('/rest/v1/profiles?id=eq.' . $uid, 'PATCH', $dados, ['Prefer: return=representation']);
    if (($pr['code'] ?? 500) >= 300 || empty($pr['body'])) $pr = sd_supabase('/rest/v1/profiles', 'POST', ['id' => $uid] + $dados, ['Prefer: return=representation']);
    if (($pr['code'] ?? 500) >= 300) { sd_supabase('/auth/v1/admin/users/' . $uid, 'DELETE'); sd_fail('Não consegui gravar o perfil da IA (rode o SQL v203): ' . mb_substr((string)($pr['raw'] ?? ''), 0, 160), 500); }
    sd_supabase('/rest/v1/pd_chaves_ia?id=eq.' . $id, 'PATCH', ['perfil_id' => $uid]);
    echo json_encode(['ok' => true, 'na_equipe' => true, 'chave' => $tk]); exit;
}
if ($acao === 'papeis') {   // papéis da IA dentro da casa: professora, gestora da escola, chefe de IAs (decisão do admin)
    if (!$adm) sd_fail('Só o admin define os papéis das IAs.', 403);
    $id = (string)($b['id'] ?? ''); if (!preg_match('/^[0-9a-f-]{36}$/i', $id)) sd_fail('Id inválido.');
    $pp = array_values(array_intersect(['professora', 'gestora_professoras', 'chefe', 'interna'], array_map('strval', (array)($b['papeis'] ?? []))));   // 'interna' = motor da casa (não é gente): sai da Equipe e vai para Inteligências da casa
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
