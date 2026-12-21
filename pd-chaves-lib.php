<?php
// Chaves de IA (caminho MCP). A chave "pdk_..." é a senha da IA no navegador/cliente dela.
// Guardamos só o sha256. Quem usa a chave age como o usuário ligado a ela, limitado pelo nível.
require_once __DIR__ . '/sd-auth.php';

function pdkHash($k) { return hash('sha256', (string)$k); }
function pdkNova() { return 'pdk_' . rtrim(strtr(base64_encode(random_bytes(30)), '+/', 'ab'), '='); }
function pdkNiveis() { return ['consulta' => 'Só consulta', 'trabalho' => 'Trabalho (tarefas, clientes, vendas, copy)', 'total' => 'Total (inclui pessoas e permissões)']; }

/** Acha a chave ativa pelo texto recebido; devolve a linha ou null. */
function pdkAchar($k) {
    $k = trim((string)$k);
    if (!preg_match('/^pdk_[A-Za-z0-9]{20,80}$/', $k)) return null;
    $r = sd_supabase('/rest/v1/pd_chaves_ia?hash=eq.' . pdkHash($k) . '&ativo=is.true&select=*&limit=1');
    $c = $r['body'][0] ?? null;
    if (!$c) return null;
    if (!empty($c['expira_em']) && strtotime($c['expira_em']) < time()) return null;
    return $c;
}

/** Limite simples por chave: $max chamadas por minuto (arquivo temporário). */
function pdkLimite($id, $max = 90) {
    $f = sys_get_temp_dir() . '/pdk_' . md5($id) . '_' . date('YmdHi');
    $n = (int)@file_get_contents($f) + 1; @file_put_contents($f, (string)$n);
    foreach ((array)@glob(sys_get_temp_dir() . '/pdk_' . md5($id) . '_*') as $old) if ($old !== $f && @filemtime($old) < time() - 180) @unlink($old);
    return $n <= $max;
}

/** Token de acesso do login OAuth ("pdo_..."): devolve a linha do acesso (pd_chaves_ia) dona do token, ou null. */
function pdoAchar($tok) {
    $tok = trim((string)$tok);
    if (!preg_match('/^pdo_[A-Za-z0-9]{20,80}$/', $tok)) return null;
    $t = sd_supabase('/rest/v1/pd_oauth_tokens?hash=eq.' . pdkHash($tok) . '&tipo=eq.acesso&select=chave_id,expira_em&limit=1')['body'][0] ?? null;
    if (!$t || strtotime($t['expira_em']) < time()) return null;
    return sd_supabase('/rest/v1/pd_chaves_ia?id=eq.' . $t['chave_id'] . '&ativo=is.true&select=*&limit=1')['body'][0] ?? null;
}

/** VIGIA DA CAIXA DE EVENTOS (relógio da PD): aviso que a IA externa não confirmou em 45 min vira alerta para a pessoa dela
 *  e para os admins, uma única vez por evento. O tipo ia_parada não volta para a caixa da IA (o gatilho do SQL v201 pula). */
function pdIaEventosVigia($min = 45) {
    $r = sd_supabase('/rest/v1/pd_ia_eventos?confirmado_em=is.null&alertado_em=is.null&criado_em=lt.' . rawurlencode(gmdate('c', time() - $min * 60)) . '&select=id,chave_id,user_id,tarefa,titulo,criado_em,entregas&order=criado_em.asc&limit=300');
    if (($r['code'] ?? 500) >= 300) return 'sem a tabela (SQL v201)';
    $ev = (array)$r['body']; if (!$ev) return 'nada parado';
    $por = []; foreach ($ev as $e) $por[$e['chave_id']][] = $e;
    $chaves = []; foreach ((array)(sd_supabase('/rest/v1/pd_chaves_ia?id=in.(' . implode(',', array_keys($por)) . ')&select=id,nome,user_id,ativo,ultimo_uso')['body'] ?? []) as $c) $chaves[$c['id']] = $c;
    $admins = array_map(fn($a) => $a['id'], (array)(sd_supabase('/rest/v1/profiles?role=eq.admin&active=eq.true&select=id')['body'] ?? []));
    $n = 0;
    foreach ($por as $cid => $lista) {
        $ids = array_map(fn($e) => $e['id'], $lista); $c = $chaves[$cid] ?? null;
        if ($c && !empty($c['ativo'])) {
            $lidos = count(array_filter($lista, fn($e) => (int)$e['entregas'] > 0)); $q = count($lista);
            $tit = $c['nome'] . ' não respondeu a ' . $q . ($q === 1 ? ' aviso' : ' avisos') . ' da Pontodot';
            $corpo = mb_substr(implode(' · ', array_map(fn($e) => trim(($e['tarefa'] ?? '') . ' ' . (string)$e['titulo']), array_slice($lista, 0, 4))), 0, 240)
                . ($lidos ? ' Ela leu ' . $lidos . ' e não confirmou.' : ' Ela não veio buscar' . (!empty($c['ultimo_uso']) ? ' (último acesso ' . (new DateTime($c['ultimo_uso']))->setTimezone(new DateTimeZone('America/Sao_Paulo'))->format('d/m H:i') . ').' : ' (nunca acessou).'));
            $tar = null; foreach ($lista as $e) if (!empty($e['tarefa'])) { $tar = $e['tarefa']; break; }
            foreach (array_unique(array_merge([$c['user_id']], $admins)) as $uid) { try { pdNotificarUsuario($uid, 'ia_parada', $tit, $corpo, $tar ? 'task:' . $tar : null, $tar); } catch (Throwable $e) {} }
            $n++;
        }
        sd_supabase('/rest/v1/pd_ia_eventos?id=in.(' . implode(',', $ids) . ')', 'PATCH', ['alertado_em' => gmdate('c')]);
    }
    return $n . ' IA(s) com aviso parado';
}


/** Padrão de nome das IAs: TIPO + primeiro nome da dona ("Dot Luis", "Muse Joy", "Claude Sérgio"). O tipo é a 1ª palavra digitada; o resto é descartado e vira o nome da pessoa. */
function pdkNomePadrao($digitado, $donoNome) {
    $t = preg_split('/\s+/u', trim((string)$digitado), -1, PREG_SPLIT_NO_EMPTY); $tipo = (string)($t[0] ?? '');
    $d = preg_split('/\s+/u', trim((string)$donoNome), -1, PREG_SPLIT_NO_EMPTY); $dono = (string)($d[0] ?? '');
    if ($tipo === '') return trim((string)$digitado);
    if ($tipo === mb_strtolower($tipo) || $tipo === mb_strtoupper($tipo)) $tipo = mb_strtoupper(mb_substr($tipo, 0, 1)) . mb_strtolower(mb_substr($tipo, 1));
    return mb_substr($dono !== '' && mb_strtolower($tipo) !== mb_strtolower($dono) ? $tipo . ' ' . $dono : $tipo, 0, 60);
}
