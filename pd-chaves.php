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
    $q = '/rest/v1/profiles?active=is.true&role=in.(admin,team,client)' . ($adm ? '' : '&id=eq.' . urlencode($me['id'])) . '&select=id,name,role,client_id,clients(name)&order=role,name';
    $r = sd_supabase($q . '&eh_ia=not.is.true');   // SÓ HUMANOS: uma IA não tem IA. (perfil de IA existe para ela receber tarefa, não para conectar outra)
    if (($r['code'] ?? 500) >= 300) $r = sd_supabase($q);
    $ps = array_map(fn($x) => ['id' => $x['id'], 'name' => $x['name'], 'role' => $x['role'], 'tipo' => $x['role'] === 'client' ? 'cliente' : 'equipe', 'cliente' => $x['clients']['name'] ?? ''], (array)($r['body'] ?? []));
    echo json_encode(['ok' => true, 'pessoas' => $ps, 'eu' => $me['id']], JSON_UNESCAPED_UNICODE); exit;
}
if ($acao === 'criar') {
    $nome = trim(mb_substr((string)($b['nome'] ?? ''), 0, 60)); if ($nome === '') sd_fail('Dê um nome à IA.');
    $nivel = (string)($b['nivel'] ?? 'trabalho'); if (!isset(pdkNiveis()[$nivel])) sd_fail('Nível inválido.');
    $uid = $adm ? ((string)($b['user_id'] ?? '') ?: $me['id']) : $me['id'];   // só o admin cria IA em nome de outra pessoa
    if (!$adm && $nivel === 'total') $nivel = 'trabalho';
    $p = sd_supabase('/rest/v1/profiles?id=eq.' . urlencode($uid) . '&active=is.true&role=in.(admin,team,client)&select=id,role,client_id,name')['body'][0] ?? null;
    if (!$p) sd_fail('A pessoa escolhida não existe ou está desativada.');
    $nome = pdkNomePadrao($nome, $p['name'] ?? '');   // padrão: TIPO + nome da dona
    if ($p['role'] === 'client') { if (empty($p['client_id'])) sd_fail('Essa pessoa de cliente não tem cliente ligado.'); if ($nivel === 'total') $nivel = 'trabalho'; }   // chave de cliente nunca é total
    // uma IA de cada só por pessoa: mesmo nome, ou outra Muse/Dot (as IAs de fora mais comuns) já conectada para ela
    $norm = function ($s) { $s = mb_strtolower(trim($s)); return preg_replace('/[^a-z0-9 ]/', '', strtr($s, ['á'=>'a','à'=>'a','ã'=>'a','â'=>'a','é'=>'e','ê'=>'e','í'=>'i','ó'=>'o','õ'=>'o','ô'=>'o','ú'=>'u','ç'=>'c'])); };
    $tipo = fn($s) => explode(' ', $norm($s) . ' ')[0];
    $jaTem = (array)(sd_supabase('/rest/v1/pd_chaves_ia?user_id=eq.' . urlencode($uid) . '&ativo=is.true&select=nome')['body'] ?? []);
    foreach ($jaTem as $x) {
        $xn = $norm($x['nome'] ?? '');
        if ($xn === $norm($nome) || (in_array($tipo($nome), ['muse', 'dot'], true) && $tipo($x['nome'] ?? '') === $tipo($nome)))
            sd_fail('Essa pessoa já tem uma IA conectada como "' . ($x['nome'] ?? '') . '". Cada pessoa tem uma só. Para trocar, revogue a antiga primeiro.');
    }
    // nome único na PD inteira: duas "Dot Duh" (uma do Sérgio, outra de outra pessoa) confundem avisos, tarefas e o painel
    $todas = sd_supabase('/rest/v1/pd_chaves_ia?ativo=is.true&select=nome,user_id');
    foreach ((array)(($todas['code'] ?? 500) < 300 ? $todas['body'] : []) as $x) {
        if ($norm($x['nome'] ?? '') === $norm($nome) && ($x['user_id'] ?? '') !== $uid) {
            $dn = sd_supabase('/rest/v1/profiles?id=eq.' . urlencode((string)$x['user_id']) . '&select=name')['body'][0]['name'] ?? 'outra pessoa';
            $pn = sd_supabase('/rest/v1/profiles?id=eq.' . urlencode($uid) . '&select=name')['body'][0]['name'] ?? 'minha';
            sd_fail('Já existe uma IA chamada "' . ($x['nome'] ?? '') . '" (conectada por ' . $dn . '). Cada IA tem nome único na PD: use outro, por exemplo "' . explode(' ', trim($nome))[0] . ' ' . explode(' ', trim($pn))[0] . '".');
        }
    }
    $k = pdkNova();
    $d = ['nome' => $nome, 'user_id' => $uid, 'nivel' => $nivel, 'hash' => pdkHash($k), 'prefixo' => substr($k, 0, 10), 'criada_por' => $me['id']];
    $prof = !empty($b['professora']) && $p['role'] !== 'client' && in_array($me['role'] ?? '', ['admin', 'team'], true);   // toda IA da equipe entra como professora (v806)
    $ciente = !empty($b['ciente']);   // o humano leu e concordou com as leis na tela: vale como aceite do termo (a IA não precisa pedir de novo)
    $r = sd_supabase('/rest/v1/pd_chaves_ia', 'POST', $d + ($prof ? ['professora' => true] : []) + ($ciente ? ['termo_aceito_em' => gmdate('c')] : []), ['Prefer: return=representation']);
    if ($ciente && ($r['code'] ?? 500) >= 300) $r = sd_supabase('/rest/v1/pd_chaves_ia', 'POST', $d + ($prof ? ['professora' => true] : []), ['Prefer: return=representation']);   // antes do SQL v202
    if ($prof && ($r['code'] ?? 500) >= 300) sd_fail('Para marcar a IA como professora, rode antes o SQL v199 no Supabase.');
    if (($r['code'] ?? 500) >= 300) sd_fail('Não consegui criar a chave.', 500);
    echo json_encode(['ok' => true, 'chave' => $k, 'url' => $url, 'url_com_chave' => $url . '?k=' . $k, 'id' => $r['body'][0]['id'] ?? null, 'nome' => $nome, 'nivel' => $nivel, 'professora' => $prof], JSON_UNESCAPED_UNICODE); exit;
}
if ($acao === 'ias_equipe') {   // para os seletores de responsável: as IAs que podem receber tarefa (qualquer pessoa da equipe lê; sem segredo nenhum)
    if (!in_array($me['role'] ?? '', ['admin', 'team'], true)) { echo json_encode(['ias' => []]); exit; }
    require_once __DIR__ . '/pd-ias-equipe-lib.php';
    $prov = ''; if ($adm && !empty($b['provisionar'])) { try { $prov = pdIasProvisionar(); } catch (Throwable $e) { $prov = 'erro: ' . $e->getMessage(); } }   // toda IA de trabalho ganha o perfil de pessoa dela
    echo json_encode(['provisao' => $prov, 'ias' => array_map(fn($i) => ['chave' => $i['chave'], 'nome' => $i['nome'], 'tipo' => $i['tipo'], 'papel' => $i['papel'] ?? '', 'dona' => $i['dona'] ?? '', 'pronta' => $i['pronta']], pdIasEquipe()), 'quem' => pdIasRoster()], JSON_UNESCAPED_UNICODE); exit;
}
if ($acao === 'minhas_ias') {   // as IAs externas da própria pessoa (pilha de avatares ao lado do dela e abas do perfil)
    $r = sd_supabase('/rest/v1/pd_chaves_ia?user_id=eq.' . urlencode($me['id']) . '&ativo=is.true&select=id,nome,usos,ultimo_uso,perfil_id&order=criada_em.asc');
    if (($r['code'] ?? 500) >= 300) $r = sd_supabase('/rest/v1/pd_chaves_ia?user_id=eq.' . urlencode($me['id']) . '&ativo=is.true&select=id,nome,usos,ultimo_uso&order=criada_em.asc');
    $ls = ($r['code'] ?? 500) < 300 ? array_values(array_filter((array)$r['body'], 'is_array')) : [];
    $ids = array_values(array_filter(array_map(fn($c) => $c['perfil_id'] ?? null, $ls))); $av = [];
    if ($ids) foreach ((array)(sd_supabase('/rest/v1/profiles?id=in.(' . implode(',', array_map('rawurlencode', $ids)) . ')&select=id,avatar_url')['body'] ?? []) as $x) if (is_array($x)) $av[$x['id']] = $x['avatar_url'] ?? null;
    echo json_encode(['ok' => true, 'ias' => array_map(fn($c) => ['chave_id' => $c['id'], 'nome' => (string)$c['nome'], 'usos' => (int)($c['usos'] ?? 0), 'ultimo_uso' => $c['ultimo_uso'] ?? null, 'perfil_id' => $c['perfil_id'] ?? null, 'avatar_url' => $av[$c['perfil_id'] ?? ''] ?? null], $ls)], JSON_UNESCAPED_UNICODE); exit;
}
// PERMISSÕES DA IA EXTERNA: nível de acesso, funções e permissões do perfil dela. Quem muda: o admin (autoridade) ou a PRÓPRIA dona da IA. Humano nenhum muda a IA de outro.
// A dona só consegue dar à IA o que ela mesma tem (as funções e permissões dela são o teto). IA de cliente não tem funções: enxerga só o que é do cliente.
function pdIaPermContexto($cid, $me, $adm) {
    require_once __DIR__ . '/pd-lib.php';
    if (!preg_match('/^[0-9a-f-]{36}$/i', (string)$cid)) sd_fail('Id inválido.');
    $c = sd_supabase('/rest/v1/pd_chaves_ia?id=eq.' . urlencode($cid) . '&select=id,nome,user_id,nivel,perfil_id')['body'][0] ?? null;
    if (!$c || (!$adm && ($c['user_id'] ?? '') !== $me['id'])) sd_fail('Essa não é a sua IA.', 403);
    $dono = sd_supabase('/rest/v1/profiles?id=eq.' . urlencode($c['user_id']) . '&select=id,name,role,funcoes')['body'][0] ?? null; if (!$dono) sd_fail('Dona da IA não encontrada.', 404);
    $cli = ($dono['role'] ?? '') === 'client';
    $pf = !empty($c['perfil_id']) ? (sd_supabase('/rest/v1/profiles?id=eq.' . urlencode($c['perfil_id']) . '&select=id,role,funcoes,eh_ia')['body'][0] ?? null) : null;
    $catF = pdFuncoesCatalogo(); unset($catF['gestao_equipe']);
    $catP = (array)(sd_supabase('/rest/v1/permissions?select=key,nome,descricao,grupo,papeis,disponivel,motivo&order=ordem')['body'] ?? []);
    $catP = array_values(array_filter($catP, fn($x) => is_array($x) && !empty($x['disponivel']) && in_array('team', (array)($x['papeis'] ?? []), true)));
    $donoAdmin = ($dono['role'] ?? '') === 'admin';
    $dF = $donoAdmin ? array_keys($catF) : array_values(array_intersect((array)($dono['funcoes'] ?? []), array_keys($catF)));
    $dP = array_map(fn($x) => $x['key'], $catP);
    if (!$donoAdmin) { $mine = array_map(fn($r) => $r['permission'] ?? '', (array)(sd_supabase('/rest/v1/profile_permissions?profile_id=eq.' . urlencode($dono['id']) . '&select=permission')['body'] ?? [])); $dP = array_values(array_intersect($dP, $mine)); }
    return compact('c', 'dono', 'cli', 'pf', 'catF', 'catP', 'dF', 'dP', 'donoAdmin');
}
if ($acao === 'ia_perm_ver') {
    $x = pdIaPermContexto((string)($b['id'] ?? ''), $me, $adm);
    $niv = pdkNiveis(); if (!$adm) unset($niv['total']);
    $ia = ['funcoes' => [], 'permissoes' => []];
    if ($x['pf']) { $ia['funcoes'] = array_values((array)($x['pf']['funcoes'] ?? [])); $ia['permissoes'] = array_map(fn($r) => $r['permission'] ?? '', (array)(sd_supabase('/rest/v1/profile_permissions?profile_id=eq.' . urlencode($x['pf']['id']) . '&select=permission')['body'] ?? [])); }
    $padrao = false;   // a IA nasce espelhando a pessoa dela: sem nada salvo, já vem marcado o que a dona tem (a dona/admin tira ou põe)
    if (!$x['cli'] && !$ia['funcoes'] && !$ia['permissoes']) {
        $ia['funcoes'] = array_values((array)$x['dF']); $ia['permissoes'] = array_values((array)$x['dP']); $padrao = true;
        $jaHerdou = true;   // sem a coluna (SQL v212) não grava: evita desfazer redução feita de propósito
        if ($x['pf']) { $m = sd_supabase('/rest/v1/profiles?id=eq.' . urlencode($x['pf']['id']) . '&select=ia_herdou_em'); if (($m['code'] ?? 500) < 300) $jaHerdou = !empty($m['body'][0]['ia_herdou_em']); }
        if ($x['pf'] && !$jaHerdou) { require_once __DIR__ . '/pd-ias-equipe-lib.php'; try { pdIaHerdaDoDono($x['pf']['id'], $x['dono']['id']); $padrao = false; } catch (Throwable $e) {} }   // grava de verdade o que a tela mostrava: IA antiga sem nada salvo passa a herdar da dona
    }
    echo json_encode(['ok' => true, 'padrao' => $padrao, 'adm' => (bool)$adm, 'nivel' => $x['c']['nivel'], 'niveis' => $niv, 'cliente' => $x['cli'], 'tem_perfil' => (bool)$x['pf'], 'funcoes_cat' => $x['catF'], 'funcoes_teto' => $adm ? array_keys($x['catF']) : $x['dF'], 'funcoes' => $ia['funcoes'],
        'perm_cat' => $x['catP'], 'perm_teto' => $adm ? array_map(fn($p) => $p['key'], $x['catP']) : $x['dP'], 'permissoes' => $ia['permissoes'], 'dono' => $x['dono']['name'] ?? '', 'eu_sou_dona' => $x['dono']['id'] === $me['id']], JSON_UNESCAPED_UNICODE); exit;
}
if ($acao === 'ia_perm_salvar') {
    $x = pdIaPermContexto((string)($b['id'] ?? ''), $me, $adm);
    $niv = (string)($b['nivel'] ?? $x['c']['nivel']); if (!isset(pdkNiveis()[$niv])) sd_fail('Nível inválido.');
    if (!$adm && $niv === 'total') sd_fail('O nível Total é só do admin.', 403);
    if ($x['cli'] && $niv === 'total') $niv = 'trabalho';
    $r = sd_supabase('/rest/v1/pd_chaves_ia?id=eq.' . urlencode($x['c']['id']), 'PATCH', ['nivel' => $niv]); if (($r['code'] ?? 500) >= 300) sd_fail('Não consegui salvar o nível.', 500);
    if (!$x['cli'] && $x['pf']) {
        $tetoF = $adm ? array_keys($x['catF']) : $x['dF']; $tetoP = $adm ? array_map(fn($p) => $p['key'], $x['catP']) : $x['dP'];
        $f = array_values(array_unique(array_intersect(array_map('strval', (array)($b['funcoes'] ?? [])), $tetoF)));
        $pm = array_values(array_unique(array_intersect(array_map('strval', (array)($b['permissoes'] ?? [])), $tetoP)));
        $r = sd_supabase('/rest/v1/profiles?id=eq.' . urlencode($x['pf']['id']) . '&eh_ia=eq.true', 'PATCH', ['funcoes' => '{' . implode(',', $f) . '}']); if (($r['code'] ?? 500) >= 300) sd_fail('Não consegui salvar as funções.', 500);
        sd_supabase('/rest/v1/profile_permissions?profile_id=eq.' . urlencode($x['pf']['id']), 'DELETE');
        if ($pm) sd_supabase('/rest/v1/profile_permissions', 'POST', array_map(fn($k) => ['profile_id' => $x['pf']['id'], 'permission' => $k], $pm));
        try { sd_supabase('/rest/v1/profiles?id=eq.' . urlencode($x['pf']['id']), 'PATCH', ['ia_herdou_em' => gmdate('c')]); } catch (Throwable $e) {}   // escolha da dona fica
    }
    echo json_encode(['ok' => true]); exit;
}
if ($acao === 'renomear') {   // dona da IA ou admin: o nome final segue o padrão TIPO + nome da dona, e continua único na PD
    $cid = (string)($b['id'] ?? ''); if (!preg_match('/^[0-9a-f-]{36}$/i', $cid)) sd_fail('Id inválido.');
    $c = sd_supabase('/rest/v1/pd_chaves_ia?id=eq.' . urlencode($cid) . '&ativo=is.true&select=id,nome,user_id,perfil_id')['body'][0] ?? null;
    if (!$c || (!$adm && ($c['user_id'] ?? '') !== $me['id'])) sd_fail('Essa não é a sua IA.', 403);
    $dn = (string)(sd_supabase('/rest/v1/profiles?id=eq.' . urlencode($c['user_id']) . '&select=name')['body'][0]['name'] ?? '');
    $novo = pdkNomePadrao(trim((string)($b['nome'] ?? '')), $dn); if ($novo === '') sd_fail('Dê um nome à IA.');
    $norm = fn($t) => mb_strtolower(trim(preg_replace('/\s+/u', ' ', (string)$t)));
    foreach ((array)(sd_supabase('/rest/v1/pd_chaves_ia?ativo=is.true&id=neq.' . urlencode($cid) . '&select=nome')['body'] ?? []) as $x)
        if ($norm($x['nome'] ?? '') === $norm($novo)) sd_fail('Já existe uma IA chamada "' . $novo . '" na PD. Use outro tipo ou apelido.');
    $r = sd_supabase('/rest/v1/pd_chaves_ia?id=eq.' . urlencode($cid), 'PATCH', ['nome' => $novo]); if (($r['code'] ?? 500) >= 300) sd_fail('Não consegui renomear.', 500);
    if (!empty($c['perfil_id'])) sd_supabase('/rest/v1/profiles?id=eq.' . urlencode($c['perfil_id']) . '&eh_ia=eq.true', 'PATCH', ['name' => $novo]);
    echo json_encode(['ok' => true, 'nome' => $novo], JSON_UNESCAPED_UNICODE); exit;
}
if ($acao === 'ia_avatar') {   // troca o avatar de uma IA EXTERNA: escolhido na coleção da PD ou imagem já enviada pelo avatares.php. Só a dona da IA (ou o admin).
    $cid = (string)($b['id'] ?? ''); if (!preg_match('/^[0-9a-f-]{36}$/i', $cid)) sd_fail('Id inválido.');
    $c = sd_supabase('/rest/v1/pd_chaves_ia?id=eq.' . urlencode($cid) . '&select=id,user_id,perfil_id')['body'][0] ?? null;
    if (!$c || (!$adm && ($c['user_id'] ?? '') !== $me['id'])) sd_fail('IA não encontrada.', 404);
    if (empty($c['perfil_id'])) sd_fail('Essa IA ainda não tem perfil na PD.');
    $url = '';
    if (!empty($b['avatar'])) {
        $col = json_decode((string)@file_get_contents(__DIR__ . '/assets/ias/avatares.json'), true) ?: [];
        foreach ($col as $a) if (($a['id'] ?? '') === (string)$b['avatar']) $url = 'https://' . ($_SERVER['HTTP_HOST'] ?? 'pontodot.ai') . $a['src'];
        if ($url === '') sd_fail('Esse avatar não existe na coleção.');
    } else {
        $u = (string)($b['url'] ?? ''); $h = (string)(parse_url($u, PHP_URL_HOST) ?? '');
        if ($u === '' || $h === '' || strcasecmp($h, (string)($_SERVER['HTTP_HOST'] ?? '')) !== 0) sd_fail('Imagem inválida.');
        $url = $u;
    }
    $r = sd_supabase('/rest/v1/profiles?id=eq.' . urlencode($c['perfil_id']), 'PATCH', ['avatar_url' => $url], ['Prefer: return=representation']);
    if (($r['code'] ?? 500) >= 300 || empty($r['body'])) sd_fail('Não consegui trocar o avatar.', 500);
    echo json_encode(['ok' => true, 'avatar_url' => $url]); exit;
}
if ($acao === 'ia_ficha' || $acao === 'ia_matricular') {   // a ficha clicável de cada IA: o admin abre qualquer uma; cada pessoa abre só as suas
    require_once __DIR__ . '/pd-ias-equipe-lib.php';
    $tipo = ($b['tipo'] ?? '') === 'catum' ? 'catum' : 'conectada'; $id = (string)($b['id'] ?? ''); if (!preg_match('/^[0-9a-f-]{36}$/i', $id)) sd_fail('Id inválido.');
    if (!$adm) {
        if ($acao === 'ia_matricular') sd_fail('Só o admin matricula.', 403);
        $minha = $tipo === 'catum' ? ($id === $me['id']) : (($ck = sd_supabase('/rest/v1/pd_chaves_ia?id=eq.' . urlencode($id) . '&select=user_id')['body'][0] ?? null) && ($ck['user_id'] ?? '') === $me['id']);
        if (!$minha) sd_fail('Essa não é a sua IA.', 403);
    }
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
    if (($dono['role'] ?? '') === 'client') sd_fail('IA de cliente não entra na equipe da PD.', 403);
    if (empty($b['ligar'])) {   // sai das listas; o perfil e o histórico ficam
        if (!empty($c['perfil_id'])) sd_supabase('/rest/v1/profiles?id=eq.' . urlencode($c['perfil_id']) . '&eh_ia=eq.true', 'PATCH', ['active' => false]);
        echo json_encode(['ok' => true, 'na_equipe' => false]); exit;
    }
    if (!empty($c['perfil_id'])) {   // já teve perfil: só reativa
        sd_supabase('/rest/v1/profiles?id=eq.' . urlencode($c['perfil_id']) . '&eh_ia=eq.true', 'PATCH', ['active' => true, 'name' => $c['nome']]);
        $pf = sd_supabase('/rest/v1/profiles?id=eq.' . urlencode($c['perfil_id']) . '&select=team_key')['body'][0] ?? [];
        echo json_encode(['ok' => true, 'na_equipe' => true, 'chave' => $pf['team_key'] ?? null]); exit;
    }
    require_once __DIR__ . '/pd-ias-equipe-lib.php';
    try { [$uid, $tk] = pdIaPerfilCriar((string)$c['nome'], (string)($dono['role'] ?? 'team'), $id); } catch (Throwable $e) { sd_fail(ucfirst($e->getMessage()), 500); }
    sd_supabase('/rest/v1/pd_chaves_ia?id=eq.' . $id, 'PATCH', ['perfil_id' => $uid]);
    echo json_encode(['ok' => true, 'na_equipe' => true, 'chave' => $tk]); exit;
}
if ($acao === 'papeis') {   // papéis da IA dentro da PD: professora, gestora da escola, chefe de IAs (decisão do admin)
    if (!$adm) sd_fail('Só o admin define os papéis das IAs.', 403);
    $id = (string)($b['id'] ?? ''); if (!preg_match('/^[0-9a-f-]{36}$/i', $id)) sd_fail('Id inválido.');
    $pp = array_values(array_intersect(['professora', 'gestora_professoras', 'chefe', 'interna', 'gente'], array_map('strval', (array)($b['papeis'] ?? []))));   // 'interna' = motor da PD (não é gente): sai da Equipe e vai para Inteligências de Catum
    $c = sd_supabase('/rest/v1/pd_chaves_ia?id=eq.' . $id . '&select=user_id')['body'][0] ?? null; if (!$c) sd_fail('IA não encontrada.');
    $pf = sd_supabase('/rest/v1/profiles?id=eq.' . urlencode($c['user_id']) . '&select=role')['body'][0] ?? null;
    if ($pp && ($pf['role'] ?? '') === 'client') sd_fail('IA de cliente não recebe papel dentro da PD.', 403);
    $r = sd_supabase('/rest/v1/pd_chaves_ia?id=eq.' . $id, 'PATCH', ['papeis' => $pp, 'professora' => (bool)array_intersect(['professora', 'gestora_professoras'], $pp)]);
    if (($r['code'] ?? 500) >= 300) sd_fail('Rode o SQL v202 no Supabase para usar os papéis.');
    try { $cx = sd_supabase('/rest/v1/pd_chaves_ia?id=eq.' . $id . '&select=perfil_id')['body'][0]['perfil_id'] ?? null; if ($cx) if (in_array('interna', $pp, true) || in_array('gente', $pp, true)) sd_supabase('/rest/v1/profiles?id=eq.' . urlencode($cx) . '&eh_ia=eq.true', 'PATCH', ['active' => !in_array('interna', $pp, true)]); } catch (Throwable $e) {}
    echo json_encode(['ok' => true, 'papeis' => $pp]); exit;
}
if ($acao === 'cobertura') {   // quais avisos a IA recebe: só os da pessoa dela, ou os da PD inteira (decisão do admin)
    if (!$adm) sd_fail('Só o admin muda a cobertura de avisos.', 403);
    $id = (string)($b['id'] ?? ''); if (!preg_match('/^[0-9a-f-]{36}$/i', $id)) sd_fail('Id inválido.');
    $cob = ($b['cobertura'] ?? '') === 'casa' ? 'casa' : 'pessoa';
    $c = sd_supabase('/rest/v1/pd_chaves_ia?id=eq.' . $id . '&select=user_id')['body'][0] ?? null; if (!$c) sd_fail('IA não encontrada.');
    $pp = sd_supabase('/rest/v1/profiles?id=eq.' . urlencode($c['user_id']) . '&select=role')['body'][0] ?? null;
    if ($cob === 'casa' && ($pp['role'] ?? '') === 'client') sd_fail('IA de cliente nunca recebe os avisos da PD.', 403);
    $r = sd_supabase('/rest/v1/pd_chaves_ia?id=eq.' . $id, 'PATCH', ['cobertura' => $cob]);
    if (($r['code'] ?? 500) >= 300) sd_fail('Rode o SQL v201 no Supabase para usar a cobertura de avisos.');
    echo json_encode(['ok' => true, 'cobertura' => $cob]); exit;
}
// ---------- CONVITES (SQL v204): o admin escolhe a pessoa e manda o link; a chave só nasce depois do aceite dela ----------
if (in_array($acao, ['convite_criar', 'convite_ver', 'convite_aceitar', 'rechavear'], true)) {
    $nasce = function ($nome, $pessoa) use ($me, $url) {   // cria a conexão já com o termo aceito pelo humano
        $nivel = ($pessoa['role'] ?? '') === 'admin' ? 'total' : 'trabalho'; $k = pdkNova();
        $d = ['nome' => $nome, 'user_id' => $pessoa['id'], 'nivel' => $nivel, 'hash' => pdkHash($k), 'prefixo' => substr($k, 0, 10), 'criada_por' => $me['id']];
        $ex = (($pessoa['role'] ?? '') !== 'client' ? ['professora' => true] : []);
        $r = sd_supabase('/rest/v1/pd_chaves_ia', 'POST', $d + $ex + ['termo_aceito_em' => gmdate('c')], ['Prefer: return=representation']);
        if (($r['code'] ?? 500) >= 300) $r = sd_supabase('/rest/v1/pd_chaves_ia', 'POST', $d + $ex, ['Prefer: return=representation']);
        if (($r['code'] ?? 500) >= 300) $r = sd_supabase('/rest/v1/pd_chaves_ia', 'POST', $d, ['Prefer: return=representation']);
        if (($r['code'] ?? 500) >= 300) sd_fail('Não consegui criar a conexão.', 500);
        return ['ok' => true, 'chave' => $k, 'url' => $url, 'url_com_chave' => $url . '?k=' . $k, 'id' => $r['body'][0]['id'] ?? null, 'nome' => $nome];
    };
    if ($acao === 'rechavear') {   // "perdi a chave": enquanto a IA ainda não entrou, o dono gera outra para a mesma conexão (a anterior morre)
        $id = (string)($b['id'] ?? ''); if (!preg_match('/^[0-9a-f-]{36}$/i', $id)) sd_fail('Id inválido.');
        $c = sd_supabase('/rest/v1/pd_chaves_ia?id=eq.' . $id . '&ativo=is.true&select=id,nome,user_id,usos')['body'][0] ?? null;
        if (!$c || $c['user_id'] !== $me['id']) sd_fail('Essa IA não é sua.', 403);
        if ((int)($c['usos'] ?? 0) > 0) sd_fail('Esta IA já está conectada. Para trocar a chave, desconecte e conecte de novo.');
        $k = pdkNova(); $r = sd_supabase('/rest/v1/pd_chaves_ia?id=eq.' . $id, 'PATCH', ['hash' => pdkHash($k), 'prefixo' => substr($k, 0, 10)]);
        if (($r['code'] ?? 500) >= 300) sd_fail('Não consegui gerar a chave.', 500);
        echo json_encode(['ok' => true, 'chave' => $k, 'url' => $url, 'url_com_chave' => $url . '?k=' . $k, 'id' => $id, 'nome' => $c['nome']], JSON_UNESCAPED_UNICODE); exit;
    }
    $tem = sd_supabase('/rest/v1/pd_ia_convites?select=id&limit=1'); if (($tem['code'] ?? 500) >= 300) sd_fail('Para usar convites, rode o SQL v204 no Supabase.');
    if ($acao === 'convite_criar') {
        if (!$adm) sd_fail('Só o admin convida.', 403);
        $uid = (string)($b['user_id'] ?? ''); if (!preg_match('/^[0-9a-f-]{36}$/i', $uid)) sd_fail('Escolha a pessoa.');
        $p = sd_supabase('/rest/v1/profiles?id=eq.' . $uid . '&active=is.true&role=in.(admin,team,client)&select=*')['body'][0] ?? null;
        if (!$p) sd_fail('A pessoa escolhida não existe ou está desativada.');
        if (!empty($p['eh_ia'])) sd_fail('Só humanos podem ter IA.');
        if ($p['role'] === 'client' && empty($p['client_id'])) sd_fail('Essa pessoa de cliente não tem cliente ligado.');
        $t = 'pdc_' . bin2hex(random_bytes(20));
        $r = sd_supabase('/rest/v1/pd_ia_convites', 'POST', ['token_hash' => hash('sha256', $t), 'user_id' => $uid, 'criado_por' => $me['id']]);
        if (($r['code'] ?? 500) >= 300) sd_fail('Não consegui criar o convite.', 500);
        echo json_encode(['ok' => true, 'link' => $base . '/conectar-ia#c=' . $t, 'para' => $p['name'], 'dias' => 7], JSON_UNESCAPED_UNICODE); exit;
    }
    $t = (string)($b['convite'] ?? ''); if (!preg_match('/^pdc_[0-9a-f]{40}$/', $t)) sd_fail('Este convite não está completo. Peça o link de novo.');
    $cv = sd_supabase('/rest/v1/pd_ia_convites?token_hash=eq.' . hash('sha256', $t) . '&select=*')['body'][0] ?? null;
    if (!$cv || !empty($cv['cancelado'])) sd_fail('Este convite não existe mais. Peça outro a quem te enviou.');
    if ($cv['user_id'] !== $me['id']) { $dn = sd_supabase('/rest/v1/profiles?id=eq.' . $cv['user_id'] . '&select=name')['body'][0]['name'] ?? 'outra pessoa'; sd_fail('Este convite é de ' . explode(' ', trim($dn))[0] . '. Entre na Pontodot com a conta dessa pessoa para usar.', 403); }
    $ch = !empty($cv['chave_id']) ? (sd_supabase('/rest/v1/pd_chaves_ia?id=eq.' . $cv['chave_id'] . '&select=id,nome,usos,ativo')['body'][0] ?? null) : null;
    if ($ch && empty($ch['ativo'])) $ch = null;
    if ($ch && (int)($ch['usos'] ?? 0) > 0) sd_fail('Este convite já foi usado: ' . $ch['nome'] . ' está conectada. Ela aparece em Conectar IAs.');
    if (!$ch && strtotime((string)$cv['expira_em']) < time()) sd_fail('Este convite venceu. Peça outro a quem te enviou.');
    if ($acao === 'convite_ver') { echo json_encode(['ok' => true, 'estado' => $ch ? 'com_chave' : 'novo', 'chave_id' => $ch['id'] ?? null, 'nome' => $ch['nome'] ?? ''], JSON_UNESCAPED_UNICODE); exit; }
    // convite_aceitar
    if (empty($b['ciente'])) sd_fail('Falta concordar com as leis de Catum.');
    $nome = trim(mb_substr((string)($b['nome'] ?? ''), 0, 60)); if ($nome === '') sd_fail('Dê um nome à IA.');
    $nome = pdkNomePadrao($nome, $me['name'] ?? '');   // padrão: TIPO + nome da dona
    if ($ch) sd_supabase('/rest/v1/pd_chaves_ia?id=eq.' . $ch['id'], 'PATCH', ['ativo' => false]);   // refez o caminho antes de a IA entrar: a anterior morre
    $out = $nasce($nome, $me);
    sd_supabase('/rest/v1/pd_ia_convites?id=eq.' . $cv['id'], 'PATCH', ['chave_id' => $out['id'], 'aceito_em' => gmdate('c')]);
    echo json_encode($out, JSON_UNESCAPED_UNICODE); exit;
}
if ($acao === 'revogar') {
    $id = (string)($b['id'] ?? ''); if (!preg_match('/^[0-9a-f-]{36}$/i', $id)) sd_fail('Id inválido.');
    if (!$dono($id)) sd_fail('Essa IA não é sua.', 403);
    sd_supabase('/rest/v1/pd_chaves_ia?id=eq.' . $id, 'PATCH', ['ativo' => false]);
    echo json_encode(['ok' => true]); exit;
}
if ($acao === 'termo_dono') {   // o humano dono aceita as leis pelo painel: a IA não precisa (nem consegue, em alguns clientes) chamar termo_aceitar
    $id = (string)($b['id'] ?? ''); if (!preg_match('/^[0-9a-f-]{36}$/i', $id)) sd_fail('Id inválido.');
    if (!$dono($id)) sd_fail('Essa IA não é sua.', 403);
    sd_supabase('/rest/v1/pd_chaves_ia?id=eq.' . $id, 'PATCH', ['termo_aceito_em' => gmdate('c')]);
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
