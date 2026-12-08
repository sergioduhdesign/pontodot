<?php
// =====================================================================
// Pontodot — PAINEL DO CLIENTE: tudo que é do cliente, num lugar só.
// POST {acao:"painel", client_id?}  -> tarefas, aprovações, leads, campanhas, peças e funil comercial
// POST {acao:"clientes"}            -> (equipe) lista de clientes para escolher
// POST {acao:"lead", id, status}    -> andamento de um lead: novo | em contato | convertido | descartado
// O cliente vê só o próprio; equipe e admin escolhem o cliente.
// =====================================================================
require_once __DIR__ . '/sd-auth.php';
require_once __DIR__ . '/pd-lib.php';
header('Content-Type: application/json; charset=utf-8');
$u = sd_current_user(); $b = sd_body(); $acao = (string)($b['acao'] ?? 'painel');
$equipe = in_array($u['role'] ?? '', ['admin', 'team'], true);
$J = JSON_UNESCAPED_UNICODE | JSON_UNESCAPED_SLASHES;

if ($acao === 'clientes') {
    if (!$equipe) { echo json_encode(['ok' => true, 'clientes' => []]); exit; }
    $r = sd_supabase('/rest/v1/clients?active=is.true&select=id,name,logo_url,color&order=name');
    echo json_encode(['ok' => true, 'clientes' => $r['body'] ?? []], $J); exit;
}
$cid = $equipe ? (string)($b['client_id'] ?? '') : (string)($u['client_id'] ?? '');
if (!preg_match('/^[0-9a-f-]{36}$/i', $cid)) sd_fail($equipe ? 'Escolha o cliente.' : 'Sua conta não está ligada a um cliente.', 400);
$le = function ($q) { $r = sd_supabase($q); return ($r['code'] ?? 500) < 300 ? (array)($r['body'] ?? []) : []; };

if ($acao === 'lead') {
    $st = (string)($b['status'] ?? ''); if (!in_array($st, ['novo', 'em contato', 'convertido', 'descartado'], true)) sd_fail('Estado inválido.');
    $r = sd_supabase('/rest/v1/meta_leads?id=eq.' . urlencode((string)($b['id'] ?? '')) . '&client_id=eq.' . $cid, 'PATCH', ['status' => $st], ['Prefer: return=representation']);
    if (empty($r['body'][0])) sd_fail('Lead não encontrado.', 404);
    echo json_encode(['ok' => true]); exit;
}
if ($acao !== 'painel') sd_fail('Ação desconhecida.');

$cli = $le('/rest/v1/clients?id=eq.' . $cid . '&select=id,name,logo_url,color')[0] ?? null; if (!$cli) sd_fail('Cliente não encontrado.', 404);
$base = rtrim(function_exists('sd_base') ? sd_base() : 'https://pontodot.ai', '/');
$tarefas = array_map(fn($t) => ['id' => $t['id'], 'o_que' => $t['action'], 'estado' => $t['status'], 'produto' => $t['products']['name'] ?? '', 'previsao' => !empty($t['date_cli']) ? substr($t['date_cli'], 0, 10) : null],
    $le('/rest/v1/tasks?client_id=eq.' . $cid . '&status=neq.ENTREGUE&select=id,action,status,date_cli,products(name)&order=id.desc&limit=80'));
$aprov = array_map(fn($l) => ['titulo' => $l['title'] ?? '', 'estado' => $l['status'] ?? '', 'tarefa' => $l['task_id'] ?? null, 'quando' => $l['created_at'] ?? null, 'link' => $base . '/ver.html?t=' . $l['share_token']],
    $le('/rest/v1/approval_sets?client_id=eq.' . $cid . '&interno=not.is.true&share_token=not.is.null&select=title,status,task_id,share_token,created_at&order=created_at.desc&limit=24'));
$leads = $le('/rest/v1/meta_leads?client_id=eq.' . $cid . '&recebido_em=gte.' . date('Y-m-d', strtotime('-30 days')) . '&select=id,nome,email,telefone,campanha_nome,ad_nome,status,recebido_em&order=recebido_em.desc&limit=300');
$porCamp = []; foreach ($leads as $l) { $k = $l['campanha_nome'] ?: 'Sem campanha'; $porCamp[$k] = ($porCamp[$k] ?? 0) + 1; } arsort($porCamp);
$camp = $le('/rest/v1/pd_campanhas_lancadas?client_id=eq.' . $cid . '&select=nome,objetivo,estado,criado_em,ligada_em&order=criado_em.desc&limit=20');
$pecas = $le('/rest/v1/pd_pecas?client_id=eq.' . $cid . '&arquivada=eq.false&select=id,nome,thumb_url,mudado_em&order=mudado_em.desc&limit=12');
$funil = []; foreach ($le('/rest/v1/pd_prospects?carteira_id=eq.' . $cid . '&select=estagio&limit=5000') as $x) $funil[$x['estagio']] = ($funil[$x['estagio']] ?? 0) + 1;

echo json_encode(['ok' => true, 'cliente' => $cli, 'equipe' => $equipe, 'tarefas' => $tarefas, 'aprovacoes' => $aprov,
    'leads' => $leads, 'leads_por_campanha' => $porCamp, 'campanhas' => $camp, 'pecas' => $pecas, 'funil' => $funil], $J);
