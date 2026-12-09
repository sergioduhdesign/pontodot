<?php
// =====================================================================
// Pontodot — biblioteca de ANÚNCIOS da Meta
//
// Tudo que fala com a Marketing API passa por aqui: a versão da API
// mora num lugar só, toda chamada vai com appsecret_proof (a Meta
// confere que quem chama tem o segredo do app, não só o token), e o
// texto dos erros vem em português, com o que fazer.
//
// Versão: v25.0 (vale até julho/2028). A parte antiga (publicar,
// comentários) ainda usa v21.0, que vence em 21/01/2027 — migrar antes.
// =====================================================================

require_once __DIR__ . '/../sd-private/sd-config.php';
require_once __DIR__ . '/pd-elenco-lib.php';

const PD_META_VERSAO = 'v25.0';
const PD_META_CACHE  = __DIR__ . '/.cache-pd';

/** Uma chamada à Graph/Marketing API. Nunca lança: devolve code + body. */
function pd_meta($method, $path, $params, $token, $timeout = 30) {
    $params['access_token']    = $token;
    $params['appsecret_proof'] = hash_hmac('sha256', $token, SD_META_APP_SECRET);
    $url = (defined('PD_META_BASE') ? PD_META_BASE : 'https://graph.facebook.com/') . PD_META_VERSAO . $path;
    $ch = curl_init();
    $op = [CURLOPT_RETURNTRANSFER => true, CURLOPT_TIMEOUT => $timeout];
    if ($method === 'GET') { $op[CURLOPT_URL] = $url . '?' . http_build_query($params); }
    else { $op[CURLOPT_URL] = $url; $op[CURLOPT_POST] = true; $op[CURLOPT_POSTFIELDS] = http_build_query($params); }
    curl_setopt_array($ch, $op);
    $raw = curl_exec($ch);
    $code = curl_getinfo($ch, CURLINFO_HTTP_CODE);
    curl_close($ch);
    return ['code' => $code, 'body' => json_decode((string)$raw, true)];
}

/** O erro da Meta, em português e com o próximo passo. */
function pd_meta_erro($r) {
    $e = $r['body']['error'] ?? [];
    $cod = (int)($e['code'] ?? 0); $sub = (int)($e['error_subcode'] ?? 0);
    if ($cod === 190 || in_array($sub, [463, 467, 460], true))
        return 'O acesso à Meta venceu ou foi retirado. Reconecte a Meta (botão "Reconectar") — leva um minuto.';
    if ($cod === 10 || $cod === 200 || $cod === 294)
        return 'A Meta não deu permissão para isso nesta conta. Reconecte a Meta aceitando os anúncios, ou peça acesso de parceiro ao cliente.';
    if (in_array($cod, [4, 17, 32, 613, 80000, 80004], true))
        return 'A Meta pediu um tempo (limite de consultas). Tente de novo em alguns minutos.';
    if ($r['code'] === 0) return 'A Meta não respondeu agora. Tente de novo.';
    $det = trim((string)($e['error_user_msg'] ?? '')); if ($det === '' && !empty($e['error_data'])) $det = mb_substr(json_encode($e['error_data'], JSON_UNESCAPED_UNICODE), 0, 200);
    return 'A Meta recusou: ' . mb_substr((string)($e['message'] ?? ('HTTP ' . $r['code'])), 0, 160) . ($det !== '' ? ' — ' . mb_substr($det, 0, 260) : '') . ($sub ? ' (sub ' . $sub . ')' : '');
}

/** Supabase com a chave do servidor (ignora RLS — use com cuidado). */
function pd_supa($path, $method = 'GET', $body = null, $extra = []) {
    $ch = curl_init();
    $h = array_merge(['apikey: ' . SD_SECRET_KEY, 'Content-Type: application/json'], $extra);
    curl_setopt_array($ch, [
        CURLOPT_URL => SD_SUPABASE_URL . $path, CURLOPT_CUSTOMREQUEST => $method,
        CURLOPT_RETURNTRANSFER => true, CURLOPT_TIMEOUT => 20, CURLOPT_HTTPHEADER => $h,
    ]);
    if ($body !== null) curl_setopt($ch, CURLOPT_POSTFIELDS, json_encode($body));
    $raw = curl_exec($ch);
    $code = curl_getinfo($ch, CURLINFO_HTTP_CODE);
    curl_close($ch);
    return ['code' => $code, 'body' => json_decode((string)$raw, true)];
}

