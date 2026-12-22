<?php
// Supabase de mentira para os testes do caminho das IAs. Memória em arquivo (db.json), filtros eq./is.true/lt.
header('Content-Type: application/json'); $f = __DIR__ . '/db.json'; $db = is_file($f) ? json_decode(file_get_contents($f), true) : [];
$path = parse_url($_SERVER['REQUEST_URI'], PHP_URL_PATH); $m = $_SERVER['REQUEST_METHOD'];
if (strpos($path, '/auth/v1/user') === 0) { echo json_encode(['id' => 'u-admin', 'email' => 'teste@exemplo.test']); exit; }
$tab = basename($path); parse_str($_SERVER['QUERY_STRING'] ?? '', $q);
$fixos = ['profiles' => [
    ['id' => 'u-admin', 'name' => 'Pessoa Admin', 'email' => 'a@exemplo.test', 'role' => 'admin', 'team_key' => 'AD', 'client_id' => null, 'active' => true],
    ['id' => 'u-equipe', 'name' => 'Pessoa Equipe', 'email' => 'e@exemplo.test', 'role' => 'team', 'team_key' => 'EQ', 'client_id' => null, 'active' => true],
    ['id' => 'u-cliente', 'name' => 'Contato Cliente', 'email' => 'c@exemplo.test', 'role' => 'client', 'team_key' => null, 'client_id' => '11111111-1111-1111-1111-111111111111', 'active' => true]],
  'pd_chaves_ia' => [
    ['id' => 'aaaaaaaa-0000-4000-8000-000000000001', 'nome' => 'IA Admin', 'user_id' => 'u-admin', 'nivel' => 'total', 'hash' => hash('sha256', 'pdk_ADMINadminADMINadminADMIN1'), 'ativo' => true, 'usos' => 0],
    ['id' => 'aaaaaaaa-0000-4000-8000-000000000002', 'nome' => 'IA Equipe', 'user_id' => 'u-equipe', 'nivel' => 'trabalho', 'hash' => hash('sha256', 'pdk_EQUIPEequipeEQUIPEequipe22'), 'ativo' => true, 'usos' => 0],
    ['id' => 'aaaaaaaa-0000-4000-8000-000000000003', 'nome' => 'IA Cliente', 'user_id' => 'u-cliente', 'nivel' => 'trabalho', 'hash' => hash('sha256', 'pdk_CLIENTEclienteCLIENTEcli33'), 'ativo' => true, 'usos' => 0],
    ['id' => 'aaaaaaaa-0000-4000-8000-000000000004', 'nome' => 'IA Consulta', 'user_id' => 'u-equipe', 'nivel' => 'consulta', 'hash' => hash('sha256', 'pdk_CONSULTAconsultaCONSULTA44'), 'ativo' => true, 'usos' => 0],
    ['id' => 'aaaaaaaa-0000-4000-8000-000000000006', 'nome' => 'IA Admin Trabalho', 'user_id' => 'u-admin', 'nivel' => 'trabalho', 'hash' => hash('sha256', 'pdk_ADMTRABadmtrabADMTRAB66'), 'ativo' => true, 'usos' => 0, 'criada_em' => '2026-01-01'],
    ['id' => 'aaaaaaaa-0000-4000-8000-000000000007', 'nome' => 'IA Admin Consulta', 'user_id' => 'u-admin', 'nivel' => 'consulta', 'hash' => hash('sha256', 'pdk_ADMCONadmconADMCONadm77'), 'ativo' => true, 'usos' => 0, 'criada_em' => '2026-01-01'],
    ['id' => 'aaaaaaaa-0000-4000-8000-000000000005', 'nome' => 'IA Revogada', 'user_id' => 'u-admin', 'nivel' => 'total', 'hash' => hash('sha256', 'pdk_REVOGADArevogadaREVOGADA55'), 'ativo' => false, 'usos' => 0]],
  'clients' => [['id' => '11111111-1111-1111-1111-111111111111', 'name' => 'Cliente Um'], ['id' => '22222222-2222-2222-2222-222222222222', 'name' => 'Cliente Dois']],
  'tasks' => [['id' => 'SD-1', 'action' => 'Tarefa do cliente um', 'status' => 'BRIEFING', 'client_id' => '11111111-1111-1111-1111-111111111111'], ['id' => 'SD-2', 'action' => 'Tarefa do cliente dois', 'status' => 'BRIEFING', 'client_id' => '22222222-2222-2222-2222-222222222222']]];
$rows = array_merge($fixos[$tab] ?? [], $db[$tab] ?? []);
$bate = function ($r) use ($q) { foreach ($q as $k => $v) { if (in_array($k, ['select', 'order', 'limit', 'or'], true) || !is_string($v)) continue;
    if (strpos($v, 'eq.') === 0) { $x = $r[$k] ?? ''; if (is_bool($x)) $x = $x ? 'true' : 'false'; if ((string)$x !== substr($v, 3)) return false; }
    elseif ($v === 'is.true') { if (empty($r[$k])) return false; }
    elseif (strpos($v, 'neq.') === 0) { if ((string)($r[$k] ?? '') === substr($v, 4)) return false; }
    elseif (strpos($v, 'lt.') === 0) { if (!(($r[$k] ?? '') < substr($v, 3))) return false; } }
    return true; };
$body = json_decode(file_get_contents('php://input'), true);
if ($m === 'GET') { echo json_encode(array_values(array_filter($rows, $bate))); exit; }
if ($m === 'POST') { $novos = isset($body[0]) ? $body : [$body]; foreach ($novos as &$n) { if (!isset($n['id'])) $n['id'] = sprintf('%08x-0000-4000-8000-%012x', mt_rand(), mt_rand()); if ($tab === 'pd_chaves_ia') $n += ['ativo' => true, 'usos' => 0]; $db[$tab][] = $n; } unset($n); file_put_contents($f, json_encode($db)); http_response_code(201); echo json_encode($novos); exit; }
if ($m === 'PATCH') { $out = []; if (!isset($db[$tab])) $db[$tab] = []; foreach ($db[$tab] as &$r) if ($bate($r)) { $r = array_merge($r, (array)$body); $out[] = $r; } unset($r); file_put_contents($f, json_encode($db)); echo json_encode($out); exit; }
if ($m === 'DELETE') { $db[$tab] = array_values(array_filter($db[$tab] ?? [], fn($r) => !$bate($r))); file_put_contents($f, json_encode($db)); echo '[]'; exit; }
