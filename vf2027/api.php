<?php
// VF 2027 · aprovação de imagens. Guarda decisões e comentários do cliente num arquivo JSON no servidor.
require __DIR__ . '/_cfg.php';
header('Content-Type: application/json; charset=utf-8');
header('Cache-Control: no-store');
$in = json_decode(file_get_contents('php://input') ?: '[]', true) ?: [];
$t = (string)($_GET['t'] ?? ($in['t'] ?? ''));
if (!hash_equals(VF_TOKEN, $t)) { http_response_code(403); echo '{"erro":"link inválido"}'; exit; }
if (!is_dir(VF_DADOS)) { @mkdir(VF_DADOS, 0755, true); @file_put_contents(VF_DADOS . '/.htaccess', "Require all denied\nDeny from all\n"); }
$arq = VF_DADOS . '/vf2027.json';
$fp = fopen($arq, 'c+');
if (!$fp) { http_response_code(500); echo '{"erro":"sem gravação"}'; exit; }
flock($fp, LOCK_EX);
$raw = stream_get_contents($fp);
$est = json_decode($raw ?: '[]', true);
if (!is_array($est)) $est = [];
$est += ['itens' => [], 'concluido' => null];
if ($_SERVER['REQUEST_METHOD'] === 'POST') {
    $nome = mb_substr(trim((string)($in['nome'] ?? '')), 0, 80) ?: 'Cliente';
    $agora = date('c');
    if (!empty($in['concluir'])) {
        $est['concluido'] = ['t' => $agora, 'n' => $nome];
        @file_put_contents(VF_DADOS . '/concluido-' . date('Ymd-His') . '.json', json_encode($est, JSON_UNESCAPED_UNICODE));
    } else {
        $cat = json_decode(file_get_contents(__DIR__ . '/catalogo.json'), true) ?: [];
        $ok = [];
        foreach ($cat as $g) foreach ($g['itens'] as $i) $ok[$i['k']] = 1;
        $ch = array_slice((array)($in['chaves'] ?? []), 0, 1000);
        $st = array_key_exists('status', $in) ? (string)$in['status'] : null;
        if ($st !== null && !in_array($st, ['a', 'r', ''], true)) $st = null;
        $com = isset($in['comentario']) ? mb_substr(trim((string)$in['comentario']), 0, 2000) : '';
        foreach ($ch as $k) {
            $k = (string)$k;
            if (!isset($ok[$k])) continue;
            $it = $est['itens'][$k] ?? ['s' => '', 'c' => []];
            if ($st !== null) { $it['s'] = $st; $it['st'] = $agora; $it['sn'] = $nome; }
            if ($com !== '') { $it['c'][] = ['n' => $nome, 't' => $agora, 'x' => $com]; }
            if ($it['s'] === '' && !$it['c']) unset($est['itens'][$k]); else $est['itens'][$k] = $it;
        }
        $est['concluido'] = null; // mexeu de novo: a revisão volta a ficar aberta
    }
    ftruncate($fp, 0); rewind($fp);
    fwrite($fp, json_encode($est, JSON_UNESCAPED_UNICODE));
    fflush($fp);
}
flock($fp, LOCK_UN); fclose($fp);
echo json_encode($est, JSON_UNESCAPED_UNICODE);
