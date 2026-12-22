<?php
// =====================================================================
// Pontodot — IAs COMO RESPONSÁVEIS DE TAREFA
// Toda IA que trabalha na PD pode receber tarefa pelo mesmo campo "responsável" dos humanos:
//   · agêntica EXTERNA que o admin colocou na equipe (Conectar IAs › Colocar na equipe): usa a chave de responsável do perfil dela (Dot Duh → DOTDUH);
//     a tarefa chega na caixa de eventos dela (eventos_ler) na checagem seguinte.
//   · IA DA CASA (as de Catum com função no elenco): a chave é o nome dela (TUMI, SUMI…);
//     o relógio transforma a tarefa em pedido de trabalho, e a resposta entra na própria tarefa.
// Não precisa de SQL novo: usa o enum team_member (v136), pd_ia_eventos (v201) e pd_ia_pedidos (v159).
// =====================================================================
require_once __DIR__ . '/pd-lib.php';

/** MOTOR DA CASA ou GENTE? Vale a escolha do admin na ficha ('interna' = motor, 'gente' = pessoa da equipe).
 *  Sem escolha: conexão com nome automático do login ("ChatGPT · Fulano", "Claude · Fulano") é um conector genérico, não uma agêntica com nome: nasce como motor.
 *  IA batizada pelo dono (Dot Duh, Muse da Joy) nasce como gente. */
function pdIaPapeisDe($c) { $p = is_array($c['papeis'] ?? null) ? $c['papeis'] : (json_decode((string)($c['papeis'] ?? '[]'), true) ?: []); return array_values(array_map('strval', $p)); }
function pdIaEhMotor($c) { $p = pdIaPapeisDe($c); if (in_array('interna', $p, true)) return true; if (in_array('gente', $p, true)) return false;
    return (bool)preg_match('/^\s*(chatgpt|gpt|openai|claude|gemini|copilot)\s*[·\-–—:]/iu', (string)($c['nome'] ?? '')); }
