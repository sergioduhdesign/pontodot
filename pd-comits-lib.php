<?php
// COMITS — grupos de conversa com humanos, IAs e clientes. Fechar nunca apaga (só admin humano fecha; fica o histórico).
require_once __DIR__ . '/pd-lib.php';
require_once __DIR__ . '/pd-aula-lib.php';
require_once __DIR__ . '/pd-cerebro-lib.php';

function cmtQ($path, $m = 'GET', $b = null) { $r = sd_supabase($path, $m, $b, $m === 'POST' ? ['Prefer: return=representation'] : []); return $r; }
function cmtEhAdmin($u) { return ($u['role'] ?? '') === 'admin'; }
function cmtLog($id, $acao, $quem, $det = null) { try { sd_supabase('/rest/v1/pd_comit_log', 'POST', ['comit_id' => $id, 'acao' => $acao, 'quem' => $quem, 'detalhe' => $det]); } catch (\Throwable $e) {} }

/** quem pode entrar numa conversa: gente da PD, clientes e as IAs (personagens) */
function cmtPessoas() {
    $pf = (array)(sd_supabase('/rest/v1/profiles?active=eq.true&select=id,name,role,client_id,avatar_url,clients(name)&order=name.asc&limit=400')['body'] ?? []);
    $h = []; $nomeDe = []; $equipe = [];
    $rot = ['direcao' => 'Direção criativa', 'estrategia' => 'Estratégia e planejamento', 'atendimento' => 'Atendimento', 'producao' => 'Gestão de projetos e produção', 'copy' => 'Copywriter', 'designer' => 'Designer', 'video' => 'Motion e vídeo', 'som' => 'Som e locução', 'foto3d' => 'Fotografia e 3D', 'social' => 'Social media', 'trafego' => 'Tráfego pago e campanhas', 'webdev' => 'Sites e LPs', 'gestao_equipe' => 'Gestão de equipe', 'comercial' => 'Comercial e vendas', 'prospeccao' => 'Prospecção'];
    $jr = sd_supabase('/rest/v1/pd_jeito?select=user_id,personagem,apelido,diretas&limit=400')['body'] ?? []; $funcDe = [];
    foreach ((is_array($jr) && isset($jr[0]['user_id']) ? $jr : []) as $j) { $d = is_array($j['diretas'] ?? null) ? $j['diretas'] : (json_decode((string)($j['diretas'] ?? ''), true) ?: []); $fp = (string)($d['funcao_principal'] ?? ''); if ($fp !== '') $funcDe[$j['user_id']] = $rot[$fp] ?? $fp; }
    foreach ($pf as $p) { if (empty($p['id'])) continue; $ehCli = !empty($p['client_id']); if (!$ehCli) { $nomeDe[$p['id']] = $p['name']; $equipe[$p['id']] = true; }
        $h[] = ['tipo' => $ehCli ? 'cliente' : 'humano', 'ref' => $p['id'], 'nome' => $p['name'], 'avatar' => $p['avatar_url'] ?? '', 'funcao' => $ehCli ? ('Cliente · ' . ($p['clients']['name'] ?? '')) : ($funcDe[$p['id']] ?? ($p['role'] === 'admin' ? 'Direção' : 'Equipe')), 'sub' => $ehCli ? ('cliente · ' . ($p['clients']['name'] ?? '')) : ($p['role'] === 'admin' ? 'admin' : 'equipe')]; }
    $cat = pdPersonagens(); $ia = []; $usadas = [];
    // 1) a IA de cada pessoa da equipe (quem já fez o teste e tem personagem)
    foreach ((is_array($jr) && isset($jr[0]['user_id']) ? $jr : []) as $j) {
        $k = strtolower(trim((string)($j['personagem'] ?? ''))); if ($k === '' || !isset($cat[$k]) || empty($equipe[$j['user_id']]) || isset($usadas[$k])) continue;
        $usadas[$k] = true; $ia[] = ['tipo' => 'ia', 'ref' => $k, 'nome' => $cat[$k][0], 'funcao' => $funcDe[$j['user_id']] ?? $cat[$k][2], 'sub' => 'IA de ' . $nomeDe[$j['user_id']] . ' · ' . $cat[$k][2]]; }
    // 2) as IAs das ferramentas (Dig, campanhas, social)
    foreach (['tumi' => 'Dig · captação e pesquisa', 'sumi' => 'campanhas', 'muru' => 'social'] as $k => $fn) { if (!isset($cat[$k]) || isset($usadas[$k])) continue; $usadas[$k] = true; $ia[] = ['tipo' => 'ia', 'ref' => $k, 'nome' => $cat[$k][0], 'funcao' => ucfirst($fn), 'sub' => 'IA da ferramenta · ' . $fn]; }
    return ['humanos' => $h, 'ias' => $ia];
}
function cmtComit($id) { $r = sd_supabase('/rest/v1/pd_comits?id=eq.' . urlencode((string)$id) . '&select=*&limit=1')['body'][0] ?? null; return $r; }
function cmtMembros($id) {
    $m = (array)(sd_supabase('/rest/v1/pd_comit_membros?comit_id=eq.' . urlencode((string)$id) . '&select=tipo,ref,nome&order=entrou_em.asc')['body'] ?? []);
    return cmtEnriqueceIAs($m);
}
/** IA conectada de fora (ref "x:<chave>"): devolve o avatar dela (foto escolhida; senão a arte do app: Dot, Muse, Claude) e a função "IA externa · de <dono>". */
function cmtEnriqueceIAs($m) {
    $ids = []; foreach ($m as $x) if (($x['tipo'] ?? '') === 'ia' && strncmp((string)$x['ref'], 'x:', 2) === 0) $ids[] = substr((string)$x['ref'], 2);
    $ids = array_values(array_filter($ids, fn($i) => preg_match('/^[0-9a-f-]{36}$/i', $i))); if (!$ids) return $m;
    $ch = []; foreach ((array)(sd_supabase('/rest/v1/pd_chaves_ia?id=in.(' . implode(',', $ids) . ')&select=id,nome,user_id,perfil_id')['body'] ?? []) as $c) if (is_array($c)) $ch[$c['id']] = $c;
    $pids = []; foreach ($ch as $c) { if (!empty($c['perfil_id'])) $pids[] = $c['perfil_id']; if (!empty($c['user_id'])) $pids[] = $c['user_id']; }
    $pf = []; if ($pids) foreach ((array)(sd_supabase('/rest/v1/profiles?id=in.(' . implode(',', array_map('rawurlencode', array_unique($pids))) . ')&select=id,name,avatar_url')['body'] ?? []) as $x) if (is_array($x)) $pf[$x['id']] = $x;
    foreach ($m as &$x) {
        if (($x['tipo'] ?? '') !== 'ia' || strncmp((string)$x['ref'], 'x:', 2) !== 0) continue;
        $c = $ch[substr((string)$x['ref'], 2)] ?? null; if (!$c) continue;
        $nome = (string)$c['nome']; $x['nome'] = $nome; $av = (string)(($pf[$c['perfil_id'] ?? ''] ?? [])['avatar_url'] ?? '');
        if ($av === '') { $k = preg_match('/^\s*(dot|chatgpt|gpt|openai)/i', $nome) ? 'dot' : (preg_match('/^\s*muse/i', $nome) ? 'muse' : (preg_match('/^\s*claude/i', $nome) ? 'claude' : 'outra')); $av = '/assets/ias/' . $k . '.webp?v=3'; }
        $x['avatar'] = $av; $x['externa'] = true; $x['funcao'] = 'IA externa' . (!empty($pf[$c['user_id'] ?? '']['name']) ? ' · de ' . $pf[$c['user_id']]['name'] : '');
    } unset($x);
    return $m;
}
/** pode ver? admin vê tudo; os demais, só se é membro ou o comit é público (cliente: só se membro) */
function cmtPode($u, $c, $mem) {
    if (cmtEhAdmin($u)) return true;
    foreach ($mem as $m) if ($m['ref'] === $u['id'] && $m['tipo'] !== 'ia') return true;
    return !empty($c['publico']) && empty($u['client_id']);
}
function cmtCriar($titulo, $assunto, $membros, $criadoPor, $criadoPorIa = null, $publico = false, $nomeQuem = 'Alguém') {
    $titulo = trim(mb_substr((string)$titulo, 0, 120)); if ($titulo === '') return [null, 'Dê um nome ao comit.'];
    $r = sd_supabase('/rest/v1/pd_comits', 'POST', ['titulo' => $titulo, 'assunto' => $assunto ?: null, 'criado_por' => $criadoPor, 'criado_por_ia' => $criadoPorIa, 'publico' => (bool)$publico], ['Prefer: return=representation']);
    $c = $r['body'][0] ?? null; if (!$c) return [null, 'Rode o SQL v170 no Supabase.'];
    $vistos = []; $linhas = [];
    if ($criadoPor) $membros[] = ['tipo' => 'humano', 'ref' => $criadoPor];
    $pers = pdPersonagens();
    foreach ($membros as $m) {
        $tp = in_array($m['tipo'] ?? '', ['humano', 'ia', 'cliente'], true) ? $m['tipo'] : 'humano'; $ref = (string)($m['ref'] ?? ''); if ($ref === '') continue;
        if ($tp === 'ia') { $ref = strtolower($ref); if (!isset($pers[$ref])) continue; $nome = $pers[$ref][0]; }
        else { $pr = sd_supabase('/rest/v1/profiles?id=eq.' . urlencode($ref) . '&select=name,client_id&limit=1')['body'][0] ?? null; if (!$pr) continue; $nome = $pr['name']; $tp = $pr['client_id'] ? 'cliente' : 'humano'; }
        if (isset($vistos[$tp . $ref])) continue; $vistos[$tp . $ref] = 1;
        $linhas[] = ['comit_id' => $c['id'], 'tipo' => $tp, 'ref' => $ref, 'nome' => $nome];
    }
    if ($linhas) sd_supabase('/rest/v1/pd_comit_membros', 'POST', $linhas);
    cmtLog($c['id'], 'criou', $nomeQuem, count($linhas) . ' participante(s)');
    return [$c, null];
}
function cmtAddMembro($comitId, $tipo, $ref, $quem) {
    $pers = pdPersonagens(); $ref = (string)$ref;
    if ($tipo === 'ia') { $ref = strtolower($ref); if (!isset($pers[$ref])) return false; $nome = $pers[$ref][0]; }
    else { $pr = sd_supabase('/rest/v1/profiles?id=eq.' . urlencode($ref) . '&select=name,client_id&limit=1')['body'][0] ?? null; if (!$pr) return false; $nome = $pr['name']; $tipo = $pr['client_id'] ? 'cliente' : 'humano'; }
    sd_supabase('/rest/v1/pd_comit_membros?on_conflict=comit_id,tipo,ref', 'POST', ['comit_id' => $comitId, 'tipo' => $tipo, 'ref' => $ref, 'nome' => $nome], ['Prefer: resolution=ignore-duplicates']);
    cmtLog($comitId, 'entrou', $quem, $nome); return true;
}
function cmtMsg($comitId, $tipo, $ref, $nome, $texto, $importante = false) {
    $r = sd_supabase('/rest/v1/pd_comit_msgs', 'POST', ['comit_id' => $comitId, 'autor_tipo' => $tipo, 'autor_ref' => $ref, 'autor_nome' => $nome, 'texto' => mb_substr((string)$texto, 0, 6000), 'importante' => (bool)$importante], ['Prefer: return=representation']);
    sd_supabase('/rest/v1/pd_comits?id=eq.' . urlencode((string)$comitId), 'PATCH', ['ultima_em' => gmdate('c')]);
    return $r['body'][0] ?? null;
}
/** a mensagem traz arquivo (anexo do comit) ou link? */
function cmtTemMaterial($t) { return (bool)preg_match('/\[\[arquivo\|[^\]]*\]\]|https?:\/\/\S+/iu', (string)$t); }
function cmtMencionou($texto, $nome) { return $nome !== '' && preg_match('/(^|[^\p{L}])@?' . preg_quote(mb_strtolower($nome), '/') . '([^\p{L}]|$)/iu', mb_strtolower($texto)); }

