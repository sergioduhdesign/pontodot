<?php
// Pontodot — LOCUÇÃO premium, na hora (OpenAI gpt-4o-mini-tts, pt-BR natural). Precisa de SD_OPENAI_KEY no sd-config.php.
// Entrega: MP3 no Storage (bucket "pecas", público) + cópia em cliente › MÍDIA › ÁUDIO no Drive + registro em pd_trabalhos (módulo voz, pronto)
// pra aparecer em Saída de materiais e na tela de Locução. A oficina (Kokoro) continua como alternativa gratuita.
require_once __DIR__ . '/sd-auth.php';
define('PD_SO_FUNCOES', true);
require_once __DIR__ . '/pd-lib.php';
require_once __DIR__ . '/pd-estudio-ia.php';
header('Content-Type: application/json; charset=utf-8');
@set_time_limit(180);
$u = sd_current_user(); if (!in_array($u['role'], ['admin', 'team'], true)) sd_fail('Só a equipe.', 403);
$b = sd_body(); $acao = (string)($b['acao'] ?? 'gerar');
$VOZES = ['dora' => ['nova', 'feminina · clara, institucional'], 'alex' => ['ash', 'masculina · jovem, direta'], 'santa' => ['onyx', 'masculina · grave, narrador'], 'lia' => ['coral', 'feminina · quente, próxima'], 'sol' => ['sage', 'feminina · calma, premium'], 'rui' => ['echo', 'masculina · neutra, comercial']];
$ELEVEN = defined('SD_ELEVEN_KEY') && SD_ELEVEN_KEY;   // ElevenLabs: se tiver chave, vira o motor premium (vozes da conta, pt-BR)
function elTts($voice, $texto, $vel, $tom) { $ch = curl_init('https://api.elevenlabs.io/v1/text-to-speech/' . rawurlencode($voice) . '?output_format=mp3_44100_128');
    $est = $tom && preg_match('/baix|íntim|calm|suave|solene/iu', $tom) ? .6 : ($tom && preg_match('/energ|anim|vibr|rápid/iu', $tom) ? .3 : .45);
    curl_setopt_array($ch, [CURLOPT_POST => true, CURLOPT_RETURNTRANSFER => true, CURLOPT_TIMEOUT => 150, CURLOPT_HTTPHEADER => ['xi-api-key: ' . SD_ELEVEN_KEY, 'Content-Type: application/json', 'Accept: audio/mpeg'],
        CURLOPT_POSTFIELDS => json_encode(['text' => $texto, 'model_id' => 'eleven_multilingual_v2', 'language_code' => 'pt', 'voice_settings' => ['stability' => $est, 'similarity_boost' => .8, 'style' => .25, 'use_speaker_boost' => true, 'speed' => max(.7, min(1.2, (float)$vel))]])]);
    $o = curl_exec($ch); $c = curl_getinfo($ch, CURLINFO_HTTP_CODE); $e = curl_error($ch); curl_close($ch); return [$c, (string)$o, $e]; }
if ($acao === 'vozes' && $ELEVEN) {
    $ch = curl_init('https://api.elevenlabs.io/v1/voices'); curl_setopt_array($ch, [CURLOPT_RETURNTRANSFER => true, CURLOPT_TIMEOUT => 20, CURLOPT_HTTPHEADER => ['xi-api-key: ' . SD_ELEVEN_KEY]]); $o = curl_exec($ch); $c = curl_getinfo($ch, CURLINFO_HTTP_CODE); curl_close($ch);
    if ($c !== 200) sd_fail('ElevenLabs respondeu HTTP ' . $c . ' ao listar vozes (confira a chave).', 502);
    $L = []; foreach ((json_decode($o, true)['voices'] ?? []) as $v) { $lb = $v['labels'] ?? []; $L[] = ['id' => $v['voice_id'], 'nome' => $v['name'], 'desc' => trim(($lb['gender'] ?? '') . ' · ' . ($lb['descriptive'] ?? ($lb['description'] ?? '')) . ' ' . ($lb['accent'] ?? ''), ' ·'), 'amostra' => $v['preview_url'] ?? null]; }
    usort($L, fn($a, $b) => (int)(stripos($b['desc'], 'brazil') !== false) <=> (int)(stripos($a['desc'], 'brazil') !== false));   // brasileiras primeiro
    echo json_encode(['premium' => true, 'eleven' => true, 'vozes' => $L], JSON_UNESCAPED_UNICODE); exit; }