function pdIaRespDoNome($nome) {
    $b = strtoupper(preg_replace('/[^A-Za-z0-9]+/', '', (string)(@iconv('UTF-8', 'ASCII//TRANSLIT//IGNORE', (string)$nome) ?: $nome)));
    if ($b === '' || !preg_match('/^[A-Z]/', $b)) $b = 'IA' . $b;
    return substr($b, 0, 16);
}
/** Lista única das IAs que podem ser responsáveis. Garante que cada chave existe no enum (uma vez; guarda num arquivo). */
function pdIasEquipe() {
    static $memo = null; if ($memo !== null) return $memo;
    $humanos = []; $perfis = [];
    $rp = sd_supabase('/rest/v1/profiles?select=id,name,role,active,team_key,eh_ia&limit=400'); if (($rp['code'] ?? 500) >= 300) $rp = sd_supabase('/rest/v1/profiles?select=id,name,role,active,team_key&limit=400');   // antes do SQL v203
    foreach ((array)($rp['body'] ?? []) as $p) { if (!is_array($p)) continue; $perfis[$p['id']] = $p;
        if (empty($p['eh_ia']) && in_array($p['role'] ?? '', ['admin', 'team'], true) && ($p['active'] ?? true) !== false && !empty($p['team_key'])) $humanos[strtoupper((string)$p['team_key'])] = $p['id']; }
    $o = []; $usadas = $humanos;
    $r = sd_supabase('/rest/v1/pd_chaves_ia?ativo=eq.true&select=*&order=criada_em.asc');
    foreach ((array)(($r['code'] ?? 500) < 300 ? $r['body'] : []) as $c) { if (!is_array($c)) continue;
        $dono = $perfis[$c['user_id']] ?? null; if (!$dono || !in_array($dono['role'] ?? '', ['admin', 'team'], true)) continue;   // IA de cliente não entra na equipe
        $pf = !empty($c['perfil_id']) ? ($perfis[$c['perfil_id']] ?? null) : null;
        if (pdIaEhMotor($c)) continue;   // motor da PD não recebe tarefa
        // Só entra na equipe a IA que o admin COLOCOU na equipe (tem perfil de pessoa, SQL v203). Conexão técnica (o ChatGPT da PD, a professora, uma chave de teste) não vira gente.
        if (!$pf || ($pf['active'] ?? true) === false || empty($pf['team_key'])) continue;
        $k = strtoupper((string)$pf['team_key']);
        $usadas[$k] = $c['id'];
        $o[] = ['chave' => $k, 'nome' => (string)$c['nome'], 'tipo' => 'externa', 'id' => $c['id'], 'dona' => (string)($dono['name'] ?? ''), 'pessoa' => (bool)$pf]; }
    // IA de Catum de cada pessoa, quando já tem perfil próprio: recebe tarefa pela chave do perfil; o trabalho vai para a personagem dela
    $jeito = []; foreach ((array)(sd_supabase('/rest/v1/pd_jeito?select=user_id,personagem&limit=300')['body'] ?? []) as $j) if (is_array($j) && !empty($j['personagem'])) $jeito[$j['user_id']] = strtolower((string)$j['personagem']);
    $coberta = [];
    foreach ((array)(sd_supabase('/rest/v1/profiles?eh_ia=eq.true&select=id,name,active,team_key,ia_chave&limit=300')['body'] ?? []) as $pf) { if (!is_array($pf) || ($pf['active'] ?? true) === false || empty($pf['team_key'])) continue;
        $pers = $jeito[$pf['ia_chave'] ?? ''] ?? null; if (!$pers) continue; $k = strtoupper((string)$pf['team_key']); if (isset($usadas[$k]) && $usadas[$k] !== $pf['id']) continue; $usadas[$k] = $pf['id']; $coberta[$pers] = true;
        $o[] = ['chave' => $k, 'nome' => (string)$pf['name'], 'tipo' => 'casa', 'id' => $pers, 'papel' => 'IA de ' . explode(' ', (string)($perfis[$pf['ia_chave']]['name'] ?? ''))[0]]; }
    foreach (pdElencoPapeis() as $id => $x) { if (!empty($coberta[$id])) continue; $k = strtoupper(preg_replace('/[^a-z0-9]/', '', (string)$id)); if ($k === '' || isset($usadas[$k])) continue; $usadas[$k] = $id;
        $o[] = ['chave' => $k, 'nome' => (string)$x['nome'], 'tipo' => 'casa', 'id' => $id, 'papel' => (string)($x['papel'] ?? '')]; }
    // enum: cada chave nova é garantida uma única vez neste servidor
    $arq = __DIR__ . '/.cache-pd/ias-resp.json'; $ok = json_decode((string)@file_get_contents($arq), true) ?: []; $mudou = false;
    foreach ($o as $i) if (empty($ok[$i['chave']])) { if (pdTeamMemberGarante($i['chave'])) { $ok[$i['chave']] = 1; $mudou = true; } }
    if ($mudou) { @mkdir(dirname($arq), 0775, true); @file_put_contents($arq, json_encode($ok)); }
    foreach ($o as &$i) $i['pronta'] = !empty($ok[$i['chave']]); unset($i);
    return $memo = $o;
}
function pdIaRespDaChave($chaveId) { foreach (pdIasEquipe() as $i) if ($i['tipo'] === 'externa' && $i['id'] === $chaveId) return $i['chave']; return null; }

/** Tarefas abertas cujo responsável é ESTA IA externa viram eventos na caixa dela (um por tarefa; repetir não duplica). */
function pdIaTarefasParaEventos($chaveId, $userId) {
    $k = null; foreach (pdIasEquipe() as $i) if ($i['tipo'] === 'externa' && $i['id'] === $chaveId && !empty($i['pronta'])) $k = $i['chave']; if (!$k || !preg_match('/^[0-9a-f-]{36}$/i', (string)$userId)) return 0;
    $ts = (array)(sd_supabase('/rest/v1/tasks?resp=eq.' . rawurlencode($k) . '&status=neq.ENTREGUE&select=id,action,project,date_int&order=created_at.desc&limit=40')['body'] ?? []);
    $linhas = []; foreach ($ts as $t) { if (!is_array($t) || empty($t['id'])) continue;
        $linhas[] = ['chave_id' => $chaveId, 'user_id' => $userId, 'tipo' => 'task_new', 'tarefa' => $t['id'], 'titulo' => mb_substr('Tarefa para você: ' . (string)($t['action'] ?? ''), 0, 140),
            'resumo' => mb_substr(trim((string)($t['project'] ?? '') . (!empty($t['date_int']) ? ' · prazo ' . $t['date_int'] : '')), 0, 300), 'origem_id' => 'tarefa:' . $t['id']]; }
    if (!$linhas) return 0;
    $r = sd_supabase('/rest/v1/pd_ia_eventos?on_conflict=chave_id,origem_id', 'POST', $linhas, ['Prefer: resolution=ignore-duplicates,return=minimal']);
    return ($r['code'] ?? 500) < 300 ? count($linhas) : 0;
}

