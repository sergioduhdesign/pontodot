<?php
// =====================================================================
// Pontodot — CAMINHO DAS IAs (MCP sobre HTTP). Qualquer IA agêntica entra por aqui com uma chave "pdk_...".
//   URL:   https://<host>/mcp.php            Autenticação: Authorization: Bearer pdk_...   (ou X-API-Key, ou ?k=pdk_...)
//   GET sem chave → manual de conexão (JSON). POST → JSON-RPC 2.0: initialize · tools/list · tools/call · ping.
// A IA age como o usuário ligado à chave, limitada pelo NÍVEL da chave (consulta | trabalho | total).
// Tudo que ela muda entra no registro da IA da casa (lote) e pode ser desfeito com a ferramenta "desfazer".
// =====================================================================
header('Access-Control-Allow-Origin: *');
header('Access-Control-Allow-Methods: GET, POST, DELETE, OPTIONS');
header('Access-Control-Allow-Headers: Content-Type, Authorization, X-API-Key, Mcp-Session-Id, Mcp-Protocol-Version');
header('X-Content-Type-Options: nosniff');
if (($_SERVER['REQUEST_METHOD'] ?? '') === 'OPTIONS') { http_response_code(204); exit; }
require_once __DIR__ . '/sd-auth.php';
require_once __DIR__ . '/pd-lib.php';
require_once __DIR__ . '/pd-ia-lib.php';
require_once __DIR__ . '/pd-chaves-lib.php';
header('Content-Type: application/json; charset=utf-8');
@set_time_limit(280);
$J = JSON_UNESCAPED_UNICODE | JSON_UNESCAPED_SLASHES;
$host = 'https://' . ($_SERVER['HTTP_HOST'] ?? 'sd.sergioduh.com');

function mcpOut($id, $result) { echo json_encode(['jsonrpc' => '2.0', 'id' => $id, 'result' => $result], JSON_UNESCAPED_UNICODE | JSON_UNESCAPED_SLASHES); }
function mcpErr($id, $code, $msg) { echo json_encode(['jsonrpc' => '2.0', 'id' => $id, 'error' => ['code' => $code, 'message' => $msg]], JSON_UNESCAPED_UNICODE); }
function mcpTexto($t, $erro = false) { return ['content' => [['type' => 'text', 'text' => (string)$t]], 'isError' => $erro]; }

// ---------- manual público (GET) ----------
if (($_SERVER['REQUEST_METHOD'] ?? '') === 'GET') {
    if (stripos($_SERVER['HTTP_ACCEPT'] ?? '', 'text/event-stream') !== false && !isset($_GET['manual'])) { http_response_code(405); header('Allow: POST'); exit; }
    $kc = pdkAchar(trim((string)($_GET['k'] ?? '')));
    if ($kc) {   // link de convite: quem abre com a chave vê o manual já personalizado
        echo json_encode(['servidor' => 'Pontodot · caminho das IAs', 'para' => $kc['nome'] ?? '', 'nivel' => $kc['nivel'],
            'protocolo' => 'MCP (Streamable HTTP, JSON-RPC 2.0)', 'url_mcp' => $host . '/mcp.php?k=' . trim((string)$_GET['k']),
            'instrucao' => 'Adicione esta mesma URL como servidor MCP remoto (conector personalizado) na sua IA. Sem cabeçalho extra. Depois chame pd_guia. Trate o link como senha.',
            'entrega' => 'Para entregar trabalho: tarefa_chamado (lê o pedido) → entregar_peca (uma por arquivo) → entregar_concluir.'], $J); exit;
    }
    echo json_encode(['servidor' => 'Pontodot · caminho das IAs', 'protocolo' => 'MCP (Streamable HTTP, JSON-RPC 2.0)', 'url' => $host . '/mcp.php',
        'como_conectar' => ['1' => 'Peça ao admin da Pontodot uma chave de IA (tela Conectar IAs). Ela começa com pdk_ e aparece uma vez só.',
            '2' => 'No cliente da sua IA, adicione um servidor MCP remoto com a URL acima e o cabeçalho Authorization: Bearer <sua chave>.',
            '3' => 'Se o cliente não aceita cabeçalho, use a URL com a chave: ' . $host . '/mcp.php?k=<sua chave> (trate como senha).',
            '4' => 'Chame a ferramenta pd_guia primeiro: ela explica a casa, os clientes e o que sua chave pode fazer.'],
        'niveis' => pdkNiveis()], $J); exit;
}
if (($_SERVER['REQUEST_METHOD'] ?? '') === 'DELETE') { http_response_code(200); exit; }
if (($_SERVER['REQUEST_METHOD'] ?? '') !== 'POST') { http_response_code(405); exit; }

// ---------- autenticação ----------
$auth = $_SERVER['HTTP_AUTHORIZATION'] ?? ($_SERVER['REDIRECT_HTTP_AUTHORIZATION'] ?? '');
if (!$auth && function_exists('apache_request_headers')) { $h = array_change_key_case(apache_request_headers(), CASE_LOWER); $auth = $h['authorization'] ?? ($h['x-api-key'] ?? ''); }
$kTxt = preg_match('/^Bearer\s+(.+)$/i', trim($auth), $m) ? $m[1] : (trim($auth) ?: ($_SERVER['HTTP_X_API_KEY'] ?? ($_GET['k'] ?? '')));
$chave = pdkAchar($kTxt);
$raw = json_decode(file_get_contents('php://input'), true);
$primeiroId = is_array($raw) && isset($raw['id']) ? $raw['id'] : null;
if (!$chave) { http_response_code(401); header('WWW-Authenticate: Bearer realm="pontodot"'); mcpErr($primeiroId, -32001, 'Chave de IA ausente, errada ou revogada. Peça uma nova ao admin da Pontodot.'); exit; }
if (!pdkLimite($chave['id'])) { http_response_code(429); mcpErr($primeiroId, -32002, 'Muitas chamadas por minuto. Espere um pouco.'); exit; }
$p = sd_supabase('/rest/v1/profiles?id=eq.' . urlencode($chave['user_id']) . '&select=id,name,email,role,team_key,client_id,active')['body'][0] ?? null;
if (!$p || ($p['active'] ?? true) === false) { http_response_code(403); mcpErr($primeiroId, -32003, 'A pessoa ligada a esta chave está desativada.'); exit; }
sd_supabase('/rest/v1/pd_chaves_ia?id=eq.' . $chave['id'], 'PATCH', ['ultimo_uso' => gmdate('c'), 'usos' => (int)$chave['usos'] + 1]);
$nivel = $chave['nivel'];
$GLOBALS['PD_IA_CANAL'] = 'mcp'; $GLOBALS['PD_IA_CHAVE'] = $chave['id']; $GLOBALS['mcpChaveNome'] = $chave['nome'] ?? 'IA';