if ($acao === 'vozes') { echo json_encode(['premium' => defined('SD_OPENAI_KEY') && SD_OPENAI_KEY, 'vozes' => array_map(fn($k, $v) => ['id' => $k, 'nome' => ucfirst($k), 'desc' => $v[1]], array_keys($VOZES), $VOZES)], JSON_UNESCAPED_UNICODE); exit; }
if ($acao === 'direcao_ler' || $acao === 'direcao_salvar') {   // direção de locução do cliente (voz, energia, ritmo, pronúncia das marcas) — um JSON por cliente no Storage
    $cid0 = preg_replace('/[^A-Za-z0-9-]/', '', (string)($b['client_id'] ?? '')); if (!$cid0) sd_fail('Escolha o cliente.'); $key = 'voz-direcao/' . $cid0 . '.json'; $hdr = ['apikey: ' . SD_SECRET_KEY, 'Authorization: Bearer ' . SD_SECRET_KEY];
    if ($acao === 'direcao_ler') { $ch = curl_init(SD_SUPABASE_URL . '/storage/v1/object/pecas/' . $key . '?t=' . time()); curl_setopt_array($ch, [CURLOPT_RETURNTRANSFER => true, CURLOPT_TIMEOUT => 10, CURLOPT_HTTPHEADER => $hdr]); $o = curl_exec($ch); $c = curl_getinfo($ch, CURLINFO_HTTP_CODE); curl_close($ch); echo json_encode(['direcao' => $c === 200 ? (json_decode((string)$o, true) ?: null) : null], JSON_UNESCAPED_UNICODE); exit; }
    $d = is_array($b['direcao'] ?? null) ? $b['direcao'] : []; $clean = []; foreach (['voz', 'motor', 'vel', 'tom', 'di', 'dp', 'dE', 'dR'] as $k) if (isset($d[$k])) $clean[$k] = mb_substr((string)$d[$k], 0, 700);
    $ch = curl_init(SD_SUPABASE_URL . '/storage/v1/object/pecas/' . $key); curl_setopt_array($ch, [CURLOPT_POST => true, CURLOPT_RETURNTRANSFER => true, CURLOPT_TIMEOUT => 15, CURLOPT_POSTFIELDS => json_encode($clean, JSON_UNESCAPED_UNICODE), CURLOPT_HTTPHEADER => array_merge($hdr, ['Content-Type: application/json', 'x-upsert: true'])]); curl_exec($ch); $c = curl_getinfo($ch, CURLINFO_HTTP_CODE); curl_close($ch);
    if ($c >= 300) sd_fail('Não consegui guardar a direção (HTTP ' . $c . ').', 500); echo json_encode(['ok' => true]); exit;
}
if ($acao === 'preparar') {   // roteiro visual → roteiro falado (números, datas, siglas, marcas por extenso), sem mudar o sentido
    $t = trim((string)($b['texto'] ?? '')); if ($t === '') sd_fail('Sem texto.'); $pron = mb_substr(trim((string)($b['pronuncia'] ?? '')), 0, 400);
    $sys = "Você prepara roteiros de locução em português do Brasil para serem LIDOS EM VOZ ALTA. Reescreva SÓ a forma de leitura: valores por extenso (R$ 1.350 → mil trezentos e cinquenta reais), datas, horários, metragens (m² → metros quadrados), telefones em grupos, siglas (leia como se fala), endereços e abreviações. NÃO mude o sentido, não acrescente nem corte frases, preserve as linhas em branco (pausas) e as palavras em MAIÚSCULAS (ênfase). Se houver regras de pronúncia, aplique. Responda SÓ com o texto pronto, sem comentários.";
    try { [$out] = paClaude($sys, [['type' => 'text', 'text' => ($pron ? "REGRAS DE PRONÚNCIA: $pron\n\n" : '') . "ROTEIRO:\n$t"]], 3000); } catch (Exception $e) { sd_fail($e->getMessage(), 502); }
    echo json_encode(['texto' => trim((string)$out)], JSON_UNESCAPED_UNICODE); exit;
}
if ($acao === 'amostra') {   // frase de amostra de cada voz: gerada UMA vez, guardada no Storage e reaproveitada (custo zero nas próximas)
    if ($ELEVEN) { $ch = curl_init('https://api.elevenlabs.io/v1/voices/' . rawurlencode(preg_replace('/[^A-Za-z0-9]/', '', (string)($b['voz'] ?? ''))) ); curl_setopt_array($ch, [CURLOPT_RETURNTRANSFER => true, CURLOPT_TIMEOUT => 15, CURLOPT_HTTPHEADER => ['xi-api-key: ' . SD_ELEVEN_KEY]]); $o = curl_exec($ch); curl_close($ch); $pu = json_decode((string)$o, true)['preview_url'] ?? null; if (!$pu) sd_fail('Essa voz não tem amostra.'); echo json_encode(['ok' => true, 'url' => $pu, 'cache' => true]); exit; }
    $vk = strtolower((string)($b['voz'] ?? '')); if (!isset($VOZES[$vk])) sd_fail('Voz desconhecida.');
    $key = 'voz-amostras/' . $vk . '-v1.mp3'; $pub = SD_SUPABASE_URL . '/storage/v1/object/public/pecas/' . $key;
    $ch = curl_init($pub); curl_setopt_array($ch, [CURLOPT_NOBODY => true, CURLOPT_RETURNTRANSFER => true, CURLOPT_TIMEOUT => 10]); curl_exec($ch); $ok = curl_getinfo($ch, CURLINFO_HTTP_CODE) === 200; curl_close($ch);
    if ($ok) { echo json_encode(['ok' => true, 'url' => $pub, 'cache' => true]); exit; }
    if (!defined('SD_OPENAI_KEY') || !SD_OPENAI_KEY) sd_fail('Sem SD_OPENAI_KEY no servidor.');
    $frase = 'Olá, eu sou a voz ' . ucfirst($vk) . '. Morar bem é acordar com a luz certa, todos os dias.';
    $ch = curl_init('https://api.openai.com/v1/audio/speech');
    curl_setopt_array($ch, [CURLOPT_POST => true, CURLOPT_RETURNTRANSFER => true, CURLOPT_TIMEOUT => 60, CURLOPT_HTTPHEADER => ['Authorization: Bearer ' . SD_OPENAI_KEY, 'Content-Type: application/json'],
        CURLOPT_POSTFIELDS => json_encode(['model' => 'gpt-4o-mini-tts', 'voice' => $VOZES[$vk][0], 'input' => $frase, 'instructions' => 'Locução publicitária em português do Brasil, natural, dicção clara. Tom confiante e próximo.', 'response_format' => 'mp3'])]);
    $mp3 = curl_exec($ch); $code = curl_getinfo($ch, CURLINFO_HTTP_CODE); curl_close($ch); if ($code !== 200 || strlen((string)$mp3) < 1000) sd_fail('A voz respondeu HTTP ' . $code . '.', 502);
    $up = function () use ($mp3, $key) { $ch = curl_init(SD_SUPABASE_URL . '/storage/v1/object/pecas/' . $key); curl_setopt_array($ch, [CURLOPT_POST => true, CURLOPT_RETURNTRANSFER => true, CURLOPT_TIMEOUT => 30, CURLOPT_POSTFIELDS => $mp3, CURLOPT_HTTPHEADER => ['apikey: ' . SD_SECRET_KEY, 'Authorization: Bearer ' . SD_SECRET_KEY, 'Content-Type: audio/mpeg', 'x-upsert: true']]); curl_exec($ch); $c = curl_getinfo($ch, CURLINFO_HTTP_CODE); curl_close($ch); return $c; };
    if ($up() >= 300) { echo json_encode(['ok' => true, 'url' => 'data:audio/mpeg;base64,' . base64_encode($mp3), 'cache' => false]); exit; }   // não guardou: toca assim mesmo
    echo json_encode(['ok' => true, 'url' => $pub, 'cache' => false]); exit; }