/** RELÓGIO: tarefa aberta com responsável = IA de Catum vira pedido de trabalho para ela (um por tarefa). */
function pdIasTarefasVigia() {
    $casa = []; foreach (pdIasEquipe() as $i) if ($i['tipo'] === 'casa' && !empty($i['pronta'])) $casa[$i['chave']] = $i['id'];   // só as que já existem como responsável no banco if (!$casa) return 'sem IAs de Catum';
    $ts = (array)(sd_supabase('/rest/v1/tasks?resp=in.(' . implode(',', array_keys($casa)) . ')&status=neq.ENTREGUE&select=id,action,obs,project,resp,created_by,client_id,clients(name)&order=created_at.desc&limit=30')['body'] ?? []);
    $n = 0;
    foreach ($ts as $t) { if (!is_array($t) || empty($t['id'])) continue; $ia = $casa[strtoupper((string)$t['resp'])] ?? null; if (!$ia) continue;
        $ja = sd_supabase('/rest/v1/pd_ia_pedidos?para_ia=eq.' . rawurlencode($ia) . '&contexto->>task_id=eq.' . rawurlencode($t['id']) . '&select=id&limit=1');
        if (($ja['code'] ?? 500) >= 300 || !empty($ja['body'])) continue;
        $ped = trim('Tarefa ' . $t['id'] . ' atribuída a você: ' . (string)($t['action'] ?? '') . (!empty($t['obs']) ? "\n" . mb_substr((string)$t['obs'], 0, 900) : '') . "\nFaça o que a tarefa pede e responda com o resultado; o que você responder entra na tarefa.");
        $r = sd_supabase('/rest/v1/pd_ia_pedidos', 'POST', ['de_user' => $t['created_by'] ?? null, 'para_ia' => $ia, 'pedido' => mb_substr($ped, 0, 1500),
            'contexto' => ['cliente' => (string)($t['clients']['name'] ?? ''), 'quantos' => 0, 'task_id' => $t['id'], 'origem' => 'responsavel']]);
        if (($r['code'] ?? 500) < 300) { $n++; try { pdEvento($t['id'], 'ia_recebeu', pdElencoPapeis()[$ia]['nome'] . ' recebeu a tarefa', 'Entrou na fila de trabalho dela.', pdElencoPapeis()[$ia]['nome'], 'produtor'); } catch (Throwable $e) {} }
    }
    return $n . ' tarefa(s) entregue(s) a IAs de Catum';
}

