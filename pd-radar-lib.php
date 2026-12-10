<?php
// =====================================================================
// Pontodot — RADAR DE DEMANDA IMOBILIÁRIA (a "bazuca")
//
// A PD é o cérebro e o cofre: recebe o lead caçado, junta os sinais, dá nota,
// separa morador de investidor e guarda tudo no CRM (meta_leads), com a fonte
// de cada dado. A COLETA NUNCA RODA AQUI: quem caça é a agêntica externa
// (Muse, Dot, Claude) ou um coletor em máquina separada, com contas e IP
// próprios. Se a coleta cair, a PD e o WhatsApp oficial seguem de pé.
//
// Entrada: mcp.php (ferramentas radar_plano, radar_entregar, radar_sinal,
// radar_fila). Um coletor sem IA usa o mesmo mcp.php no modo navegador:
//   POST /mcp.php?k=CHAVE  f=radar_entregar  a={...json...}
// Não precisa de SQL: os dados do radar moram em meta_leads.campos.radar.
// =====================================================================

/** Tipos de sinal: eixo que alimenta (intencao | capacidade | momento), pontos e se marca investidor. */
function pdRadarSinais() {
    return [
        // investidor
        'holding_patrimonial'    => ['Sócio de empresa de imóveis próprios (base pública de CNPJ)', 'capacidade', 38, 'investidor'],
        'multi_anuncio'          => ['Anuncia vários imóveis como particular', 'capacidade', 28, 'investidor'],
        'anfitriao'              => ['Anfitrião com mais de um imóvel em hospedagem por temporada', 'capacidade', 28, 'investidor'],
        'leilao'                 => ['Participa ou acompanha leilão de imóveis', 'intencao', 22, 'investidor'],
        'conteudo_investimento'  => ['Comenta ou segue conteúdo de investimento imobiliário', 'intencao', 12, 'investidor'],
        'corretor'               => ['Corretor autônomo da região (canal, não comprador)', 'capacidade', 10, 'canal'],
        // morador
        'proprietario_troca'     => ['Anuncia o próprio imóvel menor na região (perfil de troca)', 'intencao', 30, 'morador'],
        'grupo_procura'          => ['Escreveu em grupo ou fórum que procura imóvel', 'intencao', 38, 'morador'],
        'momento_vida'           => ['Sinal público de momento de vida (casamento, filho, mudança, promoção)', 'momento', 24, 'morador'],
        // qualquer perfil
        'comentario_concorrente' => ['Perguntou preço, planta ou condição em post ou anúncio de produto parecido', 'intencao', 32, ''],
        'seguidor_cruzado'       => ['Segue o cliente e perfis de concorrentes ou do tema', 'intencao', 10, ''],
        'formulario'             => ['Preencheu formulário ou pediu contato', 'intencao', 45, ''],
        'resposta_conversa'      => ['Respondeu à abordagem e confirmou interesse', 'intencao', 40, ''],
        'prazo_curto'            => ['Disse que compra em até 6 meses', 'momento', 30, ''],
        'pagamento_definido'     => ['Disse como paga (à vista, financiamento aprovado, permuta)', 'capacidade', 30, ''],
        'ticket_compativel'      => ['Faixa de valor declarada ou evidente bate com o produto', 'capacidade', 20, ''],
        'regiao_compativel'      => ['Mora, trabalha ou anuncia na região do produto', 'momento', 12, ''],
        'outro'                  => ['Outro sinal público (descreva em dado)', 'intencao', 8, ''],
    ];
}

/** Nota 0–100 a partir dos sinais. Cada eixo satura (não adianta empilhar o mesmo tipo). */
function pdRadarNota(array $sinais) {
    $cat = pdRadarSinais(); $eixo = ['intencao' => 0, 'capacidade' => 0, 'momento' => 0]; $visto = []; $inv = 0; $mor = 0; $canal = false; $porque = [];
    foreach ($sinais as $s) { $t = (string)($s['tipo'] ?? 'outro'); if (!isset($cat[$t])) $t = 'outro';
        $rep = $visto[$t] = ($visto[$t] ?? 0) + 1; if ($rep > 2) continue;                    // do mesmo tipo contam no máximo dois
        [$rot, $ex, $pts, $perf] = $cat[$t]; $pts = $rep === 2 ? (int)round($pts * 0.4) : $pts; // o segundo vale menos
        $eixo[$ex] += $pts; if ($perf === 'investidor') $inv += $pts; elseif ($perf === 'morador') $mor += $pts; elseif ($perf === 'canal') $canal = true;
        if ($rep === 1) $porque[] = $rot; }
    $tetos = ['intencao' => 45, 'capacidade' => 35, 'momento' => 20]; $nota = 0;
    foreach ($eixo as $k => $v) { $eixo[$k] = min($tetos[$k], $v); $nota += $eixo[$k]; }
    $perfil = $canal && !$inv && !$mor ? 'canal' : ($inv > $mor && $inv >= 20 ? 'investidor' : ($mor > 0 && $mor >= $inv ? 'morador' : ($inv > 0 ? 'investidor' : 'indefinido')));
    $faixa = $nota >= 70 ? 'quente' : ($nota >= 40 ? 'morno' : 'frio');
    return ['nota' => (int)$nota, 'faixa' => $faixa, 'perfil' => $perfil, 'eixos' => $eixo, 'porque' => array_slice($porque, 0, 6)];
}

