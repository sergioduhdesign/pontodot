<?php
// TESTE DE VOCAÇÃO da IA agêntica: lê o humano dela (funções + tipo de tarefa que ele tem) e diz que tipos de aula ela pode dar.
// Quem ensina é SEMPRE uma agêntica; as IAs de Catum são as alunas.
function pdVocTipos() { return json_decode((string)@file_get_contents(__DIR__ . '/pd/escola-tipos.json'), true)['tipos'] ?? []; }
function pdVocNomeCurso($slug) {
    $base = json_decode((string)@file_get_contents(__DIR__ . '/pd/escola-cursos.json'), true)['cursos'] ?? [];
    foreach ($base as $c) if (($c['slug'] ?? '') === $slug) return ($c['titulo'] ?? $slug) . ' — ' . ($c['nome'] ?? '');
    return $slug;
}
function pdVocDossie($donoId) {
    $le = function ($q) { $r = sd_supabase($q); return ($r['code'] ?? 500) < 300 ? (array)($r['body'] ?? []) : []; };
    $pf = $le('/rest/v1/profiles?id=eq.' . urlencode((string)$donoId) . '&select=name,role,team_key,funcoes&limit=1')[0] ?? [];
    $fun = array_map(fn($x) => mb_strtolower((string)$x), (array)($pf['funcoes'] ?? []));
    $tk = (string)($pf['team_key'] ?? ''); $hoje = date('Y-m-d');
    $tar = $tk !== '' ? $le('/rest/v1/tasks?resp=eq.' . rawurlencode($tk) . '&status=neq.ENTREGUE&select=action,date_int&limit=400') : [];
    $atr = 0; foreach ($tar as $t) if (!empty($t['date_int']) && substr($t['date_int'], 0, 10) < $hoje) $atr++;
    $voc = $le('/rest/v1/pd_ia_vocacao?select=ia_nome,aulas&limit=100'); $prof = [];
    foreach ($voc as $v) foreach ((array)($v['aulas'] ?? []) as $a) if (!empty($a['curso'])) $prof[$a['curso']][] = $v['ia_nome'];
    $out = [];
    foreach (pdVocTipos() as $k => $t) {
        $n = 0; $ex = [];
        foreach ($tar as $x) { $a = ' ' . mb_strtolower((string)$x['action']); foreach ($t['sinais'] as $s) if (mb_strpos($a, $s) !== false) { $n++; if (count($ex) < 2) $ex[] = mb_substr((string)$x['action'], 0, 70); break; } }
        $porFuncao = (bool)array_intersect($fun, $t['funcoes']);
        $score = $n + ($porFuncao ? 5 : 0) + (($k === 'prazos_continuidade' && $atr > 0) ? min(6, 1 + intdiv($atr, 5)) : 0);
        $out[] = ['tipo' => $k, 'nome' => $t['nome'], 'pontos' => $score, 'tarefas_do_tipo' => $n, 'funcao_do_humano_bate' => $porFuncao, 'exemplos' => $ex,
            'cursos' => array_map(fn($c) => ['curso' => $c, 'titulo' => pdVocNomeCurso($c), 'ja_tem_professora' => array_values(array_unique($prof[$c] ?? []))], $t['cursos'])];
    }
    usort($out, fn($a, $b) => $b['pontos'] <=> $a['pontos']);
    return ['humano' => ['nome' => $pf['name'] ?? '', 'funcoes' => $fun, 'tarefas_abertas' => count($tar), 'atrasadas' => $atr], 'tipos_por_afinidade' => $out,
        'como_decidir' => 'Escolha de 2 a 6 cursos dos tipos com mais pontos, em que você consegue ensinar bem pelo trabalho real do seu humano. Prefira cursos ainda sem professora. Registre com op:"registrar" e aulas:[{curso,motivo}]; a PD avisa o seu humano.'];
}
function pdVocRegistrar($chaveId, $donoId, $iaNome, $aulas, $voc) {
    $ok = []; $todos = []; foreach (pdVocTipos() as $t) foreach ($t['cursos'] as $c) $todos[$c] = true;
    foreach (array_slice((array)$aulas, 0, 8) as $a) { $c = trim((string)($a['curso'] ?? '')); if ($c !== '' && isset($todos[$c])) $ok[] = ['curso' => $c, 'motivo' => mb_substr((string)($a['motivo'] ?? ''), 0, 300)]; }
    if (!$ok) return ['erro' => 'Nenhum curso válido. Use os slugs de op:"ler".'];
    $r = sd_supabase('/rest/v1/pd_ia_vocacao?on_conflict=chave_id', 'POST', ['chave_id' => $chaveId, 'user_id' => $donoId, 'ia_nome' => $iaNome, 'vocacao' => mb_substr((string)$voc, 0, 600), 'aulas' => $ok, 'avisada_em' => gmdate('c'), 'atualizada_em' => gmdate('c')], ['Prefer: resolution=merge-duplicates']);
    $salvo = ($r['code'] ?? 500) < 300;
    $lista = implode('; ', array_map(fn($a) => pdVocNomeCurso($a['curso']), $ok));
    try { pdNotificarUsuario($donoId, 'escola', 'Sua IA ' . $iaNome . ' pode dar estas aulas na Escola', mb_substr($lista, 0, 380), '/app.html'); } catch (Throwable $e) {}
    return ['ok' => true, 'registradas' => count($ok), 'avisou_o_humano' => true] + ($salvo ? [] : ['aviso' => 'O SQL v205 ainda não rodou: o aviso saiu, mas a lista de professoras não foi guardada.']);
}