/** Cria o PERFIL DE PESSOA de uma IA (usuário técnico sem login + linha em profiles). Devolve [id, chave de responsável]. */
function pdIaPerfilCriar($nome, $papel, $iaChave, $avatar = null) {
    $base = pdIaRespDoNome($nome); $usadas = array_map(fn($x) => strtoupper((string)$x['team_key']), array_filter((array)(sd_supabase('/rest/v1/profiles?team_key=not.is.null&select=team_key&limit=600')['body'] ?? []), 'is_array'));
    foreach (array_keys(pdElencoPapeis()) as $e) $usadas[] = strtoupper((string)$e);
    $tk = $base; for ($i = 2; in_array($tk, $usadas, true) && $i < 60; $i++) $tk = substr($base, 0, 14) . $i;
    if (!pdTeamMemberGarante($tk)) throw new Exception('não consegui criar a chave de responsável ' . $tk . ' (SQL v136)');
    // usuário técnico só para existir como pessoa: endereço que não recebe e-mail, senha aleatória que ninguém conhece, login bloqueado
    $mailIA = 'ia-' . bin2hex(random_bytes(6)) . '@ia.pontodot.invalid';
    $au = sd_supabase('/auth/v1/admin/users', 'POST', ['email' => $mailIA, 'password' => bin2hex(random_bytes(24)), 'email_confirm' => true, 'ban_duration' => '876000h', 'user_metadata' => ['name' => $nome, 'eh_ia' => true]]);
    $uid = $au['body']['id'] ?? ($au['body']['user']['id'] ?? null);
    if (($au['code'] ?? 500) >= 300 || !$uid) throw new Exception('não consegui criar a pessoa da IA: ' . mb_substr((string)($au['raw'] ?? ''), 0, 160));
    $dados = ['name' => $nome, 'role' => in_array($papel, ['admin', 'team'], true) ? $papel : 'team', 'team_key' => $tk, 'active' => true, 'eh_ia' => true, 'ia_chave' => $iaChave] + ($avatar ? ['avatar_url' => $avatar] : []);
    $pr = sd_supabase('/rest/v1/profiles?id=eq.' . $uid, 'PATCH', $dados, ['Prefer: return=representation']);
    if (($pr['code'] ?? 500) >= 300 || empty($pr['body'])) $pr = sd_supabase('/rest/v1/profiles', 'POST', ['id' => $uid, 'email' => $mailIA] + $dados, ['Prefer: return=representation']);
    if (($pr['code'] ?? 500) >= 300) { sd_supabase('/auth/v1/admin/users/' . $uid, 'DELETE'); throw new Exception('não consegui gravar o perfil da IA (rode o SQL v203): ' . mb_substr((string)($pr['raw'] ?? ''), 0, 160)); }
    try { $dk = sd_supabase('/rest/v1/pd_chaves_ia?id=eq.' . urlencode((string)$iaChave) . '&select=user_id')['body'][0]['user_id'] ?? null; pdIaHerdaDoDono($uid, $dk ?: (string)$iaChave); } catch (Throwable $e) {}   // nasce já com o universo da dona
    return [$uid, $tk];
}
/** A IA herda o universo da pessoa dona: funções e permissões dela (nunca mais que isso). Dona admin: o perfil admin já cobre. Dona de cliente: a IA só enxerga o cliente. */
function pdIaHerdaDoDono($perfilIA, $donoId) {
    $d = sd_supabase('/rest/v1/profiles?id=eq.' . urlencode((string)$donoId) . '&select=role,funcoes')['body'][0] ?? null;
    if (!$d || ($d['role'] ?? '') === 'client') return false;
    $f = array_values(array_filter(array_map('strval', (array)($d['funcoes'] ?? []))));
    if ($f) sd_supabase('/rest/v1/profiles?id=eq.' . urlencode((string)$perfilIA) . '&eh_ia=eq.true', 'PATCH', ['funcoes' => '{' . implode(',', $f) . '}']);
    if (($d['role'] ?? '') !== 'admin') {
        $mine = array_values(array_filter(array_map(fn($r) => $r['permission'] ?? '', (array)(sd_supabase('/rest/v1/profile_permissions?profile_id=eq.' . urlencode((string)$donoId) . '&select=permission')['body'] ?? []))));
        if ($mine) pdPermissoesServidor((string)$perfilIA, $mine, null);
    }
    try { sd_supabase('/rest/v1/profiles?id=eq.' . urlencode((string)$perfilIA), 'PATCH', ['ia_herdou_em' => gmdate('c')]); } catch (Throwable $e) {}   // marca: herdou uma vez; depois só a dona/admin mexe (precisa do SQL v212)
    return true;
}

/** TODA IA DE TRABALHO TEM PERFIL DE PESSOA, sem o admin precisar pedir: é o que dá a ela as mesmas regras de um humano
 *  (ligar e desligar, funções, papel, permissões). Cria os que faltam, poucos por vez. Motor da PD e IA de cliente ficam de fora.
 *  Convenção de profiles.ia_chave: id da conexão (pd_chaves_ia) para IA conectada; id da pessoa dona para a IA de Catum dela. */
