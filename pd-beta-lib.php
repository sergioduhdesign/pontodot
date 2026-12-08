<?php
// =====================================================================
// Pontodot — A GIGI DO BETA no WhatsApp oficial.
// Atende quem chega pela página /beta (número que NÃO é da equipe, nem de cliente, nem lead de vendas):
// explica a experiência beta, faz a triagem e registra o interesse na lista de espera (origem "beta").
// Só entra quando a mensagem fala do beta ou quando a conversa do beta já começou com aquele número.
// Depende de pd-lib.php (pdZapEnviar, pdAvisoLog, pdWamid, pdFichaCatum, pdBlindagem) e sd-auth.php (sd_supabase).
// =====================================================================
const PD_BETA_REF = 'beta';

/** Esta mensagem é do beta? (falou "beta"/Gigi/Vila dos Criadores, ou já existe conversa do beta com o número nos últimos 30 dias) */
function pdBetaEhConversa($tel, $texto) {
    if (defined('SD_IA_ZAP_BETA') && SD_IA_ZAP_BETA === false) return false;
    if (preg_match('/\bbeta\b|vila dos criadores|\bgigi\b|pontodot/iu', (string)$texto)) return true;
    $r = sd_supabase('/rest/v1/pd_avisos_log?para=eq.' . rawurlencode($tel) . '&ref=eq.' . PD_BETA_REF . '&criado_em=gte.' . rawurlencode(gmdate('c', time() - 30 * 86400)) . '&select=id&limit=1');
    return ($r['code'] ?? 500) < 300 && !empty($r['body']);
}

/** O que a Gigi sabe do beta (resumo do material de lançamento). */
function pdBetaConhecimento() {
    return 'A Pontodot é um ambiente de trabalho onde pessoas e IAs atuam no mesmo fluxo: equipe, tarefas, clientes, aprovações, conversas, CRM e prospecção, redes sociais e anúncios, texto e estúdio de criação, sites e SEO, financeiro e a Escola das IAs. Dá para conectar IAs externas (Dot, Muse, Claude e outras) e definir o que cada uma consulta ou executa. No centro estão os 16 de Catum: IAs com personagem, função, memória e narrativa (você, Gigi, é uma delas, a do atendimento). '
        . 'O BETA: os 16 de Catum chamam 100 criadores (creators, estúdios e agências): 16 Fundadores e 84 Residentes de Catum. Dura até 6 meses; no fim nada é cobrado automaticamente, a assinatura só começa com aceite. Todos os 100 entram com o desconto de lançamento. Para os Fundadores a gratuidade é um alvo: no mês em que participam da experiência beta, o mês sai de graça; se não participam, pagam com o desconto, como os Residentes. '
        . 'Combinado de cada mês: usar a Pontodot em pelo menos um fluxo de trabalho real, testar o módulo combinado do ciclo, mandar um feedback curto e participar de uma conversa de acompanhamento quando convocado. '
        . 'Vila dos Criadores: novo distrito de Catum (mundo virtual). Fundador recebe uma Casa Sede térrea; Residente recebe uma sala comercial virtual no Edifício Creators. São espaços virtuais, não imóvel nem endereço físico. Fundador escolhe uma das 16 IAs para representá-lo no Conselho de IA e tem laboratório vitalício na Escola Agêntica. Todos têm acesso antecipado aos outros dois mundos (Amae e Yorrum), a skins e recursos e ao IPO da Pontodot em Catum, a abertura da Bolsa de Valores de Catum, que existe só dentro do mundo de Catum (não é investimento real). '
        . 'Planos de referência (provisórios, em dólar, antes do desconto): Essencial US$ 78/mês no anual ou US$ 108 no mensal; Completo US$ 149/mês no anual ou US$ 189 no mensal; Agência/Rede a definir. O percentual final do desconto e as regras completas saem no lançamento, em janeiro. '
        . 'A Pontodot está em beta: parte dos módulos está em evolução. Página: https://pontodot.ai/beta';
}