function pdRadarTel($t) { $d = preg_replace('/\D+/', '', (string)$t); if ($d === '') return ''; if (strlen($d) <= 11) $d = '55' . $d; return '+' . mb_substr($d, 0, 15); }
function pdRadarLimpaSinais($l, $quem) {
    $cat = pdRadarSinais(); $o = [];
    foreach (array_slice((array)$l, 0, 12) as $s) { if (!is_array($s)) continue; $t = (string)($s['tipo'] ?? 'outro'); if (!isset($cat[$t])) $t = 'outro';
        $dado = trim(mb_substr((string)($s['dado'] ?? ''), 0, 300)); $url = trim(mb_substr((string)($s['url'] ?? ''), 0, 400)); if ($url !== '' && !preg_match('#^https?://#i', $url)) $url = '';
        if ($dado === '' && $url === '') continue;                                            // sinal sem prova não entra
        $o[] = ['tipo' => $t, 'dado' => $dado, 'url' => $url, 'quando' => date('c'), 'por' => $quem]; }
    return $o;
}

/** Recebe UM lead caçado: acha o que já existe (telefone, e-mail, documento ou perfil), soma os sinais e regrava a nota. */
function pdRadarEntregar($cid, $productId, array $l, $quem) {
    $nome = trim(mb_substr((string)($l['nome'] ?? ''), 0, 120)); $tel = pdRadarTel($l['telefone'] ?? ''); $em = strtolower(trim(mb_substr((string)($l['email'] ?? ''), 0, 160)));
    if ($em !== '' && !filter_var($em, FILTER_VALIDATE_EMAIL)) $em = '';
    $doc = preg_replace('/\D+/', '', (string)($l['documento'] ?? '')); if (strlen($doc) !== 14) $doc = '';   // só CNPJ (dado de empresa); CPF não é guardado
    $perf = trim(mb_substr((string)($l['perfil_url'] ?? ''), 0, 300)); if ($perf !== '' && !preg_match('#^https?://#i', $perf)) $perf = '';
    if ($nome === '') return ['erro' => 'sem nome'];
    if ($tel === '' && $em === '' && $doc === '' && $perf === '') return ['erro' => 'sem nenhum jeito de achar a pessoa (telefone, email, CNPJ ou perfil_url)'];
    $novos = pdRadarLimpaSinais($l['sinais'] ?? [], $quem); if (!$novos) return ['erro' => 'sem sinal com prova (cada sinal precisa de dado ou url)'];
    $base = '/rest/v1/meta_leads?client_id=eq.' . $cid . '&select=id,nome,status,campos&limit=1'; $ja = null;
    foreach ([['telefone=eq.', $tel], ['email=eq.', $em], ['campos->radar->>documento=eq.', $doc], ['campos->radar->>perfil_url=eq.', $perf]] as [$f, $v]) {
        if ($v === '' || $ja) continue; $ja = sd_supabase($base . '&' . $f . rawurlencode($v))['body'][0] ?? null; }
    $campos = is_array($ja['campos'] ?? null) ? $ja['campos'] : []; $rd = is_array($campos['radar'] ?? null) ? $campos['radar'] : [];
    $sin = (array)($rd['sinais'] ?? []); $chaves = array_map(fn($s) => ($s['tipo'] ?? '') . '|' . ($s['url'] ?? '') . '|' . ($s['dado'] ?? ''), $sin);
    foreach ($novos as $s) if (!in_array($s['tipo'] . '|' . $s['url'] . '|' . $s['dado'], $chaves, true)) $sin[] = $s;
    $sin = array_slice($sin, -30); $n = pdRadarNota($sin);
    $rd = array_merge($rd, $n, ['sinais' => $sin, 'atualizado_em' => date('c')]);
    foreach (['documento' => $doc, 'perfil_url' => $perf, 'cidade' => trim(mb_substr((string)($l['cidade'] ?? ''), 0, 80)), 'ticket' => trim(mb_substr((string)($l['ticket'] ?? ''), 0, 60)), 'empresa' => trim(mb_substr((string)($l['empresa'] ?? ''), 0, 120))] as $k => $v) if ($v !== '') $rd[$k] = $v;
    $rd['estado'] = $rd['estado'] ?? 'cacado'; $campos['radar'] = $rd;
    $obs = trim(mb_substr((string)($l['obs'] ?? ''), 0, 1000)); if ($obs !== '') $campos['notas'][] = ['quando' => date('c'), 'por' => $quem, 'texto' => $obs];
    $fonte = pdRadarSinais()[$novos[0]['tipo']][0] ?? 'Radar';
    if ($ja) {
        $r = sd_supabase('/rest/v1/meta_leads?id=eq.' . rawurlencode($ja['id']) . '&client_id=eq.' . $cid, 'PATCH', ['campos' => $campos] + ($tel !== '' ? ['telefone' => $tel] : []) + ($em !== '' ? ['email' => $em] : []));
        return ($r['code'] ?? 500) >= 300 ? ['erro' => 'não consegui atualizar'] : ['id' => $ja['id'], 'novo' => false] + $n;
    }
    $campos['origem'] = 'Radar'; $campos['registrado_por'] = $quem;
    $d = ['id' => 'rd-' . bin2hex(random_bytes(9)), 'client_id' => $cid, 'nome' => $nome, 'email' => $em ?: null, 'telefone' => $tel ?: null, 'status' => 'novo',
        'campanha_nome' => 'Radar · ' . mb_substr($fonte, 0, 70), 'ad_nome' => $quem, 'campos' => $campos] + ($productId ? ['product_id' => $productId] : []);
    $r = sd_supabase('/rest/v1/meta_leads', 'POST', $d);
    if (($r['code'] ?? 500) >= 300 && $productId) { unset($d['product_id']); $r = sd_supabase('/rest/v1/meta_leads', 'POST', $d); }   // banco sem produto no lead
    return ($r['code'] ?? 500) >= 300 ? ['erro' => 'não consegui gravar'] : ['id' => $d['id'], 'novo' => true] + $n;
}