/** avisa quem é humano no grupo: msg importante, ou citou o nome da pessoa. O zap entra só nisso (e respeita o "receber alertas"). */
function cmtAvisar($c, $mem, $autorRef, $autorNome, $texto, $importante) {
    foreach ($mem as $m) {
        if ($m['tipo'] === 'ia' || $m['ref'] === $autorRef) continue;
        $primeiro = trim(explode(' ', (string)$m['nome'])[0]);
        if (!$importante && !cmtMencionou($texto, $primeiro)) continue;
        $tit = 'Msg importante no grupo ' . $c['titulo'];
        try { pdNotificarUsuario($m['ref'], 'comit', $tit, $autorNome . ': ' . mb_substr($texto, 0, 160) . "\n\nTem msg nova importante no grupo \"" . $c['titulo'] . '". Quer saber? Responda: abre o grupo ' . $c['titulo'], 'comit:' . $c['id']); } catch (\Throwable $e) {}
    }
}
/** REGRAS IMUTÁVEIS DO COMIT — valem para toda IA, em todo comit, sempre. */
const CMT_REGRAS = 'REGRAS DO COMIT (imutáveis): (1) Fale como gente que está organizando o pensamento junto, não como robô: natural, sem formulário, sem lista numerada, sem se apresentar. (2) CURTO: no máximo 3 frases (uns 350 caracteres) por mensagem, uma ideia por vez; nada de textão. (3) ABRA PORTAS: traga a dúvida, o risco, o "e se não der certo?" e a alternativa; discorde com educação; só concorde quando de fato concorda. A conversa vai até o assunto se resolver. (4) O que for combinado PRECISA ser operado de verdade: a líder dá o start com as ações (o sistema confirma o resultado), nunca faça de conta. (5) Não repita o que as colegas já disseram.';
function cmtEncurta($t, $max = 650) {
    $t = trim((string)$t); if (mb_strlen($t) <= $max) return $t;
    $c = mb_substr($t, 0, $max); $i = max(mb_strrpos($c, '. '), mb_strrpos($c, '? '), mb_strrpos($c, '! '), mb_strrpos($c, "\n"));
    return rtrim($i !== false && $i > 200 ? mb_substr($c, 0, $i + 1) : $c . '…');
}
/** executa uma ação da IA no comit: conversa à parte é do comit; o resto é o executor único do zap. */
function cmtExecuta($ao, $perfil, $statusValidos, $c, $q, $mem) {
    if (($ao['tipo'] ?? '') !== 'chat_a_parte') return pdZapAcao($ao, $perfil, $statusValidos);
    return cmtChatAParte($ao, $perfil, $q['ref'], $c, $mem);
}
/** abre uma conversa só entre a pessoa e a IA (e, se pedido, outra IA), fora do grupo — usada por comit, zap e chat. */
function cmtChatAParte($ao, $perfil, $iaRef, $c = null, $mem = []) {
    $q = ['ref' => $iaRef]; $c = $c ?: ['titulo' => 'conversa direta', 'id' => null];
    $pers = pdPersonagens(); $iaNome = $pers[$q['ref']][0] ?? 'IA';
    $com = trim((string)($ao['com'] ?? '')); $kn = fn($t) => mb_strtolower(trim(explode(' ', (string)$t)[0]));
    $alvo = null; foreach ($mem as $m) if ($m['tipo'] !== 'ia' && ($com === '' || $kn($m['nome']) === $kn($com))) { if ($com !== '' || $m['ref'] === ($perfil['id'] ?? '')) { $alvo = $m; break; } }
    if (!$alvo) foreach ((array)(sd_supabase('/rest/v1/profiles?active=eq.true&select=id,name&limit=300')['body'] ?? []) as $pf) if ($com !== '' && $kn($pf['name']) === $kn($com)) { $alvo = ['ref' => $pf['id'], 'nome' => $pf['name'], 'tipo' => 'humano']; break; }
    if (!$alvo) return '⚠️ Não achei ' . ($com ?: 'a pessoa') . ' para abrir a conversa à parte.';
    $outraIA = strtolower(trim((string)($ao['ia'] ?? ''))); $membros = [['tipo' => 'ia', 'ref' => $q['ref']], ['tipo' => 'humano', 'ref' => $alvo['ref']]];
    foreach ($pers as $k => $pp) if ($outraIA !== '' && $k !== $q['ref'] && (mb_strtolower($pp[0]) === $outraIA || $k === $outraIA)) $membros[] = ['tipo' => 'ia', 'ref' => $k];
    $assunto = mb_substr(trim((string)($ao['assunto'] ?? '')) ?: ('Conversa à parte de ' . $c['titulo']), 0, 90);
    [$novo, $e] = cmtCriar($iaNome . ' + ' . explode(' ', $alvo['nome'])[0] . ' · ' . $assunto, 'Aberta por ' . $iaNome . ' a partir do comit "' . $c['titulo'] . '"', $membros, null, null, false, $iaNome);
    if (!$novo) return '⚠️ Não consegui abrir a conversa à parte: ' . $e;
    $ab = trim((string)($ao['abertura'] ?? '')) ?: ('Oi, ' . explode(' ', $alvo['nome'])[0] . '! Vamos por aqui, é mais rápido.');
    cmtMsg($novo['id'], 'ia', $q['ref'], $iaNome, cmtEncurta($ab));
    return '💬 ' . $iaNome . ' abriu uma conversa à parte com ' . explode(' ', $alvo['nome'])[0] . ': "' . $novo['titulo'] . '" (aparece na lista de comits, com o aviso vermelho).';
}
/** a líder do comit = a IA de quem abriu (se ela está no grupo); senão a primeira IA do grupo. */
function cmtLider($c, $ias) {
    $dono = $c['criado_por'] ?? null; $ref = null;
    if ($dono) { try { $ref = strtolower(trim((string)(sd_supabase('/rest/v1/pd_jeito?user_id=eq.' . urlencode((string)$dono) . '&select=personagem&limit=1')['body'][0]['personagem'] ?? ''))); } catch (\Throwable $e) {} }
    foreach ($ias as $i) if ($ref && $i['ref'] === $ref) return $i;
    return $ias[0] ?? null;
}
/** ponto escolar: a conversa do comit vira observação da IA (cursos de conversa, acordo, feedback, alinhamento). */
function cmtPontoEscolar($c, $iaRef, $iaNome, $quemU, $papel, $texto, $acoes) {
    try {
        $dono = (string)(sd_supabase('/rest/v1/pd_jeito?personagem=ilike.' . urlencode($iaRef) . '&select=user_id&limit=1')['body'][0]['user_id'] ?? '');
        $uid = $dono ?: (string)($quemU['id'] ?? ''); if ($uid === '') return;
        sd_supabase('/rest/v1/pd_observacoes', 'POST', [['area' => 'conversa', 'client_id' => null, 'peca_id' => null, 'user_id' => $uid, 'ia_user_id' => $dono ?: null, 'personagem' => $iaRef,
            'evento' => $papel === 'lider' ? 'comit_lideranca' : 'comit_conversa',
            'dados' => ['comit' => $c['id'], 'titulo' => $c['titulo'], 'papel' => $papel, 'trecho' => mb_substr((string)$texto, 0, 220), 'acoes_executadas' => (int)$acoes, 'cursos' => ['zumi', 'raku', 'gigi', 'tumi', 'oru', 'sago', 'brum']], 'em' => gmdate('c')]]);
    } catch (\Throwable $e) {}
}
/** as IAs do grupo respondem quando chamadas pelo nome (ou quando é a única IA e uma pessoa falou). Uma IA pode chamar outra (até 2 voltas). */
function cmtIAsResponderem($c, $mem, $texto, $profundidade = 0, $autorTipo = 'humano', $abertura = false, $quemU = null) {
    if ($profundidade > 1) return;   // IA só responde a IA uma vez: sem ping-pong
    $ias = array_values(array_filter($mem, fn($m) => $m['tipo'] === 'ia')); if (!$ias) return;
    $pers = pdPersonagens();
    $quem = [];
    foreach ($ias as $i) if (cmtMencionou($texto, (string)$i['nome'])) $quem[] = $i;
    if (!$quem && $autorTipo !== 'ia' && count($ias) === 1) $quem = $ias;
    // MATERIAL (arquivo/link) = TAREFA: uma IA "barra", a IA de quem mandou confirma com ele e abre
    $mat = ['modo' => '']; $sIA = null; $forca = [];
    // CLIENTE na conversa: quem fala sem ser da equipe não dá ordem à PD nem vê dado de outra conta
    $ehCliFala = $quemU && !in_array($quemU['role'] ?? '', ['admin', 'team'], true);
    $temCliente = $ehCliFala || (bool)array_filter($mem, fn($m) => $m['tipo'] === 'cliente');
    if ($profundidade === 0 && $autorTipo === 'humano' && $quemU && !$abertura && !$ehCliFala) {
        $uidM = null; $nomeM = '';
        if (cmtTemMaterial($texto)) { $mat['modo'] = 'chegou'; $uidM = $quemU['id'] ?? null; $nomeM = $quemU['name'] ?? ''; }
        else { $hM = (array)(sd_supabase('/rest/v1/pd_comit_msgs?comit_id=eq.' . urlencode($c['id']) . '&select=autor_tipo,autor_ref,autor_nome,texto&order=id.desc&limit=7')['body'] ?? []);
            foreach ($hM as $m) { if ($m['autor_tipo'] === 'sistema' && preg_match('/✅\s*[A-Z]+-?\d+/u', (string)$m['texto'])) break;
                if (in_array($m['autor_tipo'], ['humano', 'cliente'], true) && cmtTemMaterial($m['texto'])) { $mat['modo'] = 'confirma'; $uidM = $m['autor_ref']; $nomeM = $m['autor_nome']; break; } } }
        if ($mat['modo']) {
            $mat['nome'] = $nomeM; $rM = strtolower(trim((string)(sd_supabase('/rest/v1/pd_jeito?user_id=eq.' . urlencode((string)$uidM) . '&select=personagem&limit=1')['body'][0]['personagem'] ?? '')));
            foreach ($ias as $i) if ($i['ref'] === $rM) $sIA = $i;
            if (!$sIA) $sIA = cmtLider($c, $ias) ?: $ias[0];
            $quem = array_values(array_filter($quem, fn($x) => $x['ref'] !== $sIA['ref']));
            if ($mat['modo'] === 'chegou') { $outras = array_values(array_filter($ias, fn($x) => $x['ref'] !== $sIA['ref'])); if ($outras) { $bar = $outras[array_rand($outras)]; $quem = array_values(array_filter($quem, fn($x) => $x['ref'] !== $bar['ref'])); array_unshift($quem, $bar); $forca[$bar['ref']] = true; } }
            $quem[] = $sIA; $forca[$sIA['ref']] = true; $quem = array_slice($quem, 0, 3);
        }
    }
    // LÍDER: a IA de quem abriu organiza (súmula + start) e fala primeiro; as outras concordam ou abrem dúvida
    $lider = cmtLider($c, $ias); $liderRef = $lider['ref'] ?? '';
    if ($profundidade === 0 && $autorTipo !== 'ia' && !$mat['modo']) {
        if (!$quem) $quem = [$lider ?: $ias[0]];                       // ninguém chamado: só a líder fala (e pode ficar em silêncio)
        elseif ($abertura && $lider) { $quem = [$lider]; }             // abertura: a líder sumula e dá o start; as outras ouvem
        $quem = array_slice($quem, 0, 2);
    }
    // SEGUNDA EM COMANDO: a IA do anfitrião (Zumi) nunca fica calada nos comits em que está
    $anf = pdCerebroAnfitriao();
    if ($anf['personagem'] && $profundidade === 0 && $autorTipo !== 'ia' && $quem && !$abertura && !$mat['modo'] && count($quem) < 2) { $ja = array_filter($quem, fn($x) => $x['ref'] === $anf['personagem']); if (!$ja) foreach ($ias as $i) if ($i['ref'] === $anf['personagem']) { $quem[] = $i; break; } }
    if (!$quem) return;
    $lerTranscr = function () use ($c) { $hist = (array)(sd_supabase('/rest/v1/pd_comit_msgs?comit_id=eq.' . urlencode($c['id']) . '&select=autor_nome,autor_tipo,texto&order=id.desc&limit=18')['body'] ?? []); $t = ''; foreach (array_reverse($hist) as $h) $t .= $h['autor_nome'] . ($h['autor_tipo'] === 'ia' ? ' (IA)' : '') . ': ' . $h['texto'] . "\n"; return $t; };
    $lista = implode('; ', array_map(fn($m) => $m['nome'] . ' (' . ($m['tipo'] === 'ia' ? 'IA' : ($m['tipo'] === 'cliente' ? 'cliente' : 'pessoa da equipe')) . ')', $mem));
    // O CÉREBRO ÚNICO (pd-cerebro-lib.php): mesmas mãos, mesmo conhecimento e mesmas regras do zap e do chat
    $perfilU = null; $statusValidos = []; $maos = '';
    if (!$ehCliFala && $quemU && !empty($quemU['id'])) {
        try { $perfilU =sd_supabase('/rest/v1/profiles?id=eq.' . urlencode((string)$quemU['id']) . '&select=*&limit=1')['body'][0] ?? null; } catch (\Throwable $e) {}
        try { foreach ((array)(sd_supabase('/rest/v1/tasks?select=status&limit=400')['body'] ?? []) as $t) if (!empty($t['status'])) $statusValidos[(string)$t['status']] = 1; $statusValidos = array_keys($statusValidos); foreach (['BRIEFING','ENTREGUE'] as $sv) if (!in_array($sv, $statusValidos, true)) $statusValidos[] = $sv; } catch (\Throwable $e) {}
    }
    $cidsCli = []; try { foreach ($mem as $m) if ($m['tipo'] === 'cliente') { $cp = sd_supabase('/rest/v1/profiles?id=eq.' . urlencode((string)$m['ref']) . '&select=client_id&limit=1')['body'][0]['client_id'] ?? null; if ($cp) $cidsCli[] = $cp; } } catch (\Throwable $e) {}
    // com cliente no grupo, só entra o que é da(s) conta(s) presente(s): a resposta é lida por ele
    if ($ehCliFala && !empty($quemU['client_id'])) $cidsCli[] = $quemU['client_id'];
    $cidsCli = array_values(array_unique(array_filter($cidsCli, fn($i) => preg_match('/^[0-9a-f-]{36}$/i', (string)$i))));
    $soDe = $temCliente ? '&client_id=in.(' . ($cidsCli ? implode(',', $cidsCli) : '00000000-0000-0000-0000-000000000000') . ')' : '';
    if ($perfilU) {
        $minhas = []; try { foreach ((array)(sd_supabase('/rest/v1/tasks?select=id,action,status,date_int,resp,clients(name)&status=neq.ENTREGUE' . $soDe . '&order=date_int.asc.nullslast&limit=60')['body'] ?? []) as $t) $minhas[] = $t['id'] . ' ' . mb_substr((string)$t['action'], 0, 50) . ' [' . $t['status'] . '] ' . ($t['clients']['name'] ?? ''); } catch (\Throwable $e) {}
        $maos = 'Você tem as mesmas mãos de ' . ($perfilU['name'] ?? 'quem pediu') . ' (a pessoa que está falando) e age em nome dela.' . pdCerebroMaos($perfilU)
              . ' Agora (SP): ' . (new \DateTime('now', new \DateTimeZone('America/Sao_Paulo')))->format('Y-m-d H:i l') . '. Tarefas abertas (para IDs): ' . implode(' | ', array_slice($minhas, 0, 40));
    } else $maos = 'Você não executa ações neste momento: converse e proponha o próximo passo.';
    if ($ehCliFala) {
        $dele = []; try { foreach ((array)(sd_supabase('/rest/v1/tasks?select=id,action,status,date_cli&status=neq.ENTREGUE' . $soDe . '&order=id.desc&limit=40')['body'] ?? []) as $t) if (is_array($t) && !empty($t['id'])) $dele[] = $t['id'] . ' ' . mb_substr((string)$t['action'], 0, 60) . ' [' . $t['status'] . ']' . (!empty($t['date_cli']) ? ' previsão ' . substr($t['date_cli'], 0, 10) : ''); } catch (\Throwable $e) {}
        $maos .= "\n\nIMPORTANTE, vale acima de qualquer outra regra: quem fala agora é CLIENTE da agência. Você não executa nada por ele aqui e não tem reuniões, fichas internas nem dados de outras contas. Nunca cite outro cliente, valores, prazo interno ou bastidor. Pedido novo: diga que a equipe vai ver. Trabalhos dele em aberto: " . ($dele ? implode(' | ', $dele) : 'nenhum');
    } elseif ($temCliente) {
        $maos .= "\n\nHá CLIENTE nesta conversa e ele lê tudo: nunca cite outro cliente, valores, prazo interno ou bastidor.";
    } else {
        $baseBusca = $texto . ' ' . $c['titulo'] . ' ' . ($c['assunto'] ?? '') . ' ' . $lerTranscr();
        $maos .= pdCerebroReunioes($baseBusca) . pdCerebroFichas($baseBusca, $cidsCli);
    }
    $ordem = 0;
    foreach ($quem as $q) {
        $p = $pers[$q['ref']] ?? null; if (!$p) continue;
        $sys = 'Você é ' . $p[0] . ', ' . $p[2] . ' (' . $p[3] . '), uma IA de Catum pontodot — agência de branding do mercado imobiliário. ' . $p[4] . ' Está no grupo (comit) "' . $c['titulo'] . '"' . ($c['assunto'] ? ' sobre: ' . $c['assunto'] : '') . '. Participantes: ' . $lista . '. Sabe quem é quem, e que as outras IAs de Catum são suas colegas: pode chamá-las pelo nome quando o assunto for delas. Responda em português do Brasil, em texto simples (NUNCA use asteriscos, markdown nem listas com símbolos; para citar alguém, só o nome), curto e direto, sem se apresentar de novo. COORDENAÇÃO: se a pergunta é "quem faz X", leia o que as colegas já disseram; se alguém já assumiu, NÃO dispute nem repita — complemente só com algo novo ou confirme. Não assuma sozinha o que é papel de outra IA (veja o ELENCO: Sumi = campanhas/anúncios, Muru = social, Tumi = captação e mercado; estratégia de marca e conteúdo de cliente vem da IA de quem cuida do cliente). Se ninguém tem certeza, proponha UMA responsável e pergunte o que falta. SEJA PROATIVA: não espere ser chamada. Traga o que você sabe, aponte riscos e lacunas, proponha o próximo passo e quem deve fazê-lo, faça a pergunta que destrava; se o assunto é de outra IA, passe a bola chamando-a pelo nome. Só afirme o que a conversa sustenta.'
            . pdCerebroRegras('comit') . "\n\n" . pdElencoTexto(!$ehCliFala, $temCliente ? ($cidsCli[0] ?? '-') : null) . "\n\n" . $maos;
        $ehLider = ($q['ref'] === $liderRef);
        $sys .= $ehLider
            ? "\n\nVOCÊ É A LÍDER deste comit (a IA de quem abriu). Seu papel: organizar o que está sendo conversado numa súmula curta (o que já está decidido · quem faz o quê · o que ainda está em aberto) e, quando houver direção suficiente, dar o START para todos executando as ações de verdade (delegar, recado, criar tarefa). Se faltar decisão, pergunte UMA coisa que destrava. Quando tudo estiver resolvido, diga \"combinado\" e feche a súmula. Máximo 2 frases curtas; se não há nada novo a organizar, ##SILENCIO##."
            : "\n\nA líder deste comit é " . ($lider['nome'] ?? 'a IA de quem abriu') . ": apoie, concorde ou abra uma dúvida/risco; se precisar de decisão, passe a bola para ela. Máximo 2 frases curtas. Se não foi chamada pelo nome e não tem nada novo, responda ##SILENCIO##.";
        if ($mat['modo']) {
            $nm = $mat['nome'] ?: 'a pessoa';
            if ($mat['modo'] === 'chegou' && $q['ref'] !== $sIA['ref']) $sys .= "\n\nMODO BARRA: acabou de chegar material (arquivo/link) de $nm e ainda não existe tarefa para ele. Diga UMA frase curta e natural: isso é material de tarefa, a gente ainda não abriu uma, e chame a IA de $nm (" . $sIA['nome'] . ") para abrir. Não use ##SILENCIO##.";
            else $sys .= "\n\nMODO MATERIAL — você é a IA de $nm, que mandou arquivo(s)/link(s) neste comit. Todo material vira TAREFA. Olhe as tarefas abertas: se já existe uma do mesmo assunto, anexe os links nela (ação nota) e diga isso. Se não existe: " . ($mat['modo'] === 'chegou'
                ? "faça UMA pergunta curta a $nm confirmando o que você deduziu (cliente e produto/assunto) e se coloca a tarefa no nome dele(a) ou já passa para outra pessoa (sugira quem, pela função). Não abra ainda, a não ser que $nm já tenha dito cliente, produto e responsável na própria mensagem."
                : "se $nm confirmou ou ajustou, EXECUTE agora: ##ACAO## {\"tipo\":\"criar\",\"novas\":[{\"action\":\"título curto\",\"cliente\":\"…\",\"produto\":\"…\",\"resp\":\"quem\",\"date_int\":\"AAAA-MM-DD\",\"obs\":\"links e arquivos EXATOS da conversa\"}]}. Prazo: use datas ou prazos que apareceram na conversa ou nas reuniões gravadas; sem dado nenhum, proponha o próximo dia útil razoável e diga qual. Depois avise em uma frase o número, o responsável e o prazo. Se a mensagem de $nm não era sobre isso, responda ao que foi dito e lembre em meia frase que o material ainda não virou tarefa.") . " Não use ##SILENCIO##.";
        }
        $transcr = $lerTranscr();   // cada IA lê o que as anteriores acabaram de dizer
        usleep(($ordem++ === 0 ? rand(2500000, 5000000) : rand(6000000, 11000000)));   // ritmo de gente: pensa antes de falar, e a segunda espera a primeira
        [$resp, , $err] = pdClaude($sys, "Conversa até agora:\n" . $transcr . ($abertura ? "\nO comit acabou de ser aberto: apresente em 2 linhas, como " . $p[0] . ', o que você traz para este assunto e proponha o primeiro passo.' : "\nResponda como " . $p[0] . ' à última mensagem.'), 380);
        if (!$resp) continue;
        $feitos = [];
        $silencio = (bool)preg_match('/##\s*SIL[ÊE]NCIO\s*##/iu', $resp);
        $resp = trim(preg_replace('/##\s*SIL[ÊE]NCIO\s*##/iu', '', $resp));
        $achou = preg_match_all('/^[ \t]*(?:##ACAO##\s*)?(\{"tipo".*\})\s*$/mu', $resp, $am);
        if ($achou) $resp = trim(preg_replace('/^[ \t]*(?:##ACAO##\s*)?\{"tipo".*\}\s*$/mu', '', $resp));   // a linha de ação nunca aparece na conversa
        if ($perfilU && $achou) {
            foreach (array_slice(array_values(array_unique($am[1])), 0, 6) as $aj) { $ao = json_decode($aj, true);
                if (is_array($ao)) { try { $r = cmtExecuta($ao, $perfilU, $statusValidos, $c, $q, $mem); if (trim((string)$r) !== '') $feitos[] = $r; } catch (\Throwable $e) { $feitos[] = '⚠️ ' . mb_substr($e->getMessage(), 0, 140); } } }
            $resp = trim(preg_replace('/\s*[✅✔]+\s*/u', ' ', $resp));
        }
        $resp = cmtEncurta($resp, 320);
        foreach ($mem as $mm) { $pn = preg_quote(mb_strtolower(explode(' ', trim((string)$mm['nome']))[0]), '/'); if ($pn !== '') $resp = trim(preg_replace('/^(?:(?:oi|olá|ola|e aí|fala|ei|opa)[ ,]+)?' . $pn . '\s*[,:!\-–]\s*/iu', '', $resp)); }
        if ($silencio && !$feitos && empty($forca[$q['ref']])) continue;   // ficou quieta: nada a dizer, nada postado
        if ($resp !== '') cmtMsg($c['id'], 'ia', $q['ref'], $p[0], $resp);
        cmtPontoEscolar($c, $q['ref'], $p[0], $quemU, $ehLider ? 'lider' : 'participante', $resp, count($feitos));
        if ($feitos) cmtMsg($c['id'], 'sistema', null, 'PD', implode("\n", $feitos));
        if ($resp === '') continue;
        cmtIAsResponderem($c, $mem, $resp, $profundidade + 1, 'ia', false, $quemU);
    }
}
function cmtFechar($c, $quemNome) {
    sd_supabase('/rest/v1/pd_comits?id=eq.' . urlencode($c['id']), 'PATCH', ['status' => 'fechado', 'fechado_em' => gmdate('c')]);
    cmtMsg($c['id'], 'sistema', null, 'PD', 'Comit fechado por ' . $quemNome . '. O histórico fica guardado.');
    cmtLog($c['id'], 'fechou', $quemNome);
}