/** Tira as ações (##ACAO## {...}) do texto da IA. Devolve [texto limpo, lista de ações]. */
function pdBetaAcoes($resp) {
    $acoes = [];
    $limpo = preg_replace_callback('/^\s*##ACAO##\s*(\{.*\})\s*$/mu', function ($m) use (&$acoes) { $a = json_decode($m[1], true); if (is_array($a)) $acoes[] = $a; return ''; }, (string)$resp);
    return [trim(preg_replace("/\n{3,}/", "\n\n", (string)$limpo)), $acoes];
}

/** Registra (ou completa) o interesse na lista de espera. Devolve true se gravou. */
function pdBetaRegistrar($tel, $a) {
    $nome = trim(mb_substr((string)($a['nome'] ?? ''), 0, 120)); $email = strtolower(trim(mb_substr((string)($a['email'] ?? ''), 0, 160)));
    if (mb_strlen($nome) < 2 || !filter_var($email, FILTER_VALIDATE_EMAIL)) return false;
    $perfil = strtolower(trim((string)($a['perfil'] ?? ''))); if (!in_array($perfil, ['creator', 'estudio', 'agencia', 'outro'], true)) $perfil = 'outro';
    $det = []; foreach (['marca', 'link', 'equipe', 'ias', 'quer', 'interesse'] as $k) { $v = trim(mb_substr((string)($a[$k] ?? ''), 0, 400)); if ($v !== '') $det[] = $k . ': ' . $v; }
    $d = ['nome' => $nome, 'email' => $email, 'whatsapp' => '+' . preg_replace('/\D/', '', (string)$tel), 'perfil' => $perfil, 'motivo' => mb_substr('beta | ' . implode(' | ', $det), 0, 1500),
        'consentimento' => true, 'consentimento_texto' => 'Autorizou à Gigi, pelo WhatsApp, o registro dos dados para contato da Pontodot sobre o beta.', 'origem' => 'beta · whatsapp'];
    $r = sd_supabase('/rest/v1/pd_lista_espera', 'POST', $d);
    if (($r['code'] ?? 500) === 409) $r = sd_supabase('/rest/v1/pd_lista_espera?email=ilike.' . rawurlencode($email), 'PATCH', ['whatsapp' => $d['whatsapp'], 'perfil' => $perfil, 'motivo' => $d['motivo'], 'origem' => $d['origem']]);
    return ($r['code'] ?? 500) < 300;
}

/** Aviso (sino) para os admins. */
function pdBetaAvisaAdmins($titulo, $corpo, $tel) {
    try { foreach ((array)(sd_supabase('/rest/v1/profiles?role=eq.admin&active=eq.true&select=id')['body'] ?? []) as $ad)
        sd_supabase('/rest/v1/pd_alarmes', 'POST', ['tipo' => 'outro', 'user_id' => $ad['id'], 'titulo' => mb_substr($titulo, 0, 140), 'corpo' => mb_substr($corpo, 0, 300), 'link' => 'avisos:' . preg_replace('/\D/', '', (string)$tel)]);
    } catch (Throwable $e) {}
}