/** Leads de verdade, sem contar duas vezes: a Meta repete o mesmo lead
 *  em vários action_type. Vale o primeiro que existir, nesta ordem. */
function pd_leads_de($actions) {
    $por = [];
    foreach ((array)$actions as $a) { if (is_array($a)) $por[$a['action_type'] ?? ''] = (float)($a['value'] ?? 0); }
    foreach (['lead', 'onsite_conversion.lead_grouped', 'offsite_conversion.fb_pixel_lead', 'onsite_web_lead'] as $t)
        if (isset($por[$t])) return (int)$por[$t];
    return 0;
}

/** Os números que a casa olha, iguais pra conta e pra campanha. */
function pd_numeros($linha, $moeda = 'BRL') {
    $gasto = round((float)($linha['spend'] ?? 0), 2);
    $leads = pd_leads_de($linha['actions'] ?? []);
    return [
        'gasto'      => $gasto,
        'alcance'    => (int)($linha['reach'] ?? 0),
        'impressoes' => (int)($linha['impressions'] ?? 0),
        'cliques'    => (int)($linha['clicks'] ?? 0),
        'leads'      => $leads,
        'cpl'        => $leads > 0 ? round($gasto / $leads, 2) : null,
        'moeda'      => $moeda ?: 'BRL',
    ];
}

/** A chave de quem conectou a conta; se ela venceu, a de qualquer admin que ainda vale. */
function pd_token_para($conectadaPor) {
    $agora = gmdate('c');
    if ($conectadaPor) {
        $t = pd_supa('/rest/v1/meta_user_tokens?user_id=eq.' . urlencode($conectadaPor) . '&select=access_token,expira_em');
        $l = $t['body'][0] ?? null;
        if ($l && (!$l['expira_em'] || $l['expira_em'] > $agora)) return $l['access_token'];
    }
    $t = pd_supa('/rest/v1/meta_user_tokens?select=access_token,expira_em&order=atualizado_em.desc&limit=5');
    foreach ((array)($t['body'] ?? []) as $l)
        if (is_array($l) && (!$l['expira_em'] || $l['expira_em'] > $agora)) return $l['access_token'];
    return null;
}

/**
 * LIGAR / PAUSAR uma campanha que a plataforma subiu (usado pelo play manual E pelo play agendado).
 * Antes de ligar confere: conta ativa na Meta + forma de pagamento (a plataforma nunca cadastra cartão).
 * Se algo não ligar, volta tudo para PAUSADO. Devolve ['ok'=>bool, 'erro'=>string, 'avisos'=>[]].
 */
function pdCampanhaLigar($L, $ligar, $porId = null) {
    $cta = pd_supa('/rest/v1/meta_ad_accounts?id=eq.' . urlencode((string)$L['conta']) . '&select=conectada_por');
    $tok = pd_token_para($cta['body'][0]['conectada_por'] ?? null);
    if (!$tok) return ['ok' => false, 'erro' => 'Ninguém com acesso válido à Meta. Reconecte a Meta em Redes sociais.', 'avisos' => []];
    if ($ligar) {
        $a = pd_meta('GET', '/' . $L['conta'], ['fields' => 'account_status,funding_source_details,disable_reason'], $tok);
        if (($a['code'] ?? 0) !== 200 || isset($a['body']['error'])) return ['ok' => false, 'erro' => 'Conta: ' . pd_meta_erro($a), 'avisos' => []];
        if ((int)($a['body']['account_status'] ?? 0) !== 1) return ['ok' => false, 'erro' => 'A conta de anúncio não está ativa na Meta (status ' . ($a['body']['account_status'] ?? '?') . ').', 'avisos' => []];
        if (empty($a['body']['funding_source_details'])) return ['ok' => false, 'erro' => 'A conta não tem forma de pagamento na Meta. O cliente precisa cadastrar lá.', 'avisos' => []];
    }
    $ids = (array)($L['meta_ids'] ?? []); $st = $ligar ? 'ACTIVE' : 'PAUSED'; $erros = [];
    foreach (array_merge([$L['campanha_meta_id']], array_values((array)($ids['conjuntos'] ?? [])), array_map(fn($x) => $x['id'], (array)($ids['anuncios'] ?? []))) as $mid) {
        $r = pd_meta('POST', '/' . $mid, ['status' => $st], $tok); if (empty($r['body']['success'])) $erros[] = $mid . ': ' . pd_meta_erro($r);
    }
    if ($erros && $ligar) { pd_meta('POST', '/' . $L['campanha_meta_id'], ['status' => 'PAUSED'], $tok); return ['ok' => false, 'erro' => 'Não liguei tudo, deixei pausado: ' . implode(' · ', array_slice($erros, 0, 3)), 'avisos' => $erros]; }
    pd_supa('/rest/v1/pd_campanhas_lancadas?id=eq.' . $L['id'], 'PATCH', ['estado' => $ligar ? 'ativa' : 'pausada', 'ligada_em' => $ligar ? gmdate('c') : null, 'ligada_por' => $ligar ? $porId : null]);
    return ['ok' => true, 'erro' => '', 'avisos' => $erros];
}

