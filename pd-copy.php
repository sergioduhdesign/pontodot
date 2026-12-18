<?php
// Pontodot — COPYS: a área de narrativa do PD · Studio Design.
// Briefing rápido + dados estratégicos (texto, links, docs do Drive) + estilos (da PD, do cliente, de redatores) → variantes.
// Equipe/admin. Guarda em pd_copys; estilos em pd_estilos; as referências da PD vêm da pasta PD · REFERÊNCIAS › COPYS no Drive.
require_once __DIR__ . '/sd-auth.php';
require_once __DIR__ . '/pd-lib.php';
define('PD_SO_FUNCOES', 1); require_once __DIR__ . '/pd-estudio-ia.php';   // paClaude / paReferencias / paJson (sem rodar o roteador de lá)
require_once __DIR__ . '/pd-copy-aprende.php';   // lições da Copy: entram no prompt e nascem das correções da equipe
@set_time_limit(280);
header('Content-Type: application/json; charset=utf-8');
$u = sd_current_user(); if (!in_array($u['role'], ['admin', 'team'], true)) sd_fail('Só a equipe.', 403);
$b = sd_body(); $acao = (string)($b['acao'] ?? 'inicio');

// 18 mecanismos de abertura (PD · Copy e narrativa 2026, doc de 11/11): o seletor do briefing escolhe, o prompt recebe a operação.
// Os exemplos são editoriais, sem empreendimento real: a peça só afirma o que a ficha e os ativos do cliente confirmam.
function cpGanchos() { return [
  ['id' => 'invertido', 'nome' => 'Mensagem invertida', 'formula' => 'Contrariar uma expectativa e explicar em que condição a inversão é verdadeira.', 'ex' => 'Talvez você precise de menos metros e mais casa.'],
  ['id' => 'consequencia', 'nome' => 'Consequência primeiro', 'formula' => 'Apresentar o efeito antes da causa, reconstruindo o caminho.', 'ex' => 'A mudança começou quando ela parou de contar quartos.'],
  ['id' => 'prova', 'nome' => 'Prova primeiro', 'formula' => 'Abrir por evidência observável, depois interpretar.', 'ex' => 'Olha onde a mesa entra nesta planta.'],
  ['id' => 'lacuna', 'nome' => 'Lacuna específica', 'formula' => 'Nomear precisamente o que falta descobrir e resolver no conteúdo.', 'ex' => 'Tem uma medida dessa planta que muda a circulação.'],
  ['id' => 'objecao', 'nome' => 'Objeção demonstrada', 'formula' => 'Verbalizar uma dúvida real e responder com demonstração.', 'ex' => 'Cabe uma mesa ou só parece que cabe?'],
  ['id' => 'cena', 'nome' => 'Cena em andamento', 'formula' => 'Entrar no meio de uma ação que já contém conflito.', 'ex' => 'A visita ia acabar. Aí ela abriu a janela.'],
  ['id' => 'contraste', 'nome' => 'Contraste visual', 'formula' => 'Colocar duas alternativas comparáveis lado a lado.', 'ex' => 'Mesma área. Duas maneiras de usar.'],
  ['id' => 'detalhe', 'nome' => 'Detalhe concreto', 'formula' => 'Escolher um detalhe verificável que torne o benefício palpável.', 'ex' => 'O caminho da porta até a varanda.'],
  ['id' => 'erro', 'nome' => 'Erro observável', 'formula' => 'Mostrar um equívoco que o público pode verificar.', 'ex' => 'A cama cabe. A porta abre?'],
  ['id' => 'pergunta', 'nome' => 'Pergunta de decisão', 'formula' => 'Abrir com uma pergunta que muda o critério de escolha.', 'ex' => 'Você está comprando um quarto ou um lugar para trabalhar?'],
  ['id' => 'comentario', 'nome' => 'Comentário como pauta', 'formula' => 'Responder uma dúvida recebida de verdade.', 'ex' => 'Perguntaram como fica a circulação com os móveis.'],
  ['id' => 'busca', 'nome' => 'Busca adjacente', 'formula' => 'Entrar por uma necessidade próxima da compra.', 'ex' => 'Como montar um canto de trabalho sem perder a sala?'],
  ['id' => 'bastidor', 'nome' => 'Decisão de bastidor', 'formula' => 'Mostrar uma escolha de projeto e suas consequências.', 'ex' => 'Por que essa parede ficou aqui?'],
  ['id' => 'duas_vontades', 'nome' => 'Duas vontades em conflito', 'formula' => 'Explorar uma tensão cotidiana sem caricatura.', 'ex' => 'Você quer receber gente. Também quer silêncio.'],
  ['id' => 'concessao', 'nome' => 'Concessão honesta', 'formula' => 'Reconhecer uma limitação relevante e contextualizar.', 'ex' => 'Essa planta pode não servir para quem precisa de três quartos.'],
  ['id' => 'reconhecimento', 'nome' => 'Reconhecimento cotidiano', 'formula' => 'Começar por uma situação com que alguém se reconheça.', 'ex' => 'A reunião começa e a casa inteira aparece na câmera.'],
  ['id' => 'teste', 'nome' => 'Teste em cena', 'formula' => 'Formular uma questão e executar um teste observável.', 'ex' => 'Vamos desenhar os móveis em escala antes da visita.'],
  ['id' => 'criterio', 'nome' => 'Mudança de critério', 'formula' => 'Reformular o que vale comparar.', 'ex' => 'E se você comparasse a casa pela terça-feira, não pelo domingo?'],
]; }
// estilos-base da PD: vozes de redatores e escolas que funcionam (o banco de referências do Drive soma a estes)
function cpEstilosBase() { return [
  ['id' => 'ogilvy', 'nome' => 'Ogilvy · fato e benefício', 'resumo' => 'Clareza, informação útil, promessa concreta. Título longo com fato específico.', 'dna' => 'Começa pelo benefício mais forte. Usa fatos, números e nomes próprios. Frases completas, sem gíria. Nunca esperto demais: o leitor é inteligente. Fecha com uma razão para acreditar.'],
  ['id' => 'bernbach', 'nome' => 'Bernbach · ideia única', 'resumo' => 'Uma ideia só, humor inteligente, honestidade desarmante (Think small).', 'dna' => 'Uma única ideia por peça. Admite o defeito e vira virtude. Título curto e inesperado; texto que conversa. Nunca repete o que a imagem mostra.'],
  ['id' => 'olivetto', 'nome' => 'Olivetto · brasilidade afetiva', 'resumo' => 'Calor humano, cotidiano brasileiro, trocadilho com propósito, frase que vira bordão.', 'dna' => 'Fala como o brasileiro fala. Cena do dia a dia com emoção. Jogo de palavras só quando reforça a ideia. Bordão memorável no fim.'],
  ['id' => 'nizan', 'nome' => 'Nizan · frase-conceito', 'resumo' => 'Conceito em uma frase, grandiosidade com simplicidade, otimismo.', 'dna' => 'Uma frase-conceito que resume a marca. Ritmo de slogan. Otimismo sem ingenuidade. Palavras grandes usadas com economia.'],
  ['id' => 'hemingway', 'nome' => 'Hemingway · frase curta', 'resumo' => 'Frases curtas, verbos fortes, zero adjetivo inútil. Iceberg: diz 20%, sugere 80%.', 'dna' => 'Frases curtas. Verbos no presente. Corta adjetivos e advérbios. Deixa o não-dito trabalhar. Sem exclamação.'],
  ['id' => 'godin', 'nome' => 'Seth Godin · uma ideia por parágrafo', 'resumo' => 'Parágrafos de uma linha, provocação, permissão. Fala com a tribo.', 'dna' => 'Parágrafos de 1–2 linhas. Começa com uma provocação. Fala com quem já quer ouvir (a tribo). Termina com uma pergunta ou um convite, não com venda.'],
  ['id' => 'apple', 'nome' => 'Apple · minimalismo', 'resumo' => 'Pouquíssimas palavras, produto como herói, verbo + adjetivo.', 'dna' => 'Duas a cinco palavras no título. Produto no centro. Adjetivo inesperado com verbo simples. Nada de explicação: o detalhe fala.'],
  ['id' => 'nike', 'nome' => 'Nike · imperativo', 'resumo' => 'Ordem curta, atitude, segunda pessoa, verbo de ação.', 'dna' => 'Começa com verbo no imperativo. Fala com você. Tensão e superação. Nunca descreve o produto: descreve quem usa.'],
  ['id' => 'storytelling', 'nome' => 'Storytelling · jornada', 'resumo' => 'Personagem, conflito, virada, recompensa. A marca é o guia, não o herói.', 'dna' => 'Abre numa cena concreta. Um personagem com um problema real. A marca aparece como guia. Virada clara. Fecha na vida depois.'],
  ['id' => 'editorial', 'nome' => 'Editorial · revista', 'resumo' => 'Tom de jornalismo de qualidade: lead, contexto, dado, citação, fecho.', 'dna' => 'Lead informativo. Contexto em duas frases. Um dado verificável. Uma citação. Fecho que amarra sem vender.'],
  ['id' => 'luxo', 'nome' => 'Luxo · silêncio e detalhe', 'resumo' => 'Poucas palavras, ritmo lento, materiais, origem, tempo. Nunca urgência.', 'dna' => 'Frases curtas com espaço entre elas. Nomeia materiais, origem, processo. Nunca desconto, nunca urgência. O tempo como valor.'],
  ['id' => 'performance', 'nome' => 'Performance · direto ao ponto', 'resumo' => 'Gancho em 3 palavras, benefício, prova, CTA claro. Para anúncio e social.', 'dna' => 'Gancho nas primeiras 3 palavras. Um benefício. Uma prova (número, depoimento). CTA único e literal. Sem rodeio.'],
  ['id' => 'imobiliario', 'nome' => 'Imobiliário premium · vida, não metro quadrado', 'resumo' => 'Vende a vida que acontece ali; dado técnico só como apoio; bairro, luz, tempo, família.', 'dna' => 'Começa pela cena de vida (manhã, luz, caminho). Bairro e vizinhança como personagem. Metragem, planta e condições entram depois, como prova. Sem "oportunidade única". Fecha com um convite concreto (visitar, conhecer o decorado).'],
]; }
function cpRefsDrive() {   // referências da PD: docs na pasta PD · REFERÊNCIAS › COPYS (lidos como texto, até 6)
    try { $r = sd_supabase('/rest/v1/app_settings?id=eq.1&select=drive_refs_id'); $raiz = trim((string)($r['body'][0]['drive_refs_id'] ?? '')); if (!$raiz || !function_exists('ponte')) return [];
        $g = ponte('pasta_garantir', ['pai_id' => $raiz, 'nome' => 'COPYS', 'criar' => false]); $pid = $g['id'] ?? null; if (!$pid) return [];
        $l = ponte('listar', ['folderId' => $pid]); $out = [];
        foreach ((array)($l['arquivos'] ?? []) as $f) { if (count($out) >= 6) break; $m = (string)($f['mime'] ?? ''); if (strpos($m, 'document') === false && strpos($m, 'text') === false && strpos($m, 'pdf') === false) continue;
            try { $d = ponte('reuniao_ler', ['doc_id' => $f['id']]); $t = trim((string)($d['texto'] ?? '')); if ($t !== '') $out[] = ['nome' => $f['name'], 'texto' => mb_substr($t, 0, 6000)]; } catch (Exception $e) {} }
        return $out; } catch (Exception $e) { return []; }
}
function cpLeLink($lk) {   // Drive (doc/pdf/md) → texto; site → texto resumido
    $lk = trim((string)$lk); if ($lk === '') return '';
    if (preg_match('~(docs|drive)\.google\.com~', $lk) && preg_match('~/d/([\w\-]+)|id=([\w\-]+)~', $lk, $m)) { $id = $m[1] ?: $m[2];
        try { $r0 = ponte('reuniao_ler', ['doc_id' => $id]); $t = trim((string)($r0['texto'] ?? '')); if ($t === '') { $r1 = ponte('baixar', ['fileId' => $id]); $t = trim((string)base64_decode((string)($r1['b64'] ?? ''))); if (!mb_check_encoding($t, 'UTF-8')) $t = ''; } return mb_substr($t, 0, 20000); } catch (Exception $e) { return '[não consegui ler ' . $lk . ': ' . $e->getMessage() . ']'; } }
    try { [$txt] = paReferencias([$lk], 0); return implode("\n", (array)$txt); } catch (Exception $e) { return '[não consegui ler ' . $lk . ']'; }
}