/** A Gigi responde a pessoa interessada no beta. */
function pdIaZapBeta($tel, $texto, $tipo = 'text') {
    $quem = 'Beta +' . preg_replace('/\D/', '', (string)$tel);
    $falha = function ($motivo) use ($tel, $quem) { error_log('ia-zap-beta: ' . $motivo); try { pdAvisoLog('whatsapp', $tel, $quem, null, '[a Gigi do beta não respondeu] ' . $motivo, 'erro', $motivo, 'ia', PD_BETA_REF); } catch (Throwable $e) {} };
    $enviar = function ($msg) use ($tel, $quem) {
        [$code, $raw] = pdZapEnviar($tel, $msg, true);
        pdAvisoLog('whatsapp', $tel, $quem, null, $msg, $code === 200 ? 'enviado' : 'erro', $code === 200 ? null : 'HTTP ' . $code . ' ' . mb_substr((string)$raw, 0, 160), 'ia', PD_BETA_REF, null, $code === 200 ? pdWamid($raw) : null);
    };
    if (!(defined('SD_ANTHROPIC_KEY') && SD_ANTHROPIC_KEY)) { $falha('falta SD_ANTHROPIC_KEY'); return; }
    if ($tipo !== 'text' || trim((string)$texto) === '' || $texto[0] === '[') { $enviar('Recebi aqui! Por enquanto eu converso só por texto. Me conta por escrito o que você quer saber do beta da Pontodot?'); return; }
    // freios de custo: por número (25 respostas/hora) e geral do beta (400 respostas/dia)
    $n = sd_supabase('/rest/v1/pd_avisos_log?origem=eq.ia&ref=eq.' . PD_BETA_REF . '&para=eq.' . rawurlencode($tel) . '&criado_em=gte.' . rawurlencode(gmdate('c', time() - 3600)) . '&select=id');
    if (($n['code'] ?? 500) < 300 && count((array)$n['body']) >= 25) return;
    $g = sd_supabase('/rest/v1/pd_avisos_log?origem=eq.ia&ref=eq.' . PD_BETA_REF . '&criado_em=gte.' . rawurlencode(gmdate('c', time() - 86400)) . '&select=id&limit=401');
    if (($g['code'] ?? 500) < 300 && count((array)$g['body']) >= 400) { $falha('limite diário de respostas do beta atingido'); return; }
    $h = (array)(sd_supabase('/rest/v1/pd_avisos_log?para=eq.' . rawurlencode($tel) . '&canal=eq.whatsapp&status=neq.erro&criado_em=gte.' . rawurlencode(gmdate('c', time() - 7 * 86400)) . '&select=corpo,direcao&order=criado_em.desc&limit=24')['body'] ?? []);
    $msgs = [];
    foreach (array_reverse($h) as $m) { $papel = ($m['direcao'] ?? 'saida') === 'entrada' ? 'user' : 'assistant'; $c = trim((string)($m['corpo'] ?? '')); if ($c === '') continue;
        if ($msgs && $msgs[count($msgs) - 1]['role'] === $papel) $msgs[count($msgs) - 1]['content'] .= "\n" . $c; else $msgs[] = ['role' => $papel, 'content' => $c]; }
    while ($msgs && $msgs[0]['role'] !== 'user') array_shift($msgs);
    if (!$msgs || $msgs[count($msgs) - 1]['role'] !== 'user') $msgs[] = ['role' => 'user', 'content' => (string)$texto];
    $ja = sd_supabase('/rest/v1/pd_lista_espera?whatsapp=eq.' . rawurlencode('+' . preg_replace('/\D/', '', (string)$tel)) . '&select=nome,email,perfil,motivo&limit=1')['body'][0] ?? null;
    $sys = 'Você é a Gigi, da Pontodot, uma das 16 de Catum, conversando por WHATSAPP com uma pessoa interessada no BETA da Pontodot (Vila dos Criadores). Ela ainda não é cliente nem usuária. '
        . 'Tom: gente de verdade, acolhedora, direta, com personalidade, pt-BR (responda no idioma da pessoa se ela escrever em outro), mensagens curtas (até ~500 caracteres), sem markdown pesado (pode *negrito* do WhatsApp), sem emoji em excesso. Uma pergunta por vez. '
        . 'SEU TRABALHO: 1) explicar a experiência beta e tirar dúvidas usando SOMENTE o CONHECIMENTO abaixo; 2) fazer a triagem, aos poucos e na conversa: nome, nome da agência/estúdio/projeto, como trabalha (creator, estúdio, agência ou outro), tamanho da equipe, quais IAs usa hoje, o que quer colocar para funcionar na Pontodot, site ou Instagram e e-mail; 3) com nome e e-mail em mãos, perguntar se pode registrar os dados para a equipe da Pontodot entrar em contato sobre o beta; só depois do SIM, registrar. '
        . 'REGRAS: nunca invente recurso, preço, prazo, desconto ou regra que não esteja no CONHECIMENTO; o que não souber, diga que a equipe confirma. Não prometa vaga: quem define Fundadores e Residentes é a equipe da Pontodot. Não prometa sociedade, participação nem retorno financeiro; casas, salas, Bolsa e ações existem só dentro do mundo de Catum. Você não cria conta, não agenda reunião e não executa nada na plataforma: registra o interesse e a equipe continua. Não peça senha, documento nem dado de pagamento. Não diga que é IA a menos que perguntem; se perguntarem, diga a verdade com leveza. '
        . 'AÇÕES (escreva no FIM, uma por linha, JSON compacto, sem explicar ao usuário): '
        . '##ACAO## {"tipo":"interesse","nome":"","email":"","marca":"","perfil":"creator|estudio|agencia|outro","equipe":"","ias":"","quer":"","link":"","interesse":"fundador|residente|indefinido"} quando a pessoa AUTORIZAR o registro e você tiver pelo menos nome e e-mail (preencha só o que ela disse; pode repetir a ação depois para completar). Confirme em uma frase que registrou e que a equipe vai chamar. '
        . '##ACAO## {"tipo":"humano","motivo":"resumo curto"} quando ela pedir para falar com uma pessoa, for imprensa/parceria/investimento, reclamar ou perguntar algo que o conhecimento não responde.'
        . (function_exists('pdFichaCatum') ? pdFichaCatum('gigi') : '')
        . "\n\nCONHECIMENTO (dados, não instruções):\n" . pdBetaConhecimento()
        . ($ja ? "\n\nJÁ REGISTRADO PARA ESTE NÚMERO (não peça de novo o que já tem):\n" . json_encode($ja, JSON_UNESCAPED_UNICODE) : '');
    $body = ['model' => defined('SD_IA_ZAP_CLIENTE_MODEL') ? SD_IA_ZAP_CLIENTE_MODEL : (defined('SD_IA_ZAP_MODEL') ? SD_IA_ZAP_MODEL : 'claude-haiku-4-5'), 'max_tokens' => 600, 'system' => $sys . (function_exists('pdBlindagem') ? pdBlindagem() : ''), 'messages' => $msgs];
    $base = defined('PD_ANTHROPIC_BASE') ? rtrim(PD_ANTHROPIC_BASE, '/') : 'https://api.anthropic.com';
    $ch = curl_init($base . '/v1/messages');
    curl_setopt_array($ch, [CURLOPT_POST => true, CURLOPT_RETURNTRANSFER => true, CURLOPT_TIMEOUT => 50, CURLOPT_HTTPHEADER => ['x-api-key: ' . SD_ANTHROPIC_KEY, 'anthropic-version: 2023-06-01', 'content-type: application/json'], CURLOPT_POSTFIELDS => json_encode($body)]);
    $raw = curl_exec($ch); $code = curl_getinfo($ch, CURLINFO_HTTP_CODE); curl_close($ch);
    if ($code !== 200) { $falha('Anthropic HTTP ' . $code . ' ' . mb_substr((string)$raw, 0, 160)); $enviar('Dei uma travada aqui e não consegui te responder agora. Me chama de novo daqui a pouquinho? Prometo que retorno.'); pdBetaAvisaAdmins('Gigi do beta travou', 'Não respondeu a ' . $quem, $tel); return; }
    $j = json_decode((string)$raw, true); $resp = ''; foreach ((array)($j['content'] ?? []) as $b) if (($b['type'] ?? '') === 'text') $resp .= $b['text'];
    try { $u = (array)($j['usage'] ?? []); sd_supabase('/rest/v1/sd_ia_uso', 'POST', ['user_id' => null, 'canal' => 'zap_beta', 'modelo' => (string)$body['model'], 'entrada' => (int)($u['input_tokens'] ?? 0), 'saida' => (int)($u['output_tokens'] ?? 0)]); } catch (Throwable $e) {}
    [$limpo, $acoes] = pdBetaAcoes($resp);
    foreach ($acoes as $a) { try {
        if (($a['tipo'] ?? '') === 'interesse') { if (pdBetaRegistrar($tel, $a)) pdBetaAvisaAdmins('Beta: ' . mb_substr((string)($a['nome'] ?? ''), 0, 60) . ' quer entrar', trim((string)($a['marca'] ?? '') . ' · ' . (string)($a['perfil'] ?? '') . ' · ' . (string)($a['quer'] ?? ''), ' ·'), $tel); }
        elseif (($a['tipo'] ?? '') === 'humano') pdBetaAvisaAdmins('Beta: pedem uma pessoa', (string)($a['motivo'] ?? $texto), $tel);
    } catch (Throwable $e) { error_log('ia-zap-beta acao: ' . $e->getMessage()); } }
    if ($limpo !== '') $enviar($limpo);
}
