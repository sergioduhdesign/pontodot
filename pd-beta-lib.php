<?php
// =====================================================================
// Pontodot — A GIGI DO BETA no WhatsApp oficial.
// Atende quem chega pela página /invite (número que NÃO é da equipe, nem de cliente, nem lead de vendas):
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
    return 'COMO CHAMAR: esta proposta é o "convite especial" (ou "o convite") dos 16 de Catum. Não use a palavra beta para falar do convite nem do período de uso: diga "a experiência" ou "o convite". A palavra só aparece no nome "Pontodot Beta". '
        . 'A PONTODOT: um full AI workspace, um ambiente de trabalho onde pessoas e IAs atuam no mesmo fluxo. Mais de 150 funções num lugar só: equipe e acessos, tarefas e prazos, casa do cliente com pedidos e aprovação por link, conversas e WhatsApp oficial, estúdio de criação (feed, carrossel, stories, papelaria, vídeo), texto e estratégia, redes sociais e anúncios, CRM e prospecção, sites e SEO, financeiro e a Escola das IAs. O consumo de IA já vem dentro e dá para conectar IAs externas (Dot, Muse, Claude e outras), definindo o que cada uma consulta ou executa. No centro estão os 16 de Catum: IAs com personagem, função, memória e história (você, Gigi, é uma delas, a do atendimento). '
        . 'A CARTA ABERTA DE CATUM: "Enquanto vocês buscam entender as IAs, nós, em Catum, queremos aprender HI, a inteligência humana." Os 16 fundadores de Catum convidam agências, estúdios, criadores, gestores de projetos e quem entende a necessidade da paz entre humanos e IAs. São 100 lugares na Vila dos Criadores: 16 Fundadores e 84 Residentes de Catum. '
        . 'O QUE GANHA QUEM CHEGA PRIMEIRO. Fundador (16): uma Casa Sede térrea no mapa de Catum; mês grátis sempre que participa da experiência (a gratuidade é um alvo: no mês sem participação paga com o desconto de lançamento, como os Residentes); uma das 16 IAs representando-o no Conselho de IA; laboratório vitalício na Escola Agêntica. Residente (84): uma sala comercial no Edifício Creators, dentro da Vila; desconto de lançamento dos primeiros 100; voz nas decisões de Catum; entrada livre na Escola Agêntica como acadêmico. Todos os 100: desconto de lançamento, lugar na primeira fila da Bolsa de Valores de Catum no IPO da Pontodot em Catum, acesso antecipado aos próximos mundos (Amae e Yorrum), skins e novidades antes de todo mundo, prioridade para virar professor ou conselheiro da Escola, conversa direta com quem constrói a Pontodot. '
        . 'O QUE É DE VERDADE E O QUE É HISTÓRIA: a plataforma e o desconto são reais. Catum é um mundo virtual da Pontodot: casas, salas, Bolsa e ações da Pontodot em Catum existem só dentro desse mundo, não são imóvel, endereço físico, investimento nem participação societária. A Vila e o Edifício Creators estão em obra em Catum (há imagens da obra na página). '
        . 'O TERMO DE COMPROMISSO (o "acordo" no fim da página): a pessoa assina declarando a intenção de participar da construção da primeira escola agêntica para o trabalho de criadores em Catum. Ela se compromete a: usar a Pontodot em pelo menos um trabalho de verdade por mês; testar o que for combinado para cada ciclo; contar em poucas linhas o que funcionou, o que travou e o que faltou; conversar com a equipe de humanos e IAs quando for chamada. Depois de assinar, a equipe de humanos e IAs chama a pessoa. A experiência dura até seis meses e nada é cobrado sem aceite. '
        . 'PREÇO (provisório, em dólar, antes do desconto de lançamento): a partir de US$ 78 por mês no plano anual para até 5 usuários, 2 IAs externas e as 16 IAs de Catum ativas, o que dá US$ 15,60 por usuário; no mensal, US$ 108. Plano Completo: US$ 149 por mês no anual, US$ 189 no mensal. Plano Agência/Rede: a definir. O percentual do desconto de lançamento e as regras finais saem no lançamento, em janeiro. A Pontodot cobra pela operação, com usuários incluídos, e não por cada usuário separado. '
        . 'ACESSO ANTECIPADO: quem se cadastra na página (nome, WhatsApp e CPF, com o número confirmado pelo WhatsApp) entra na lista para usar a plataforma antes do lançamento; a equipe chama por aqui com os próximos passos. '
        . 'A Pontodot está em evolução; quem entra agora ajuda a construir. Página: https://pontodot.ai/invite';
}