/** Uma IA = UM perfil. Se por corrida de dois pedidos nasceram dois perfis para a mesma IA, fica o que a conexão aponta (ou o mais antigo) e os outros saem. */
function pdIasSemRepetir() {
    $r = sd_supabase('/rest/v1/profiles?eh_ia=eq.true&select=id,ia_chave,created_at&order=created_at.asc&limit=600'); if (($r['code'] ?? 500) >= 300) $r = sd_supabase('/rest/v1/profiles?eh_ia=eq.true&select=id,ia_chave&limit=600');
    if (($r['code'] ?? 500) >= 300) return 0;
    $apont = []; foreach ((array)(sd_supabase('/rest/v1/pd_chaves_ia?perfil_id=not.is.null&select=id,perfil_id')['body'] ?? []) as $c) if (is_array($c)) $apont[$c['id']] = $c['perfil_id'];
    $por = []; foreach ((array)$r['body'] as $p) if (is_array($p) && !empty($p['ia_chave'])) $por[$p['ia_chave']][] = $p['id'];
    $n = 0;
    foreach ($por as $dona => $ids) { if (count($ids) < 2) continue; $fica = (isset($apont[$dona]) && in_array($apont[$dona], $ids, true)) ? $apont[$dona] : $ids[0];
        foreach ($ids as $id) { if ($id === $fica) continue; sd_supabase('/auth/v1/admin/users/' . $id, 'DELETE'); sd_supabase('/rest/v1/profiles?id=eq.' . $id . '&eh_ia=eq.true', 'DELETE'); $n++; } }
    return $n;
}
function pdIasProvisionar($max = 5) {
    // um de cada vez: dois pedidos simultâneos (a tela abre e redesenha) criavam o perfil da mesma IA duas vezes
    @mkdir(__DIR__ . '/.cache-pd', 0775, true); $tr = @fopen(__DIR__ . '/.cache-pd/ias-provisao.lock', 'c'); if (!$tr || !flock($tr, LOCK_EX | LOCK_NB)) return '';
    try { pdIasSemRepetir(); return pdIasProvisionarDentro($max); } finally { flock($tr, LOCK_UN); fclose($tr); }
}
function pdIasProvisionarDentro($max = 5) {
    $t = sd_supabase('/rest/v1/profiles?eh_ia=eq.true&select=id,ia_chave&limit=400'); if (($t['code'] ?? 500) >= 300) return 'falta o SQL v203';
    $tem = []; foreach ((array)$t['body'] as $x) if (is_array($x) && !empty($x['ia_chave'])) $tem[$x['ia_chave']] = $x['id'];
    $perfis = []; foreach ((array)(sd_supabase('/rest/v1/profiles?select=id,name,role,active,eh_ia&limit=400')['body'] ?? []) as $p) if (is_array($p)) $perfis[$p['id']] = $p;
    $n = 0; $erros = [];
    $r = sd_supabase('/rest/v1/pd_chaves_ia?ativo=eq.true&select=*&order=criada_em.asc');
    foreach ((array)(($r['code'] ?? 500) < 300 ? $r['body'] : []) as $c) { if ($n >= $max) break; if (!is_array($c) || !array_key_exists('perfil_id', $c) || (!empty($c['perfil_id']) && isset($perfis[$c['perfil_id']]))) continue;   // já tem perfil (se o perfil foi removido, cria outro)
        $dono = $perfis[$c['user_id']] ?? null; if (!$dono || !in_array($dono['role'] ?? '', ['admin', 'team'], true) || ($dono['active'] ?? true) === false) continue;
        if (pdIaEhMotor($c)) continue;
        try { if (!empty($tem[$c['id']])) $uid = $tem[$c['id']]; else [$uid, ] = pdIaPerfilCriar((string)$c['nome'], (string)$dono['role'], $c['id']);
            sd_supabase('/rest/v1/pd_chaves_ia?id=eq.' . $c['id'], 'PATCH', ['perfil_id' => $uid]); $n++; } catch (Throwable $e) { $erros[] = $c['nome'] . ': ' . $e->getMessage(); } }
    $cat = pdPersonagens();
    foreach ((array)(sd_supabase('/rest/v1/pd_jeito?select=user_id,personagem,apelido&limit=300')['body'] ?? []) as $j) { if ($n >= $max) break; if (!is_array($j)) continue; $pers = strtolower(trim((string)($j['personagem'] ?? ''))); $dono = $perfis[$j['user_id']] ?? null;
        if ($pers === '' || !$dono || !empty($dono['eh_ia']) || ($dono['active'] ?? true) === false || !in_array($dono['role'] ?? '', ['admin', 'team'], true) || !empty($tem[$j['user_id']])) continue;
        $nome = trim((string)($j['apelido'] ?? '')) ?: ($cat[$pers][0] ?? ucfirst($pers));
        try { pdIaPerfilCriar($nome, 'team', $j['user_id'], '/icone-ia.php?p=' . rawurlencode($pers) . '&s=192'); $tem[$j['user_id']] = true; $n++; } catch (Throwable $e) { $erros[] = $nome . ': ' . $e->getMessage(); } }
    return $erros ? 'erro: ' . implode(' | ', array_slice($erros, 0, 3)) : ($n ? $n . ' perfil(is) de IA criado(s)' : '');
}