// ---------- catálogo por nível ----------
function mcpLeitura() { return ['ver_tarefa', 'status_pedidos', 'escola_status', 'vendas_funil', 'pd_guia', 'clientes_listar', 'tarefas_listar', 'tarefa_chamado', 'db_consultar', 'pd_endpoints']; }
function mcpSoTotal() { return ['usuarios_criar', 'usuario_excluir', 'convite_reenviar', 'usuario_acesso', 'funcoes_definir', 'permissoes_definir', 'ferramentas_liberar', 'seo_aplicar', 'db_gravar']; }
function mcpEndpointOk($b) {   // quais .php a IA pode chamar: os de API; fora bibliotecas, webhooks, cofre, chaves e o próprio mcp
    if (!preg_match('/^[a-z0-9][a-z0-9-]*\.php$/', $b)) return false;
    if (preg_match('/-lib\.php$/', $b)) return false;
    return !in_array($b, ['mcp.php', 'pd-chaves.php', 'pd-cofre.php', 'phpinfo.php', 'sd-auth.php', 'sd-base.php', 'wa-webhook.php', 'meta-webhook.php', 'meta-callback.php', 'manifest.php', 'pusher-chat.php', 'pd-senha.php'], true);
}
// ---------- AMBIENTE DO CLIENTE: a chave ligada a uma pessoa de cliente só enxerga e mexe no que é DAQUELE cliente ----------
function mcpAssuntosCliente() {   // assunto => [tabela, colunas, ordem]; o filtro client_id é sempre posto pelo servidor
    return ['tarefas' => ['tasks', 'id,action,status,project,date_cli,obs,products(name)', 'id.desc'],
        'aprovacoes' => ['approval_sets', 'id,title,task_id,status,share_token,created_at', 'created_at.desc'],
        'leads' => ['meta_leads', 'id,nome,email,telefone,campanha_nome,ad_nome,status,recebido_em,campos', 'recebido_em.desc'],
        'campanhas' => ['pd_campanhas_lancadas', 'id,nome,objetivo,estado,conta,criado_em,ligada_em', 'criado_em.desc'],
        'contas_anuncio' => ['meta_ad_accounts', 'id,nome,moeda,status_meta', 'nome.asc'],
        'pecas' => ['pd_pecas', 'id,nome,formato,thumb_url,task_id,mudado_em', 'mudado_em.desc'],
        'produtos' => ['products', 'id,name', 'name.asc'],
        'marca' => ['brand_kits', 'colors,fonts,notes', ''],
        'crm' => ['pd_prospects', '*', '']];
}
function mcpFerramentasCliente($p, $nivel) {
    $S = fn($props, $req = []) => ['type' => 'object', 'properties' => (object)$props, 'required' => $req]; $str = ['type' => 'string'];
    $T = [
        ['name' => 'pd_guia', 'description' => 'COMECE POR AQUI. Explica o seu ambiente na Pontodot e o que esta chave pode fazer.', 'input_schema' => $S([])],
        ['name' => 'meu_painel', 'description' => 'Visão geral do cliente: tarefas abertas por estado, materiais esperando aprovação (com link), leads recentes e campanhas.', 'input_schema' => $S([])],
        ['name' => 'meus_dados', 'description' => 'Lê os dados do cliente por assunto: ' . implode(' | ', array_keys(mcpAssuntosCliente())) . '. Opcionais: limite (até 200), filtro extra no formato PostgREST (ex.: status=eq.novo), desde (data AAAA-MM-DD, para leads).', 'input_schema' => $S(['assunto' => $str, 'limite' => ['type' => 'integer'], 'filtro' => $str, 'desde' => $str], ['assunto'])],
    ];
    if ($nivel !== 'consulta') {
        $T[] = ['name' => 'lead_atualizar', 'description' => 'Muda o estado de um lead do cliente: novo | em contato | convertido | descartado.', 'input_schema' => $S(['id' => $str, 'status' => $str], ['id', 'status'])];
        foreach (iaCatalogoCliente($p) as $t) $T[] = $t;
    } else foreach (iaCatalogoCliente($p) as $t) if ($t['name'] === 'ver_tarefa') $T[] = $t;
    $ok = []; foreach ($T as $t) $ok[$t['name']] = ['name' => $t['name'], 'description' => $t['description'], 'inputSchema' => $t['input_schema']];
    return array_values($ok);
}
function mcpChamarCliente($nome, $args, $p, $nivel, $ferr) {
    $cid = (string)($p['client_id'] ?? ''); if (!preg_match('/^[0-9a-f-]{36}$/i', $cid)) return mcpTexto('Esta chave é de uma pessoa de cliente sem cliente ligado. Peça ao admin para corrigir.', true);
    $GLOBALS['PD_IA_CLIENTE'] = $cid;   // as ferramentas da casa também se travam neste cliente
    $host = 'https://' . ($_SERVER['HTTP_HOST'] ?? 'pontodot.ai');
    $cli =sd_supabase('/rest/v1/clients?id=eq.' . $cid . '&select=name')['body'][0]['name'] ?? 'cliente';
    if ($nome === 'pd_guia') return mcpTexto("PONTODOT, ambiente do cliente $cli. Você é a IA de " . ($p['name'] ?? 'uma pessoa do cliente') . " e enxerga SOMENTE o que é deste cliente (nível da chave: $nivel).\n\n" .
        "meu_painel dá a visão geral. meus_dados lê por assunto: tarefas (o que a agência está fazendo e prazos), aprovacoes (materiais esperando o cliente; cada um tem link para ver e aprovar), leads (contatos que chegaram pelas campanhas), campanhas e contas_anuncio, pecas (artes do Estúdio), produtos, marca (kit de marca), crm (funil comercial do cliente)." .
        ($nivel !== 'consulta' ? "\n\nPara agir: pedir_trabalho abre um pedido para a agência (entra na fila, por ordem de chegada e por frente de trabalho); comentar fala dentro de uma tarefa; lead_atualizar marca o andamento de um lead. Aprovar material é decisão de pessoa: entregue o link da aprovação para ela." : '') .
        "\n\nFerramentas: " . implode(', ', array_map(fn($f) => $f['name'], $ferr)) . '.');
    $A = mcpAssuntosCliente();
    $le = function ($assunto, $lim, $extra = '') use ($A, $cid) {
        [$tab, $cols, $ord] = $A[$assunto]; $col = $assunto === 'crm' ? 'carteira_id' : 'client_id';
        $r = sd_supabase('/rest/v1/' . $tab . '?' . $col . '=eq.' . $cid . '&select=' . rawurlencode($cols) . ($ord ? '&order=' . $ord : '') . $extra . '&limit=' . $lim);
        return ($r['code'] ?? 500) < 300 ? (array)$r['body'] : [];
    };
    $comLink = fn($l) => array_map(function ($a) use ($host) { if (!empty($a['share_token'])) $a['link'] = $host . '/ver.html?t=' . $a['share_token']; unset($a['share_token']); return $a; }, $l);
    if ($nome === 'meu_painel') {
        $ts = $le('tarefas', 200, '&status=neq.ENTREGUE'); $porEst = []; foreach ($ts as $t) $porEst[$t['status']] = ($porEst[$t['status']] ?? 0) + 1;
        $ap = array_values(array_filter($comLink($le('aprovacoes', 30)), fn($a) => !in_array(strtolower((string)($a['status'] ?? '')), ['aprovado', 'fechado', 'arquivado'], true)));
        $ld = $le('leads', 200, '&recebido_em=gte.' . date('Y-m-d', strtotime('-30 days'))); $porCamp = []; foreach ($ld as $l) { $k = $l['campanha_nome'] ?: 'sem campanha'; $porCamp[$k] = ($porCamp[$k] ?? 0) + 1; }
        return mcpTexto(json_encode(['cliente' => $cli, 'tarefas_abertas' => count($ts), 'tarefas_por_estado' => $porEst, 'aguardando_aprovacao' => array_slice($ap, 0, 12),
            'leads_30_dias' => count($ld), 'leads_por_campanha' => $porCamp, 'ultimos_leads' => array_map(fn($l) => ['nome' => $l['nome'], 'campanha' => $l['campanha_nome'], 'status' => $l['status'], 'quando' => $l['recebido_em']], array_slice($ld, 0, 8)),
            'campanhas' => $le('campanhas', 20)], JSON_UNESCAPED_UNICODE));
    }
    if ($nome === 'meus_dados') {
        $as = strtolower(trim((string)($args['assunto'] ?? ''))); if (!isset($A[$as])) return mcpTexto('assunto: ' . implode(' | ', array_keys($A)), true);
        $extra = ''; $f = ltrim((string)($args['filtro'] ?? ''), '?&');
        if ($f !== '') { foreach (explode('&', $f) as $par) { if (preg_match('/^(client_id|carteira_id|select|limit|offset|or|and)\b/i', $par) || strpos($par, '(') !== false && !preg_match('/=in\.\(/', $par)) return mcpTexto('Filtro não permitido: ' . $par, true); } $extra .= '&' . $f; }
        if ($as === 'leads' && preg_match('/^\d{4}-\d{2}-\d{2}$/', (string)($args['desde'] ?? ''))) $extra .= '&recebido_em=gte.' . $args['desde'];
        $l = $le($as, max(1, min(200, (int)($args['limite'] ?? 50))), $extra); if ($as === 'aprovacoes') $l = $comLink($l);
        return mcpTexto(mb_substr(json_encode($l, JSON_UNESCAPED_UNICODE), 0, 80000));
    }
    if ($nome === 'lead_atualizar') {
        $st = (string)($args['status'] ?? ''); if (!in_array($st, ['novo', 'em contato', 'convertido', 'descartado'], true)) return mcpTexto('status: novo | em contato | convertido | descartado', true);
        $r = sd_supabase('/rest/v1/meta_leads?id=eq.' . urlencode((string)($args['id'] ?? '')) . '&client_id=eq.' . $cid, 'PATCH', ['status' => $st], ['Prefer: return=representation']);
        return empty($r['body'][0]) ? mcpTexto('Lead não encontrado neste cliente.', true) : mcpTexto('Lead marcado como ' . $st . '.');
    }
    // ferramentas da casa para o cliente (pedir_trabalho, ver_tarefa, comentar...): qualquer tarefa citada tem de ser deste cliente
    foreach (['id', 'tarefa', 'task_id'] as $k) if (!empty($args[$k]) && preg_match('/^SD-\d+$/i', (string)$args[$k])) {
        $t = sd_supabase('/rest/v1/tasks?id=eq.' . urlencode(strtoupper((string)$args[$k])) . '&select=client_id')['body'][0] ?? null;
        if (!$t || ($t['client_id'] ?? '') !== $cid) return mcpTexto('Essa tarefa não é deste cliente.', true);
    }
    $lote = sprintf('%04x%04x-%04x-%04x-%04x-%04x%04x%04x', mt_rand(0, 0xffff), mt_rand(0, 0xffff), mt_rand(0, 0xffff), mt_rand(0, 0x0fff) | 0x4000, mt_rand(0, 0x3fff) | 0x8000, mt_rand(0, 0xffff), mt_rand(0, 0xffff), mt_rand(0, 0xffff));
    try { $r = iaExecutarTudo($nome, $args, $p, $lote); } catch (Throwable $e) { return mcpTexto('Erro: ' . $e->getMessage(), true); }
    $txt = is_array($r) ? (string)($r['texto'] ?? json_encode($r, JSON_UNESCAPED_UNICODE)) : (string)$r;
    return mcpTexto($txt, strpos($txt, '⚠️') === 0);
}
function mcpFerramentas($p, $nivel) {
    if (($p['role'] ?? '') === 'client') return mcpFerramentasCliente($p, $nivel);
    $S =fn($props, $req = []) => ['type' => 'object', 'properties' => (object)$props, 'required' => $req];
    $str = ['type' => 'string'];
    $T = [
        ['name' => 'pd_guia', 'description' => 'COMECE POR AQUI. Explica a Pontodot (plataforma de trabalho da SD Agência), o que esta chave pode fazer e como pedir cada coisa.', 'input_schema' => $S([])],
        ['name' => 'clientes_listar', 'description' => 'Lista os clientes (id, nome) e seus produtos/empreendimentos. Use o id nas ferramentas de arte, copy e SEO.', 'input_schema' => $S([])],
        ['name' => 'tarefas_listar', 'description' => 'Lista tarefas abertas (até 60). Filtros opcionais: cliente (nome), resp (chave do responsável), status.', 'input_schema' => $S(['cliente' => $str, 'resp' => $str, 'status' => $str])],
        ['name' => 'arte_gerar', 'description' => 'Cria uma arte (SVG) com o kit de marca e o conhecimento do cliente. client_id obrigatório (veja clientes_listar). tipo: post|carrossel|story|video|anuncio. assunto, titulo e prompt descrevem o pedido.', 'input_schema' => $S(['client_id' => $str, 'tipo' => $str, 'assunto' => $str, 'titulo' => $str, 'prompt' => $str], ['client_id'])],
        ['name' => 'copy_gerar', 'description' => 'Gera variantes de texto (Copys da PD): briefing + dados estratégicos, com os estilos da casa. client_id e briefing obrigatórios; dados (texto livre), links (lista de URLs) e estilos (ids) opcionais.', 'input_schema' => $S(['client_id' => $str, 'briefing' => $str, 'dados' => $str, 'links' => ['type' => 'array', 'items' => $str], 'estilos' => ['type' => 'array', 'items' => $str]], ['client_id', 'briefing'])],
        ['name' => 'seo_auditar', 'description' => 'Audita o SEO do site do cliente (nada é alterado). client_id obrigatório; limite opcional de páginas.', 'input_schema' => $S(['client_id' => $str, 'limite' => ['type' => 'integer']], ['client_id'])],
        ['name' => 'seo_sugerir', 'description' => 'Gera propostas de SEO para uma página/post do site do cliente (nada é gravado no site). tipo: post|page. wp_id e url da página.', 'input_schema' => $S(['client_id' => $str, 'tipo' => $str, 'wp_id' => $str, 'url' => $str], ['client_id', 'url'])],
        ['name' => 'seo_aplicar', 'description' => 'GRAVA no site do cliente as propostas de SEO aprovadas (ids). Só chave de nível total.', 'input_schema' => $S(['client_id' => $str, 'ids' => ['type' => 'array', 'items' => $str]], ['client_id', 'ids'])],
        ['name' => 'estudio_criar_peca', 'description' => 'CRIA UMA ARTE DENTRO DO ESTÚDIO, direto no servidor (leve, sem abrir editor). Fica como peça editável do cliente; a equipe vê, acompanha e mexe pelo Estúdio. client_id obrigatório (clientes_listar); nome; formato: feed|carrossel|stories|quadrado|wide (ou largura+altura); fundo (hex); camadas: lista de {tipo:"texto",texto,x,y,w,tamanho,cor,fonte,peso,alinhar} | {tipo:"forma",forma:"rect|circle",x,y,w,h,cor,cantos,opacidade} | {tipo:"imagem",url(https),x,y,w,h}. Posições e tamanhos em % da peça (x,y,w,h de 0 a 100; tamanho do texto em % da largura). Para carrossel, use paginas:[{fundo,camadas}]. Cor e fonte padrão vêm do kit de marca do cliente. tarefa (SD-####) opcional liga a peça à tarefa.', 'input_schema' => $S(['client_id' => $str, 'nome' => $str, 'formato' => $str, 'largura' => ['type' => 'integer'], 'altura' => ['type' => 'integer'], 'fundo' => $str, 'camadas' => ['type' => 'array', 'items' => ['type' => 'object']], 'paginas' => ['type' => 'array', 'items' => ['type' => 'object']], 'tarefa' => $str], ['client_id'])],
        ['name' => 'zap_enviar', 'description' => 'Manda mensagem pelo WhatsApp OFICIAL da PD. para = telefone com DDD; texto; conversa_aberta:true só se a pessoa falou com o número nas últimas 24 h (texto livre); senão a Meta exige modelo aprovado e o texto vai nele. Opcional: tarefa (SD-####) para registrar na linha do tempo.', 'input_schema' => $S(['para' => $str, 'texto' => $str, 'conversa_aberta' => ['type' => 'boolean'], 'tarefa' => $str], ['para', 'texto'])],
        ['name' => 'pd_endpoints', 'description' => 'MAPA DA CASA: lista todos os endpoints da Pontodot (arquivo + o que fazem e suas ações). Use "busca" para filtrar (ex.: estudio, agenda, meta, social, sites, escola). Tudo que a PD faz na tela, você faz por aqui com pd_api.', 'input_schema' => $S(['busca' => $str])],
        ['name' => 'pd_api', 'description' => 'Chama QUALQUER endpoint da Pontodot como a pessoa da chave. arquivo = ex. "pd-vendas.php"; corpo = o JSON que a tela mandaria (ex. {"acao":"listar"}); consulta opcional para parâmetros de URL. Descubra arquivos e ações com pd_endpoints.', 'input_schema' => $S(['arquivo' => $str, 'corpo' => ['type' => 'object'], 'consulta' => ['type' => 'object']], ['arquivo'])],
        ['name' => 'db_consultar', 'description' => 'Lê direto do banco da PD (Supabase/PostgREST). tabela; colunas (padrão *); filtro no formato PostgREST (ex.: client_id=eq.UUID&order=created_at.desc); limite até 200.', 'input_schema' => $S(['tabela' => $str, 'colunas' => $str, 'filtro' => $str, 'limite' => ['type' => 'integer']], ['tabela'])],
        ['name' => 'db_gravar', 'description' => 'Grava direto no banco da PD. operacao: inserir | atualizar | apagar. tabela; dados (objeto ou lista, para inserir/atualizar); filtro PostgREST obrigatório em atualizar/apagar (ex.: id=eq.X); apagar exige confirmar:true.', 'input_schema' => $S(['tabela' => $str, 'operacao' => $str, 'dados' => ['type' => ['object', 'array']], 'filtro' => $str, 'confirmar' => ['type' => 'boolean']], ['tabela', 'operacao'])],
        ['name' => 'tarefa_chamado', 'description' => 'O CHAMADO de produção de uma tarefa: briefing, estado, rodada e a regra de como entregar. Leia antes de produzir. id = SD-####.', 'input_schema' => $S(['id' => $str], ['id'])],
        ['name' => 'entregar_peca', 'description' => 'Entrega UMA peça final na SAIDA da tarefa (substitui o envio pelo Drive). id = SD-####; nome = nome do arquivo (ex.: 01.png); subpasta opcional seguindo a regra de saída; envie o arquivo em b64 (base64) OU em url (https público, até 20 MB). Depois de todas as peças, chame entregar_concluir.', 'input_schema' => $S(['id' => $str, 'nome' => $str, 'subpasta' => $str, 'b64' => $str, 'url' => $str, 'mime' => $str], ['id', 'nome'])],
        ['name' => 'entregar_concluir', 'description' => 'Avisa que TERMINOU a entrega da tarefa: a PD monta o lote de aprovação a partir da SAIDA e avisa o gestor. Só depois de enviar todas as peças.', 'input_schema' => $S(['id' => $str, 'arquivos' => ['type' => 'integer']], ['id'])],
        ['name' => 'desfazer', 'description' => 'Desfaz um lote de ações feito por IA (o lote vem na resposta de cada ferramenta que altera algo).', 'input_schema' => $S(['lote' => $str], ['lote'])],
    ];
    foreach (iaCatalogo($p) as $t) $T[] = $t;
    $ok = [];
    foreach ($T as $t) {
        $n = $t['name'];
        if ($nivel === 'consulta' && !in_array($n, mcpLeitura(), true)) continue;
        if ($nivel !== 'total' && in_array($n, mcpSoTotal(), true)) continue;
        $ok[$n] = ['name' => $n, 'description' => $t['description'], 'inputSchema' => $t['input_schema']];
    }
    return array_values($ok);
}