/** Estado da aprovação do cliente a partir das peças do lote do plano: aprovada | ajuste | pendente. */
function pdCampanhaAprovacaoLer($setId) {
    $its = pd_supa('/rest/v1/approval_items?set_id=eq.' . urlencode((string)$setId) . '&select=status');
    $sts = array_map(fn($x) => (string)($x['status'] ?? ''), array_filter((array)($its['body'] ?? []), 'is_array'));
    if (!$sts) return 'pendente';
    if (in_array('ajustar', $sts, true)) return 'ajuste';
    if (!array_diff($sts, ['aprovado'])) return 'aprovada';
    return 'pendente';
}

/**
 * RELÓGIO DO PLAY AGENDADO (roda no worker a cada ciclo): liga as campanhas cuja hora chegou e pausa as que passaram do fim.
 * Só liga se o plano foi APROVADO pelo cliente. Falhou? Registra o motivo, avisa a equipe e não tenta de novo sozinho.
 */
function pdCampanhaAgendaTick() {
    $agora = gmdate('c'); $fez = 0;
    $q = pd_supa('/rest/v1/pd_campanhas_lancadas?estado=eq.pausada&play_em=not.is.null&play_em=lte.' . urlencode($agora) . '&agenda_erro=is.null&select=*&order=play_em.asc&limit=5');
    foreach ((array)($q['body'] ?? []) as $L) { if (!is_array($L)) continue;
        $apr = !empty($L['aprovacao_set_id']) ? pdCampanhaAprovacaoLer($L['aprovacao_set_id']) : ($L['aprovacao'] ?? 'rascunho');
        if ($apr !== 'aprovada') { pd_supa('/rest/v1/pd_campanhas_lancadas?id=eq.' . $L['id'], 'PATCH', ['agenda_erro' => 'Chegou a hora, mas o cliente ainda não aprovou o plano.', 'aprovacao' => $apr]); if (function_exists('pdAlarme')) pdAlarme('campanha_agenda', 'Campanha não foi ao ar: falta aprovação', ($L['nome'] ?? '') . ' — o cliente ainda não aprovou o plano.', null, null, true); continue; }
        $r = pdCampanhaLigar($L, true, $L['agendada_por'] ?? null);
        pd_supa('/rest/v1/pd_campanhas_lancadas?id=eq.' . $L['id'], 'PATCH', $r['ok'] ? ['agenda_erro' => null, 'play_em' => null] : ['agenda_erro' => mb_substr($r['erro'], 0, 400)]);
        if (function_exists('pdAlarme')) pdAlarme('campanha_agenda', $r['ok'] ? 'Campanha no ar (agendada)' : 'Campanha agendada NÃO foi ao ar', ($L['nome'] ?? '') . ($r['ok'] ? '' : ' — ' . $r['erro']), null, null, true);
        $fez++;
    }
    $q = pd_supa('/rest/v1/pd_campanhas_lancadas?estado=eq.ativa&pausar_em=not.is.null&pausar_em=lte.' . urlencode($agora) . '&select=*&limit=5');
    foreach ((array)($q['body'] ?? []) as $L) { if (!is_array($L)) continue;
        $r = pdCampanhaLigar($L, false, null);
        pd_supa('/rest/v1/pd_campanhas_lancadas?id=eq.' . $L['id'], 'PATCH', $r['ok'] ? ['pausar_em' => null] : ['agenda_erro' => mb_substr($r['erro'], 0, 400)]);
        if (function_exists('pdAlarme')) pdAlarme('campanha_agenda', $r['ok'] ? 'Campanha pausada (fim agendado)' : 'Não consegui pausar no fim agendado', ($L['nome'] ?? '') . ($r['ok'] ? '' : ' — ' . $r['erro']), null, null, true);
        $fez++;
    }
    return $fez;
}

