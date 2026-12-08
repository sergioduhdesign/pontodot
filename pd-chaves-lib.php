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