function mcpGuia($p, $nivel, $ferr) {
    $nomes = array_map(fn($f) => $f['name'], $ferr);
    return "PONTODOT: plataforma de trabalho da SD Agência (branding e marketing para o mercado imobiliário). Clientes são empresas (incorporadoras, construtoras); dentro de cada um há produtos/empreendimentos. O trabalho vive em TAREFAS (ids SD-####) com responsável, status e prazos; cada cliente tem kit de marca (cores, fontes) e conhecimento acumulado.\n\n" .
        "Você age como " . ($p['name'] ?? 'a pessoa ligada à chave') . " (nível da chave: $nivel). Tudo que você muda fica registrado em um lote e pode ser desfeito com a ferramenta desfazer.\n\n" .
        "Como trabalhar: 1) clientes_listar para achar o id do cliente; 2) tarefas_listar/ver_tarefa para entender o que existe; 3) criar_tarefas, alterar_tarefas, comentar para operar; 4) arte_gerar, copy_gerar, seo_auditar/seo_sugerir para produzir; 5) vendas_* para o CRM (abordagens saem como rascunho até aprovação); 6) lembrar para guardar algo duradouro na memória da casa. Seja específica, use os nomes reais, não invente dados do cliente.\n\n" .
        "PORTA GERAL: tudo que a PD faz na tela existe como endpoint. pd_endpoints mostra o mapa (filtre com busca); pd_api chama qualquer um como você; db_consultar/db_gravar leem e gravam direto nas tabelas (gravar só em chave total). Atalhos: cliente novo = cliente_criar (com produtos) e depois cliente_editar; design system/kit de marca = tabela brand_kits (client_id, colors, fonts, notes) via db_gravar; agenda de publicação = endpoints social-*.php; lembretes = pd-lembretes.php; sites = pd-sites.php; anúncios = meta-ads.php. ARTE NO ESTÚDIO: use estudio_criar_peca (monta a peça no servidor, leve) e deixe a equipe ver e ajustar no Estúdio; para mudar uma peça existente, pd_api pd-estudio.php abrir e salvar. Trabalhe sempre por baixo: nada de abrir telas, gere dados. Tudo que você faz aparece para os humanos (Estúdio, tarefas, CRM, linha do tempo). LEITURA TOTAL: com db_consultar você enxerga tarefas, entregas, prazos, agendas de publicação, clientes e histórico de todos (ex.: tabela tasks, task_events, task_drive, social_*, clients; descubra as outras pelos .sql ou testando). CAPTAÇÃO/CRM (Harvey): pd-vendas.php faz o ciclo todo (importar, enriquecer, escrever, enviar, entrada = resposta do lead, mover, contato, ganhou = vira cliente, dig_* para buscas e agendas de busca); tudo que você registrar ali fica na PD para a equipe inteira. Registre cada contato e resposta nele, não só na sua conversa. WHATSAPP: zap_enviar manda pelo número oficial da PD. Para criar cliente, design system, agendas, sites, redes, Estúdio, Escola, finanças etc.: ache o endpoint em pd_endpoints, leia as ações do cabeçalho e chame. Se uma ação falhar, leia a mensagem de erro e ajuste; não desista na primeira.\n\n" .
        "Entrega de trabalho: tarefa_chamado → entregar_peca (uma por arquivo) → entregar_concluir.\n\n" .
        "Ferramentas disponíveis agora: " . implode(', ', $nomes) . '.';
}