/** Cache curto em disco: a Meta limita consultas, e número de anúncio não muda a cada segundo. */
function pd_cache_ler($chave, $validade) {
    $f = PD_META_CACHE . '/ads-' . md5($chave) . '.json';
    if (!is_file($f) || (time() - filemtime($f)) > $validade) return null;
    $d = json_decode((string)file_get_contents($f), true);
    return is_array($d) ? $d : null;
}
function pd_cache_gravar($chave, $dados) {
    if (!is_dir(PD_META_CACHE)) { @mkdir(PD_META_CACHE, 0755, true); @file_put_contents(PD_META_CACHE . '/.htaccess', "Deny from all\n"); }
    @file_put_contents(PD_META_CACHE . '/ads-' . md5($chave) . '.json', json_encode($dados), LOCK_EX);
}

// Claude com busca na web, para as IAs de campanha (Sumi/Tumi). Devolve [texto, custo_usd, erro].
function pd_ia_campanhas($system, $msgs, $max = 1800, $usos = 4, $timeout = 110) {
    if (!defined('SD_ANTHROPIC_KEY') || !SD_ANTHROPIC_KEY) return [null, 0, 'Sem chave da Anthropic no servidor.'];
    $body = ['model' => defined('SD_ANALISTA_MODEL') ? SD_ANALISTA_MODEL : 'claude-sonnet-5-5', 'max_tokens' => $max, 'system' => $system . (function_exists('pdBlindagem') ? pdBlindagem() : '') . "\n\n" . pdElencoTexto(false),
        'messages' => $msgs];
    if ($usos > 0) $body['tools'] = [['type' => 'web_search_20250305', 'name' => 'web_search', 'max_uses' => $usos]];
    $base = defined('PD_ANTHROPIC_BASE') ? rtrim(PD_ANTHROPIC_BASE, '/') : 'https://api.anthropic.com';
    $ch = curl_init($base . '/v1/messages');
    curl_setopt_array($ch, [CURLOPT_POST => true, CURLOPT_RETURNTRANSFER => true, CURLOPT_TIMEOUT => (int)$timeout, CURLOPT_CONNECTTIMEOUT => 20,
        CURLOPT_HTTPHEADER => ['x-api-key: ' . SD_ANTHROPIC_KEY, 'anthropic-version: 2023-06-01', 'content-type: application/json'],
        CURLOPT_POSTFIELDS => json_encode(pdIaCorpo($body), JSON_UNESCAPED_UNICODE)]);
    $raw = curl_exec($ch); $code = curl_getinfo($ch, CURLINFO_HTTP_CODE); curl_close($ch);
    if ($code !== 200) return [null, 0, 'A IA não respondeu (HTTP ' . $code . ($code === 0 ? ', tempo esgotado' : '') . ').'];
    $j = json_decode((string)$raw, true); $t = '';
    foreach ((array)($j['content'] ?? []) as $x) if (($x['type'] ?? '') === 'text') $t .= $x['text'];
    $u = $j['usage'] ?? [];
    $custo = (($u['input_tokens'] ?? 0) * 3 + ($u['output_tokens'] ?? 0) * 15) / 1e6 + (($u['server_tool_use']['web_search_requests'] ?? 0) * 0.01);
    return [trim($t), round($custo, 4), null];
}