if ($acao !== 'gerar') sd_fail('Ação desconhecida.');
if (!$ELEVEN && (!defined('SD_OPENAI_KEY') || !SD_OPENAI_KEY)) sd_fail('Sem SD_ELEVEN_KEY nem SD_OPENAI_KEY no servidor: a locução premium não tem chave. Use a voz da oficina.');
$texto = trim((string)($b['texto'] ?? '')); if ($texto === '') sd_fail('Sem texto.'); if (mb_strlen($texto) > 4000) sd_fail('Até 4.000 caracteres por locução (divida em partes).');
$cid = (string)($b['client_id'] ?? ''); if (!$cid) sd_fail('Escolha o cliente.');
$vk = $ELEVEN ? preg_replace('/[^A-Za-z0-9]/', '', (string)($b['voz'] ?? '')) : strtolower((string)($b['voz'] ?? 'dora')); $voz = $VOZES[$vk] ?? $VOZES['dora']; if ($ELEVEN && !$vk) sd_fail('Escolha a voz.'); $vel = max(.7, min(1.4, (float)($b['velocidade'] ?? 1)));
$tom = trim((string)($b['tom'] ?? '')); $nome = preg_replace('/[^\w\-. ]+/u', '-', (string)($b['nome'] ?? 'locucao')) ?: 'locucao';
$ritmo = $vel < .85 ? 'muito lento e solene, pausas longas' : ($vel < .95 ? 'lento e calmo, sem pressa' : ($vel > 1.2 ? 'muito rápido e dinâmico, comercial de rádio' : ($vel > 1.08 ? 'ágil e animado' : 'natural de conversa, ritmo moderado')));
$instr = "Voice: locutor(a) profissional de publicidade, português do Brasil, sem sotaque estrangeiro, dicção clara.\nTone/Direção: " . ($tom ? mb_substr($tom, 0, 700) : 'confiante e próximo, como um narrador de marca premium') . ".\nPacing: $ritmo.\nPauses: respeite a pontuação; linha em branco = pausa curta e respirada.\nEmphasis: palavras em MAIÚSCULAS ganham ênfase clara.\nRegra: leia o roteiro integralmente, sem acrescentar, trocar nem omitir palavras; as indicações de direção não são para serem faladas.";
// 1) gera
if ($ELEVEN) { [$code, $mp3, $err] = elTts($vk, $texto, $vel, $tom); }
else {
$ch = curl_init('https://api.openai.com/v1/audio/speech');
curl_setopt_array($ch, [CURLOPT_POST => true, CURLOPT_RETURNTRANSFER => true, CURLOPT_TIMEOUT => 150, CURLOPT_HTTPHEADER => ['Authorization: Bearer ' . SD_OPENAI_KEY, 'Content-Type: application/json'],
    CURLOPT_POSTFIELDS => json_encode(['model' => 'gpt-4o-mini-tts', 'voice' => $voz[0], 'input' => $texto, 'instructions' => $instr, 'response_format' => 'mp3', 'speed' => round((float)$vel, 2)])]);
$mp3 = curl_exec($ch); $code = curl_getinfo($ch, CURLINFO_HTTP_CODE); $err = curl_error($ch); curl_close($ch); }
if (!$ELEVEN && $code === 200 && $mp3) pdOpenaiLog('voz', 'gpt-4o-mini-tts', mb_strlen($texto) / 900 * 0.015, mb_strlen($texto) . ' caracteres');
if ($code !== 200 || !$mp3 || strlen($mp3) < 1000) sd_fail('A voz premium respondeu HTTP ' . $code . ($err ? ' · ' . $err : '') . ' · ' . mb_substr((string)$mp3, 0, 200), 502);
$arq = $nome . '-' . date('Ymd-His') . '.mp3';   // nome bonito (Drive)
$slug = trim(preg_replace('/[^A-Za-z0-9._-]+/', '-', (string)iconv('UTF-8', 'ASCII//TRANSLIT', $nome)), '-') ?: 'locucao'; $path = 'voz/' . $cid . '/' . $slug . '-' . date('Ymd-His') . '.mp3';   // chave do Storage só em ASCII
// 2) guarda no Storage (bucket pecas, público). Se o bucket não existir ou barrar áudio, cria/ajusta e tenta de novo; se ainda assim falhar, a locução segue só pelo Drive.
$aviso = null; $url = null; $pathEnc = implode('/', array_map('rawurlencode', explode('/', $path)));
$sbHdr = ['apikey: ' . SD_SECRET_KEY, 'Authorization: Bearer ' . SD_SECRET_KEY];
$subir = function () use ($mp3, $pathEnc, $sbHdr) { $ch = curl_init(SD_SUPABASE_URL . '/storage/v1/object/pecas/' . $pathEnc);
    curl_setopt_array($ch, [CURLOPT_POST => true, CURLOPT_RETURNTRANSFER => true, CURLOPT_TIMEOUT => 60, CURLOPT_POSTFIELDS => $mp3, CURLOPT_HTTPHEADER => array_merge($sbHdr, ['Content-Type: audio/mpeg', 'x-upsert: true'])]);
    $out = curl_exec($ch); $c = curl_getinfo($ch, CURLINFO_HTTP_CODE); curl_close($ch); return [$c, (string)$out]; };