/** Pessoas do time que podem receber a tarefa do criativo (chave = tasks.resp). */
function cpEquipe() { try { $r = sd_supabase('/rest/v1/profiles?active=eq.true&team_key=not.is.null&client_id=is.null&select=name,team_key&order=name.asc&limit=40')['body'] ?? []; $o = []; foreach ($r as $x) { $k = strtoupper(trim((string)($x['team_key'] ?? ''))); if ($k !== '') $o[] = ['k' => $k, 'nome' => (string)($x['name'] ?? $k)]; } return $o; } catch (Throwable $e) { return []; } }
if ($acao === 'inicio') {
    $cid = (string)($b['client_id'] ?? ''); $q = '/rest/v1/pd_estilos?ativo=eq.true&area=eq.copys&select=id,nome,resumo,dna,client_id,refs&order=nome.asc'; $q .= $cid ? '&or=(client_id.is.null,client_id.eq.' . urlencode($cid) . ')' : '&client_id=is.null';
    $est = sd_supabase($q)['body'] ?? []; $cp = $cid ? (sd_supabase('/rest/v1/pd_copys?client_id=eq.' . urlencode($cid) . '&select=id,nome,briefing,variantes,mudado_em&order=mudado_em.desc&limit=30')['body'] ?? []) : [];
    $refs = cpRefsDrive();
    echo json_encode(['ganchos' => cpGanchos(), 'base' => cpEstilosBase(), 'estilos' => $est, 'copys' => $cp, 'refs' => array_map(fn($r) => ['nome' => $r['nome']], $refs), 'quem' => pdQuemFazArea('copys'), 'equipe' => cpEquipe()], JSON_UNESCAPED_UNICODE); exit;
}
if ($acao === 'estilo_salvar') {
    $d = ['area' => 'copys', 'nome' => mb_substr(trim((string)($b['nome'] ?? '')), 0, 80) ?: 'Estilo', 'resumo' => mb_substr((string)($b['resumo'] ?? ''), 0, 400), 'dna' => mb_substr((string)($b['dna'] ?? ''), 0, 6000), 'client_id' => ($b['client_id'] ?? null) ?: null, 'criado_por' => $u['id'], 'refs' => is_array($b['refs'] ?? null) ? $b['refs'] : null];
    $id = (string)($b['id'] ?? ''); $r = $id ? sd_supabase('/rest/v1/pd_estilos?id=eq.' . urlencode($id), 'PATCH', $d, ['Prefer: return=representation']) : sd_supabase('/rest/v1/pd_estilos', 'POST', $d, ['Prefer: return=representation']);
    if (($r['code'] ?? 500) >= 300) sd_fail('Rode o SQL v128 no Supabase.', 500); echo json_encode(['ok' => true, 'estilo' => $r['body'][0] ?? null], JSON_UNESCAPED_UNICODE); exit;
}
if ($acao === 'estilo_apagar') { sd_supabase('/rest/v1/pd_estilos?id=eq.' . urlencode((string)($b['id'] ?? '')), 'PATCH', ['ativo' => false]); echo json_encode(['ok' => true]); exit; }
if ($acao === 'abrir') { $r = sd_supabase('/rest/v1/pd_copys?id=eq.' . urlencode((string)($b['id'] ?? '')) . '&select=*')['body'][0] ?? null; if (!$r) sd_fail('Não encontrada.', 404); echo json_encode(['copy' => $r], JSON_UNESCAPED_UNICODE); exit; }
if ($acao === 'salvar') {
    $id = (string)($b['id'] ?? ''); $d = ['mudado_em' => gmdate('c')]; foreach (['nome', 'dados'] as $k) if (isset($b[$k])) $d[$k] = mb_substr((string)$b[$k], 0, $k === 'nome' ? 120 : 60000);
    foreach (['briefing', 'links', 'estilos', 'variantes'] as $k) if (array_key_exists($k, $b)) $d[$k] = is_array($b[$k]) ? $b[$k] : null;
    if (array_key_exists('task_id', $b)) $d['task_id'] = ($b['task_id'] ?? null) ?: null;
    if ($id && isset($d['variantes']) && is_array($d['variantes'])) $d['variantes'] = cpAprende($id, $d['variantes'], (string)($u['name'] ?? ''));   // correção humana vira lição PROPOSTA
    if (!$id) { if (empty($b['client_id'])) sd_fail('Toda copy é de um cliente.'); $d['client_id'] = (string)$b['client_id']; $d['criado_por'] = $u['id']; $r = sd_supabase('/rest/v1/pd_copys', 'POST', $d, ['Prefer: return=representation']); } else $r = sd_supabase('/rest/v1/pd_copys?id=eq.' . urlencode($id), 'PATCH', $d, ['Prefer: return=representation']);
    if (($r['code'] ?? 500) >= 300) sd_fail('Rode o SQL v128 no Supabase.', 500); echo json_encode(['ok' => true, 'copy' => $r['body'][0] ?? null], JSON_UNESCAPED_UNICODE); exit;
}
if ($acao === 'aprovacao') {   // manda pro cliente como a arte: lote de aprovação, uma peça por card (texto), ligado à tarefa
    $id = (string)($b['id'] ?? ''); $cp = sd_supabase('/rest/v1/pd_copys?id=eq.' . urlencode($id) . '&select=*')['body'][0] ?? null; if (!$cp) sd_fail('Copy não encontrada.', 404);
    $v = (array)($cp['variantes'] ?? []); $itens = (array)($v['itens'] ?? []); if (!$itens) sd_fail('Nada pra aprovar ainda: gere primeiro.');
    $sel = array_values(array_unique(array_filter(array_map('intval', (array)($b['indices'] ?? [])), fn($x) => $x >= 0))); if ($sel) { $itens = array_values(array_intersect_key($itens, array_flip($sel))); if (!$itens) sd_fail('Essa peça não existe mais: gere ou salve de novo.'); }   // mandar só as escolhidas
    $interno = !empty($b['interno']); $inicio = !empty($b['inicio']) && preg_match('/^\d{4}-\d{2}-\d{2}$/', $b['inicio']) ? $b['inicio'] : null;
    $base = ['client_id' => $cp['client_id'], 'task_id' => $cp['task_id'] ?: null, 'title' => $cp['nome'] ?: 'Copys para aprovação', 'subtitle' => !empty($v['calendario']) ? 'Calendário de conteúdo · ' . count($itens) . ' peças' : count($itens) . ' variantes de texto', 'layout' => 'galeria', 'status' => 'rascunho', 'created_by' => $u['id'], 'interno' => $interno];
    $set = null;   // o banco tem regra de valores permitidos em modo/source_type: tenta o jeito do Studio e, se barrar (23514), os valores que o lote de upload já usa
    foreach ([['copy', 'studio'], ['lote_variado', 'upload'], ['lote_variado', 'studio'], ['copy', 'upload']] as [$mo, $so]) {
        $set = sd_supabase('/rest/v1/approval_sets', 'POST', $base + ['modo' => $mo, 'source_type' => $so], ['Prefer: return=representation']);
        if (($set['code'] ?? 500) < 300 && !empty($set['body'][0]['id'])) break; if (strpos((string)($set['raw'] ?? ''), '23514') === false) break; }
    if (($set['code'] ?? 500) >= 300 || empty($set['body'][0]['id'])) sd_fail('Não consegui criar o lote: ' . mb_substr((string)($set['raw'] ?? ''), 0, 400), 500); $sid = $set['body'][0]['id'];
    // kind da peça: o card pode trazer `kind` (blog | capa_site | feed…) ou `tipo` (FEED|CARROSSEL|STORIES|REELS|BLOG|CAPA_SITE);
    // `kind` no corpo do pedido vale pra todas as peças sem kind próprio. blog/capa_site = vão pro site do cliente (cron w_sites)
    $kindPedido = cpKindSite((string)($b['kind'] ?? '')) ?: null;
    $linhas = []; foreach ($itens as $i => $it) { if (isset($it['texto']) && preg_match('/^\s*\[?\s*sem\s+legenda[^\]]*\]?\s*$/iu', (string)$it['texto'])) $it['texto'] = ''; $eh = isset($it['dia']); $tipo = strtolower((string)($it['tipo'] ?? 'feed'));
        $kind = cpKindSite((string)($it['kind'] ?? '')) ?: cpKindSite($tipo) ?: $kindPedido ?: (in_array($tipo, ['feed', 'carrossel', 'stories', 'reels'], true) ? $tipo : 'material'); $site = in_array($kind, ['blog', 'capa_site'], true);
        $texto = ($eh || $site) ? (string)($it['texto'] ?? '') : implode("\n\n", array_filter([(string)($it['texto'] ?? ''), (string)($it['gancho'] ?? ''), !empty($it['cta']) ? 'CTA: ' . $it['cta'] : ''])); $pub = null; if ($eh && $inicio) { $pub = date('Y-m-d', strtotime($inicio . ' +' . (max(1, (int)$it['dia']) - 1) . ' days')) . 'T' . ($kind === 'stories' ? '12:00' : '10:00') . ':00-03:00'; }
        $linha = ['set_id' => $sid, 'position' => $i, 'kind' => $kind, 'title' => mb_substr(($eh ? 'Dia ' . $it['dia'] . ' · ' : '') . (string)($it['titulo'] ?? $it['headline'] ?? $it['assunto'] ?? ('Variante ' . ($i + 1))), 0, 160), 'caption' => mb_substr(rtrim($texto) . cpSecoes($it), 0, 9000), 'hashtags' => mb_substr((string)($it['hashtags'] ?? ''), 0, 500) ?: null, 'publish_at' => $pub, 'media' => []];
        if ($site) {   // post de blog / capa do site: title = título do post, caption = corpo (vira o HTML no WP), headline = subtítulo
            $linha['title'] = mb_substr((string)($it['titulo'] ?? $it['headline'] ?? $it['assunto'] ?? ('Post ' . ($i + 1))), 0, 160);
            $linha['caption'] = mb_substr((string)($it['texto'] ?? ''), 0, 4000);
            $sub = (string)($it['subtitulo'] ?? $it['subheadline'] ?? $it['subtitle'] ?? (isset($it['titulo']) ? ($it['headline'] ?? '') : '')); if ($sub !== '') $linha['headline'] = mb_substr($sub, 0, 300); }
        $linhas[] = $linha; }
    // envio em lote no banco exige as MESMAS chaves em todas as peças (PGRST102): quem não tem um campo (ex.: subtítulo só de blog) vai com null
    $chaves = []; foreach ($linhas as $l) $chaves += array_fill_keys(array_keys($l), null);
    foreach ($linhas as $k => $l) $linhas[$k] = array_merge($chaves, $l);
    $r = sd_supabase('/rest/v1/approval_items', 'POST', $linhas); if (($r['code'] ?? 500) >= 300 && strpos((string)($r['raw'] ?? ''), '23514') !== false) { foreach ($linhas as $k => $l) if (!in_array($l['kind'], ['blog', 'capa_site'], true)) $linhas[$k]['kind'] = 'material'; $r = sd_supabase('/rest/v1/approval_items', 'POST', $linhas);
        if (($r['code'] ?? 500) >= 300 && strpos((string)($r['raw'] ?? ''), '23514') !== false) sd_fail('O banco ainda não aceita peça de blog/capa do site: rode o SQL v162 no Supabase.', 500); }
    if (($r['code'] ?? 500) >= 300) sd_fail('Não consegui criar as peças do lote: ' . mb_substr((string)($r['raw'] ?? ''), 0, 200), 500);
    sd_supabase('/rest/v1/pd_copys?id=eq.' . urlencode($id), 'PATCH', ['set_id' => $sid, 'mudado_em' => gmdate('c')]);
    $criativo = null; $visual = false; foreach ($linhas as $l) if (in_array($l['kind'], ['feed', 'carrossel', 'stories', 'reels'], true)) $visual = true; foreach ($itens as $it0) if (!empty($it0['unidade'])) $visual = true;   // apresentação, livro, papelaria…: o designer também recebe tarefa
    if ($visual && empty($b['sem_criativo'])) { try { $criativo = pdCopyParaCriativos($cp, $sid, $itens, $u['name'] ?? 'Equipe', $b['resp'] ?? null, $u['id'] ?? null); } catch (Throwable $e) { error_log('copy->criativos: ' . $e->getMessage()); } }
    if ($cp['task_id']) { pdEvento($cp['task_id'], 'aprovacao', 'Copys no lote de aprovação' . ($interno ? ' (revisão interna)' : ''), count($linhas) . ' peça(s) de texto · ' . ($cp['nome'] ?? ''), $u['name'] ?? 'Equipe', 'humano'); if (!$interno) sd_supabase('/rest/v1/tasks?id=eq.' . urlencode($cp['task_id']), 'PATCH', ['status' => 'DELEGADA']); }
    echo json_encode(['ok' => true, 'set_id' => $sid, 'url' => '/aprovacao.html?set=' . $sid, 'n' => count($linhas), 'criativo' => $criativo], JSON_UNESCAPED_UNICODE); exit;
}
if ($acao === 'executar_tarefa') {   // a IA faz sozinha: lê a tarefa, gera e já deixa no lote de revisão interna
    $tid = (string)($b['task_id'] ?? ''); $t = sd_supabase('/rest/v1/tasks?id=eq.' . urlencode($tid) . '&select=id,action,obs,client_id,status')['body'][0] ?? null; if (!$t || empty($t['client_id'])) sd_fail('Tarefa sem cliente.');
    $pedido = trim(($t['action'] ?? '') . "\n" . ($t['obs'] ?? ''));
    $j = cpGerar(['client_id' => $t['client_id'], 'briefing' => ['pedido' => $pedido, 'formato' => 'post', 'objetivo' => []], 'variantes' => 3, 'estilos' => [], 'usar_refs' => true], $u);
    $itens = $j['calendario'] ?? false ? $j['itens'] : $j['variantes']; $cp = sd_supabase('/rest/v1/pd_copys', 'POST', ['client_id' => $t['client_id'], 'task_id' => $tid, 'nome' => mb_substr($t['action'], 0, 120), 'briefing' => ['pedido' => $pedido, 'formato' => $j['calendario'] ?? false ? 'calendario' : 'post'], 'variantes' => ['itens' => $itens, 'leitura' => $j['leitura'] ?? '', 'rodada' => 1, 'custo' => $j['custo_usd'] ?? 0, 'calendario' => !empty($j['calendario']), 'ia' => ['personagem' => strtolower((string)($j['quem']['personagem'] ?? '')), 'seg' => (float)($j['ia_seg'] ?? 0)]], 'criado_por' => $u['id']], ['Prefer: return=representation'])['body'][0] ?? null;
    if ($cp) { pdEvento($tid, 'ia', ($j['quem']['nome'] ?? 'A IA') . ' escreveu a copy', count($itens) . ' item(ns) · pra revisão no Studio Design', $j['quem']['nome'] ?? 'IA', 'robo'); sd_supabase('/rest/v1/tasks?id=eq.' . urlencode($tid), 'PATCH', ['status' => 'EM ANDAMENTO']); }
    echo json_encode(['ok' => true, 'copy_id' => $cp['id'] ?? null, 'n' => count($itens)], JSON_UNESCAPED_UNICODE); exit;
}
if ($acao === 'apagar') { sd_supabase('/rest/v1/pd_copys?id=eq.' . urlencode((string)($b['id'] ?? '')), 'DELETE'); echo json_encode(['ok' => true]); exit; }
// Normaliza o tipo de peça de site: blog | capa_site (aceita BLOG, 'post de blog', CAPA, 'capa do site', capa_site). Vazio = não é de site.
// Seções que a copy escreveu além da legenda (texto do criativo, cards/cenas, direção de arte, CTA, cuidados, fonte, perfil).
// Ficam na própria legenda do item, marcadas por linha "[nome]", e os visualizadores/baixar-textos leem de lá.
function cpSecoes($it) {
    $o = ''; $t = fn($v) => trim(str_replace("\r", '', (string)$v));
    if (!empty($it['unidade'])) $o .= "\n\n[unidade] " . $t($it['unidade']);
    if (!empty($it['perfil']))  $o .= "\n\n[perfil] " . $t($it['perfil']);
    if (!empty($it['opcional'])) $o .= "\n\n[opcional] sim";
    if (isset($it['dia']) && !empty($it['cta'])) $o .= "\n\n[cta] " . $t($it['cta']);
    if (!empty($it['criativo'])) $o .= "\n\n[texto do criativo]\n" . $t($it['criativo']);
    if (!empty($it['telas']) && is_array($it['telas'])) { $l = []; foreach ($it['telas'] as $k => $tl) { $l[] = ($t($tl['n'] ?? '') !== '' ? $t($tl['n']) : ($k + 1)) . ' | ' . str_replace("\n", ' / ', $t($tl['texto'] ?? '')) . (!empty($tl['desc']) ? ' || ' . str_replace("\n", ' / ', $t($tl['desc'])) : ''); } if ($l) $o .= "\n\n[telas]\n" . implode("\n", $l); }
    if (!empty($it['visual']))  $o .= "\n\n[direção visual] " . $t($it['visual']);
    if (!empty($it['cuidado'])) $o .= "\n\n[cuidados] " . $t($it['cuidado']);
    if (!empty($it['fonte']))   $o .= "\n\n[fonte] " . $t($it['fonte']);
    return $o;
}
function cpKindSite($v) {
    $v = strtolower(trim((string)$v)); if ($v === '') return '';
    if (in_array($v, ['blog', 'post de blog', 'post_blog', 'artigo'], true)) return 'blog';
    if (in_array($v, ['capa_site', 'capa site', 'capa do site', 'capa', 'home'], true)) return 'capa_site';
    return '';
}
function cpGerar($b, $u) {
    $t0 = microtime(true);   // Hora de Catum: quanto a IA levou para escrever
    $cid = (string)($b['client_id'] ?? ''); if (!$cid) sd_fail('Escolha o cliente.');
    $c = sd_supabase('/rest/v1/clients?id=eq.' . urlencode($cid) . '&select=name,segment,site')['body'][0] ?? []; $kit = sd_supabase('/rest/v1/brand_kits?client_id=eq.' . urlencode($cid) . '&select=tom,voz,sobre')['body'][0] ?? [];
    $br = (array)($b['briefing'] ?? []); $repBloco = pdRepertorioBloco((array)($br['repertorio'] ?? []), 'copys'); unset($br['repertorio']);
    $ganSel = array_values(array_filter((array)($br['ganchos'] ?? []))); unset($br['ganchos']); $ganTxt = [];
    foreach (cpGanchos() as $g) if (in_array($g['id'], $ganSel, true)) $ganTxt[] = "- {$g['nome']}: {$g['formula']} Exemplo de ritmo (não copie): {$g['ex']}";
    if ($ganTxt) $repBloco .= "\n\nMECANISMOS DE ABERTURA PEDIDOS (a PRIMEIRA frase de cada peça/roteiro segue um deles; com mais de uma variante, distribua os mecanismos entre variantes DIFERENTES em argumento, prova e cena, não só em palavras; a operação escolhida precisa ser sustentada no desenvolvimento; só afirme o que a ficha e os ativos do cliente confirmam: nada de depoimento, número ou comparação inventados; no campo estilo diga qual mecanismo usou e no campo por_que registre a hipótese criativa e a métrica a observar, sem prometer viralização):\n" . implode("\n", $ganTxt);
    try { require_once __DIR__ . '/pd-aula-lib.php'; $quemLic = pdQuemFazArea('copys'); $repBloco .= cpLicoesBloco($cid, $quemLic['id'] ?? null); } catch (Throwable $e) {}   // o que a equipe já ensinou à IA (lições aprovadas)
    $links = array_slice(array_filter(array_map('trim', (array)($b['links'] ?? []))), 0, 6); $lidos = []; foreach ($links as $lk) { $t = cpLeLink($lk); if ($t !== '') $lidos[] = "[$lk]\n" . mb_substr($t, 0, 12000); }
    $base = []; foreach (cpEstilosBase() as $e) $base[$e['id']] = $e; $sel = (array)($b['estilos'] ?? []); $estTxt = [];
    foreach ($sel as $se) { $sid = (string)($se['id'] ?? ''); $peso = max(1, min(3, (int)($se['peso'] ?? 2))); if (isset($base[$sid])) $estTxt[] = "- {$base[$sid]['nome']} (peso $peso/3): {$base[$sid]['dna']}";
        else { $x = sd_supabase('/rest/v1/pd_estilos?id=eq.' . urlencode($sid) . '&select=nome,dna,resumo')['body'][0] ?? null; if ($x) $estTxt[] = "- {$x['nome']} (peso $peso/3): " . ($x['dna'] ?: $x['resumo']); } }
    $refs = !empty($b['usar_refs']) ? cpRefsDrive() : [];
    $fmt = (string)($br['formato'] ?? 'post'); $pedidoTxt = (string)($br['pedido'] ?? ''); if ($fmt !== 'calendario' && preg_match('/\b(\d{1,2}|trinta|quinze)\s*dias\b|stories? por dia|calend[aá]rio|dia sim dia n[aã]o|semana de posts/iu', $pedidoTxt)) $fmt = 'calendario';
    if ($fmt === 'calendario') {   // entrega no padrão da PD (legendas.xlsx): uma linha por peça, com dia, tipo, título, legenda, hashtags e a direção visual
        $dias = preg_match('/(\d{1,2})\s*dias/u', $pedidoTxt, $mm) ? max(1, min(31, (int)$mm[1])) : 30;
        $system = "Você é a redatora-chefe da Pontodot, agência de branding com foco em mercado imobiliário. Escreve em português do Brasil (ou no idioma que o briefing pedir), com precisão e sem clichê. Responde SÓ com JSON válido, compacto, sem comentários, sem aspas duplas dentro das strings (use aspas simples) e sem quebras de linha cruas (use \\n).\nFormato: {\"leitura\":\"2 linhas: o conceito que vai amarrar o calendário\",\"itens\":[{\"dia\":1,\"tipo\":\"FEED|CARROSSEL|STORIES|REELS|BLOG|CAPA_SITE\",\"titulo\":\"...\",\"subtitulo\":\"só em BLOG/CAPA_SITE: subtítulo do post\",\"texto\":\"legenda ou fala, pronta pra publicar (em BLOG, o artigo inteiro)\",\"hashtags\":\"#a #b\",\"visual\":\"1 linha: direção de arte da peça (fundo, foto, texto em destaque)\",\"cta\":\"...\"}]}.\nREGRAS: siga EXATAMENTE a estrutura e a cadência que o pedido descreve (quantos stories por dia, em que dias tem post, por onde começa). O dia 1 é o primeiro dia do calendário. Cada item é UMA peça; um story = um item. BLOG e CAPA_SITE só quando o pedido falar em blog, artigo ou site. Varie ângulo e abertura: nada de repetir estrutura. Use só fatos dos dados; sem fato, [a confirmar]. Nunca invente números, nomes, preços ou prazos.";
        $txt = pdConhecimentoCliente($cid, (string)($b['dados'] ?? '')) . "CLIENTE: " . ($c['name'] ?? '') . ($c['segment'] ? ' · ' . $c['segment'] : '') . ($c['site'] ? ' · ' . $c['site'] : '') .
            (!empty($kit['tom']) || !empty($kit['voz']) || !empty($kit['sobre']) ? "\nVOZ DO CLIENTE (preset): " . trim(($kit['voz'] ?? '') . ' ' . ($kit['tom'] ?? '') . ' ' . ($kit['sobre'] ?? '')) : '') .
            "\n\nBRIEFING:\n" . implode("\n", array_map(fn($k) => "- $k: " . (is_array($br[$k]) ? implode(', ', $br[$k]) : $br[$k]), array_keys(array_filter($br, fn($v) => $v !== '' && $v !== null && $v !== [])))) .
            "\n\nCALENDÁRIO DE $dias DIAS. O pedido acima diz a cadência; se não disser, assuma 1 post dia sim dia não e 2 stories por dia." .
            ($estTxt ? "\n\nESTILOS A COMPOR (misture na proporção dos pesos; o resultado é uma voz só):\n" . implode("\n", $estTxt) : '') .
            $repBloco . ($dados !== '' ? "\n\nDADOS ESTRATÉGICOS (texto enviado):\n$dados" : '') . ($lidos ? "\n\nDADOS ESTRATÉGICOS (lidos dos links):\n" . implode("\n\n", $lidos) : '') .
            ($refs ? "\n\nREFERÊNCIAS DA CASA (absorva a lógica, nunca copie frases):\n" . implode("\n\n", array_map(fn($r) => "[{$r['nome']}]\n{$r['texto']}", $refs)) : '');
        [$resp, $custo] = paClaude($system, [['type' => 'text', 'text' => $txt]], 32000);
        $j = paJson($resp); if (!$j || empty($j['itens'])) { $j2 = paJson(paJsonConserta($resp)); if ($j2 && !empty($j2['itens'])) $j = $j2; }
        if (!$j || empty($j['itens'])) sd_fail('A IA não devolveu o calendário em JSON. Tente de novo (ou com menos dias).', 502);
        $itens = array_values(array_filter(array_map(fn($i) => ['dia' => max(1, (int)($i['dia'] ?? 1)), 'tipo' => strtoupper(trim((string)($i['tipo'] ?? 'FEED'))), 'titulo' => (string)($i['titulo'] ?? ''), 'subtitulo' => (string)($i['subtitulo'] ?? ''), 'texto' => (string)($i['texto'] ?? ''), 'hashtags' => (string)($i['hashtags'] ?? ''), 'visual' => (string)($i['visual'] ?? ''), 'cta' => (string)($i['cta'] ?? '')], (array)$j['itens']), fn($i) => $i['texto'] !== '' || $i['titulo'] !== ''));
        usort($itens, fn($a, $b2) => $a['dia'] <=> $b2['dia']);
        $quem = pdQuemFazArea('copys'); try { sd_supabase('/rest/v1/pd_ia_trabalho', 'POST', ['ia_user_id' => $quem['id'], 'personagem' => $quem['personagem'], 'client_id' => $cid, 'familia' => 'copys', 'rodada' => 1, 'resultado' => 'calendario', 'custo_usd' => $custo]); } catch (Throwable $e) {}
        return ['ok' => true, 'calendario' => true, 'dias' => $dias, 'leitura' => $j['leitura'] ?? '', 'itens' => $itens, 'custo_usd' => round($custo, 4), 'quem' => $quem, 'ia_seg' => round(microtime(true) - $t0, 1)];
    }
    $campos = ['post' => 'titulo, texto (legenda), cta, hashtags', 'anuncio' => 'gancho, titulo, texto, cta', 'email' => 'assunto, preheader, texto, cta', 'landing' => 'headline, subheadline, blocos (3 a 5, cada um com titulo e texto), cta', 'roteiro' => 'gancho (3 s), cenas (lista de {fala, imagem}), fechamento, cta', 'manifesto' => 'titulo, texto (manifesto em parágrafos curtos)', 'nome' => 'opcoes (lista de {nome, por_que})', 'slogan' => 'opcoes (lista de {frase, por_que})'][$fmt] ?? 'titulo, texto, cta';
    $system = "Você é a redatora-chefe da Pontodot, agência de branding com foco em mercado imobiliário. Escreve em português do Brasil, com precisão e sem clichê. Responde SÓ com JSON válido, compacto, sem comentários, sem aspas duplas dentro das strings (use aspas simples) e sem quebras de linha cruas (use \\n).\nFormato: {\"leitura\":\"2 linhas sobre o que você entendeu do briefing e dos dados\",\"variantes\":[{\"estilo\":\"nome curto do estilo/combinação usada\",\"$campos\",\"por_que\":\"1 linha: por que funciona\"} x$n]}.\nCada variante precisa ser DIFERENTE de verdade (ângulo, estrutura, abertura), não a mesma ideia reescrita. Use só fatos que estão nos dados; se faltar fato, deixe [a confirmar]. Nunca invente números, nomes, preços ou prazos.";
    $txt = pdConhecimentoCliente($cid, (string)($b['dados'] ?? '')) . "CLIENTE: " . ($c['name'] ?? '') . ($c['segment'] ? ' · ' . $c['segment'] : '') . ($c['site'] ? ' · ' . $c['site'] : '') .
        (!empty($kit['tom']) || !empty($kit['voz']) || !empty($kit['sobre']) ? "\nVOZ DO CLIENTE (preset): " . trim(($kit['voz'] ?? '') . ' ' . ($kit['tom'] ?? '') . ' ' . ($kit['sobre'] ?? '')) : '') .
        "\n\nBRIEFING:\n" . implode("\n", array_map(fn($k) => "- $k: " . (is_array($br[$k]) ? implode(', ', $br[$k]) : $br[$k]), array_keys(array_filter($br, fn($v) => $v !== '' && $v !== null && $v !== [])))) .
        "\n\nQUANTAS VARIANTES: $n · FORMATO: $fmt" .
        ($estTxt ? "\n\nESTILOS A COMPOR (misture na proporção dos pesos; o resultado é uma voz só, coerente):\n" . implode("\n", $estTxt) : "\n\nESTILO: escolha o que melhor serve ao objetivo e diga qual usou.") .
        $repBloco . ($dados !== '' ? "\n\nDADOS ESTRATÉGICOS (texto enviado):\n$dados" : '') . ($lidos ? "\n\nDADOS ESTRATÉGICOS (lidos dos links):\n" . implode("\n\n", $lidos) : '') .
        ($refs ? "\n\nREFERÊNCIAS DA CASA (como escrevem os melhores; absorva a lógica, nunca copie frases):\n" . implode("\n\n", array_map(fn($r) => "[{$r['nome']}]\n{$r['texto']}", $refs)) : '');
    [$resp, $custo] = paClaude($system, [['type' => 'text', 'text' => $txt]], 12000);
    $j = paJson($resp); if (!$j || empty($j['variantes'])) { $j2 = paJson(paJsonConserta($resp)); if ($j2 && !empty($j2['variantes'])) $j = $j2; }
    if (!$j || empty($j['variantes'])) sd_fail('A IA não devolveu as variantes em JSON. Tente de novo (ou com menos variantes).', 502);
    $quem = pdQuemFazArea('copys'); try { sd_supabase('/rest/v1/pd_ia_trabalho', 'POST', ['ia_user_id' => $quem['id'], 'personagem' => $quem['personagem'], 'client_id' => $cid, 'familia' => 'copys', 'rodada' => 1, 'resultado' => 'gerou', 'custo_usd' => $custo]); } catch (Throwable $e) {}
    return ['ok' => true, 'leitura' => $j['leitura'] ?? '', 'variantes' => $j['variantes'], 'custo_usd' => round($custo, 4), 'quem' => $quem, 'ia_seg' => round(microtime(true) - $t0, 1)];

}
if ($acao === 'ler_planilha') {   // qualquer planilha (livro, apresentação, papelaria…): a IA devolve só o MAPA das colunas; o texto nunca é reescrito
    $amostra = mb_substr((string)($b['amostra'] ?? ''), 0, 38000); if (trim($amostra) === '') sd_fail('Planilha vazia.');
    $system = "Você lê planilhas que uma redatora de agência montou para descrever um trabalho (calendário de social, apresentação comercial com várias telas, livro, papelaria, press, site, qualquer coisa) e diz como transformá-las em PEÇAS de texto para aprovar e depois repassar ao designer. Responde SÓ com JSON válido, sem comentários.\nVocê recebe, por aba, as primeiras linhas com letras de coluna (L12: A=... | B=...). NÃO copie nem reescreva texto: devolva só o mapa.\nFormato: {\"documento\":\"o que é este trabalho, em poucas palavras (ex: apresentação comercial de 30 telas)\",\"unidade\":\"nome de UMA peça no singular (Tela, Página, Capítulo, Peça, Item…)\",\"resumo\":\"1 frase: como a planilha está organizada\",\"abas\":[{\"nome\":\"nome exato da aba\",\"usar\":true,\"unidade\":\"só se esta aba tiver outra unidade\",\"cabecalho\":12,\"colunas\":{\"titulo\":\"B\",\"criativo\":\"C\",\"texto\":\"D\",\"visual\":\"E\",\"cta\":\"\",\"hashtags\":\"\",\"fonte\":\"\",\"cuidado\":\"\",\"tipo\":\"\",\"numero\":\"A\",\"perfil\":\"\",\"data\":\"\"},\"extras\":[\"F\"],\"usar_como_perfil\":false}]}\nSignificado: cabecalho = número da linha de títulos de coluna (0 se não houver); UMA LINHA = UMA PEÇA. titulo = nome da peça (título da tela, do capítulo). criativo = o texto que aparece na arte/página e que o designer precisa. texto = legenda, corpo de apoio, notas de fala. visual = direção de arte/imagem. cuidado = alertas, validações. fonte = origem de dado. tipo = coluna que diz o formato de cada linha (só se existir). numero = ordem da peça. extras = outras colunas úteis que não cabem acima (viram nota). Deixe \"\" quando a coluna não existir. Use usar:false para abas de visão geral, estratégia, fontes, índice ou sem peças; usar_como_perfil:true se cada aba é um perfil/frente diferente. Se for um livro ou documento longo, o corpo do capítulo vai em criativo.";
    try { [$resp, $custo] = paClaude($system, [['type' => 'text', 'text' => $amostra]], 4000); } catch (Throwable $e) { sd_fail('A IA não respondeu agora: ' . $e->getMessage(), 502); }
    $j = paJson($resp); if (!$j || empty($j['abas'])) { $j2 = paJson(paJsonConserta($resp)); if ($j2 && !empty($j2['abas'])) $j = $j2; }
    if (!$j || empty($j['abas'])) sd_fail('Não consegui entender a estrutura dessa planilha.', 502);
    echo json_encode(['ok' => true, 'mapa' => $j, 'custo_usd' => round((float)$custo, 4)], JSON_UNESCAPED_UNICODE); exit;
}
if ($acao === 'gerar') { echo json_encode(cpGerar($b, $u), JSON_UNESCAPED_UNICODE); exit; }
sd_fail('Ação desconhecida.');