/** O PLANO DE CAÇA: o que a agêntica faz FORA da PD e como entrega aqui dentro. */
function pdRadarPlano($cliente, $produto) {
    $s = pdRadarSinais(); $lin = []; foreach ($s as $k => $v) $lin[] = $k . ' = ' . $v[0] . ' (' . $v[1] . ', ' . $v[2] . ' pts' . ($v[3] ? ', ' . $v[3] : '') . ')';
    return "RADAR DE DEMANDA" . ($cliente ? " — $cliente" : '') . ($produto ? " › $produto" : '') . "\n\n"
        . "REGRAS (sem exceção):\n"
        . "1) A coleta roda FORA da Pontodot: no seu navegador, na sua máquina ou num coletor isolado, com contas e IP próprios. Nunca com conta de cliente, nunca pelo servidor da PD.\n"
        . "2) O WhatsApp oficial da PD não aborda lead frio. Abordagem fria é individual, por número ou canal separado, e só depois de um humano aprovar o texto.\n"
        . "3) Só entra lead com PROVA: cada sinal leva o dado lido e, quando existir, a url de onde saiu. Sem prova, sem lead.\n"
        . "4) Dado de empresa e dado que a própria pessoa publicou. Nada de base comprada, CPF, renda, endereço residencial ou dado de menor.\n"
        . "5) Antes de caçar, leia a ficha do cliente e do produto (marca_ver, clientes_listar): tipologia, ticket, região, público.\n\n"
        . "ONDE CAÇAR (do mais forte ao mais fraco):\n"
        . "INVESTIDOR — a) base pública de CNPJ da Receita: empresas com atividade de compra e venda ou aluguel de imóveis próprios (CNAE 6810-2/01 e 6810-2/02) na cidade e região do produto; entregue a empresa, o sócio administrador, telefone e e-mail DA EMPRESA e o CNPJ em documento. b) anfitriões com mais de um imóvel em sites de hospedagem por temporada na cidade. c) particulares com vários anúncios nos portais. d) quem acompanha leilão de imóveis. e) quem comenta em conteúdo de investimento imobiliário e também segue o cliente.\n"
        . "MORADOR — f) particular anunciando imóvel menor na mesma região (perfil de troca): a abordagem honesta é o imóvel dele como parte do pagamento. g) quem perguntou preço, planta ou condição em post e anúncio de produto parecido (ache os concorrentes pela Biblioteca de Anúncios da Meta). h) quem escreveu que procura imóvel em grupo de bairro. i) sinal público de momento de vida.\n"
        . "CANAL — j) corretores autônomos da região.\n\n"
        . "COMO ENTREGAR: radar_entregar {cliente, produto, leads:[{nome, telefone?, email?, documento? (CNPJ), perfil_url?, cidade?, empresa?, ticket?, obs?, sinais:[{tipo, dado, url?}]}]} — até 50 por chamada. A PD junta com o que já existe, dá a nota (intenção até 45, capacidade até 35, momento até 20) e marca morador, investidor ou canal.\n"
        . "ENRIQUECER: radar_fila mostra quem está sem contato ou com nota baixa; ache o que falta e mande com radar_sinal {id, sinais, telefone?, email?}.\n"
        . "DEPOIS DA CONVERSA: quando a pessoa responder, registre resposta_conversa, prazo_curto, pagamento_definido ou ticket_compativel com radar_sinal; a nota sobe sozinha.\n\n"
        . "TIPOS DE SINAL:\n- " . implode("\n- ", $lin);
}