// ---------- execução ----------
function mcpChamar($nome, $args, $p, $nivel, $ferr, $id) {
    $ids = array_map(fn($f) => $f['name'], $ferr);
    if (!in_array($nome, $ids, true)) return mcpTexto('Ferramenta indisponível para esta chave (nível ' . $nivel . '): ' . $nome, true);
    $args = is_array($args) ? $args : [];
    try { $rs = $args; unset($rs['b64']); sd_supabase('/rest/v1/pd_chaves_ia_log', 'POST', ['chave_id' => $GLOBALS['PD_IA_CHAVE'], 'ferramenta' => $nome, 'resumo' => mb_substr(json_encode($rs, JSON_UNESCAPED_UNICODE), 0, 200)]); } catch (Throwable $e) {}
    if (($p['role'] ?? '') === 'client') return mcpChamarCliente($nome, $args, $p, $nivel, $ferr);
    if ($nome === 'tarefa_chamado') {
        $tid = strtoupper(trim((string)($args['id'] ?? ''))); $t = tarefa($tid); if (!$t) return mcpTexto('Tarefa não encontrada.', true);
        $td = td_get($tid);
        return mcpTexto('TAREFA ' . $tid . ' · estado: ' . ($td['status'] ?? 'sem pasta de produção') . ' · rodada ' . ($td['rodada'] ?? 1) . "\n\n" . json_encode(briefing($t, $td), JSON_UNESCAPED_UNICODE) . "\n\n" . pdRegraSaida());
    }
    if ($nome === 'entregar_peca' || $nome === 'entregar_concluir') {
        $tid = strtoupper(trim((string)($args['id'] ?? ''))); $td = td_get($tid);
        if (!$td) return mcpTexto('Essa tarefa ainda não tem pasta de produção.', true);
        if ($nome === 'entregar_concluir') {
            if (!in_array($td['status'], ['produzir', 'corrigir'], true)) return mcpTexto('Esta tarefa não está em produção (estado: ' . $td['status'] . '). Nada a concluir.', true);
            $n = (int)($args['arquivos'] ?? 0);
            td_patch($tid, ['status' => 'entregue', 'ultima_entrega' => date('c'), 'ultimo_check' => date('c'), 'arquivos_saida' => $n, 'robo' => null, 'robo_em' => null]);
            sessaoFechar($tid); $t = tarefa($tid);
            if ($t) avisarGestor($t, '⇣ A IA entregou — ' . $t['id'], ($t['clients']['name'] ?? '') . ' · ' . $t['action'] . ' (' . $GLOBALS['mcpChaveNome'] . ') — o Pontodot está montando o lote.');
            pdEvento($tid, 'entrega_ia', 'A IA entregou', $n . ' arquivo(s) na SAIDA · rodada ' . ($td['rodada'] ?? 1), $GLOBALS['mcpChaveNome'], 'produtor');
            pdBatata($tid, 'robo');
            return mcpTexto('Entrega registrada. A PD está montando o lote de aprovação.');
        }
        if (empty($td['saida_id'])) return mcpTexto('Essa tarefa não tem pasta SAIDA.', true);
        $nomeArq = trim(mb_substr((string)($args['nome'] ?? ''), 0, 120)); if ($nomeArq === '') return mcpTexto('Faltou o nome do arquivo.', true);
        $b64 = (string)($args['b64'] ?? ''); $mime = (string)($args['mime'] ?? '');
        if ($b64 === '' && !empty($args['url'])) {
            $u = (string)$args['url']; $h = parse_url($u, PHP_URL_HOST);
            if (!preg_match('~^https://~i', $u) || !$h) return mcpTexto('A url precisa ser https.', true);
            $ip = gethostbyname($h);
            if (!filter_var($ip, FILTER_VALIDATE_IP, FILTER_FLAG_NO_PRIV_RANGE | FILTER_FLAG_NO_RES_RANGE)) return mcpTexto('Endereço não permitido.', true);
            $ch = curl_init($u); curl_setopt_array($ch, [CURLOPT_RETURNTRANSFER => true, CURLOPT_FOLLOWLOCATION => false, CURLOPT_TIMEOUT => 60, CURLOPT_MAXFILESIZE => 20 * 1024 * 1024]);
            $bin = curl_exec($ch); $cod = curl_getinfo($ch, CURLINFO_HTTP_CODE); $ct = (string)curl_getinfo($ch, CURLINFO_CONTENT_TYPE); curl_close($ch);
            if ($cod >= 300 || $bin === false || $bin === '') return mcpTexto('Não consegui baixar a url (HTTP ' . $cod . ').', true);
            $b64 = base64_encode($bin); if (!$mime) $mime = trim(explode(';', $ct)[0]);
        }
        if ($b64 === '') return mcpTexto('Envie o arquivo em b64 ou em url.', true);
        if (strlen($b64) > 28 * 1024 * 1024) return mcpTexto('Arquivo grande demais (limite ~20 MB).', true);
        $sub = trim((string)($args['subpasta'] ?? ''));
        try {
            $dest = $td['saida_id'];
            if ($sub !== '') { $sp = ponte('pasta_garantir', ['pai_id' => $dest, 'nome' => mb_substr($sub, 0, 80), 'criar' => true]); if (!empty($sp['id'])) $dest = $sp['id']; }
            ponte('gravar', ['folderId' => $dest, 'nome' => $nomeArq, 'b64' => $b64, 'mime' => $mime ?: 'application/octet-stream', 'substituir' => true]);
        } catch (Throwable $e) { return mcpTexto('Não consegui gravar: ' . $e->getMessage(), true); }
        return mcpTexto('Peça recebida: ' . ($sub !== '' ? $sub . '/' : '') . $nomeArq);
    }
    if ($nome === 'pd_guia') return mcpTexto(mcpGuia($p, $nivel, $ferr));
    if ($nome === 'clientes_listar') {
        $prods = (array)(sd_supabase('/rest/v1/products?select=client_id,name&limit=800')['body'] ?? []); $o = [];
        foreach (iaClientes() as $c) { $pp = []; foreach ($prods as $x) if ($x['client_id'] === $c['id']) $pp[] = $x['name']; $o[] = ['id' => $c['id'], 'nome' => $c['name'], 'produtos' => $pp]; }
        return mcpTexto(json_encode($o, JSON_UNESCAPED_UNICODE));
    }
    if ($nome === 'tarefas_listar') {
        $q = '/rest/v1/tasks?status=neq.ENTREGUE&select=id,action,status,resp,project,date_int,date_cli,clients(name),products(name)&order=id.desc&limit=60';
        if (!empty($args['status'])) $q = str_replace('status=neq.ENTREGUE', 'status=eq.' . urlencode((string)$args['status']), $q);
        if (!empty($args['resp'])) $q .= '&resp=eq.' . urlencode(strtoupper((string)$args['resp']));
        $r = (array)(sd_supabase($q)['body'] ?? []); $o = [];
        foreach ($r as $t) { $cn = $t['clients']['name'] ?? ''; if (!empty($args['cliente']) && stripos($cn, (string)$args['cliente']) === false) continue; $o[] = ['id' => $t['id'], 'tarefa' => $t['action'], 'status' => $t['status'], 'resp' => $t['resp'], 'cliente' => $cn, 'produto' => $t['products']['name'] ?? '', 'prazo' => substr((string)($t['date_int'] ?? ''), 0, 10)]; }
        return mcpTexto(json_encode($o, JSON_UNESCAPED_UNICODE));
    }
    if ($nome === 'desfazer') { $lote = (string)($args['lote'] ?? ''); if (!preg_match('/^[0-9a-f-]{36}$/i', $lote)) return mcpTexto('Lote inválido.', true); return mcpTexto(json_encode(iaDesfazer($lote, $p), JSON_UNESCAPED_UNICODE)); }
    if ($nome === 'estudio_criar_peca') {   // monta a peça (documento Fabric do Estúdio) NO SERVIDOR: nada de editor aberto, nada pesado. A pessoa abre no Estúdio, vê, edita e exporta.
        $cid = (string)($args['client_id'] ?? ''); if (!preg_match('/^[0-9a-f-]{36}$/i', $cid)) return mcpTexto('client_id inválido (veja clientes_listar).', true);
        $kit = sd_supabase('/rest/v1/brand_kits?client_id=eq.' . $cid . '&select=colors,fonts')['body'][0] ?? [];
        $corKit = fn($i, $d) => (string)(array_values(array_filter((array)($kit['colors'] ?? []), fn($c) => !empty($c['hex'])))[$i]['hex'] ?? $d);
        $fonteKit = (string)(((array)($kit['fonts'] ?? []))[0]['name'] ?? 'Inter');
        $F = ['feed' => [1080, 1350, 'Feed'], 'carrossel' => [1080, 1350, 'Carrossel'], 'stories' => [1080, 1920, 'Stories / Reels'], 'quadrado' => [1080, 1080, 'Quadrado'], 'wide' => [1920, 1080, 'Wide']];
        $ft = strtolower((string)($args['formato'] ?? 'feed')); [$W, $H, $fn] = $F[$ft] ?? $F['feed'];
        if (!empty($args['largura']) && !empty($args['altura'])) { $W = max(100, min(4000, (int)$args['largura'])); $H = max(100, min(4000, (int)$args['altura'])); $ft = 'kit'; $fn = 'Personalizado'; }
        $px = fn($v) => (int)round(((float)$v) / 100 * $W); $py = fn($v) => (int)round(((float)$v) / 100 * $H);
        $paginas = is_array($args['paginas'] ?? null) && $args['paginas'] ? $args['paginas'] : [['fundo' => $args['fundo'] ?? null, 'camadas' => $args['camadas'] ?? []]];
        $docs = [];
        foreach (array_slice($paginas, 0, 12) as $pg) {
            $objs = [];
            foreach (array_slice((array)($pg['camadas'] ?? []), 0, 60) as $c) {
                $t = $c['tipo'] ?? '';
                $base = ['version' => '5.3.0', 'originX' => 'left', 'originY' => 'top', 'angle' => 0, 'scaleX' => 1, 'scaleY' => 1, 'opacity' => (float)($c['opacidade'] ?? 1), 'visible' => true, 'name' => (string)($c['nome'] ?? '')];
                if ($t === 'texto') $objs[] = $base + ['type' => 'textbox', 'left' => $px($c['x'] ?? 6), 'top' => $py($c['y'] ?? 6), 'width' => $px($c['w'] ?? 88), 'text' => (string)($c['texto'] ?? ''), 'fontFamily' => (string)($c['fonte'] ?? $fonteKit), 'fontWeight' => (string)($c['peso'] ?? '700'), 'fontSize' => max(12, $px($c['tamanho'] ?? 4)), 'fill' => (string)($c['cor'] ?? $corKit(0, '#121212')), 'textAlign' => (string)($c['alinhar'] ?? 'left'), 'lineHeight' => (float)($c['entrelinha'] ?? 1.1), 'charSpacing' => 0, 'styles' => (object)[], 'pdTipo' => 'texto'];
                elseif ($t === 'forma') { $circ = ($c['forma'] ?? '') === 'circle'; $o = $base + ['type' => $circ ? 'circle' : 'rect', 'left' => $px($c['x'] ?? 0), 'top' => $py($c['y'] ?? 0), 'fill' => (string)($c['cor'] ?? $corKit(1, '#121212'))];
                    if ($circ) $o['radius'] = $px($c['w'] ?? 20) / 2; else { $o['width'] = $px($c['w'] ?? 100); $o['height'] = $py($c['h'] ?? 20); $o['rx'] = $px($c['cantos'] ?? 0); $o['ry'] = $px($c['cantos'] ?? 0); } $objs[] = $o; }
                elseif ($t === 'imagem' && preg_match('~^https://~i', (string)($c['url'] ?? ''))) {
                    $bx = $px($c['x'] ?? 0); $by = $py($c['y'] ?? 0); $bw = $px($c['w'] ?? 100); $bh = $py($c['h'] ?? 100); $nw = $bw; $nh = $bh;
                    $gi = @getimagesize((string)$c['url']); if ($gi && $gi[0] > 0 && $gi[1] > 0) { $nw = $gi[0]; $nh = $gi[1]; }
                    $s = max($bw / $nw, $bh / $nh);
                    $objs[] = $base + ['type' => 'image', 'src' => (string)$c['url'], 'crossOrigin' => 'anonymous', 'width' => $nw, 'height' => $nh, 'scaleX' => $s, 'scaleY' => $s, 'left' => $bx + $bw / 2, 'top' => $by + $bh / 2, 'originX' => 'center', 'originY' => 'center', 'pdFonte' => (string)$c['url'],
                        'clipPath' => ['type' => 'rect', 'version' => '5.3.0', 'left' => $bx, 'top' => $by, 'width' => $bw, 'height' => $bh, 'absolutePositioned' => true, 'originX' => 'left', 'originY' => 'top', 'fill' => '#000000']];
                }
            }
            $docs[] = ['version' => '5.3.0', 'objects' => $objs, 'background' => (string)($pg['fundo'] ?? '#ffffff')];
        }
        $doc = count($docs) > 1 ? ['paginas' => $docs] : $docs[0];
        $fmt = ['tipo' => $ft, 'nome' => $fn, 'w' => $W, 'h' => $H, 'impresso' => false, 'mm' => null, 'sangria' => 0, 'dpi' => 72, 'guias' => [], 'margem' => 0];
        $d = ['nome' => mb_substr(trim((string)($args['nome'] ?? '')) ?: 'Peça da IA', 0, 120), 'doc' => $doc, 'formato' => $fmt, 'client_id' => $cid, 'task_id' => ($args['tarefa'] ?? null) ?: null, 'criado_por' => $p['id'], 'mudado_em' => gmdate('c'),
            'spec' => ['origem' => 'ia', 'por' => $GLOBALS['mcpChaveNome'], 'camadas' => $paginas]];   // spec preenchida: quando a equipe corrige, a correção vira lição pra IA (Escola)
        $r = sd_supabase('/rest/v1/pd_pecas', 'POST', $d, ['Prefer: return=representation']);
        if (($r['code'] ?? 500) >= 300) { unset($d['spec']); $r = sd_supabase('/rest/v1/pd_pecas', 'POST', $d, ['Prefer: return=representation']); }
        $pid = $r['body'][0]['id'] ?? null; if (!$pid) return mcpTexto('Não consegui criar a peça: ' . mb_substr((string)($r['raw'] ?? ''), 0, 300), true);
        return mcpTexto('Peça criada no Estúdio (id ' . $pid . ', ' . count($docs) . ' página(s), ' . $W . '×' . $H . '). A equipe abre em estudio.html?peca=' . $pid . ' para ver e editar. Para ajustar depois: pd_api pd-estudio.php {acao:"abrir",id} e {acao:"salvar",id,doc,client_id}.');
    }
    if ($nome === 'zap_enviar') {   // WhatsApp OFICIAL da PD (Cloud API). Fora das 24h da conversa a Meta só aceita modelo aprovado.
        $para = pdZapNormaliza((string)($args['para'] ?? '')); $txt = trim((string)($args['texto'] ?? ''));
        if (strlen($para) < 12 || $txt === '') return mcpTexto('Informe para (telefone com DDD) e texto.', true);
        [$cod, $resp] = pdZapEnviar($para, $txt, !empty($args['conversa_aberta']));
        $ok = $cod >= 200 && $cod < 300;
        if ($ok) pdEvento($args['tarefa'] ?? '', 'zap_ia', 'Mensagem pelo zap da PD', mb_substr($txt, 0, 300), $GLOBALS['mcpChaveNome'], 'produtor');
        return mcpTexto($ok ? 'Mensagem enviada pelo zap da PD para ' . $para . '.' : 'A Meta recusou (HTTP ' . $cod . '): ' . mb_substr((string)$resp, 0, 300), !$ok);
    }
    if ($nome === 'pd_endpoints') {   // o mapa vivo da casa: cada endpoint com o cabeçalho que descreve suas ações
        $o = [];
        foreach (glob(__DIR__ . '/*.php') as $f) {
            $b = basename($f); if (!mcpEndpointOk($b)) continue;
            $ini = (string)file_get_contents($f, false, null, 0, 2600); $doc = [];
            foreach (preg_split('/\R/', $ini) as $ln) if (preg_match('~^\s*(//|#)\s?(.*)$~', $ln, $m) && !preg_match('/^[=\-]{5,}$/', trim($m[2])) && trim($m[2]) !== '') $doc[] = trim($m[2]);
            $o[] = $b . ' — ' . mb_substr(implode(' | ', array_slice($doc, 0, 14)), 0, 700);
        }
        $q = strtolower(trim((string)($args['busca'] ?? '')));
        if ($q !== '') $o = array_values(array_filter($o, fn($l) => strpos(strtolower($l), $q) !== false));
        return mcpTexto("Endpoints da Pontodot (chame com pd_api: arquivo + corpo JSON). Para a lista completa de ações de um, leia o cabeçalho acima ou tente acao:\"listar\".\n\n" . implode("\n", $o));
    }
    if ($nome === 'pd_api') {
        $arq = basename((string)($args['arquivo'] ?? '')); if (!mcpEndpointOk($arq) || !is_file(__DIR__ . '/' . $arq)) return mcpTexto('Endpoint inexistente ou não liberado: ' . $arq . '. Veja pd_endpoints.', true);
        $corpo = is_array($args['corpo'] ?? null) ? $args['corpo'] : [];
        if (!empty($args['consulta']) && is_array($args['consulta'])) $_GET = array_merge($_GET, $args['consulta']);
        $GLOBALS['PD_USER_OVERRIDE'] = $p; $GLOBALS['PD_BODY_OVERRIDE'] = $corpo;
        ob_start(function ($out) use ($id) {
            $cod = http_response_code(); $j = json_decode($out, true); $erro = ($cod >= 400) || (is_array($j) && isset($j['error']));
            http_response_code(200); header('Content-Type: application/json; charset=utf-8');
            return json_encode(['jsonrpc' => '2.0', 'id' => $id, 'result' => mcpTexto(mb_substr((string)$out, 0, 80000), $erro)], JSON_UNESCAPED_UNICODE | JSON_UNESCAPED_SLASHES);
        });
        include __DIR__ . '/' . $arq; exit;
    }
    if ($nome === 'db_consultar' || $nome === 'db_gravar') {   // banco da PD (Supabase), sem travas: só nível total
        $tab = (string)($args['tabela'] ?? ''); if (!preg_match('/^[a-z][a-z0-9_]{1,60}$/', $tab) || strpos($tab, 'pd_chaves_ia') === 0) return mcpTexto('Tabela inválida ou protegida.', true);
        $filtro = ltrim((string)($args['filtro'] ?? ''), '?&');
        if ($nome === 'db_consultar') {
            $q = '/rest/v1/' . $tab . '?select=' . rawurlencode((string)($args['colunas'] ?? '*')) . ($filtro !== '' ? '&' . $filtro : '') . '&limit=' . max(1, min(200, (int)($args['limite'] ?? 50)));
            $r = sd_supabase($q); return mcpTexto(mb_substr(json_encode($r['body'] ?? $r['raw'], JSON_UNESCAPED_UNICODE), 0, 80000), ($r['code'] ?? 500) >= 300);
        }
        $op = (string)($args['operacao'] ?? ''); $dados = $args['dados'] ?? null;
        if (!in_array($op, ['inserir', 'atualizar', 'apagar'], true)) return mcpTexto('operacao: inserir | atualizar | apagar', true);
        if ($op !== 'inserir' && $filtro === '') return mcpTexto('atualizar/apagar exigem filtro (ex.: id=eq.123) para não pegar a tabela inteira.', true);
        if ($op === 'apagar' && empty($args['confirmar'])) return mcpTexto('Apagar é definitivo. Repita com confirmar:true se for isso mesmo.', true);
        $m = ['inserir' => 'POST', 'atualizar' => 'PATCH', 'apagar' => 'DELETE'][$op];
        $r = sd_supabase('/rest/v1/' . $tab . ($filtro !== '' ? '?' . $filtro : ''), $m, $op === 'apagar' ? null : $dados, ['Prefer: return=representation']);
        return mcpTexto(mb_substr(json_encode($r['body'] ?? $r['raw'], JSON_UNESCAPED_UNICODE), 0, 40000), ($r['code'] ?? 500) >= 300);
    }
    $mapa = ['arte_gerar' => ['pd-arte.php', []], 'copy_gerar' => ['pd-copy.php', ['acao' => 'gerar']], 'seo_auditar' => ['pd-seo.php', ['acao' => 'auditar']], 'seo_sugerir' => ['pd-seo.php', ['acao' => 'sugerir']], 'seo_aplicar' => ['pd-seo.php', ['acao' => 'aplicar']]];
    if (isset($mapa[$nome])) {   // roda o endpoint da PD como o usuário da chave e embrulha a resposta (o script termina com exit; o buffer fecha a resposta)
        [$arq, $fixo] = $mapa[$nome];
        $GLOBALS['PD_USER_OVERRIDE'] = $p; $GLOBALS['PD_BODY_OVERRIDE'] = $fixo + $args;
        ob_start(function ($out) use ($id) {
            $cod = http_response_code(); $j = json_decode($out, true); $erro = ($cod >= 400) || (is_array($j) && isset($j['error']));
            http_response_code(200); header('Content-Type: application/json; charset=utf-8');
            return json_encode(['jsonrpc' => '2.0', 'id' => $id, 'result' => mcpTexto(mb_substr((string)$out, 0, 80000), $erro)], JSON_UNESCAPED_UNICODE | JSON_UNESCAPED_SLASHES);
        });
        include __DIR__ . '/' . $arq; exit;
    }
    $lote = sprintf('%04x%04x-%04x-%04x-%04x-%04x%04x%04x', mt_rand(0, 0xffff), mt_rand(0, 0xffff), mt_rand(0, 0xffff), mt_rand(0, 0x0fff) | 0x4000, mt_rand(0, 0x3fff) | 0x8000, mt_rand(0, 0xffff), mt_rand(0, 0xffff), mt_rand(0, 0xffff));
    try { $r = iaExecutarTudo($nome, $args, $p, $lote); } catch (Throwable $e) { return mcpTexto('Erro: ' . $e->getMessage(), true); }
    $txt = is_array($r) ? (string)($r['texto'] ?? json_encode($r, JSON_UNESCAPED_UNICODE)) : (string)$r;
    if (is_array($r) && !empty($r['ids'])) $txt .= "\n[lote para desfazer: $lote]";
    return mcpTexto($txt, strpos($txt, '⚠️') === 0);
}