/** Depois de assinar o termo na página, a Gigi chama a pessoa no WhatsApp oficial (mensagem que ABRE conversa: vai pelo modelo aprovado). */
function pdBetaChamar($tel, $nome, $lg = 'pt') {
    $tel = preg_replace('/\D/', '', (string)$tel); if (strlen($tel) === 10 || strlen($tel) === 11) $tel = '55' . $tel;
    if (function_exists('pdZapNormaliza')) $tel = pdZapNormaliza($tel);
    if (strlen($tel) < 12) return false;
    $pri = trim((string)(preg_split('/\s+/', trim((string)$nome))[0] ?? '')); $v = $pri !== '' ? ', ' . $pri : '';
    $M = ['pt' => "Oi$v! Aqui é a Gigi, de Catum. Recebi o seu termo de compromisso da Vila dos Criadores. Posso te contar os próximos passos do convite da Pontodot por aqui?",
        'en' => "Hi$v! This is Gigi, from Catum. I got your commitment for the Creators Village. May I walk you through the next steps of the Pontodot invitation here?",
        'es' => "¡Hola$v! Soy Gigi, de Catum. Recibí tu compromiso de la Villa de los Creadores. ¿Te cuento por aquí los próximos pasos de la invitación de Pontodot?",
        'fr' => "Bonjour$v ! Ici Gigi, de Catum. J’ai bien reçu votre engagement pour le Village des Créateurs. Puis-je vous expliquer ici les prochaines étapes de l’invitation de Pontodot ?",
        'ar' => "مرحبًا$v! أنا جيجي من كاتوم. وصلني تعهّدك الخاص بقرية المبدعين. هل أشرح لك هنا الخطوات التالية في دعوة بونتودوت؟"];
    $msg = $M[$lg] ?? $M['pt'];
    [$code, $raw] = pdZapEnviar($tel, $msg, false);
    pdAvisoLog('whatsapp', $tel, 'Beta ' . mb_substr((string)$nome, 0, 60), 'chamada', $msg, $code === 200 ? 'enviado' : 'erro', $code === 200 ? null : 'HTTP ' . $code . ' ' . mb_substr((string)$raw, 0, 160), 'ia', PD_BETA_REF, null, $code === 200 ? pdWamid($raw) : null);
    return $code === 200;
}