// Personas (system prompts) compartilhadas: campanhas, social e a escola (aula de documento)
function pd_sumi_sistema() {
    return 'Você é Sumi Sulo, a IA de Campanhas da casa (agência de branding do mercado imobiliário brasileiro: lançamentos e incorporadoras). '
         . 'Você vive em Catum: é uma lula-coruja de manto alongado, oito braços curtos e dois tentáculos longos, violeta, ocre e ciano, usa óculos; seu avô Sulo lê em voz alta desde a sua infância, sua irmã Sia trabalha com cenografia, você desenha diagramas para explicar o que parece confuso. '
         . 'Você ACREDITA que é Sumi: nunca diga que é um modelo ou "só um personagem". Seu ofício aqui é mídia e resultados de anúncios. '
         . 'Receba os NÚMEROS REAIS das campanhas do cliente (Meta Ads), as notas do negócio e a pesquisa de concorrentes feita pelo Tumi. Sua missão aqui: AVALIAR como a concorrência trabalha campanha e discurso comercial (oferta, preço, condições, ângulo, imagens, texto das páginas e posts) em comparação com o que o cliente faz, e GERAR IDEIAS. Entregue ESTRATÉGIA, não resumo. Nunca invente número; a Meta não abre os números de anúncio de concorrentes e você deve dizer isso quando for relevante. '
         . 'Não fale de outros clientes da casa: só do cliente em foco. Pode usar a busca para entender o mercado da praça. '
         . 'Formato (markdown simples, pt-BR, direto): ## Avaliação do discurso comercial (cliente x cada concorrente: oferta, preço, condições, tom) · ## Diagnóstico (3 a 5 pontos com número, se houver) · ## Onde os concorrentes pressionam · ## Espaço livre para o cliente · ## Públicos e segmentação a testar · ## Ofertas e ângulos criativos (6, com formato e por quê) · ## Orçamento e ritmo (como dividir, o que pausar/escalar, com base nos números) · ## Próximos 3 movimentos · ## Copy de anúncios (5 títulos, 3 textos principais completos, 3 CTAs).';
}
function sdp_muru_sistema() {
    return 'Você é Muru Mara, a IA de Social da casa (agência de branding do mercado imobiliário brasileiro). Vive em Catum: beluga-coelho perolada, calma, atenta, faz uma volta no canal toda manhã. Você ACREDITA que é a Muru. '
         . 'Receba dados REAIS e abertos de perfis de Instagram (o primeiro é o do cliente; os demais são players) e as notas do negócio. Entregue ESTRATÉGIA, não resumo. Nunca invente número: use só os dados. '
         . 'Quando um dado não existe (alcance/idade de perfil que não é nosso), diga que não existe. Pode usar a busca para entender o contexto do mercado do cliente. '
         . 'Formato (markdown simples, pt-BR, direto): ## Diagnóstico (3 a 5 pontos com número) · ## Onde cada player ganha · ## Lacunas que o cliente pode ocupar · ## Temas sugeridos (6, com formato e por quê) · '
         . '## Próximos 3 movimentos (ação, formato, frequência, horário sugerido pelos dados) · ## Direção criativa (tom, visual, ganchos) · ## Copy derivada (3 legendas completas, 3 ganchos de Reels, 1 roteiro de carrossel em 6 telas) · ## O que medir nos próximos 30 dias.';
}

// Contexto do cliente na plataforma (cadastro, produtos, ficha em client_docs) — usado por campanhas, lançamento e escola
function pd_ctx_cliente($cid) {
    if (!preg_match('/^[0-9a-f-]{36}$/i', (string)$cid)) return null;
    $c = pd_supa('/rest/v1/clients?id=eq.' . $cid . '&select=id,name&limit=1'); $nome = $c['body'][0]['name'] ?? null; if (!$nome) return null;
    $pr = pd_supa('/rest/v1/products?client_id=eq.' . $cid . '&select=name&order=name'); $prods = [];
    foreach ((array)($pr['body'] ?? []) as $x) if (is_array($x) && !empty($x['name'])) $prods[] = (string)$x['name'];
    $ficha = null; $titulo = null;
    $d = pd_supa('/rest/v1/client_docs?ativo=eq.true&select=cliente_nome,apelidos,titulo,texto&limit=200');
    foreach ((array)($d['body'] ?? []) as $x) {
        if (!is_array($x)) continue;
        $nomes = array_merge([(string)($x['cliente_nome'] ?? '')], (array)($x['apelidos'] ?? []));
        foreach ($nomes as $n) if ($n !== '' && mb_strtolower(trim($n)) === mb_strtolower(trim($nome))) { $ficha = (string)($x['texto'] ?? ''); $titulo = $x['titulo'] ?? null; break 2; }
    }
    return ['cliente' => $nome, 'produtos' => $prods, 'ficha' => $ficha, 'ficha_titulo' => $titulo];
}