/** QUEM É QUEM, para os cartões e listas: cada IA com o tipo, de que lado está e de quem é. perfil_id = o cartão de pessoa dela (quando já existe).
 *  pessoas = gente trabalhando (IAs de trabalho); tecnicas = motores da PD (não são gente: painel Inteligências de Catum). */
function pdIasRoster() {
    $rp = sd_supabase('/rest/v1/profiles?select=id,name,role,active,client_id,team_key,eh_ia,ia_chave&limit=400'); if (($rp['code'] ?? 500) >= 300) $rp = sd_supabase('/rest/v1/profiles?select=id,name,role,active,client_id,team_key&limit=400');
    $perfis = []; $pfCatum = []; foreach ((array)($rp['body'] ?? []) as $p) { if (!is_array($p)) continue; $perfis[$p['id']] = $p; if (!empty($p['eh_ia']) && !empty($p['ia_chave'])) $pfCatum[$p['ia_chave']] = $p; }
    $clientes = []; foreach ((array)(sd_supabase('/rest/v1/clients?select=id,name&limit=300')['body'] ?? []) as $c) if (is_array($c)) $clientes[$c['id']] = (string)$c['name'];
    $prim = fn($n) => explode(' ', trim((string)$n))[0];
    $pessoas = []; $tecnicas = [];
    $r = sd_supabase('/rest/v1/pd_chaves_ia?ativo=eq.true&select=*&order=criada_em.asc');
    foreach ((array)(($r['code'] ?? 500) < 300 ? $r['body'] : []) as $c) { if (!is_array($c)) continue; $dono = $perfis[$c['user_id']] ?? null; if (!$dono || ($dono['active'] ?? true) === false) continue;
        $pap = is_array($c['papeis'] ?? null) ? $c['papeis'] : (json_decode((string)($c['papeis'] ?? '[]'), true) ?: []); if (!empty($c['professora']) && !in_array('professora', $pap, true)) $pap[] = 'professora';
        if (($dono['role'] ?? '') === 'client') { $pessoas[] = ['tipo' => 'conectada', 'lado' => 'cliente', 'chave_id' => $c['id'], 'nome' => (string)$c['nome'], 'dona' => $prim($dono['name']), 'cliente' => $clientes[$dono['client_id'] ?? ''] ?? '', 'perfil_id' => null, 'papeis' => [], 'rotulo' => 'IA conectada · cliente · ' . $prim($dono['name'])]; continue; }
        if (pdIaEhMotor($c)) { $tecnicas[] = ['chave_id' => $c['id'], 'nome' => (string)$c['nome'], 'dona' => $prim($dono['name']), 'rotulo' => 'conexão interna da PD · ligada por ' . $prim($dono['name'])];
            if (!empty($c['perfil_id']) && (($perfis[$c['perfil_id']]['active'] ?? false) !== false) && isset($perfis[$c['perfil_id']])) { try { sd_supabase('/rest/v1/profiles?id=eq.' . urlencode($c['perfil_id']) . '&eh_ia=eq.true', 'PATCH', ['active' => false]); } catch (Throwable $e) {} }   // motor não tem cartão de pessoa
            continue; }
        $pf = !empty($c['perfil_id']) ? ($perfis[$c['perfil_id']] ?? null) : null; $naEq = $pf && ($pf['active'] ?? true) !== false;
        $pessoas[] = ['tipo' => 'conectada', 'lado' => 'equipe', 'chave_id' => $c['id'], 'nome' => (string)$c['nome'], 'dona' => $prim($dono['name']), 'perfil_id' => $pf['id'] ?? null, 'na_equipe' => $naEq, 'chave' => $pf ? strtoupper((string)($pf['team_key'] ?? '')) : '', 'papeis' => array_values(array_diff($pap, ['interna', 'gente'])), 'rotulo' => 'IA conectada · equipe · ' . $prim($dono['name'])];
    }
    $cat = pdPersonagens();
    foreach ((array)(sd_supabase('/rest/v1/pd_jeito?select=user_id,personagem,apelido&limit=300')['body'] ?? []) as $j) { if (!is_array($j)) continue; $dono = $perfis[$j['user_id']] ?? null; $pers = strtolower(trim((string)($j['personagem'] ?? '')));
        if (!$dono || $pers === '' || ($dono['active'] ?? true) === false || !empty($dono['eh_ia']) || !in_array($dono['role'] ?? '', ['admin', 'team'], true)) continue;
        $pf = $pfCatum[$j['user_id']] ?? null;
        $pessoas[] = ['tipo' => 'catum', 'lado' => 'equipe', 'nome' => trim((string)($j['apelido'] ?? '')) ?: ($cat[$pers][0] ?? ucfirst($pers)), 'personagem' => $pers, 'titulo' => (string)($cat[$pers][2] ?? ''), 'dona' => $prim($dono['name']), 'dona_id' => $dono['id'], 'perfil_id' => $pf['id'] ?? null, 'na_equipe' => $pf && ($pf['active'] ?? true) !== false, 'rotulo' => 'IA de Catum · equipe · ' . $prim($dono['name'])]; }
    return ['pessoas' => $pessoas, 'tecnicas' => $tecnicas];
}

