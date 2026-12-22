<?php
// =====================================================================
// Pontodot — ESTÚDIO (lado do servidor). Equipe/admin.
// POST (sessão): listar · abrir · salvar · arquivar · exportar · galeria · subir · fontes
// GET  (assinado): ?img=<id do Drive>&k=<assinatura>&w=<largura>  → imagem da galeria do cliente (cópia local em cache)
//
// Regras da PD: toda peça é de um cliente (só modelo pode ficar sem). O acervo é o Drive:
//   cliente › MÍDIA     — galeria do cliente (fotos, vídeos, marcas; upload em lote cai aqui)
//   cliente › ESTÚDIO › <peça>  — exportações (todos os recortes)
// Exportações também ficam no bucket público "pecas" (miniaturas e cópia rápida).
// =====================================================================
require_once __DIR__ . '/sd-auth.php';
require_once __DIR__ . '/pd-lib.php';
@set_time_limit(170); @ini_set('memory_limit', '768M');

const ES_CACHE = __DIR__ . '/.cache-midia';
function esAssina($id) { return substr(hash_hmac('sha256', 'midia:' . $id, SD_SECRET_KEY), 0, 24); }
function esPonteOk() { return function_exists('ponte') && defined('SD_PONTE_URL') && defined('SD_PONTE_KEY') && SD_PONTE_KEY; }

// ---------------------------------------------------------------- GET: imagem da galeria (sem sessão; assinatura HMAC)
if (!empty($_GET['img'])) {
    $id = preg_replace('/[^\w\-]/', '', (string)$_GET['img']); $k = preg_replace('/[^a-f0-9]/', '', (string)($_GET['k'] ?? ''));
    $w = (int)($_GET['w'] ?? 0); $w = $w > 0 ? min(4000, max(100, $w)) : 0;
    if (!$id || !hash_equals(esAssina($id), $k)) { http_response_code(403); exit('endereço inválido'); }
    if (!is_dir(ES_CACHE)) { @mkdir(ES_CACHE, 0755, true); @file_put_contents(ES_CACHE . '/.htaccess', "Deny from all\n"); }
    $orig = ES_CACHE . '/' . $id; $tipo = $orig . '.tipo';
    if (!is_file($orig) || filesize($orig) === 0) {
        if (!esPonteOk()) { http_response_code(500); exit('ponte do Drive não configurada'); }
        // arquivos grandes (vídeo, áudio) vêm em pedaços de 15 MB; os pequenos, de uma vez
        try { $r = ponte('baixar_parte', ['fileId' => $id, 'inicio' => 0, 'tamanho' => 15728640]); $mimeD = (string)($r['mime'] ?? 'application/octet-stream'); $fh = fopen($orig, 'wb'); fwrite($fh, base64_decode((string)($r['b64'] ?? ''), true) ?: '');
            $pos = strlen(base64_decode((string)($r['b64'] ?? ''), true) ?: ''); $total = (int)($r['total'] ?? 0); $n = 0;
            while ($pos < $total && empty($r['fim']) && $n++ < 40) { $r = ponte('baixar_parte', ['fileId' => $id, 'inicio' => $pos, 'tamanho' => 15728640]); $b2 = base64_decode((string)($r['b64'] ?? ''), true) ?: ''; if ($b2 === '') break; fwrite($fh, $b2); $pos += strlen($b2); }
            fclose($fh); } catch (Exception $e) { @unlink($orig); http_response_code(502); exit('não consegui buscar no Drive: ' . $e->getMessage()); }
        if (!is_file($orig) || filesize($orig) === 0) { @unlink($orig); http_response_code(502); exit('arquivo vazio'); } @file_put_contents($tipo, $mimeD);
    }
    $mime = is_file($tipo) ? trim((string)file_get_contents($tipo)) : 'image/jpeg';
    $arq = $orig;
    if ($w && stripos($mime, 'image/') === 0 && stripos($mime, 'svg') === false && function_exists('imagecreatefromstring')) {
        $red = $orig . '-' . $w;
        if (!is_file($red)) { $im = @imagecreatefromstring((string)file_get_contents($orig));
            if ($im) { $ow = imagesx($im); $oh = imagesy($im); if ($ow > $w) { $nh = (int)round($oh * $w / $ow); $n = imagecreatetruecolor($w, $nh); imagealphablending($n, false); imagesavealpha($n, true); imagecopyresampled($n, $im, 0, 0, 0, 0, $w, $nh, $ow, $oh);
                    if ($mime === 'image/png') imagepng($n, $red, 6); else imagejpeg($n, $red, 86); imagedestroy($n); } else { copy($orig, $red); } imagedestroy($im); } }
        if (is_file($red)) $arq = $red;
    }
    header('Content-Type: ' . $mime); header('Cache-Control: private, max-age=604800'); header('Access-Control-Allow-Origin: *'); header('Accept-Ranges: bytes');
    $size = filesize($arq); $ini = 0; $fim = $size - 1;
    if (!empty($_SERVER['HTTP_RANGE']) && preg_match('/bytes=(\d*)-(\d*)/', $_SERVER['HTTP_RANGE'], $m)) { $ini = $m[1] !== '' ? (int)$m[1] : max(0, $size - (int)$m[2]); $fim = $m[2] !== '' && $m[1] !== '' ? min($size - 1, (int)$m[2]) : $size - 1; http_response_code(206); header("Content-Range: bytes $ini-$fim/$size"); }
    header('Content-Length: ' . ($fim - $ini + 1)); $fh = fopen($arq, 'rb'); fseek($fh, $ini); $resta = $fim - $ini + 1; while ($resta > 0 && !feof($fh)) { $chunk = fread($fh, min(1048576, $resta)); echo $chunk; $resta -= strlen($chunk); flush(); } fclose($fh); exit;
}

// ---------------------------------------------------------------- POST: equipe
$u = sd_current_user(); if (!in_array($u['role'], ['admin', 'team'], true)) sd_fail('Só a equipe.', 403);
$b = sd_body(); $acao = (string)($b['acao'] ?? 'listar');