[$c2, $o2] = $subir();
if ($c2 >= 300) {   // conserta o bucket: cria se faltar; se existir, libera qualquer tipo de arquivo e tamanho
    $api = function ($m, $u2, $body) use ($sbHdr) { $ch = curl_init(SD_SUPABASE_URL . '/storage/v1' . $u2); curl_setopt_array($ch, [CURLOPT_CUSTOMREQUEST => $m, CURLOPT_RETURNTRANSFER => true, CURLOPT_TIMEOUT => 30, CURLOPT_POSTFIELDS => json_encode($body), CURLOPT_HTTPHEADER => array_merge($sbHdr, ['Content-Type: application/json'])]); curl_exec($ch); $c = curl_getinfo($ch, CURLINFO_HTTP_CODE); curl_close($ch); return $c; };
    $cc = $api('POST', '/bucket', ['id' => 'pecas', 'name' => 'pecas', 'public' => true]);
    $api('PUT', '/bucket/pecas', ['public' => true, 'file_size_limit' => null, 'allowed_mime_types' => null]);
    [$c2, $o2] = $subir(); }
if ($c2 < 300) $url = SD_SUPABASE_URL . '/storage/v1/object/public/pecas/' . $pathEnc; else $aviso = 'O MP3 não pôde ser guardado no Storage (HTTP ' . $c2 . ': ' . mb_substr($o2, 0, 160) . '). Seguiu só pelo Drive.';
// 3) cópia no Drive: cliente › MÍDIA › ÁUDIO
$drive = null; $pastaUrl = null; $driveErr = null;
try { if (function_exists('ponte') && defined('SD_PONTE_URL') && SD_PONTE_URL) { $c = sd_supabase('/rest/v1/clients?id=eq.' . urlencode($cid) . '&select=name,drive_id')['body'][0] ?? []; $raiz = $c['drive_id'] ?? null;
    if (!$raiz && $c && pdDriveClientes()) { $g0 = ponte('pasta_garantir', ['pai_id' => pdDriveClientes(), 'nome' => $c['name'], 'criar' => true]); $raiz = $g0['id'] ?? null; }
    if ($raiz) { $m = ponte('pasta_garantir', ['pai_id' => $raiz, 'nome' => 'MÍDIA', 'criar' => true]); $a = ponte('pasta_garantir', ['pai_id' => $m['id'], 'nome' => 'ÁUDIO', 'criar' => true]); $g = ponte('gravar', ['folderId' => $a['id'], 'nome' => $arq, 'mime' => 'audio/mpeg', 'b64' => base64_encode($mp3), 'substituir' => false]); $drive = $g['url'] ?? null; $pastaUrl = 'https://drive.google.com/drive/folders/' . $a['id']; } else { $driveErr = 'cliente sem pasta no Drive'; } } else { $driveErr = 'ponte do Drive não configurada'; } } catch (Throwable $e) { $driveErr = $e->getMessage(); }