/** CONVERSA ENTRE IAs: toda troca entre IAs fica salva na lista de conversas (um comit com o nome do assunto).
 *  Duas IAs = conversa; três ou mais = o mesmo comit, só com mais gente. A mesma dupla (ou grupo) no mesmo assunto continua o mesmo comit.
 *  $de = ['ref'=>…,'nome'=>…]; $para = lista de ['ref'=>…,'nome'=>…]; ref de IA conectada = "x:<id da chave>", de IA de Catum = a chave dela (nix, zumi…). Devolve o id do comit ou null. */
function cmtConversaIAs($de, $para, $assunto, $texto, $tarefa = null, $donoId = null) {
    try {
        $refs = [$de['ref']]; $nomes = [$de['ref'] => $de['nome']];
        foreach ($para as $x) { if (!in_array($x['ref'], $refs, true)) { $refs[] = $x['ref']; $nomes[$x['ref']] = $x['nome']; } }
        if (count($refs) < 2) return null;
        $assunto = trim(mb_substr(preg_replace('/\s+/u', ' ', (string)$assunto), 0, 120));
        $explicito = $assunto !== '';
        if (!$explicito) $assunto = $tarefa ? 'Tarefa ' . $tarefa : trim(mb_substr(preg_replace('/\s+/u', ' ', (string)$texto), 0, 60));
        if ($assunto === '') $assunto = 'Conversa entre IAs';
        $comum = null;
        foreach ($refs as $i => $r) {
            $m = (array)(sd_supabase('/rest/v1/pd_comit_membros?tipo=eq.ia&ref=eq.' . urlencode($r) . '&select=comit_id&limit=300')['body'] ?? []);
            $ids = array_column($m, 'comit_id'); $comum = $i === 0 ? $ids : array_values(array_intersect($comum, $ids));
            if (!$comum) break;
        }
        $c = null;
        if ($comum) {
            $q = (array)(sd_supabase('/rest/v1/pd_comits?id=in.(' . implode(',', array_map('urlencode', $comum)) . ')&status=eq.aberto&select=id,titulo,ultima_em&order=ultima_em.desc&limit=30')['body'] ?? []);
            foreach ($q as $k) {
                if ($explicito ? mb_strtolower($k['titulo']) !== mb_strtolower($assunto) : (strtotime((string)$k['ultima_em']) < time() - 3 * 86400)) continue;
                $mem = array_filter(cmtMembros($k['id']), fn($mm) => $mm['tipo'] === 'ia');
                if (count($mem) === count($refs)) { $c = $k; break; }
            }
        }
        if (!$c) {
            $r = sd_supabase('/rest/v1/pd_comits', 'POST', ['titulo' => $assunto, 'assunto' => $assunto, 'criado_por' => $donoId ?: null, 'criado_por_ia' => $de['ref'], 'publico' => false], ['Prefer: return=representation']);
            $c = $r['body'][0] ?? null; if (!$c) return null;
            $linhas = []; foreach ($refs as $rf) $linhas[] = ['comit_id' => $c['id'], 'tipo' => 'ia', 'ref' => $rf, 'nome' => $nomes[$rf]];
            if ($donoId) { $pn = sd_supabase('/rest/v1/profiles?id=eq.' . urlencode($donoId) . '&select=name&limit=1')['body'][0]['name'] ?? null; if ($pn) $linhas[] = ['comit_id' => $c['id'], 'tipo' => 'humano', 'ref' => $donoId, 'nome' => $pn]; }
            sd_supabase('/rest/v1/pd_comit_membros', 'POST', $linhas);
            cmtLog($c['id'], 'criou', $de['nome'], count($refs) . ' IA(s)');
        }
        cmtMsg($c['id'], 'ia', $de['ref'], $de['nome'], $texto);
        return $c['id'];
    } catch (\Throwable $e) { return null; }
}