function esSobe($path, $bytes, $mime) {   // bucket público "pecas"
    $ch = curl_init(SD_SUPABASE_URL . '/storage/v1/object/pecas/' . implode('/', array_map('rawurlencode', explode('/', $path))));
    curl_setopt_array($ch, [CURLOPT_POST => true, CURLOPT_RETURNTRANSFER => true, CURLOPT_TIMEOUT => 60, CURLOPT_POSTFIELDS => $bytes,
        CURLOPT_HTTPHEADER => ['apikey: ' . SD_SECRET_KEY, 'Authorization: Bearer ' . SD_SECRET_KEY, 'Content-Type: ' . $mime, 'x-upsert: true']]);
    curl_exec($ch); $code = curl_getinfo($ch, CURLINFO_HTTP_CODE); curl_close($ch);
    if ($code >= 300) throw new Exception('Não consegui guardar o arquivo (bucket "pecas" existe? rode o SQL v116). HTTP ' . $code);
    return SD_SUPABASE_URL . '/storage/v1/object/public/pecas/' . implode('/', array_map('rawurlencode', explode('/', $path)));
}
function esB64($s) { $s = (string)$s; if (strpos($s, ',') !== false) $s = substr($s, strpos($s, ',') + 1); $r = base64_decode($s, true); if ($r === false || $r === '') throw new Exception('Arquivo inválido.'); return $r; }
function esCliente($clientId) { if (!$clientId) sd_fail('Escolha o cliente.'); $c = sd_supabase('/rest/v1/clients?id=eq.' . urlencode($clientId) . '&select=id,name,drive_id,drive_url')['body'][0] ?? null; if (!$c) sd_fail('Cliente não encontrado.', 404); return $c; }
function esPastaCliente($c) {   // pasta-raiz do cliente no Drive (cria dentro da pasta mestre, se precisar)
    if (!esPonteOk()) throw new Exception('Ponte do Drive não configurada.');
    $id = $c['drive_id'] ?? null;
    if (!$id) { $raiz = pdDriveClientes(); if (!$raiz) throw new Exception('Este cliente ainda não tem pasta no Drive. Ligue a pasta do cliente (perfil do cliente › Drive) ou defina a pasta mestre dos clientes no painel do admin.');
        $p = ponte('pasta_garantir', ['pai_id' => $raiz, 'nome' => $c['name'], 'criar' => true]); $id = $p['id'] ?? null; if (!$id) throw new Exception('Não consegui criar a pasta do cliente.');
        sd_supabase('/rest/v1/clients?id=eq.' . urlencode($c['id']), 'PATCH', ['drive_id' => $id, 'drive_url' => 'https://drive.google.com/drive/folders/' . $id]); }
    return $id;
}
function esSub($paiId, $nome) { $p = ponte('pasta_garantir', ['pai_id' => $paiId, 'nome' => $nome, 'criar' => true]); if (empty($p['id'])) throw new Exception('Não consegui abrir a pasta ' . $nome . ' no Drive.'); return $p['id']; }
function esNomeSeguro($s) { $s = preg_replace('/[\/\\\\:*?"<>|]+/u', '-', trim((string)$s)); return mb_substr($s, 0, 90) ?: 'peca'; }
$SEL = 'id,client_id,task_id,nome,formato,thumb_url,modelo,arquivada,oculta,criado_por,criado_em,mudado_em,exportada,pauta_id,papel,derivada_tipo,ordem,clients(name)';