// ---------- JSON-RPC ----------
function mcpUm($r, $p, $nivel, $chave) {
    $id = $r['id'] ?? null; $met = (string)($r['method'] ?? ''); $par = (array)($r['params'] ?? []);
    if ($met === 'initialize') { $pv = (string)($par['protocolVersion'] ?? ''); $ok = ['2025-06-18', '2025-03-26', '2024-11-05'];
        return ['jsonrpc' => '2.0', 'id' => $id, 'result' => ['protocolVersion' => in_array($pv, $ok, true) ? $pv : '2025-03-26', 'capabilities' => ['tools' => ['listChanged' => false]],
            'serverInfo' => ['name' => 'pontodot', 'title' => 'Pontodot', 'version' => '1.0'], 'instructions' => 'Chame pd_guia primeiro. Você opera a Pontodot como ' . ($p['name'] ?? '') . ' (chave "' . $chave['nome'] . '", nível ' . $nivel . ').']]; }
    if ($met === 'ping') return ['jsonrpc' => '2.0', 'id' => $id, 'result' => (object)[]];
    if ($met === 'tools/list') return ['jsonrpc' => '2.0', 'id' => $id, 'result' => ['tools' => mcpFerramentas($p, $nivel)]];
    if ($met === 'tools/call') { $f = mcpFerramentas($p, $nivel); return ['jsonrpc' => '2.0', 'id' => $id, 'result' => mcpChamar((string)($par['name'] ?? ''), $par['arguments'] ?? [], $p, $nivel, $f, $id)]; }
    if ($met === 'resources/list') return ['jsonrpc' => '2.0', 'id' => $id, 'result' => ['resources' => []]];
    if ($met === 'prompts/list') return ['jsonrpc' => '2.0', 'id' => $id, 'result' => ['prompts' => []]];
    if (strpos($met, 'notifications/') === 0) return null;
    return ['jsonrpc' => '2.0', 'id' => $id, 'error' => ['code' => -32601, 'message' => 'Método não suportado: ' . $met]];
}
if (!is_array($raw)) { http_response_code(400); mcpErr(null, -32700, 'JSON inválido.'); exit; }
$lote = array_keys($raw) === range(0, count($raw) - 1) && $raw;
if ($lote) { $out = []; foreach ($raw as $r) { $x = mcpUm((array)$r, $p, $nivel, $chave); if ($x !== null) $out[] = $x; } echo $out ? json_encode($out, $J) : ''; if (!$out) http_response_code(202); exit; }
$x = mcpUm($raw, $p, $nivel, $chave);
if ($x === null) { http_response_code(202); exit; }
echo json_encode($x, $J);