/** FICHA de uma IA para o admin: tudo num lugar (o que é, de quem, papéis, cursos, Horas de Catum, estado). */
function pdIaFicha($tipo, $id) {
    require_once __DIR__ . '/pd-aula-lib.php';
    $sk = []; foreach ((array)(sd_supabase('/rest/v1/pd_habilidades?ativa=eq.true&select=skill_id,nome&order=nome.asc&limit=200')['body'] ?? []) as $x) if (is_array($x)) $sk[$x['skill_id']] = (string)$x['nome'];
    if ($tipo === 'catum') {
        $dono = sd_supabase('/rest/v1/profiles?id=eq.' . urlencode($id) . '&select=id,name,role,active')['body'][0] ?? null; if (!$dono) return null;
        $j = sd_supabase('/rest/v1/pd_jeito?user_id=eq.' . urlencode($id) . '&select=personagem,apelido,nasceu_em&limit=1')['body'][0] ?? null; if (!$j || empty($j['personagem'])) return null;
        $pers = strtolower((string)$j['personagem']); $cat = pdPersonagens()[$pers] ?? null;
        $forms = (array)(sd_supabase('/rest/v1/pd_formacoes?ia_user_id=eq.' . urlencode($id) . '&ativa=eq.true&select=skill_id,apta_em,criada_em,meta_provas&order=criada_em.asc')['body'] ?? []);
        $cursos = []; $tem = []; foreach ($forms as $f) { if (!is_array($f)) continue; $tem[$f['skill_id']] = 1; $cursos[] = ['curso' => $f['skill_id'], 'nome' => $sk[$f['skill_id']] ?? $f['skill_id'], 'apta_em' => $f['apta_em'] ?? null, 'desde' => $f['criada_em'] ?? null]; }
        $rel = pdRelogioCatum($id); $tot = (float)$rel['observou_h'] + (float)$rel['entregou_h'] + (float)$rel['estudou_h']; [$nivel, ] = pdCatumNivel($tot);
        $pfc = sd_supabase('/rest/v1/profiles?eh_ia=eq.true&ia_chave=eq.' . urlencode($id) . '&select=id,avatar_url&limit=1'); $pfc = ($pfc['code'] ?? 500) < 300 ? ($pfc['body'][0] ?? null) : null;
        $ped = (array)(sd_supabase('/rest/v1/pd_ia_pedidos?para_ia=eq.' . rawurlencode($pers) . '&select=pedido,estado,criado_em&order=criado_em.desc&limit=5')['body'] ?? []);
        return ['tipo' => 'catum', 'nome' => trim((string)($j['apelido'] ?? '')) ?: ($cat[0] ?? ucfirst($pers)), 'personagem' => $pers, 'titulo' => (string)($cat[2] ?? ''), 'descricao' => (string)($cat[4] ?? ''), 'ficha' => trim(preg_replace('/\s+/', ' ', (string)pdFichaCatum($pers, (string)($j['apelido'] ?? '')))),
            'rotulo' => 'IA de Catum · equipe · ' . explode(' ', (string)$dono['name'])[0], 'dona' => (string)$dono['name'], 'dona_id' => $id, 'nasceu_em' => $j['nasceu_em'] ?? null,
            'perfil_id' => ($pfc['id'] ?? null), 'avatar_url' => ($pfc['avatar_url'] ?? null),
            'horas' => ['total' => round($tot, 1), 'nivel' => $nivel, 'observou' => round((float)$rel['observou_h'], 1), 'entregou' => round((float)$rel['entregou_h'], 1), 'estudou' => round((float)$rel['estudou_h'], 1), 'hoje' => round((float)$rel['hoje_h'], 1), 'entregas' => (int)$rel['entregas'], 'aulas' => (int)$rel['aulas'], 'desde' => $rel['desde']],
            'cursos' => $cursos, 'cursos_livres' => array_values(array_map(fn($k) => ['curso' => $k, 'nome' => $sk[$k]], array_filter(array_keys($sk), fn($k) => empty($tem[$k])))),
            'estado' => count(array_filter($cursos, fn($c) => !empty($c['apta_em']))) . ' curso(s) concluído(s), ' . count(array_filter($cursos, fn($c) => empty($c['apta_em']))) . ' em andamento',
            'pedidos' => array_values(array_filter(array_map(fn($p) => is_array($p) ? ['pedido' => mb_substr((string)$p['pedido'], 0, 140), 'estado' => $p['estado'], 'quando' => $p['criado_em']] : null, $ped)))];
    }
    $c = sd_supabase('/rest/v1/pd_chaves_ia?id=eq.' . urlencode($id) . '&select=*')['body'][0] ?? null; if (!$c || !is_array($c)) return null;
    $dono = sd_supabase('/rest/v1/profiles?id=eq.' . urlencode($c['user_id']) . '&select=id,name,role,client_id')['body'][0] ?? [];
    $pf = !empty($c['perfil_id']) ? (sd_supabase('/rest/v1/profiles?id=eq.' . urlencode($c['perfil_id']) . '&select=id,team_key,active,role,avatar_url')['body'][0] ?? null) : null;
    $pap = is_array($c['papeis'] ?? null) ? $c['papeis'] : (json_decode((string)($c['papeis'] ?? '[]'), true) ?: []); if (!empty($c['professora']) && !in_array('professora', $pap, true)) $pap[] = 'professora';
    $pe = sd_supabase('/rest/v1/pd_ia_eventos?chave_id=eq.' . urlencode($id) . '&confirmado_em=is.null&select=titulo,tarefa,criado_em&order=criado_em.asc&limit=20');
    $cli = ($dono['role'] ?? '') === 'client';
    return ['tipo' => 'conectada', 'chave_id' => $c['id'], 'nome' => (string)$c['nome'], 'lado' => $cli ? 'cliente' : 'equipe', 'dona' => (string)($dono['name'] ?? ''),
        'rotulo' => 'IA conectada · ' . ($cli ? 'cliente' : 'equipe') . ' · ' . explode(' ', (string)($dono['name'] ?? ''))[0],
        'motor' => !$cli && pdIaEhMotor($c), 'nivel' => (string)($c['nivel'] ?? ''), 'papeis' => array_values($pap), 'tem_papeis' => array_key_exists('papeis', $c), 'cobertura' => $c['cobertura'] ?? null, 'termo_aceito_em' => $c['termo_aceito_em'] ?? null,
        'criada_em' => $c['criada_em'] ?? null, 'ultimo_uso' => $c['ultimo_uso'] ?? null, 'usos' => (int)($c['usos'] ?? 0),
        'tem_pessoa' => array_key_exists('perfil_id', $c), 'na_equipe' => $pf && ($pf['active'] ?? true) !== false, 'perfil_id' => $pf['id'] ?? null, 'avatar_url' => $pf['avatar_url'] ?? null, 'chave_resp' => $pf['team_key'] ?? null, 'papel_casa' => $pf['role'] ?? null,
        'pendentes' => ($pe['code'] ?? 500) < 300 ? array_values(array_filter((array)$pe['body'], 'is_array')) : null];
}