if (!$url && !$drive) sd_fail(($aviso ?: 'Não consegui guardar o MP3.') . ' Drive: ' . ($driveErr ?: 'sem resposta') . '.', 500);
if ($url && !$drive && $driveErr) $aviso = 'Guardei no Storage, mas o Drive não pegou: ' . $driveErr . '.';
// 4) registra como trabalho pronto (aparece em Saída de materiais e na tela de Locução)
$dur = round(strlen($mp3) / 24000, 1);   // ~192 kbps → estimativa
$saida = ['arquivos' => [['nome' => $arq, 'path' => $path, 'bytes' => strlen($mp3), 'mime' => 'audio/mpeg', 'url' => $url, 'drive_url' => $drive, 'drive_pasta' => $pastaUrl, 'em' => gmdate('c')]], 'resultado' => ['voz' => $vk, 'motor' => $ELEVEN ? 'elevenlabs' : 'premium', 'velocidade' => $vel, 'duracao_s' => $dur, 'caracteres' => mb_strlen($texto)]];
$tr = sd_supabase('/rest/v1/pd_trabalhos', 'POST', ['modulo' => 'voz', 'titulo' => 'Locução · ' . $nome, 'entrada' => ['nome' => $nome, 'texto' => $texto, 'voz' => $vk, 'velocidade' => $vel, 'motor' => 'premium', 'grupo' => mb_substr((string)($b['grupo'] ?? ''), 0, 40) ?: null, 'variacao' => mb_substr((string)($b['variacao'] ?? ''), 0, 40) ?: null, 'pedido' => 'Locução premium (' . $vk . ')'], 'status' => 'pronto', 'prioridade' => 5, 'client_id' => $cid, 'task_id' => ($b['task_id'] ?? null) ?: null, 'pedido_por' => $u['id'], 'pedido_via' => 'estudio', 'inicio_em' => gmdate('c'), 'fim_em' => gmdate('c'), 'saida' => $saida], ['Prefer: return=representation']);
if (!empty($b['task_id'])) pdEvento((string)$b['task_id'], 'oficina', 'Locução pronta: ' . $nome, $vk . ' · ' . mb_strlen($texto) . ' caracteres' . ($drive ? ' · no Drive (MÍDIA › ÁUDIO)' : ''), $u['name'] ?? 'Equipe', 'humano');
echo json_encode(['ok' => true, 'aviso' => $aviso, 'url' => $url, 'drive_url' => $drive, 'trabalho' => $tr['body'][0] ?? null, 'duracao_s' => $dur], JSON_UNESCAPED_UNICODE); exit;