if ($acao === 'voz_listar') {   // locuções do cliente, COM a voz usada, o texto e o motor (a lista geral da oficina só traz o essencial)
    $cid = (string)($b['client_id'] ?? ''); if (!$cid) { echo json_encode(['trabalhos' => []]); exit; }
    $r = sd_supabase('/rest/v1/pd_trabalhos?modulo=eq.voz&client_id=eq.' . urlencode($cid) . '&select=id,titulo,status,erro,criado_em,entrada,saida,client_id&order=criado_em.desc&limit=40');
    echo json_encode(['trabalhos' => ($r['code'] ?? 500) < 300 ? ($r['body'] ?? []) : []], JSON_UNESCAPED_UNICODE); exit;
}
// apagar de verdade qualquer coisa feita no Studio: peça (arte/gráfica/filme), copy ou locução. drive:true também manda os arquivos do Drive pra lixeira (recuperável).
function esDriveIds($urls) { $ids = []; foreach ((array)$urls as $u2) { if (preg_match('~/file/d/([\w-]{15,})|[?&]id=([\w-]{15,})~', (string)$u2, $m)) $ids[] = $m[1] ?: $m[2]; } return array_values(array_unique($ids)); }
if ($acao === 'item_apagar') {
    $tipo = (string)($b['tipo'] ?? ''); $iid = (string)($b['id'] ?? ''); $comDrive = !empty($b['drive']); if ($iid === '') sd_fail('Sem id.'); $urls = []; $stor = []; $nome = '';
    if ($tipo === 'copy') { $x = sd_supabase('/rest/v1/pd_copys?id=eq.' . urlencode($iid) . '&select=nome')['body'][0] ?? null; if (!$x) sd_fail('Não encontrei.', 404); $nome = $x['nome'] ?? '';
        sd_supabase('/rest/v1/pd_copys?id=eq.' . urlencode($iid), 'DELETE'); }
    elseif ($tipo === 'audio') { $x = sd_supabase('/rest/v1/pd_trabalhos?id=eq.' . urlencode($iid) . '&select=status,titulo,saida')['body'][0] ?? null; if (!$x) sd_fail('Não encontrei.', 404); if (in_array($x['status'], ['rodando'], true)) sd_fail('Está gravando agora: espere terminar ou cancele na Saída de materiais.');
        $nome = $x['titulo'] ?? ''; foreach ((array)($x['saida']['arquivos'] ?? []) as $a) { if (!empty($a['drive_url'])) $urls[] = $a['drive_url']; if (!empty($a['path'])) $stor[] = $a['path']; }
        sd_supabase('/rest/v1/pd_trabalhos?id=eq.' . urlencode($iid), 'DELETE'); }
    elseif ($tipo === 'lote') { $x = sd_supabase('/rest/v1/pd_pautas?id=eq.' . urlencode($iid) . '&select=nome,principal_id')['body'][0] ?? null; if (!$x) sd_fail('Não encontrei.', 404); $nome = $x['nome'] ?? '';
        $ders = sd_supabase('/rest/v1/pd_pecas?pauta_id=eq.' . urlencode($iid) . '&papel=eq.derivada&select=id,exportada')['body'] ?? [];   // as derivações do lote; a peça-modelo (principal) é sua e fica
        foreach ($ders as $d0) foreach ((array)($d0['exportada'] ?? []) as $a) { if (!empty($a['drive_url'])) $urls[] = $a['drive_url']; if (!empty($a['path'])) $stor[] = $a['path']; }
        if ($ders) sd_supabase('/rest/v1/pd_pecas?pauta_id=eq.' . urlencode($iid) . '&papel=eq.derivada', 'PATCH', ['arquivada' => true]);
        sd_supabase('/rest/v1/pd_pautas?id=eq.' . urlencode($iid), 'DELETE'); }
    elseif (in_array($tipo, ['arte', 'grafica', 'video'], true)) { $x = sd_supabase('/rest/v1/pd_pecas?id=eq.' . urlencode($iid) . '&select=nome,exportada')['body'][0] ?? null; if (!$x) sd_fail('Não encontrei.', 404); $nome = $x['nome'] ?? '';
        foreach ((array)($x['exportada'] ?? []) as $a) { if (!empty($a['drive_url'])) $urls[] = $a['drive_url']; if (!empty($a['path'])) $stor[] = $a['path']; }
        sd_supabase('/rest/v1/pd_pecas?id=eq.' . urlencode($iid), 'PATCH', ['arquivada' => true]); }
    else sd_fail('Tipo desconhecido.');
    foreach ($stor as $sp) { $ch = curl_init(SD_SUPABASE_URL . '/storage/v1/object/pecas/' . implode('/', array_map('rawurlencode', explode('/', $sp)))); curl_setopt_array($ch, [CURLOPT_CUSTOMREQUEST => 'DELETE', CURLOPT_RETURNTRANSFER => true, CURLOPT_TIMEOUT => 20, CURLOPT_HTTPHEADER => ['apikey: ' . SD_SECRET_KEY, 'Authorization: Bearer ' . SD_SECRET_KEY]]); curl_exec($ch); curl_close($ch); }
    $aviso = null; $drive = 0; if ($comDrive && ($ids = esDriveIds($urls))) { try { $r = ponte('lixeira', ['ids' => $ids]); $drive = count(array_filter((array)($r['lixeira'] ?? []), fn($v) => $v === 'ok')); } catch (Exception $e) { $aviso = strpos($e->getMessage(), 'desconhecida') !== false ? 'Tirei da lista, mas os arquivos do Drive ficaram: atualize a ponte do Drive (cole o SD-Ponte.gs novo no Apps Script e reimplante).' : 'Tirei da lista; o Drive não respondeu: ' . $e->getMessage(); } }
    echo json_encode(['ok' => true, 'nome' => $nome, 'drive_na_lixeira' => $drive, 'aviso' => $aviso], JSON_UNESCAPED_UNICODE); exit;
}
if ($acao === 'listar') {
    $q = '/rest/v1/pd_pecas?arquivada=eq.false&select=' . $SEL . '&order=mudado_em.desc&limit=120';
    if (!empty($b['client_id'])) $q .= '&client_id=eq.' . urlencode((string)$b['client_id']);
    if (!empty($b['modelos'])) $q .= '&modelo=eq.true';
    if (empty($b['todas'])) $q .= '&papel=neq.derivada';   // derivadas aparecem dentro da pauta, não na lista geral
    $r = sd_supabase($q);
    if (($r['code'] ?? 500) >= 300) { $r = sd_supabase(str_replace(',oculta', '', $q)); }   // antes do SQL v127
    if (($r['code'] ?? 500) >= 300) { $r = sd_supabase(str_replace([',oculta', ',pauta_id,papel,derivada_tipo,ordem', '&papel=neq.derivada'], '', $q)); }   // antes do SQL v117
    if (($r['code'] ?? 500) >= 300) sd_fail('Rode o SQL v116 (estúdio) no Supabase.', 500);
    $pecas = $r['body'] ?? []; $itens = [];
    foreach ($pecas as $p) { $f = (array)($p['formato'] ?? []); $itens[] = ['id' => $p['id'], 'tipo' => preg_match('/^filme-/', (string)($f['tipo'] ?? '')) ? 'video' : (!empty($f['impresso']) ? 'grafica' : 'arte'), 'nome' => $p['nome'], 'cliente' => $p['clients']['name'] ?? '', 'client_id' => $p['client_id'], 'task_id' => $p['task_id'] ?? null, 'autor_id' => $p['criado_por'] ?? null, 'sub' => (string)($f['nome'] ?? '') . (!empty($p['modelo']) ? ' · modelo' : '') . (($p['papel'] ?? '') === 'derivada' ? ' · derivação' : ''), 'thumb_url' => $p['thumb_url'] ?? null, 'oculta' => !empty($p['oculta']), 'mudado_em' => $p['mudado_em'] ?? $p['criado_em']]; }
    if (empty($b['modelos']) && empty($b['so_pecas'])) {   // tudo que se faz no Studio entra na mesma lista: copys e locuções
        $qc = '/rest/v1/pd_copys?select=id,client_id,task_id,criado_por,nome,variantes,mudado_em,clients(name)&order=mudado_em.desc&limit=60' . (!empty($b['client_id']) ? '&client_id=eq.' . urlencode((string)$b['client_id']) : '');
        $rc = sd_supabase($qc); foreach (($rc['code'] ?? 500) < 300 ? ($rc['body'] ?? []) : [] as $c) { $n = count((array)(($c['variantes']['itens'] ?? []))); $itens[] = ['id' => $c['id'], 'tipo' => 'copy', 'nome' => $c['nome'] ?: 'Copy', 'cliente' => $c['clients']['name'] ?? '', 'client_id' => $c['client_id'], 'task_id' => $c['task_id'] ?? null, 'autor_id' => $c['criado_por'] ?? null, 'sub' => $n ? $n . ' peça' . ($n > 1 ? 's' : '') . ' de texto' : 'sem texto ainda', 'thumb_url' => null, 'oculta' => false, 'mudado_em' => $c['mudado_em']]; }
        $qv = '/rest/v1/pd_trabalhos?modulo=eq.voz&select=id,client_id,task_id,pedido_por,titulo,status,criado_em,saida,clients(name)&order=criado_em.desc&limit=60' . (!empty($b['client_id']) ? '&client_id=eq.' . urlencode((string)$b['client_id']) : '');
        $rv = sd_supabase($qv); foreach (($rv['code'] ?? 500) < 300 ? ($rv['body'] ?? []) : [] as $t) { $ar = ($t['saida']['arquivos'][0] ?? []); $itens[] = ['id' => $t['id'], 'tipo' => 'audio', 'nome' => $t['titulo'] ?: 'Locução', 'cliente' => $t['clients']['name'] ?? '', 'client_id' => $t['client_id'], 'task_id' => $t['task_id'] ?? null, 'autor_id' => $t['pedido_por'] ?? null, 'sub' => ['fila' => 'na fila', 'rodando' => 'gravando…', 'pronto' => 'pronta', 'erro' => 'erro', 'cancelado' => 'cancelada'][$t['status']] ?? $t['status'], 'thumb_url' => null, 'oculta' => false, 'mudado_em' => $t['criado_em'], 'audio_url' => $ar['url'] ?? ($ar['drive_url'] ?? null)]; } }
    if (empty($b['modelos']) && empty($b['so_pecas'])) { $qp = '/rest/v1/pd_pautas?select=id,client_id,nome,status,rodada,principal_id,familia,mudado_em,clients(name)&order=mudado_em.desc&limit=40' . (!empty($b['client_id']) ? '&client_id=eq.' . urlencode((string)$b['client_id']) : ''); $rp = sd_supabase($qp);
        foreach (($rp['code'] ?? 500) < 300 ? ($rp['body'] ?? []) : [] as $pa) $itens[] = ['id' => $pa['id'], 'tipo' => 'lote', 'nome' => $pa['nome'] ?: 'Lote', 'cliente' => $pa['clients']['name'] ?? '', 'client_id' => $pa['client_id'], 'sub' => 'lote' . (!empty($pa['familia']) ? ' · ' . $pa['familia'] : '') . (!empty($pa['rodada']) ? ' · rodada ' . $pa['rodada'] : '') . (!empty($pa['status']) ? ' · ' . $pa['status'] : ''), 'thumb_url' => null, 'oculta' => false, 'mudado_em' => $pa['mudado_em'], 'principal_id' => $pa['principal_id'] ?? null]; }
    // projeto (da tarefa vinculada) e quem criou: só pros itens que vão aparecer (mais recentes)
    usort($itens, fn($a, $b2) => strcmp((string)$b2['mudado_em'], (string)$a['mudado_em']));
    $tids = []; $uids = []; foreach (array_slice($itens, 0, 80) as $it) { if (!empty($it['task_id'])) $tids[$it['task_id']] = 1; if (!empty($it['autor_id'])) $uids[$it['autor_id']] = 1; }
    $mapT = []; $mapU = [];
    if ($tids) { $rt = sd_supabase('/rest/v1/tasks?id=in.(' . implode(',', array_map('rawurlencode', array_keys($tids))) . ')&select=id,project'); foreach (($rt['code'] ?? 500) < 300 ? ($rt['body'] ?? []) : [] as $t0) $mapT[$t0['id']] = (string)($t0['project'] ?? ''); }
    if ($uids) { $ru = sd_supabase('/rest/v1/profiles?id=in.(' . implode(',', array_map('rawurlencode', array_keys($uids))) . ')&select=id,name'); foreach (($ru['code'] ?? 500) < 300 ? ($ru['body'] ?? []) : [] as $u0) $mapU[$u0['id']] = (string)($u0['name'] ?? ''); }
    foreach ($itens as &$it) { $it['projeto'] = !empty($it['task_id']) ? ($mapT[$it['task_id']] ?? '') : ''; $it['criado_por'] = !empty($it['autor_id']) ? ($mapU[$it['autor_id']] ?? '') : ''; } unset($it);
    echo json_encode(['pecas' => $pecas, 'itens' => $itens], JSON_UNESCAPED_UNICODE); exit;
}
if ($acao === 'abrir') {
    $p = sd_supabase('/rest/v1/pd_pecas?id=eq.' . urlencode((string)($b['id'] ?? '')) . '&select=*')['body'][0] ?? null; if (!$p) sd_fail('Peça não encontrada.', 404);
    echo json_encode(['peca' => $p], JSON_UNESCAPED_UNICODE); exit;
}
if ($acao === 'salvar') {
    $id = (string)($b['id'] ?? ''); $doc = is_array($b['doc'] ?? null) ? $b['doc'] : null; if (!$doc) sd_fail('Documento vazio.');
    if (empty($b['client_id']) && empty($b['modelo'])) sd_fail('Toda peça é de um cliente: escolha o cliente no topo (só modelos podem ficar sem).');
    $fmt = is_array($b['formato'] ?? null) ? ['w' => max(64, (int)$b['formato']['w']), 'h' => max(64, (int)$b['formato']['h']), 'nome' => mb_substr((string)($b['formato']['nome'] ?? ''), 0, 40), 'tipo' => mb_substr((string)($b['formato']['tipo'] ?? ''), 0, 30), 'impresso' => !empty($b['formato']['impresso']), 'mm' => is_array($b['formato']['mm'] ?? null) ? [(float)$b['formato']['mm'][0], (float)$b['formato']['mm'][1]] : null, 'sangria' => (float)($b['formato']['sangria'] ?? 0), 'dpi' => (int)($b['formato']['dpi'] ?? 72)] : null;
    $d = ['nome' => mb_substr(trim((string)($b['nome'] ?? '')), 0, 120) ?: 'Sem nome', 'doc' => $doc, 'mudado_em' => gmdate('c'), 'client_id' => ($b['client_id'] ?? null) ?: null, 'task_id' => ($b['task_id'] ?? null) ?: null];
    if ($fmt) $d['formato'] = $fmt; if (isset($b['modelo'])) $d['modelo'] = (bool)$b['modelo'];
    foreach (['pauta_id' => 'id', 'papel' => 'txt', 'derivada_tipo' => 'txt', 'spec' => 'json', 'roteiro' => 'json', 'ordem' => 'int', 'rodada' => 'int'] as $k => $t) if (array_key_exists($k, $b)) $d[$k] = $t === 'json' ? (is_array($b[$k]) ? $b[$k] : null) : ($t === 'int' ? (int)$b[$k] : (($b[$k] ?? null) ?: null));
    if ($id) { try {   // aprendizado: a equipe mexeu nos textos de uma peça derivada pela IA → lição proposta (design) na Escola
        $ant = sd_supabase('/rest/v1/pd_pecas?id=eq.' . urlencode($id) . '&select=doc,spec,derivada_tipo,client_id')['body'][0] ?? null;
        if ($ant && (!empty($ant['spec']) || !empty($ant['derivada_tipo']))) { require_once __DIR__ . '/pd-aprende.php';
            pdAprendeCorrecao('DESIGN_ARTE', 'grafica', $ant['client_id'] ?? null, pdAprendeTextosDoc($ant['doc'] ?? []), pdAprendeTextosDoc($doc), 'peça do Estúdio', (string)($u['name'] ?? '')); }
    } catch (Throwable $e) {} }
    if (!$id) { $d['criado_por'] = $u['id']; $r = sd_supabase('/rest/v1/pd_pecas', 'POST', $d, ['Prefer: return=representation']); $p = $r['body'][0] ?? null; if (!$p) sd_fail('Não consegui criar a peça: ' . ($r['raw'] ?? ''), 500); $id = $p['id']; }
    if (!empty($b['thumb'])) { try { $d['thumb_url'] = esSobe('thumb/' . $id . '.jpg', esB64($b['thumb']), 'image/jpeg') . '?v=' . time(); } catch (Exception $e) { /* miniatura é melhor esforço */ } }
    $r = sd_supabase('/rest/v1/pd_pecas?id=eq.' . urlencode($id), 'PATCH', $d, ['Prefer: return=representation']); if (empty($r['body'][0])) sd_fail('Não consegui salvar: ' . ($r['raw'] ?? ''), 500);
    $p = $r['body'][0]; unset($p['doc']); echo json_encode(['ok' => true, 'peca' => $p], JSON_UNESCAPED_UNICODE); exit;
}
if ($acao === 'ocultar') { sd_supabase('/rest/v1/pd_pecas?id=eq.' . urlencode((string)($b['id'] ?? '')), 'PATCH', ['oculta' => true]); echo json_encode(['ok' => true]); exit; }
if ($acao === 'arquivar') {
    sd_supabase('/rest/v1/pd_pecas?id=eq.' . urlencode((string)($b['id'] ?? '')), 'PATCH', ['arquivada' => !isset($b['arquivada']) || (bool)$b['arquivada'], 'mudado_em' => gmdate('c')]); echo json_encode(['ok' => true]); exit;
}
if ($acao === 'exportar') {   // várias imagens (os recortes) → bucket "pecas" + Drive: cliente › ESTÚDIO › <peça>
    $id = (string)($b['id'] ?? ''); $p = $id ? (sd_supabase('/rest/v1/pd_pecas?id=eq.' . urlencode($id) . '&select=id,nome,client_id,exportada')['body'][0] ?? null) : null;
    $clientId = $p['client_id'] ?? ($b['client_id'] ?? null); if (!$clientId) sd_fail('Toda peça é de um cliente.');
    $base = esNomeSeguro($b['nome'] ?? ($p['nome'] ?? 'peca')); $lista = is_array($b['arquivos'] ?? null) ? $b['arquivos'] : [];
    if (!$lista && !empty($b['imagem'])) $lista = [['sufixo' => '', 'imagem' => $b['imagem'], 'tipo' => $b['tipo'] ?? 'png']];
    if (!$lista) sd_fail('Nada para exportar.');
    $pasta = null; $aviso = null;
    try { $c = esCliente($clientId); $pasta = esSub(esSub(esPastaCliente($c), 'ESTÚDIO'), !empty($b['pasta']) ? esNomeSeguro($b['pasta']) : $base); } catch (Exception $e) { $aviso = 'Sem Drive: ' . $e->getMessage(); }
    $saida = []; $carimbo = date('Ymd-Hi');
    foreach (array_slice($lista, 0, 12) as $a) {
        try { $bytes = esB64($a['imagem'] ?? ''); if (strlen($bytes) > 30 * 1024 * 1024) throw new Exception('imagem grande demais');
            $ext = ($a['tipo'] ?? 'png') === 'jpg' ? 'jpg' : 'png'; $mime = $ext === 'jpg' ? 'image/jpeg' : 'image/png';
            $suf = preg_replace('/[^\w\-]+/u', '', (string)($a['sufixo'] ?? '')); $nome = $base . ($suf ? '-' . $suf : '') . '-' . $carimbo . '.' . $ext;
            $url = esSobe('export/' . ($id ?: 'avulso') . '/' . $nome, $bytes, $mime); $drive = null;
            if ($pasta) { $b64 = base64_encode($bytes); for ($tent = 1; $tent <= 2 && !$drive; $tent++) { try { $g = ponte('gravar', ['folderId' => $pasta, 'nome' => $nome, 'mime' => $mime, 'b64' => $b64, 'substituir' => false]); $drive = $g['url'] ?? null; } catch (Exception $e) { $aviso = 'Cópia pro Drive falhou (' . round(strlen($bytes) / 1048576, 1) . ' MB): ' . $e->getMessage(); if ($tent === 1) usleep(1500000); } } unset($b64); }
            $saida[] = ['nome' => $nome, 'sufixo' => $suf, 'url' => $url, 'drive_url' => $drive, 'em' => gmdate('c')];
            pdAcervo('exportacao', 'estudio', ['categoria' => 'banco_fotos', 'client_id' => $clientId, 'nome' => $nome, 'url' => $drive ?: $url, 'mime' => $mime, 'bytes' => strlen($bytes), 'por' => $u['id']]);
        } catch (Exception $e) { $saida[] = ['sufixo' => (string)($a['sufixo'] ?? ''), 'erro' => $e->getMessage()]; }
    }
    if ($p) { $ex = is_array($p['exportada']) ? $p['exportada'] : []; $ex = array_merge(array_values(array_filter($saida, fn($x) => empty($x['erro']))), $ex); sd_supabase('/rest/v1/pd_pecas?id=eq.' . urlencode($id), 'PATCH', ['exportada' => array_slice($ex, 0, 40)]); }
    echo json_encode(['ok' => true, 'arquivos' => $saida, 'pasta_url' => $pasta ? 'https://drive.google.com/drive/folders/' . $pasta : null, 'aviso' => $aviso], JSON_UNESCAPED_UNICODE); exit;
}
if ($acao === 'galeria') {   // tudo que está em cliente › MÍDIA (e subpastas): imagens, vídeos, marcas
    $c = esCliente((string)($b['client_id'] ?? ''));
    try { $pasta = esSub(esPastaCliente($c), 'MÍDIA'); $l = ponte('listar', ['folderId' => $pasta]); } catch (Exception $e) { sd_fail($e->getMessage(), 500); }
    $itens = [];
    foreach ((array)($l['arquivos'] ?? []) as $f) {
        $m = (string)($f['mime'] ?? ''); $ehImg = stripos($m, 'image/') === 0 && stripos($m, 'svg') === false; $ehVid = stripos($m, 'video/') === 0; $ehSvg = stripos($m, 'svg') !== false; $ehAud = stripos($m, 'audio/') === 0 || preg_match('/\.(mp3|m4a|wav|aac|ogg)$/i', (string)$f['name']);
        if (!$ehImg && !$ehVid && !$ehSvg && !$ehAud) continue;
        $k = esAssina($f['id']); $base = '/pd-estudio.php?img=' . rawurlencode($f['id']) . '&k=' . $k;
        $itens[] = ['id' => $f['id'], 'nome' => $f['name'], 'path' => $f['path'], 'tipo' => $ehVid ? 'video' : ($ehAud ? 'audio' : ($ehSvg ? 'vetor' : 'foto')), 'arquivo' => $base . '&w=0', 'bytes' => (int)($f['size'] ?? 0), 'url' => $f['url'],
            'thumb' => ($ehImg || $ehSvg) ? $base . '&w=400' : null, 'cheia' => ($ehImg || $ehSvg) ? $base . '&w=2400' : null, 'modificado' => $f['modified'] ?? null];
    }
    usort($itens, fn($a, $b2) => strcmp((string)$b2['modificado'], (string)$a['modificado']));
    echo json_encode(['pasta_url' => 'https://drive.google.com/drive/folders/' . $pasta, 'itens' => $itens], JSON_UNESCAPED_UNICODE); exit;
}
function esPastaDoLink($link) { $link = trim((string)$link); if (preg_match('~/folders/([\w\-]+)~', $link, $m)) return $m[1]; if (preg_match('~[?&]id=([\w\-]+)~', $link, $m)) return $m[1]; if (preg_match('~^[\w\-]{20,}$~', $link)) return $link; sd_fail('Cole o link de uma pasta do Drive.'); }
function esItensDaPasta($pasta) {
    try { $l = ponte('listar', ['folderId' => $pasta]); } catch (Exception $e) { sd_fail('Não consegui ler a pasta: ' . $e->getMessage() . ' (a pasta precisa estar compartilhada com a conta da ponte).', 500); }
    $itens = []; $pastas = [];
    foreach ((array)($l['arquivos'] ?? []) as $f) {
        $m = (string)($f['mime'] ?? ''); $ehImg = stripos($m, 'image/') === 0 && stripos($m, 'svg') === false; $ehVid = stripos($m, 'video/') === 0; $ehSvg = stripos($m, 'svg') !== false; $ehAud = stripos($m, 'audio/') === 0 || preg_match('/\.(mp3|m4a|wav|aac|ogg)$/i', (string)$f['name']);
        if (!$ehImg && !$ehVid && !$ehSvg && !$ehAud) continue;
        $sub = strpos((string)$f['path'], '/') !== false ? substr((string)$f['path'], 0, strrpos((string)$f['path'], '/')) : ''; if ($sub !== '') $pastas[$sub] = true;
        $k = esAssina($f['id']); $base = '/pd-estudio.php?img=' . rawurlencode($f['id']) . '&k=' . $k;
        $itens[] = ['id' => $f['id'], 'nome' => $f['name'], 'path' => $f['path'], 'sub' => $sub, 'tipo' => $ehVid ? 'video' : ($ehAud ? 'audio' : ($ehSvg ? 'vetor' : 'foto')), 'arquivo' => $base . '&w=0', 'bytes' => (int)($f['size'] ?? 0), 'url' => $f['url'],
            'thumb' => ($ehImg || $ehSvg) ? $base . '&w=400' : null, 'cheia' => ($ehImg || $ehSvg) ? $base . '&w=2400' : null, 'modificado' => $f['modified'] ?? null];
    }
    usort($itens, fn($a, $b2) => strcmp((string)$a['path'], (string)$b2['path']));
    $ps = array_keys($pastas); sort($ps, SORT_NATURAL | SORT_FLAG_CASE);
    return ['pasta_url' => 'https://drive.google.com/drive/folders/' . $pasta, 'itens' => $itens, 'pastas' => $ps];
}
if ($acao === 'tarefa_reservar') {   // mostra o número da tarefa nova já na entrada (a tarefa só nasce ao avançar)
    $nid = sd_supabase('/rest/v1/rpc/next_task_id', 'POST', new stdClass())['body'] ?? null; if (!$nid || !is_string($nid)) sd_fail('Não consegui gerar o número da tarefa.', 500);
    echo json_encode(['id' => $nid]); exit;
}
if ($acao === 'projetos_cliente') {   // projetos já usados nas tarefas deste cliente
    $cid = (string)($b['client_id'] ?? ''); if (!$cid) { echo json_encode(['projetos' => []]); exit; }
    $r = sd_supabase('/rest/v1/tasks?client_id=eq.' . urlencode($cid) . '&select=project&order=id.desc&limit=300')['body'] ?? []; $o = [];
    foreach ($r as $x) { $p = trim((string)($x['project'] ?? '')); if ($p !== '' && !in_array($p, $o, true)) $o[] = $p; }
    echo json_encode(['projetos' => array_slice($o, 0, 40)], JSON_UNESCAPED_UNICODE); exit;
}
if ($acao === 'tarefa_criar') {   // trabalho É a tarefa: cria a tarefa no funil a partir da ferramenta
    $cid = (string)($b['client_id'] ?? ''); if (!$cid) sd_fail('Toda tarefa é de um cliente.');
    $nid = null; $rs = strtoupper(trim((string)($b['id_reservado'] ?? ''))); if (preg_match('/^SD-\d{3,6}$/', $rs) && !(sd_supabase('/rest/v1/tasks?id=eq.' . urlencode($rs) . '&select=id')['body'][0] ?? null)) $nid = $rs;   // número já mostrado na tela
    if (!$nid) $nid = sd_supabase('/rest/v1/rpc/next_task_id', 'POST', new stdClass())['body'] ?? null; if (!$nid || !is_string($nid)) sd_fail('Não consegui gerar o número da tarefa.', 500);
    $pf = sd_supabase('/rest/v1/profiles?id=eq.' . urlencode($u['id']) . '&select=name,team_key')['body'][0] ?? [];
    $validos = array_values(array_unique(array_filter(array_map(fn($x) => strtoupper(trim((string)($x['team_key'] ?? ''))), sd_supabase('/rest/v1/profiles?team_key=not.is.null&select=team_key&limit=200')['body'] ?? []))));   // o enum team_member = as chaves reais do time
    $resp = strtoupper(trim((string)($pf['team_key'] ?? ''))); if (!in_array($resp, $validos, true)) { $pn = strtoupper(iconv('UTF-8', 'ASCII//TRANSLIT', explode(' ', trim((string)($pf['name'] ?? $u['name'] ?? '')))[0])); $resp = in_array($pn, $validos, true) ? $pn : ($validos[0] ?? 'SERGIO'); }
    $d = ['id' => $nid, 'action' => mb_substr(trim((string)($b['action'] ?? 'Trabalho')), 0, 160), 'status' => in_array($b['status'] ?? '', ['BRIEFING', 'EM ANDAMENTO'], true) ? $b['status'] : 'EM ANDAMENTO', 'resp' => $resp, 'project' => mb_substr((string)($b['project'] ?? 'GERAL'), 0, 60) ?: 'GERAL', 'week' => 'ESTA SEMANA', 'created_by' => $u['id'], 'client_id' => $cid];
    if (!empty($b['date_int']) && preg_match('/^\d{4}-\d{2}-\d{2}/', $b['date_int'])) $d['date_int'] = substr($b['date_int'], 0, 10); if (!empty($b['obs'])) $d['obs'] = mb_substr((string)$b['obs'], 0, 800);
    $r = sd_supabase('/rest/v1/tasks', 'POST', $d, ['Prefer: return=representation']); if (($r['code'] ?? 500) >= 300) sd_fail('Não consegui criar a tarefa (' . $resp . '): ' . mb_substr((string)($r['raw'] ?? json_encode($r['body'] ?? '')), 0, 240), 500);
    pdEvento($nid, 'trabalho', 'Trabalho aberto no Studio Design (' . mb_substr((string)($b['area'] ?? ''), 0, 20) . ')', (string)($b['nome'] ?? ''), $u['name'] ?? 'Equipe', 'humano');
    echo json_encode(['ok' => true, 'tarefa' => $r['body'][0]], JSON_UNESCAPED_UNICODE); exit;
}
if ($acao === 'tarefas_sugeridas') {   // lista de tarefas pra vincular: as que fazem mais sentido pra ESTA ferramenta primeiro; busca simples por número ou texto
    $cid = (string)($b['client_id'] ?? ''); $area = (string)($b['area'] ?? ''); $q = trim((string)($b['q'] ?? '')); $q0 = preg_replace('/[^\p{L}\p{N} .-]/u', '', $q);
    $url = '/rest/v1/tasks?select=id,action,status,client_id,clients(name)&order=id.desc&limit=' . ($q0 !== '' ? 80 : 400);
    if ($q0 !== '') { $e = '*' . str_replace([' ', '*'], ['*', ''], $q0) . '*'; $url .= '&or=(id.ilike.' . rawurlencode($e) . ',action.ilike.' . rawurlencode($e) . ')'; } elseif ($cid) $url .= '&client_id=eq.' . urlencode($cid);
    $ts = sd_supabase($url)['body'] ?? []; $ids = array_map(fn($t) => $t['id'], $ts); $tem = [];
    if ($ids) { $in = '(' . implode(',', array_map(fn($i) => '"' . $i . '"', $ids)) . ')';
        foreach (sd_supabase('/rest/v1/pd_trabalhos?task_id=in.' . rawurlencode($in) . '&select=task_id,modulo&limit=1000')['body'] ?? [] as $r) $tem[$r['task_id']][$r['modulo'] === 'voz' ? 'audio' : ($r['modulo'] === 'video' ? 'video' : 'outro')] = ($tem[$r['task_id']][$r['modulo'] === 'voz' ? 'audio' : ($r['modulo'] === 'video' ? 'video' : 'outro')] ?? 0) + 1;
        foreach (sd_supabase('/rest/v1/pd_pecas?task_id=in.' . rawurlencode($in) . '&select=task_id,formato&limit=1000')['body'] ?? [] as $r) { $k = preg_match('/imp|grafic|print|a4|folder/i', (string)$r['formato']) ? 'grafica' : 'digital'; $tem[$r['task_id']][$k] = ($tem[$r['task_id']][$k] ?? 0) + 1; }
        try { foreach (sd_supabase('/rest/v1/pd_copys?task_id=in.' . rawurlencode($in) . '&select=task_id&limit=1000')['body'] ?? [] as $r) $tem[$r['task_id']]['copys'] = ($tem[$r['task_id']]['copys'] ?? 0) + 1; } catch (Throwable $e) {} }
    $kw = ['copys' => '/copy|legenda|texto|roteiro|calend|slogan|naming|conte[uú]do|post|pauta/i', 'audio' => '/locu|[aá]udio|trilha|spot|r[aá]dio|jingle|podcast|voz/i', 'video' => '/v[ií]deo|reels|filme|corte|stories|motion|anima/i', 'digital' => '/arte|criativo|pe[cç]a|layout|banner|post|feed|stories|an[uú]ncio|campanha|card/i', 'grafica' => '/gr[aá]fic|impress|folder|outdoor|flyer|cartaz|banner|adesivo|r[oó]tulo/i'];
    $out = [];
    foreach ($ts as $t) { $sc = 0; $why = []; if ($cid && $t['client_id'] === $cid) $sc += 30; $n = $tem[$t['id']][$area] ?? 0; if ($n) { $sc += 100 + min(20, $n); $why[] = 'já tem ' . $n . ' ' . ['audio' => 'locuç' . ($n > 1 ? 'ões' : 'ão'), 'video' => 'vídeo' . ($n > 1 ? 's' : ''), 'copys' => 'cop' . ($n > 1 ? 'ys' : 'y'), 'digital' => 'peça' . ($n > 1 ? 's' : ''), 'grafica' => 'peça' . ($n > 1 ? 's' : '')][$area] ?? 'trabalho'; }
        elseif (!empty($tem[$t['id']])) { $sc += 15; $why[] = 'tem trabalho em outra área'; }
        if (isset($kw[$area]) && preg_match($kw[$area], (string)$t['action'])) { $sc += 60; $why[] = 'combina com ' . ['copys' => 'copy', 'audio' => 'locução', 'video' => 'vídeo', 'digital' => 'arte', 'grafica' => 'gráfica'][$area]; }
        if (preg_match('/CONCLU|ENTREG|ARQUIV|CANCEL|PUBLIC/i', (string)$t['status'])) continue;   // entregues não entram na lista
        $out[] = ['id' => $t['id'], 'action' => $t['action'], 'status' => $t['status'], 'cliente' => $t['clients']['name'] ?? '', 'client_id' => $t['client_id'], 'porque' => implode(' · ', $why), 'sc' => $sc]; }
    usort($out, fn($a, $b2) => $b2['sc'] <=> $a['sc'] ?: strcmp($b2['id'], $a['id'])); echo json_encode(['tarefas' => array_slice($out, 0, 300)], JSON_UNESCAPED_UNICODE); exit;
}
if ($acao === 'tarefa_ver') { $id = strtoupper(trim((string)($b['id'] ?? ''))); if (preg_match('/^\d{1,5}$/', $id)) $id = 'SD-' . str_pad($id, 4, '0', STR_PAD_LEFT); $t = sd_supabase('/rest/v1/tasks?id=eq.' . urlencode($id) . '&select=id,action,status,client_id,clients(name)')['body'][0] ?? null; if (!$t) sd_fail('Tarefa ' . $id . ' não existe.', 404); echo json_encode(['tarefa' => $t], JSON_UNESCAPED_UNICODE); exit; }
if ($acao === 'trabalhos_da_tarefa') {   // o que já existe no Studio pra esta tarefa (peças, filmes, copys)
    $tid = (string)($b['task_id'] ?? ''); if (!$tid) sd_fail('Sem tarefa.');
    $pecas = sd_supabase('/rest/v1/pd_pecas?task_id=eq.' . urlencode($tid) . '&arquivada=eq.false&select=id,nome,formato,thumb_url,mudado_em,papel&order=mudado_em.desc&limit=40')['body'] ?? [];
    $copys = []; try { $copys = sd_supabase('/rest/v1/pd_copys?task_id=eq.' . urlencode($tid) . '&select=id,nome,mudado_em,set_id&order=mudado_em.desc&limit=20')['body'] ?? []; } catch (Throwable $e) {}
    $vozes = sd_supabase('/rest/v1/pd_trabalhos?task_id=eq.' . urlencode($tid) . '&modulo=eq.voz&select=id,titulo,status,criado_em&order=criado_em.desc&limit=20')['body'] ?? [];
    $t = sd_supabase('/rest/v1/tasks?id=eq.' . urlencode($tid) . '&select=id,action,client_id,clients(name)')['body'][0] ?? null;
    echo json_encode(['tarefa' => $t, 'pecas' => $pecas, 'copys' => $copys, 'vozes' => $vozes], JSON_UNESCAPED_UNICODE); exit;
}
if ($acao === 'elementos') {   // vetores que existem nas peças do cliente (grafismos, caminhos, máscaras, grupos SVG) — pra reutilizar
    $cid = (string)($b['client_id'] ?? ''); if (!$cid) sd_fail('Escolha o cliente.');
    $r = sd_supabase('/rest/v1/pd_pecas?client_id=eq.' . urlencode($cid) . '&arquivada=eq.false&select=nome,doc,mudado_em&order=mudado_em.desc&limit=40')['body'] ?? [];
    $itens = []; $vistos = [];
    foreach ($r as $pc) { $doc = $pc['doc'] ?? []; $pags = isset($doc['paginas']) ? $doc['paginas'] : [$doc];
        foreach ($pags as $pg) foreach ((array)($pg['objects'] ?? []) as $o) { $t = $o['type'] ?? '';
            $vet = in_array($t, ['path', 'group', 'polygon', 'polyline'], true) || !empty($o['pdMask']) || (($o['pdTag'] ?? '') === 'grafismo'); if (!$vet || preg_match('/logo/i', (string)($o['name'] ?? ''))) continue;
            $chave = md5(($o['name'] ?? '') . '|' . $t . '|' . mb_substr(json_encode($o['path'] ?? $o['objects'] ?? $o['points'] ?? ''), 0, 400)); if (isset($vistos[$chave])) continue; $vistos[$chave] = 1;
            unset($o['clipPath_abs']); $itens[] = ['nome' => trim((string)($o['name'] ?? '')) ?: ($t === 'group' ? 'grupo' : 'vetor'), 'de' => $pc['nome'], 'obj' => $o]; if (count($itens) >= 40) break 3; } }
    echo json_encode(['itens' => $itens], JSON_UNESCAPED_UNICODE); exit;
}
if ($acao === 'banco_listar') {   // bancos salvos: da PD + deste cliente
    $q = '/rest/v1/pd_bancos_drive?select=id,nome,folder_id,url,client_id&order=nome.asc'; $cid = (string)($b['client_id'] ?? '');
    $q .= $cid ? '&or=(client_id.is.null,client_id.eq.' . urlencode($cid) . ')' : '&client_id=is.null';
    $r = sd_supabase($q); if (($r['code'] ?? 500) >= 300) sd_fail('Rode o SQL v125 (bancos do Drive) no Supabase.', 500);
    echo json_encode(['bancos' => $r['body'] ?? []], JSON_UNESCAPED_UNICODE); exit;
}
if ($acao === 'banco_ver') {   // lista uma pasta do Drive (salva ou só colada)
    $pasta = !empty($b['id']) ? (sd_supabase('/rest/v1/pd_bancos_drive?id=eq.' . urlencode((string)$b['id']) . '&select=folder_id')['body'][0]['folder_id'] ?? sd_fail('Banco não encontrado.', 404)) : esPastaDoLink($b['link'] ?? '');
    $out = esItensDaPasta($pasta); $out['folder_id'] = $pasta;
    $out['salvo'] = (bool)(sd_supabase('/rest/v1/pd_bancos_drive?folder_id=eq.' . urlencode($pasta) . '&select=id&limit=1')['body'][0] ?? null);
    echo json_encode($out, JSON_UNESCAPED_UNICODE); exit;
}
if ($acao === 'banco_salvar') {
    $pasta = esPastaDoLink($b['link'] ?? ''); $nome = mb_substr(trim((string)($b['nome'] ?? '')), 0, 80) ?: 'Banco'; $cid = !empty($b['client_id']) ? (string)$b['client_id'] : null;
    $r = sd_supabase('/rest/v1/pd_bancos_drive', 'POST', ['nome' => $nome, 'folder_id' => $pasta, 'url' => 'https://drive.google.com/drive/folders/' . $pasta, 'client_id' => $cid, 'criado_por' => $u['id']], ['Prefer: return=representation']);
    if (($r['code'] ?? 500) >= 300) sd_fail(strpos((string)($r['raw'] ?? ''), 'duplicate') !== false ? 'Este banco já está salvo.' : 'Rode o SQL v125 no Supabase.', 500);
    pdAcervo('link', 'estudio', ['categoria' => 'banco_fotos', 'client_id' => $cid, 'nome' => $nome, 'url' => 'https://drive.google.com/drive/folders/' . $pasta, 'nota' => 'Banco de imagens no Drive', 'por' => $u['id']]);
    echo json_encode(['ok' => true, 'banco' => $r['body'][0]], JSON_UNESCAPED_UNICODE); exit;
}
if ($acao === 'banco_apagar') { sd_supabase('/rest/v1/pd_bancos_drive?id=eq.' . urlencode((string)($b['id'] ?? '')) . ($u['role'] === 'admin' ? '' : '&criado_por=eq.' . urlencode($u['id'])), 'DELETE'); echo json_encode(['ok' => true]); exit; }
if ($acao === 'subir') {   // upload em lote para cliente › MÍDIA (› subpasta opcional). Cada arquivo numa chamada; o navegador manda um por vez.
    $c = esCliente((string)($b['client_id'] ?? '')); $a = (array)($b['arquivo'] ?? []); if (empty($a['b64']) || empty($a['nome'])) sd_fail('Arquivo vazio.');
    $bytes = esB64($a['b64']); if (strlen($bytes) > 45 * 1024 * 1024) sd_fail('Por enquanto a ponte do Drive aceita até 45 MB por arquivo. Para maiores, suba direto na pasta MÍDIA do cliente no Drive.');
    try { $pasta = esSub(esPastaCliente($c), 'MÍDIA'); if (!empty($b['subpasta'])) $pasta = esSub($pasta, esNomeSeguro($b['subpasta']));
        $g = ponte('gravar', ['folderId' => $pasta, 'nome' => esNomeSeguro($a['nome']), 'mime' => (string)($a['mime'] ?? 'application/octet-stream'), 'b64' => base64_encode($bytes), 'substituir' => false]); }
    catch (Exception $e) { sd_fail($e->getMessage(), 500); }
    pdAcervo('upload', 'estudio', ['categoria' => stripos((string)($a['mime'] ?? ''), 'video/') === 0 ? 'videos' : 'banco_fotos', 'client_id' => $c['id'], 'nome' => esNomeSeguro($a['nome']), 'url' => (string)($g['url'] ?? ''), 'mime' => (string)($a['mime'] ?? ''), 'bytes' => strlen($bytes), 'por' => $u['id']]);
    echo json_encode(['ok' => true, 'id' => $g['id'] ?? null, 'url' => $g['url'] ?? null]); exit;
}
if ($acao === 'fontes_casa') {   // as fontes da PD moram numa pasta do Drive (SD_DRIVE_FONTES); servidas pelo proxy assinado
    $pasta = pdDriveFontes();
    if (!esPonteOk()) echo json_encode(['fontes' => [], 'aviso' => 'Ponte do Drive não configurada.']); else {
        try { $l = ponte('listar', ['folderId' => $pasta]); } catch (Exception $e) { echo json_encode(['fontes' => [], 'aviso' => $e->getMessage()]); exit; }
        $out = [];
        foreach ((array)($l['arquivos'] ?? []) as $f) { if (!preg_match('/\.(ttf|otf|woff2?)$/i', (string)$f['name'])) continue;
            $nome = preg_replace('/\.(ttf|otf|woff2?)$/i', '', (string)$f['name']); $fam = trim(preg_replace('/[-_ ]?(regular|bold|black|light|medium|semibold|extrabold|italic|thin|heavy|book)+$/i', '', str_replace(['_', '-'], ' ', $nome))) ?: $nome;
            $peso = preg_match('/black|heavy|extrabold/i', $nome) ? '900' : (preg_match('/bold|semibold/i', $nome) ? '700' : (preg_match('/light|thin/i', $nome) ? '300' : '400')); $ital = (bool)preg_match('/italic/i', $nome);
            $out[] = ['id' => $f['id'], 'arquivo' => $f['name'], 'familia' => $fam, 'peso' => $peso, 'italico' => $ital, 'url' => '/pd-estudio.php?img=' . rawurlencode($f['id']) . '&k=' . esAssina($f['id'])]; }
        usort($out, fn($a, $b2) => strcasecmp($a['familia'] . $a['peso'], $b2['familia'] . $b2['peso']));
        echo json_encode(['fontes' => $out, 'pasta_url' => 'https://drive.google.com/drive/folders/' . $pasta], JSON_UNESCAPED_UNICODE); }
    exit;
}
if ($acao === 'fonte_subir') {   // sobe uma fonte: para a PD (Drive) ou para o kit do cliente (bucket brand-assets + brand_kits.fonts)
    $a = (array)($b['arquivo'] ?? []); if (empty($a['b64']) || empty($a['nome']) || !preg_match('/\.(ttf|otf|woff2?)$/i', (string)$a['nome'])) sd_fail('Mande um arquivo .ttf, .otf ou .woff.');
    $bytes = esB64($a['b64']); $nome = esNomeSeguro($a['nome']); $fam = mb_substr(trim((string)($b['familia'] ?? '')), 0, 60) ?: preg_replace('/\.(ttf|otf|woff2?)$/i', '', $nome);
    if (($b['destino'] ?? 'casa') === 'cliente') {
        $c = esCliente((string)($b['client_id'] ?? '')); $path = 'fonts/' . $c['id'] . '/' . time() . '_' . preg_replace('/[^a-zA-Z0-9._-]/', '_', $nome);
        $ch = curl_init(SD_SUPABASE_URL . '/storage/v1/object/brand-assets/' . $path); curl_setopt_array($ch, [CURLOPT_POST => true, CURLOPT_RETURNTRANSFER => true, CURLOPT_TIMEOUT => 60, CURLOPT_POSTFIELDS => $bytes, CURLOPT_HTTPHEADER => ['apikey: ' . SD_SECRET_KEY, 'Authorization: Bearer ' . SD_SECRET_KEY, 'Content-Type: font/' . strtolower(pathinfo($nome, PATHINFO_EXTENSION)), 'x-upsert: true']]);
        curl_exec($ch); $code = curl_getinfo($ch, CURLINFO_HTTP_CODE); curl_close($ch); if ($code >= 300) sd_fail('Não consegui guardar a fonte (HTTP ' . $code . ').', 500);
        $url = SD_SUPABASE_URL . '/storage/v1/object/public/brand-assets/' . $path;
        $k = sd_supabase('/rest/v1/brand_kits?client_id=eq.' . urlencode($c['id']) . '&select=id,fonts')['body'][0] ?? null; $fonts = is_array($k['fonts'] ?? null) ? $k['fonts'] : []; $fonts[] = ['name' => $fam, 'file_url' => $url, 'file_name' => $nome];
        if ($k) sd_supabase('/rest/v1/brand_kits?id=eq.' . urlencode($k['id']), 'PATCH', ['fonts' => $fonts, 'updated_at' => gmdate('c'), 'updated_by' => $u['id']]); else sd_supabase('/rest/v1/brand_kits', 'POST', ['client_id' => $c['id'], 'fonts' => $fonts, 'updated_by' => $u['id']]);
        pdAcervo('upload', 'estudio', ['categoria' => 'marca', 'client_id' => $c['id'], 'nome' => $nome, 'url' => $url, 'mime' => 'font', 'bytes' => strlen($bytes), 'por' => $u['id']]);
        echo json_encode(['ok' => true, 'url' => $url, 'familia' => $fam]); exit;
    }
    $pasta = pdDriveFontes();
    try { $g = ponte('gravar', ['folderId' => $pasta, 'nome' => $nome, 'mime' => 'font/' . strtolower(pathinfo($nome, PATHINFO_EXTENSION)), 'b64' => base64_encode($bytes), 'substituir' => false]); } catch (Exception $e) { sd_fail($e->getMessage(), 500); }
    pdAcervo('upload', 'estudio', ['categoria' => 'marca', 'nome' => $nome, 'url' => (string)($g['url'] ?? ''), 'mime' => 'font', 'bytes' => strlen($bytes), 'nota' => 'fonte da PD', 'por' => $u['id']]);
    echo json_encode(['ok' => true, 'id' => $g['id'] ?? null]); exit;
}
if ($acao === 'kit_cor_salvar') {   // cor nova na paleta do cliente
    $c = esCliente((string)($b['client_id'] ?? '')); $hex = strtolower(trim((string)($b['hex'] ?? ''))); if (!preg_match('/^#[0-9a-f]{6}$/', $hex)) sd_fail('Cor inválida.');
    $nome = mb_substr(trim((string)($b['nome'] ?? '')), 0, 40) ?: $hex;
    $k = sd_supabase('/rest/v1/brand_kits?client_id=eq.' . urlencode($c['id']) . '&select=id,colors')['body'][0] ?? null; $cores = is_array($k['colors'] ?? null) ? $k['colors'] : [];
    if (!empty($b['remover'])) $cores = array_values(array_filter($cores, fn($x) => strtolower((string)($x['hex'] ?? '')) !== $hex)); elseif (!array_filter($cores, fn($x) => strtolower((string)($x['hex'] ?? '')) === $hex)) $cores[] = ['name' => $nome, 'hex' => $hex];
    if ($k) sd_supabase('/rest/v1/brand_kits?id=eq.' . urlencode($k['id']), 'PATCH', ['colors' => $cores, 'updated_at' => gmdate('c'), 'updated_by' => $u['id']]); else sd_supabase('/rest/v1/brand_kits', 'POST', ['client_id' => $c['id'], 'colors' => $cores, 'updated_by' => $u['id']]);
    echo json_encode(['ok' => true, 'colors' => $cores], JSON_UNESCAPED_UNICODE); exit;
}
if ($acao === 'fontes') {   // status dos conectores de mídia (para o Estúdio avisar e para o admin ver)
    $f = ['pexels' => defined('SD_PEXELS_KEY') && SD_PEXELS_KEY, 'unsplash' => defined('SD_UNSPLASH_KEY') && SD_UNSPLASH_KEY, 'pixabay' => defined('SD_PIXABAY_KEY') && SD_PIXABAY_KEY, 'drive' => esPonteOk()];
    echo json_encode(['fontes' => $f]); exit;
}
sd_fail('Ação desconhecida.');