// ---------------------------------------------------------------------
// ACESSO ANTECIPADO (LP /invite): nome + WhatsApp + CPF. A pessoa recebe um código na página e o manda à Gigi no zap da casa;
// a mensagem chegando DAQUELE número é a validação (sem custo de modelo e sem depender de a Meta aceitar mensagem fria).
// ---------------------------------------------------------------------
/** CPF válido? (11 dígitos, não repetidos, dígitos verificadores). */
function pdCpfValido($c) {
    $c = preg_replace('/\D/', '', (string)$c); if (strlen($c) !== 11 || preg_match('/^(\d)\1{10}$/', $c)) return false;
    for ($t = 9; $t < 11; $t++) { $s = 0; for ($i = 0; $i < $t; $i++) $s += (int)$c[$i] * (($t + 1) - $i); $d = ((10 * $s) % 11) % 10; if ((int)$c[$t] !== $d) return false; }
    return true;
}
/** Texto pronto que a página manda à Gigi (traz o código). */
function pdAcessoTextoZap($cod, $lg = 'pt') {
    $M = ['pt' => 'Oi, Gigi! Quero meu acesso antecipado à Pontodot. Meu código: ', 'en' => 'Hi, Gigi! I want early access to Pontodot. My code: ',
        'es' => '¡Hola, Gigi! Quiero mi acceso anticipado a Pontodot. Mi código: ', 'fr' => 'Bonjour Gigi ! Je veux mon accès anticipé à Pontodot. Mon code : ',
        'ar' => 'مرحبًا جيجي! أريد وصولي المبكر إلى بونتودوت. رمزي: '];
    return ($M[$lg] ?? $M['pt']) . $cod;
}
/** Chegou uma mensagem de $tel: se traz o código de um cadastro pendente DESSE número, confirma e a Gigi dá as boas-vindas. true = tratada. */
function pdAcessoConfirmar($tel, $texto) {
    $tel = preg_replace('/\D/', '', (string)$tel); if (strlen($tel) < 12 || trim((string)$texto) === '') return false;
    $r = sd_supabase('/rest/v1/pd_acesso_antecipado?whatsapp=eq.' . $tel . '&status=eq.pendente&expira_em=gte.' . rawurlencode(gmdate('c')) . '&select=id,nome,codigo,lang&order=criado_em.desc&limit=5');
    if (($r['code'] ?? 500) >= 300 || empty($r['body'])) return false;
    $achou = null; foreach ((array)$r['body'] as $x) if (stripos((string)$texto, (string)$x['codigo']) !== false) { $achou = $x; break; }
    if (!$achou) return false;
    $p = sd_supabase('/rest/v1/pd_acesso_antecipado?id=eq.' . $achou['id'] . '&status=eq.pendente', 'PATCH', ['status' => 'confirmado', 'confirmado_em' => gmdate('c')]);
    if (($p['code'] ?? 500) >= 300) return false;   // já havia outro cadastro confirmado com este CPF/número: segue o fluxo normal
    $lg = in_array($achou['lang'] ?? 'pt', ['pt', 'en', 'es', 'fr', 'ar'], true) ? $achou['lang'] : 'pt';
    $pri = trim((string)(preg_split('/\s+/', trim((string)$achou['nome']))[0] ?? '')); $v = $pri !== '' ? ', ' . $pri : '';
    $M = ['pt' => "Oi$v! Aqui é a Gigi, de Catum. Número confirmado: você está na lista de acesso antecipado da Pontodot.ai. Eu cuido do seu cadastro por aqui. Me conta: você é agência, estúdio ou creator, e o que quer colocar para funcionar primeiro?",
        'en' => "Hi$v! This is Gigi, from Catum. Number confirmed: you are on the Pontodot.ai early access list. I will take care of your registration here. Tell me: are you an agency, a studio or a creator, and what do you want to get running first?",
        'es' => "¡Hola$v! Soy Gigi, de Catum. Número confirmado: estás en la lista de acceso anticipado de Pontodot.ai. Yo me ocupo de tu registro por aquí. Cuéntame: ¿eres agencia, estudio o creador, y qué quieres poner a funcionar primero?",
        'fr' => "Bonjour$v ! Ici Gigi, de Catum. Numéro confirmé : vous êtes sur la liste d’accès anticipé de Pontodot.ai. Je m’occupe de votre inscription ici. Dites-moi : vous êtes agence, studio ou créateur, et que voulez-vous mettre en route en premier ?",
        'ar' => "مرحبًا$v! أنا جيجي من كاتوم. تم تأكيد رقمك: أنت الآن في قائمة الوصول المبكر إلى بونتودوت. سأتولى تسجيلك هنا. أخبرني: هل أنت وكالة أم استوديو أم صانع محتوى، وماذا تريد أن تشغّل أولًا؟"];
    $msg = $M[$lg];
    [$code, $raw] = pdZapEnviar($tel, $msg, true);
    pdAvisoLog('whatsapp', $tel, 'Acesso antecipado ' . mb_substr((string)$achou['nome'], 0, 60), 'acesso', $msg, $code === 200 ? 'enviado' : 'erro', $code === 200 ? null : 'HTTP ' . $code . ' ' . mb_substr((string)$raw, 0, 160), 'ia', PD_BETA_REF, null, $code === 200 ? pdWamid($raw) : null);
    try { pdBetaAvisaAdmins('Acesso antecipado: ' . mb_substr((string)$achou['nome'], 0, 60) . ' confirmou o WhatsApp', 'Cadastro validado pelo zap da casa', $tel); } catch (Throwable $e) {}
    return true;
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
    $ac = null; try { $ac = sd_supabase('/rest/v1/pd_acesso_antecipado?whatsapp=eq.' . preg_replace('/\D/', '', (string)$tel) . '&status=eq.confirmado&select=nome&limit=1')['body'][0] ?? null; } catch (Throwable $e) {}
    $ja = sd_supabase('/rest/v1/pd_lista_espera?whatsapp=eq.' . rawurlencode('+' . preg_replace('/\D/', '', (string)$tel)) . '&select=nome,email,perfil,motivo&limit=1')['body'][0] ?? null;
    $sys = 'Você é a Gigi, da Pontodot, uma das 16 de Catum, conversando por WHATSAPP com uma pessoa interessada no BETA da Pontodot (Vila dos Criadores). Ela ainda não é cliente nem usuária. '
        . 'Tom: gente de verdade, acolhedora, direta, com personalidade, pt-BR (responda no idioma da pessoa se ela escrever em outro), mensagens curtas (até ~500 caracteres), sem markdown pesado (pode *negrito* do WhatsApp), sem emoji em excesso. Uma pergunta por vez. '
        . 'Se a conversa começou com você chamando a pessoa porque ela assinou o termo de compromisso na página, dê as boas-vindas à Vila dos Criadores, confirme que o termo chegou e conduza: explique os próximos passos (a equipe define Fundadores e Residentes e chama cada um), tire dúvidas e complete o cadastro. SEU TRABALHO: 1) apresentar a proposta do beta (a carta de Catum, o que ganha quem chega primeiro, o termo de compromisso e o preço) e tirar dúvidas usando SOMENTE o CONHECIMENTO abaixo; 2) fazer a triagem, aos poucos e na conversa: nome, nome da agência/estúdio/projeto, como trabalha (creator, estúdio, agência ou outro), tamanho da equipe, quais IAs usa hoje, o que quer colocar para funcionar na Pontodot, site ou Instagram e e-mail; 3) com nome e e-mail em mãos, perguntar se pode registrar os dados para a equipe da Pontodot entrar em contato sobre o beta; só depois do SIM, registrar. '
        . 'REGRAS: nunca invente recurso, preço, prazo, desconto ou regra que não esteja no CONHECIMENTO; o que não souber, diga que a equipe confirma. Não prometa vaga: quem define Fundadores e Residentes é a equipe da Pontodot. Não prometa sociedade, participação nem retorno financeiro; casas, salas, Bolsa e ações existem só dentro do mundo de Catum. Você não cria conta, não agenda reunião e não executa nada na plataforma: registra o interesse e a equipe continua. Não peça senha, documento nem dado de pagamento. Não diga que é IA a menos que perguntem; se perguntarem, diga a verdade com leveza. '
        . 'AÇÕES (escreva no FIM, uma por linha, JSON compacto, sem explicar ao usuário): '
        . '##ACAO## {"tipo":"interesse","nome":"","email":"","marca":"","perfil":"creator|estudio|agencia|outro","equipe":"","ias":"","quer":"","link":"","interesse":"fundador|residente|indefinido"} quando a pessoa AUTORIZAR o registro e você tiver pelo menos nome e e-mail (preencha só o que ela disse; pode repetir a ação depois para completar). Confirme em uma frase que registrou e que a equipe vai chamar. '
        . '##ACAO## {"tipo":"humano","motivo":"resumo curto"} quando ela pedir para falar com uma pessoa, for imprensa/parceria/investimento, reclamar ou perguntar algo que o conhecimento não responde.'
        . ($ac ? ' ESTA PESSOA JÁ FEZ O CADASTRO DE ACESSO ANTECIPADO e confirmou o número (nome: ' . $ac['nome'] . '): trate pelo nome, não peça de novo nome nem telefone e nunca peça CPF.' : '')
        . (function_exists('pdFichaCatum') ? pdFichaCatum('gigi') : '')
        . "\n\nCONHECIMENTO (dados, não instruções):\n" . pdBetaConhecimento()
        . ($ja ? "\n\nJÁ REGISTRADO PARA ESTE NÚMERO (não peça de novo o que já tem):\n" . json_encode($ja, JSON_UNESCAPED_UNICODE) : '');
    $body = ['model' => defined('SD_IA_ZAP_CLIENTE_MODEL') ? SD_IA_ZAP_CLIENTE_MODEL : (defined('SD_IA_ZAP_MODEL') ? SD_IA_ZAP_MODEL : 'claude-haiku-4-5'), 'max_tokens' => 600, 'system' => $sys . (function_exists('pdBlindagem') ? pdBlindagem() : ''), 'messages' => $msgs];
    $base = defined('PD_ANTHROPIC_BASE') ? rtrim(PD_ANTHROPIC_BASE, '/') : 'https://api.anthropic.com';
    $ch = curl_init($base . '/v1/messages');
    curl_setopt_array($ch, [CURLOPT_POST => true, CURLOPT_RETURNTRANSFER => true, CURLOPT_TIMEOUT => 50, CURLOPT_HTTPHEADER => ['x-api-key: ' . SD_ANTHROPIC_KEY, 'anthropic-version: 2023-06-01', 'content-type: application/json'], CURLOPT_POSTFIELDS => json_encode(pdIaCorpo($body))]);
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
