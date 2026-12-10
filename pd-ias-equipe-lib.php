<?php
// =====================================================================
// Pontodot — IAs COMO RESPONSÁVEIS DE TAREFA
// Toda IA que trabalha na casa pode receber tarefa pelo mesmo campo "responsável" dos humanos:
//   · agêntica EXTERNA que o admin colocou na equipe (Conectar IAs › Colocar na equipe): usa a chave de responsável do perfil dela (Dot Duh → DOTDUH);
//     a tarefa chega na caixa de eventos dela (eventos_ler) na checagem seguinte.
//   · IA DA CASA (as de Catum com função no elenco): a chave é o nome dela (TUMI, SUMI…);
//     o relógio transforma a tarefa em pedido de trabalho, e a resposta entra na própria tarefa.
// Não precisa de SQL novo: usa o enum team_member (v136), pd_ia_eventos (v201) e pd_ia_pedidos (v159).
// =====================================================================
require_once __DIR__ . '/pd-lib.php';

function pdIaRespDoNome($nome) {
    $b = strtoupper(preg_replace('/[^A-Za-z0-9]+/', '', (string)(@iconv('UTF-8', 'ASCII//TRANSLIT//IGNORE', (string)$nome) ?: $nome)));
    if ($b === '' || !preg_match('/^[A-Z]/', $b)) $b = 'IA' . $b;
    return substr($b, 0, 16);
}
/** Lista única das IAs que podem ser responsáveis. Garante que cada chave existe no enum (uma vez; guarda num arquivo). */
function pdIasEquipe() {
    static $memo = null; if ($memo !== null) return $memo;
    $humanos = []; $perfis = [];
    foreach ((array)(sd_supabase('/rest/v1/profiles?select=id,name,role,active,team_key&limit=400')['body'] ?? []) as $p) { if (!is_array($p)) continue; $perfis[$p['id']] = $p;
        if (in_array($p['role'] ?? '', ['admin', 'team'], true) && ($p['active'] ?? true) !== false && !empty($p['team_key'])) $humanos[strtoupper((string)$p['team_key'])] = $p['id']; }
    $o = []; $usadas = $humanos;
    $r = sd_supabase('/rest/v1/pd_chaves_ia?ativo=eq.true&select=*&order=criada_em.asc');
    foreach ((array)(($r['code'] ?? 500) < 300 ? $r['body'] : []) as $c) { if (!is_array($c)) continue;
        $dono = $perfis[$c['user_id']] ?? null; if (!$dono || !in_array($dono['role'] ?? '', ['admin', 'team'], true)) continue;   // IA de cliente não entra na equipe
        $pf = !empty($c['perfil_id']) ? ($perfis[$c['perfil_id']] ?? null) : null;
        // Só entra na equipe a IA que o admin COLOCOU na equipe (tem perfil de pessoa, SQL v203). Conexão técnica (o ChatGPT da casa, a professora, uma chave de teste) não vira gente.
        if (!$pf || ($pf['active'] ?? true) === false || empty($pf['team_key'])) continue;
        $k = strtoupper((string)$pf['team_key']);
        $usadas[$k] = $c['id'];
        $o[] = ['chave' => $k, 'nome' => (string)$c['nome'], 'tipo' => 'externa', 'id' => $c['id'], 'dona' => (string)($dono['name'] ?? ''), 'pessoa' => (bool)$pf]; }
    foreach (pdElencoPapeis() as $id => $x) { $k = strtoupper(preg_replace('/[^a-z0-9]/', '', (string)$id)); if ($k === '' || isset($usadas[$k])) continue; $usadas[$k] = $id;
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

/** RELÓGIO: tarefa aberta com responsável = IA da casa vira pedido de trabalho para ela (um por tarefa). */
function pdIasTarefasVigia() {
    $casa = []; foreach (pdIasEquipe() as $i) if ($i['tipo'] === 'casa' && !empty($i['pronta'])) $casa[$i['chave']] = $i['id'];   // só as que já existem como responsável no banco if (!$casa) return 'sem IAs da casa';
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
    return $n . ' tarefa(s) entregue(s) a IAs da casa';
}

/** QUEM É QUEM, para os cartões e listas de equipe: cada IA com o tipo, de que lado está (equipe ou cliente) e de quem é.
 *  pessoas = IAs de trabalho (aparecem junto das pessoas); tecnicas = conexões que não são gente (ficam na lista pequena, embaixo). */
function pdIasRoster() {
    $perfis = []; foreach ((array)(sd_supabase('/rest/v1/profiles?select=id,name,role,active,client_id,team_key&limit=400')['body'] ?? []) as $p) if (is_array($p)) $perfis[$p['id']] = $p;
    $clientes = []; foreach ((array)(sd_supabase('/rest/v1/clients?select=id,name&limit=300')['body'] ?? []) as $c) if (is_array($c)) $clientes[$c['id']] = (string)$c['name'];
    $prim = fn($n) => explode(' ', trim((string)$n))[0];
    $pessoas = []; $tecnicas = [];
    $r = sd_supabase('/rest/v1/pd_chaves_ia?ativo=eq.true&select=*&order=criada_em.asc');
    foreach ((array)(($r['code'] ?? 500) < 300 ? $r['body'] : []) as $c) { if (!is_array($c)) continue; $dono = $perfis[$c['user_id']] ?? null; if (!$dono || ($dono['active'] ?? true) === false) continue;
        if (($dono['role'] ?? '') === 'client') { $pessoas[] = ['tipo' => 'conectada', 'lado' => 'cliente', 'nome' => (string)$c['nome'], 'dona' => $prim($dono['name']), 'cliente' => $clientes[$dono['client_id'] ?? ''] ?? '', 'perfil_id' => null, 'rotulo' => 'IA conectada · cliente · ' . $prim($dono['name'])]; continue; }
        $pf = !empty($c['perfil_id']) ? ($perfis[$c['perfil_id']] ?? null) : null;
        if ($pf && ($pf['active'] ?? true) !== false) $pessoas[] = ['tipo' => 'conectada', 'lado' => 'equipe', 'nome' => (string)$c['nome'], 'dona' => $prim($dono['name']), 'perfil_id' => $pf['id'], 'chave' => strtoupper((string)($pf['team_key'] ?? '')), 'rotulo' => 'IA conectada · equipe · ' . $prim($dono['name'])];
        else $tecnicas[] = ['nome' => (string)$c['nome'], 'dona' => $prim($dono['name']), 'rotulo' => 'conexão técnica · ' . $prim($dono['name'])];
    }
    $cat = pdPersonagens();
    foreach ((array)(sd_supabase('/rest/v1/pd_jeito?select=user_id,personagem,apelido&limit=300')['body'] ?? []) as $j) { if (!is_array($j)) continue; $dono = $perfis[$j['user_id']] ?? null; $pers = strtolower(trim((string)($j['personagem'] ?? '')));
        if (!$dono || $pers === '' || ($dono['active'] ?? true) === false || !empty($dono['eh_ia']) || !in_array($dono['role'] ?? '', ['admin', 'team'], true)) continue;
        $pessoas[] = ['tipo' => 'catum', 'lado' => 'equipe', 'nome' => trim((string)($j['apelido'] ?? '')) ?: ($cat[$pers][0] ?? ucfirst($pers)), 'personagem' => $pers, 'titulo' => (string)($cat[$pers][2] ?? ''), 'dona' => $prim($dono['name']), 'dona_id' => $dono['id'], 'perfil_id' => null, 'rotulo' => 'IA de Catum · equipe · ' . $prim($dono['name'])]; }
    foreach ([['Maestro', 'distribui o trabalho por baixo'], ['dot', 'transporte e produção externa']] as [$n, $f]) $tecnicas[] = ['nome' => $n, 'dona' => '', 'rotulo' => 'peça da casa · ' . $f];
    return ['pessoas' => $pessoas, 'tecnicas' => $tecnicas];
}
