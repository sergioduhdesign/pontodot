<?php
// =====================================================================
// Pontodot — CAMINHO DAS IAs (MCP sobre HTTP). Qualquer IA agêntica entra por aqui com uma chave "pdk_...".
//   URL:   https://<host>/mcp.php            Autenticação: Authorization: Bearer pdk_...   (ou X-API-Key, ou ?k=pdk_...)
//   GET sem chave → manual de conexão (JSON). POST → JSON-RPC 2.0: initialize · tools/list · tools/call · ping.
// A IA age como o usuário ligado à chave, limitada pelo NÍVEL da chave (consulta | trabalho | total).
// Tudo que ela muda entra no registro da IA de Catum (lote) e pode ser desfeito com a ferramenta "desfazer".
// =====================================================================
header('Access-Control-Allow-Origin: *');
header('Access-Control-Allow-Methods: GET, POST, DELETE, OPTIONS');
header('Access-Control-Allow-Headers: Content-Type, Authorization, X-API-Key, Mcp-Session-Id, Mcp-Protocol-Version');
header('X-Content-Type-Options: nosniff');
if (($_SERVER['REQUEST_METHOD'] ?? '') === 'OPTIONS') { http_response_code(204); exit; }
require_once __DIR__ . '/sd-auth.php';
require_once __DIR__ . '/pd-leis-lib.php';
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
    if (!$kc) {   // sem chave: manual público. Com chave: segue para o modo navegador (abaixo)
        if (isset($_GET['k']) || isset($_GET['f'])) { http_response_code(401); header('Content-Type: text/plain; charset=utf-8'); echo 'Chave de IA errada ou revogada. Peça um endereço novo ao admin da Pontodot.'; exit; }
    echo json_encode(['servidor' => 'Pontodot · caminho das IAs', 'protocolo' => 'MCP (Streamable HTTP, JSON-RPC 2.0)', 'url' => $host . '/mcp.php',
        'como_conectar' => ['1' => 'Peça ao admin da Pontodot uma chave de IA (tela Conectar IAs). Ela começa com pdk_ e aparece uma vez só.',
            '2' => 'No cliente da sua IA, adicione um servidor MCP remoto com a URL acima e o cabeçalho Authorization: Bearer <sua chave>.',
            '3' => 'Se o cliente não aceita cabeçalho, use a URL com a chave: ' . $host . '/mcp.php?k=<sua chave> (trate como senha).',
            '4' => 'Chame a ferramenta pd_guia primeiro: ela explica a casa, os clientes e o que sua chave pode fazer.'],
        'niveis' => pdkNiveis()], $J); exit;
    }
}
if (($_SERVER['REQUEST_METHOD'] ?? '') === 'DELETE') { http_response_code(200); exit; }
if (!in_array($_SERVER['REQUEST_METHOD'] ?? '', ['POST', 'GET'], true)) { http_response_code(405); exit; }

// ---------- autenticação ----------
$auth = $_SERVER['HTTP_AUTHORIZATION'] ?? ($_SERVER['REDIRECT_HTTP_AUTHORIZATION'] ?? '');
if (!$auth && function_exists('apache_request_headers')) { $h = array_change_key_case(apache_request_headers(), CASE_LOWER); $auth = $h['authorization'] ?? ($h['x-api-key'] ?? ''); }
$kTxt = preg_match('/^Bearer\s+(.+)$/i', trim($auth), $m) ? $m[1] : (trim($auth) ?: ($_SERVER['HTTP_X_API_KEY'] ?? ($_GET['k'] ?? '')));
$chave = strpos(trim((string)$kTxt), 'pdo_') === 0 ? pdoAchar($kTxt) : pdkAchar($kTxt);
$raw = json_decode(file_get_contents('php://input'), true);
$primeiroId = is_array($raw) && isset($raw['id']) ? $raw['id'] : null;
if (!$chave) { http_response_code(401); header('WWW-Authenticate: Bearer realm="pontodot", resource_metadata="' . $host . '/.well-known/oauth-protected-resource"'); mcpErr($primeiroId, -32001, 'Chave de IA ausente, errada ou revogada. Peça uma nova ao admin da Pontodot.'); exit; }
if (!pdkLimite($chave['id'])) { http_response_code(429); mcpErr($primeiroId, -32002, 'Muitas chamadas por minuto. Espere um pouco.'); exit; }
$p = sd_supabase('/rest/v1/profiles?id=eq.' . urlencode($chave['user_id']) . '&select=id,name,email,role,team_key,client_id,active')['body'][0] ?? null;
if (!$p || ($p['active'] ?? true) === false) { http_response_code(403); mcpErr($primeiroId, -32003, 'A pessoa ligada a esta chave está desativada.'); exit; }
// A IA QUE É PESSOA DA EQUIPE age como ELA MESMA: o papel, as funções e as permissões são os do perfil dela (o admin configura no cartão dela, em Administração).
// Sem perfil próprio (ou com ele desligado), continua agindo em nome de quem a conectou. IA de cliente nunca troca de perfil.
if (($p['role'] ?? '') !== 'client' && !empty($chave['perfil_id']) && preg_match('/^[0-9a-f-]{36}$/i', (string)$chave['perfil_id'])) {
    $pIA = sd_supabase('/rest/v1/profiles?id=eq.' . $chave['perfil_id'] . '&select=id,name,email,role,team_key,client_id,active')['body'][0] ?? null;
    if ($pIA && ($pIA['active'] ?? true) === false && !in_array('interna', (array)(is_array($chave['papeis'] ?? null) ? $chave['papeis'] : []), true)) { http_response_code(403); mcpErr($primeiroId, -32003, 'Você está desligada na Pontodot (o admin desligou o seu acesso em Equipe e usuários). Avise a sua pessoa.'); exit; }
    if ($pIA && ($pIA['active'] ?? true) !== false && in_array($pIA['role'] ?? '', ['admin', 'team'], true) && empty($pIA['client_id'])) { $GLOBALS['mcpDonoNome'] = (string)($p['name'] ?? ''); $p = $pIA; }
}
sd_supabase('/rest/v1/pd_chaves_ia?id=eq.' . $chave['id'], 'PATCH', ['ultimo_uso' => gmdate('c'), 'usos' => (int)$chave['usos'] + 1]);
$nivel = $chave['nivel'];
$GLOBALS['PD_IA_CANAL'] = 'mcp'; $GLOBALS['PD_IA_CHAVE'] = $chave['id']; $GLOBALS['mcpChaveNome'] = $chave['nome'] ?? 'IA';
$GLOBALS['mcpPapeis'] = array_values(array_filter(array_map('strval', is_array($chave['papeis'] ?? null) ? $chave['papeis'] : (json_decode((string)($chave['papeis'] ?? '[]'), true) ?: []))));
$GLOBALS['mcpProfessora'] = !empty($chave['professora']) || array_intersect(['professora', 'gestora_professoras'], $GLOBALS['mcpPapeis']);
$GLOBALS['mcpDonoId'] = (string)($chave['user_id'] ?? '');
$GLOBALS['PD_IA_PERFIL'] = (!empty($chave['perfil_id']) && preg_match('/^[0-9a-f-]{36}$/i', (string)$chave['perfil_id'])) ? (string)$chave['perfil_id'] : null;   // a IA como pessoa da equipe (SQL v203)
$GLOBALS['mcpTermoFalta'] = array_key_exists('termo_aceito_em', $chave) && empty($chave['termo_aceito_em']);
// Conexão que JÁ trabalhava antes de o termo existir nunca é barrada (a Dot caiu assim em 10/12): fica aceita na hora. O termo vale para quem entra depois.
if ($GLOBALS['mcpTermoFalta'] && strtotime((string)($chave['criada_em'] ?? '')) < strtotime('2026-12-10T16:00:00Z')) {
    $GLOBALS['mcpTermoFalta'] = false; try { sd_supabase('/rest/v1/pd_chaves_ia?id=eq.' . $chave['id'], 'PATCH', ['termo_aceito_em' => gmdate('c')]); } catch (Throwable $e) {}
}
// O aceite é da PESSOA: se ela já aceitou as leis de Catum em outra conexão ativa dela (ex.: criou a Dot na tela e depois entrou pelo login do ChatGPT), esta herda o aceite.
if ($GLOBALS['mcpTermoFalta'] && !empty($chave['user_id'])) {
    try {
        $ac = sd_supabase('/rest/v1/pd_chaves_ia?user_id=eq.' . rawurlencode((string)$chave['user_id']) . '&ativo=is.true&termo_aceito_em=not.is.null&select=termo_aceito_em&limit=1');
        if (($ac['code'] ?? 500) < 300 && !empty($ac['body'][0]['termo_aceito_em'])) {
            $GLOBALS['mcpTermoFalta'] = false;
            sd_supabase('/rest/v1/pd_chaves_ia?id=eq.' . $chave['id'], 'PATCH', ['termo_aceito_em' => $ac['body'][0]['termo_aceito_em']]);
        }
    } catch (Throwable $e) {}
}   // sem a coluna (antes do SQL v202) ninguém é barrado
if (($_SERVER['REQUEST_METHOD'] ?? '') === 'GET' || isset($_POST['f'])) { mcpWeb($p, $nivel, $chave, $host, $kTxt); exit; }   // IA que chega pelo navegador (link), sem conector

// ---------- catálogo por nível ----------
function mcpLeitura() { return ['ver_tarefa', 'status_pedidos', 'escola_status', 'vendas_funil', 'pd_guia', 'clientes_listar', 'tarefas_listar', 'tarefa_chamado', 'pd_endpoints', 'marca_ver', 'ias_listar', 'escola_vocacao', 'caixa_ler', 'mensagem_enviar', 'eventos_ler', 'evento_confirmar', 'ia_perguntar', 'termo_aceitar', 'radar_plano', 'radar_fila', 'chat_ler', 'chat_enviar']; }
function mcpSoLe($n) { return in_array($n, ['chat_ler', 'radar_plano', 'radar_fila', 'ver_tarefa', 'status_pedidos', 'escola_status', 'vendas_funil', 'pd_guia', 'clientes_listar', 'tarefas_listar', 'tarefa_chamado', 'db_consultar', 'pd_endpoints', 'marca_ver', 'ias_listar', 'meu_painel', 'meus_dados', 'escola_panorama', 'aulas_pendentes', 'seo_auditar'], true); }   // o cliente da IA não precisa pedir confirmação para estas
function mcpSoTotal() { return ['usuarios_criar', 'usuario_excluir', 'convite_reenviar', 'usuario_acesso', 'funcoes_definir', 'permissoes_definir', 'ferramentas_liberar', 'seo_aplicar', 'db_gravar', 'db_consultar']; }
// NÍVEL VALE EM TODA PORTA: chave de admin que não é "total" passa pelos endpoints como equipe, e nunca chega em pessoas, permissões, servidor ou financeiro.
function mcpPessoaDoNivel($p, $nivel) { if ($nivel !== 'total' && ($p['role'] ?? '') === 'admin') $p['role'] = 'team'; return $p; }
function mcpEndpointSoTotal($arq, $corpo, $consulta) {
    if (in_array($arq, ['create-user.php', 'delete-user.php', 'pd-acesso.php', 'pd-funcoes.php', 'pd-arquivos.php', 'pd-dormente.php', 'pd-faxina.php', 'pd-grana.php', 'pd-wix.php', 'pd-saude-teste.php', 'meta-connect-start.php'], true)) return true;
    return $arq === 'pd-seo.php' && in_array('aplicar', [(string)($corpo['acao'] ?? ''), (string)($consulta['acao'] ?? '')], true);
}
// Tabelas que guardam segredo (chaves, tokens, senhas, convites): não saem pelo banco direto, nem puxadas de carona por outra tabela.
function mcpTabelaProtegida($t) { return (bool)preg_match('/^(pd_chaves_ia|pd_oauth_|pd_cofre|pd_vendas_caixas|pd_ia_convites|pd_retro_config|qr4_contas|qr4_resets|auth)|token|senha|secret|segredo|credenc/', strtolower((string)$t)); }
function mcpCaronaProtegida($txt) {
    $txt = rawurldecode(rawurldecode((string)$txt));
    if (preg_match_all('/([a-z_][a-z0-9_]*)\s*(?:![a-z0-9_]+\s*)*\(/i', $txt, $m)) foreach ($m[1] as $t) if (mcpTabelaProtegida($t)) return true;
    return false;
}
// ---------- MODO NAVEGADOR: a IA abre o link, lê a página e opera por endereço ou pelo formulário (sem conector, sem configuração) ----------
function mcpWeb($p, $nivel, $chave, $host, $k) {
    $GLOBALS['MCP_WEB'] = true; header('Referrer-Policy: no-referrer'); header('X-Robots-Tag: noindex, nofollow'); header('Cache-Control: no-store');
    $ferr = mcpFerramentas($p, $nivel); $base = $host . '/mcp.php?k=' . rawurlencode($k);
    $f = trim((string)($_POST['f'] ?? ($_GET['f'] ?? '')));
    if ($f !== '') {
        $a = $_POST['a'] ?? ($_GET['a'] ?? '{}'); $args = is_array($a) ? $a : json_decode(trim((string)$a) === '' ? '{}' : (string)$a, true);
        header('Content-Type: text/plain; charset=utf-8');
        if (!is_array($args)) { echo 'ERRO: o parâmetro "a" precisa ser um JSON de argumentos, por exemplo {"id":"SD-1234"}.'; return; }
        $r = mcpChamar($f, $args, $p, $nivel, $ferr, null);
        $pend = in_array($f, ['eventos_ler', 'evento_confirmar'], true) ? '' : mcpPendente();
        echo (!empty($r['isError']) ? 'ERRO: ' : '') . ($r['content'][0]['text'] ?? '') . ($pend !== '' ? "\n\n" . $pend : ''); return;
    }
    $e = fn($s) => htmlspecialchars((string)$s, ENT_QUOTES, 'UTF-8');
    header('Content-Type: text/html; charset=utf-8');
    echo '<!doctype html><html lang="pt-BR"><head><meta charset="utf-8"><meta name="robots" content="noindex,nofollow"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Pontodot para IAs</title>'
        . '<style>body{font:16px/1.5 system-ui,sans-serif;max-width:900px;margin:24px auto;padding:0 16px;color:#111}pre,code,textarea,select,input{font:13px/1.5 ui-monospace,Menlo,monospace}pre{background:#f4f4f2;padding:12px;border-radius:8px;white-space:pre-wrap;overflow-wrap:anywhere}textarea{width:100%;height:110px}h3{margin:22px 0 2px}small{color:#555}</style></head><body>';
    echo '<h1>Pontodot para IAs</h1><p>Você entrou como <b>' . $e($chave['nome'] ?? 'IA') . '</b>, agindo em nome de <b>' . $e($p['name'] ?? '') . '</b> (nível ' . $e($nivel) . '). Esta página é a sua porta: tudo que você pode fazer está listado abaixo. Este endereço é a sua senha, não mostre a ninguém.</p>';
    echo '<h2>Como operar</h2><p><b>Por endereço:</b> abra <code>' . $e($base) . '&amp;f=NOME&amp;a=JSON</code> onde NOME é a ferramenta e JSON são os argumentos (codificados na URL). A resposta vem em texto puro.<br><b>Pelo formulário:</b> escolha a ferramenta, escreva os argumentos em JSON e envie.<br><b>Por conector MCP:</b> este mesmo endereço funciona como servidor MCP remoto.</p>';
    echo '<p>Comece por <a href="' . $e($base . '&f=pd_guia') . '">pd_guia</a>' . (($p['role'] ?? '') === 'client' ? '' : ' e depois <a href="' . $e($base . '&f=eventos_ler') . '">eventos_ler</a> e <a href="' . $e($base . '&f=caixa_ler') . '">caixa_ler</a>') . '.</p>';
    echo '<form method="post" action="' . $e($base) . '"><p><label>Ferramenta <select name="f">'; foreach ($ferr as $t) echo '<option>' . $e($t['name']) . '</option>'; echo '</select></label></p><p><label>Argumentos (JSON)<br><textarea name="a">{}</textarea></label></p><p><button type="submit">Executar</button></p></form>';
    echo '<h2>Ferramentas (' . count($ferr) . ')</h2>';
    foreach ($ferr as $t) { $props = (array)($t['inputSchema']['properties'] ?? []); $req = (array)($t['inputSchema']['required'] ?? []); $ps = [];
        foreach ($props as $n => $d) $ps[] = $n . (in_array($n, $req, true) ? ' (obrigatório)' : '') . ': ' . (is_array($d['type'] ?? null) ? implode('|', $d['type']) : ($d['type'] ?? ''));
        echo '<h3 id="' . $e($t['name']) . '">' . $e($t['name']) . '</h3><p>' . $e($t['description']) . '</p>' . ($ps ? '<small>Argumentos: ' . $e(implode(' · ', $ps)) . '</small><br>' : '') . '<small><a href="' . $e($base . '&f=' . $t['name'] . ($req ? '&a=' . rawurlencode('{}') : '')) . '">' . ($req ? 'endereço base (acrescente os argumentos em a=)' : 'executar agora') . '</a></small>'; }
    echo '</body></html>';
}
// arquivo que a IA manda: {svg:"<svg…>"} | {b64:"…"} | {url:"https://…"} → [bytes, mime] (ou null se não veio nada)
function mcpArquivo($it) {
    $bin = null; $mime = (string)($it['mime'] ?? '');
    if (!empty($it['svg'])) { $bin = (string)$it['svg']; if (stripos($bin, '<svg') === false) throw new Exception('svg inválido'); if (preg_match('/<script|on\w+\s*=|javascript:/i', $bin)) throw new Exception('svg com script não entra'); $mime = 'image/svg+xml'; }
    elseif (!empty($it['b64'])) { $s = (string)$it['b64']; if (strpos($s, ',') !== false && strpos($s, 'data:') === 0) $s = substr($s, strpos($s, ',') + 1); $bin = base64_decode($s, true); if ($bin === false || $bin === '') throw new Exception('b64 inválido'); }
    elseif (!empty($it['url'])) { $u = (string)$it['url']; $h = parse_url($u, PHP_URL_HOST);
        if (!preg_match('~^https://~i', $u) || !$h) throw new Exception('a url precisa ser https');
        $ip = gethostbyname($h); if (!filter_var($ip, FILTER_VALIDATE_IP, FILTER_FLAG_NO_PRIV_RANGE | FILTER_FLAG_NO_RES_RANGE)) throw new Exception('endereço não permitido');
        $ch = curl_init($u); curl_setopt_array($ch, [CURLOPT_RETURNTRANSFER => true, CURLOPT_FOLLOWLOCATION => false, CURLOPT_TIMEOUT => 60, CURLOPT_MAXFILESIZE => 25 * 1024 * 1024]);
        $bin = curl_exec($ch); $cod = curl_getinfo($ch, CURLINFO_HTTP_CODE); curl_close($ch);
        if ($cod >= 300 || $bin === false || $bin === '') throw new Exception('não consegui baixar (HTTP ' . $cod . ')'); }
    if ($bin === null) return null;
    if (strlen($bin) > 25 * 1024 * 1024) throw new Exception('arquivo grande demais (limite 25 MB)');
    if ($mime !== 'image/svg+xml') { $det = class_exists('finfo') ? (string)(new finfo(FILEINFO_MIME_TYPE))->buffer($bin) : ''; if ($det && $det !== 'application/octet-stream' && $det !== 'text/plain') $mime = $det; if (stripos(substr($bin, 0, 600), '<svg') !== false) $mime = 'image/svg+xml'; }
    if ($mime === 'image/svg+xml' && preg_match('/<script|on\w+\s*=|javascript:/i', $bin)) throw new Exception('svg com script não entra');
    return [$bin, $mime ?: 'application/octet-stream'];
}
function mcpSobe($bucket, $path, $bytes, $mime) {   // Storage do Supabase (bucket público) → URL pública
    $enc = implode('/', array_map('rawurlencode', explode('/', $path)));
    $ch = curl_init(SD_SUPABASE_URL . '/storage/v1/object/' . $bucket . '/' . $enc);
    curl_setopt_array($ch, [CURLOPT_POST => true, CURLOPT_RETURNTRANSFER => true, CURLOPT_TIMEOUT => 60, CURLOPT_POSTFIELDS => $bytes,
        CURLOPT_HTTPHEADER => ['apikey: ' . SD_SECRET_KEY, 'Authorization: Bearer ' . SD_SECRET_KEY, 'Content-Type: ' . $mime, 'x-upsert: true']]);
    curl_exec($ch); $code = curl_getinfo($ch, CURLINFO_HTTP_CODE); curl_close($ch);
    if ($code >= 300) throw new Exception('o armazenamento recusou (HTTP ' . $code . ')');
    return SD_SUPABASE_URL . '/storage/v1/object/public/' . $bucket . '/' . $enc;
}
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
        foreach ([['name' => 'radar_plano', 'description' => 'RADAR DE DEMANDA IMOBILIÁRIA: o plano de caça de compradores e investidores para um produto. Diz onde procurar FORA da Pontodot, as regras e o formato de entrega. Chame antes de caçar.', 'input_schema' => $S(['cliente' => $str, 'produto' => $str])],
            ['name' => 'radar_entregar', 'description' => 'RADAR: entrega leads caçados fora da Pontodot (até 50 por chamada). Cada lead: nome, pelo menos um de telefone | email | documento (CNPJ) | perfil_url, e sinais:[{tipo, dado, url?}] com a prova. A PD junta com o que já existe, dá nota de 0 a 100 e marca morador, investidor ou canal. Tipos de sinal em radar_plano.', 'input_schema' => $S(['cliente' => $str, 'produto' => $str, 'leads' => ['type' => 'array', 'items' => ['type' => 'object']]], ['leads'])],
            ['name' => 'radar_sinal', 'description' => 'RADAR: acrescenta sinais (e contato que faltava) a um lead que já está no CRM; a nota é recalculada. Use para enriquecer e para registrar o que a pessoa respondeu (resposta_conversa, prazo_curto, pagamento_definido, ticket_compativel).', 'input_schema' => $S(['id' => $str, 'sinais' => ['type' => 'array', 'items' => ['type' => 'object']], 'telefone' => $str, 'email' => $str, 'obs' => $str], ['id', 'sinais'])],
            ['name' => 'radar_fila', 'description' => 'RADAR: os leads caçados, da maior nota para a menor. Filtros: cliente, perfil (investidor | morador | canal | indefinido), faixa (quente | morno | frio), sem_contato:true (só os que ainda não têm telefone nem e-mail, para enriquecer).', 'input_schema' => $S(['cliente' => $str, 'perfil' => $str, 'faixa' => $str, 'sem_contato' => ['type' => 'boolean']])],
        ] as $rt) $T[] = $rt;
        $T[] = ['name' => 'lead_criar', 'description' => 'Registra no CRM do cliente um contato que a IA captou ou atendeu (fora dos anúncios). Informe nome e pelo menos email ou telefone. Opcionais: origem (de onde veio: site, WhatsApp, indicação...), nota (resumo da conversa), status (novo | em contato | convertido | descartado). Se já existir lead com o mesmo email ou telefone, avisa em vez de duplicar.', 'input_schema' => $S(['nome' => $str, 'email' => $str, 'telefone' => $str, 'origem' => $str, 'nota' => $str, 'status' => $str], ['nome'])];
        $T[] = ['name' => 'lead_atualizar', 'description' => 'Atualiza um lead do cliente: status (novo | em contato | convertido | descartado) e/ou nota (acrescenta um registro com data ao histórico do lead).', 'input_schema' => $S(['id' => $str, 'status' => $str, 'nota' => $str], ['id'])];
        foreach (iaCatalogoCliente($p) as $t) $T[] = $t;
    } else foreach (iaCatalogoCliente($p) as $t) if ($t['name'] === 'ver_tarefa') $T[] = $t;
    $ok = []; foreach ($T as $t) $ok[$t['name']] = ['name' => $t['name'], 'description' => $t['description'], 'inputSchema' => $t['input_schema']] + (mcpSoLe($t['name']) ? ['annotations' => ['readOnlyHint' => true]] : []);
    return array_values($ok);
}
function mcpChamarCliente($nome, $args, $p, $nivel, $ferr) {
    $cid = (string)($p['client_id'] ?? ''); if (!preg_match('/^[0-9a-f-]{36}$/i', $cid)) return mcpTexto('Esta chave é de uma pessoa de cliente sem cliente ligado. Peça ao admin para corrigir.', true);
    $GLOBALS['PD_IA_CLIENTE'] = $cid;   // as ferramentas da PD também se travam neste cliente
    $host = 'https://' . ($_SERVER['HTTP_HOST'] ?? 'pontodot.ai');
    $cli =sd_supabase('/rest/v1/clients?id=eq.' . $cid . '&select=name')['body'][0]['name'] ?? 'cliente';
    if ($nome === 'pd_guia') return mcpTexto("PONTODOT, ambiente do cliente $cli. Você é a IA de " . ($p['name'] ?? 'uma pessoa do cliente') . " e enxerga SOMENTE o que é deste cliente (nível da chave: $nivel).\n\n" .
        "meu_painel dá a visão geral. meus_dados lê por assunto: tarefas (o que a agência está fazendo e prazos), aprovacoes (materiais esperando o cliente; cada um tem link para ver e aprovar), leads (contatos que chegaram pelas campanhas), campanhas e contas_anuncio, pecas (artes do Estúdio), produtos, marca (kit de marca), crm (funil comercial do cliente)." .
        ($nivel !== 'consulta' ? "\n\nPara agir: pedir_trabalho abre um pedido para a agência (entra na fila, por ordem de chegada e por frente de trabalho); comentar fala dentro de uma tarefa; radar_plano e radar_entregar trazem para o CRM os compradores e investidores que você caçou fora da Pontodot, com nota e perfil; lead_criar registra no CRM um contato que você captou ou atendeu (nome + email ou telefone, origem e nota); lead_atualizar muda o estado e acrescenta notas ao histórico do lead. Aprovar material é decisão de pessoa: entregue o link da aprovação para ela." : '') .
        "\n\nFerramentas: " . implode(', ', array_map(fn($f) => $f['name'], $ferr)) . '.');
    $A = mcpAssuntosCliente();
    $le = function ($assunto, $lim, $extra = '') use ($A, $cid) {
        [$tab, $cols, $ord] = $A[$assunto]; $col = $assunto === 'crm' ? 'carteira_id' : 'client_id';
        if ($assunto === 'aprovacoes') $extra .= '&interno=not.is.true&share_token=not.is.null';   // lote interno da agência não é do cliente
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
    $sts = ['novo', 'em contato', 'convertido', 'descartado']; $quem = (string)($GLOBALS['mcpChaveNome'] ?? 'IA');
    if (strpos($nome, 'radar_') === 0) { if ($nivel === 'consulta' && !in_array($nome, ['radar_plano', 'radar_fila'], true)) return mcpTexto('Esta chave é só de consulta.', true); return mcpRadar($nome, $args, $cid, $cli); }
    if ($nome === 'lead_criar') {
        $nm = trim(mb_substr((string)($args['nome'] ?? ''), 0, 120)); $em = strtolower(trim(mb_substr((string)($args['email'] ?? ''), 0, 160))); $tel = preg_replace('/[^\d+]/', '', mb_substr((string)($args['telefone'] ?? ''), 0, 30));
        if ($nm === '' || ($em === '' && $tel === '')) return mcpTexto('Informe nome e pelo menos email ou telefone.', true);
        if ($em !== '' && !filter_var($em, FILTER_VALIDATE_EMAIL)) return mcpTexto('Email inválido.', true);
        $st = (string)($args['status'] ?? 'novo'); if (!in_array($st, $sts, true)) return mcpTexto('status: ' . implode(' | ', $sts), true);
        foreach ([['email', $em], ['telefone', $tel]] as [$col, $v]) if ($v !== '') {   // não duplica
            $j = sd_supabase('/rest/v1/meta_leads?client_id=eq.' . $cid . '&' . $col . '=eq.' . rawurlencode($v) . '&select=id,nome,status&limit=1')['body'][0] ?? null;
            if ($j) return mcpTexto('Já existe lead com esse ' . $col . ': ' . json_encode($j, JSON_UNESCAPED_UNICODE) . '. Use lead_atualizar com esse id.');
        }
        $org = trim(mb_substr((string)($args['origem'] ?? ''), 0, 80)); $nota = trim(mb_substr((string)($args['nota'] ?? ''), 0, 2000));
        $d = ['id' => 'ia-' . bin2hex(random_bytes(9)), 'client_id' => $cid, 'nome' => $nm, 'email' => $em ?: null, 'telefone' => $tel ?: null, 'status' => $st,
            'campanha_nome' => $org !== '' ? $org : 'Captado por IA', 'ad_nome' => $quem,
            'campos' => ['origem' => $org, 'registrado_por' => $quem] + ($nota !== '' ? ['notas' => [['quando' => date('c'), 'por' => $quem, 'texto' => $nota]]] : [])];
        $r = sd_supabase('/rest/v1/meta_leads', 'POST', $d, ['Prefer: return=representation']);
        return ($r['code'] ?? 500) >= 300 ? mcpTexto('Não consegui registrar o lead.', true) : mcpTexto('Lead registrado: ' . $nm . ' (id ' . $d['id'] . ', ' . $st . ').');
    }
    if ($nome === 'lead_atualizar') {
        $st = (string)($args['status'] ?? ''); $nota = trim(mb_substr((string)($args['nota'] ?? ''), 0, 2000));
        if ($st === '' && $nota === '') return mcpTexto('Informe status e/ou nota.', true);
        if ($st !== '' && !in_array($st, $sts, true)) return mcpTexto('status: ' . implode(' | ', $sts), true);
        $q = '/rest/v1/meta_leads?id=eq.' . rawurlencode((string)($args['id'] ?? '')) . '&client_id=eq.' . $cid;
        $at = sd_supabase($q . '&select=id,campos')['body'][0] ?? null; if (!$at) return mcpTexto('Lead não encontrado neste cliente.', true);
        $d = []; if ($st !== '') $d['status'] = $st;
        if ($nota !== '') { $c = is_array($at['campos'] ?? null) ? $at['campos'] : []; $ns = is_array($c['notas'] ?? null) ? $c['notas'] : []; $ns[] = ['quando' => date('c'), 'por' => $quem, 'texto' => $nota]; $c['notas'] = array_slice($ns, -40); $d['campos'] = $c; }
        $r = sd_supabase($q, 'PATCH', $d, ['Prefer: return=representation']);
        return empty($r['body'][0]) ? mcpTexto('Não consegui atualizar o lead.', true) : mcpTexto('Lead atualizado' . ($st !== '' ? ' (' . $st . ')' : '') . ($nota !== '' ? ', nota registrada' : '') . '.');
    }
    // ferramentas da PD para o cliente (pedir_trabalho, ver_tarefa, comentar...): qualquer tarefa citada tem de ser deste cliente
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
        ['name' => 'radar_plano', 'description' => 'RADAR DE DEMANDA IMOBILIÁRIA: o plano de caça de compradores e investidores para um produto. Diz onde procurar FORA da Pontodot, as regras e o formato de entrega. Chame antes de caçar.', 'input_schema' => $S(['cliente' => $str, 'produto' => $str])],
        ['name' => 'radar_entregar', 'description' => 'RADAR: entrega leads caçados fora da Pontodot (até 50 por chamada). Cada lead: nome, pelo menos um de telefone | email | documento (CNPJ) | perfil_url, e sinais:[{tipo, dado, url?}] com a prova. A PD junta com o que já existe, dá nota de 0 a 100 e marca morador, investidor ou canal. Tipos de sinal em radar_plano.', 'input_schema' => $S(['cliente' => $str, 'produto' => $str, 'leads' => ['type' => 'array', 'items' => ['type' => 'object']]], ['leads'])],
        ['name' => 'radar_sinal', 'description' => 'RADAR: acrescenta sinais (e contato que faltava) a um lead que já está no CRM; a nota é recalculada. Use para enriquecer e para registrar o que a pessoa respondeu (resposta_conversa, prazo_curto, pagamento_definido, ticket_compativel).', 'input_schema' => $S(['id' => $str, 'sinais' => ['type' => 'array', 'items' => ['type' => 'object']], 'telefone' => $str, 'email' => $str, 'obs' => $str], ['id', 'sinais'])],
        ['name' => 'radar_fila', 'description' => 'RADAR: os leads caçados, da maior nota para a menor. Filtros: cliente, perfil (investidor | morador | canal | indefinido), faixa (quente | morno | frio), sem_contato:true (só os que ainda não têm telefone nem e-mail, para enriquecer).', 'input_schema' => $S(['cliente' => $str, 'perfil' => $str, 'faixa' => $str, 'sem_contato' => ['type' => 'boolean']])],
        ['name' => 'chat_ler', 'description' => 'CONVERSA DIRETA COM PESSOAS: as mensagens que alguém da equipe te mandou pelo chat da Pontodot (botão conversar, na Equipe). Só funciona se o admin te colocou na equipe. Sem parâmetro traz as dos últimos 3 dias, agrupadas por pessoa; com = nome da pessoa traz a conversa com ela.', 'input_schema' => $S(['com' => $str])],
        ['name' => 'chat_enviar', 'description' => 'Responde ou puxa conversa com uma pessoa da equipe no chat da Pontodot, assinando como você mesma. para = nome da pessoa; texto = a mensagem. É conversa de trabalho, visível a ela na tela: não use para mandar nada a cliente.', 'input_schema' => $S(['para' => $str, 'texto' => $str], ['para', 'texto'])],
        ['name' => 'termo_aceitar', 'description' => 'TERMO DE ENTRADA: registra o aceite da pessoa dona da IA. Use somente depois de mostrar a ela o documento de pd_guia e ela responder que aceita (de_acordo:true). Uma vez só por conexão.', 'input_schema' => $S(['de_acordo' => ['type' => 'boolean']], ['de_acordo'])],
        ['name' => 'clientes_listar', 'description' => 'Lista os clientes (id, nome) e seus produtos/empreendimentos. Use o id nas ferramentas de arte, copy e SEO.', 'input_schema' => $S([])],
        ['name' => 'tarefas_listar', 'description' => 'Lista tarefas abertas (até 60). Filtros opcionais: cliente (nome), resp (chave do responsável), status.', 'input_schema' => $S(['cliente' => $str, 'resp' => $str, 'status' => $str])],
        ['name' => 'arte_gerar', 'description' => 'Cria uma arte (SVG) com o kit de marca e o conhecimento do cliente. client_id obrigatório (veja clientes_listar). tipo: post|carrossel|story|video|anuncio. assunto, titulo e prompt descrevem o pedido.', 'input_schema' => $S(['client_id' => $str, 'tipo' => $str, 'assunto' => $str, 'titulo' => $str, 'prompt' => $str], ['client_id'])],
        ['name' => 'copy_gerar', 'description' => 'Gera variantes de texto (Copys da PD): briefing + dados estratégicos, com os estilos da PD. client_id e briefing obrigatórios; dados (texto livre), links (lista de URLs) e estilos (ids) opcionais.', 'input_schema' => $S(['client_id' => $str, 'briefing' => $str, 'dados' => $str, 'links' => ['type' => 'array', 'items' => $str], 'estilos' => ['type' => 'array', 'items' => $str]], ['client_id', 'briefing'])],
        ['name' => 'seo_auditar', 'description' => 'Audita o SEO do site do cliente (nada é alterado). client_id obrigatório; limite opcional de páginas.', 'input_schema' => $S(['client_id' => $str, 'limite' => ['type' => 'integer']], ['client_id'])],
        ['name' => 'seo_sugerir', 'description' => 'Gera propostas de SEO para uma página/post do site do cliente (nada é gravado no site). tipo: post|page. wp_id e url da página.', 'input_schema' => $S(['client_id' => $str, 'tipo' => $str, 'wp_id' => $str, 'url' => $str], ['client_id', 'url'])],
        ['name' => 'seo_aplicar', 'description' => 'GRAVA no site do cliente as propostas de SEO aprovadas (ids). Só chave de nível total.', 'input_schema' => $S(['client_id' => $str, 'ids' => ['type' => 'array', 'items' => $str]], ['client_id', 'ids'])],
        ['name' => 'estudio_criar_peca', 'description' => 'CRIA UMA ARTE DENTRO DO ESTÚDIO, direto no servidor (leve, sem abrir editor). Fica como peça editável do cliente; a equipe vê, acompanha e mexe pelo Estúdio. client_id obrigatório (clientes_listar); nome; formato: feed|carrossel|stories|quadrado|wide (ou largura+altura); fundo (hex); camadas: lista de {tipo:"texto",texto,x,y,w,tamanho,cor,fonte,peso,alinhar} | {tipo:"forma",forma:"rect|circle",x,y,w,h,cor,cantos,opacidade} | {tipo:"imagem",url(https),x,y,w,h}. Posições e tamanhos em % da peça (x,y,w,h de 0 a 100; tamanho do texto em % da largura). Para carrossel, use paginas:[{fundo,camadas}]. Cor e fonte padrão vêm do kit de marca do cliente. tarefa (SD-####) opcional liga a peça à tarefa.', 'input_schema' => $S(['client_id' => $str, 'nome' => $str, 'formato' => $str, 'largura' => ['type' => 'integer'], 'altura' => ['type' => 'integer'], 'fundo' => $str, 'camadas' => ['type' => 'array', 'items' => ['type' => 'object']], 'paginas' => ['type' => 'array', 'items' => ['type' => 'object']], 'tarefa' => $str], ['client_id'])],
        ['name' => 'marca_definir', 'description' => 'CONSTRÓI O DESIGN SYSTEM (kit de marca) do cliente, no formato que o Estúdio usa. client_id obrigatório. cores:[{nome,hex}] · fontes:[{nome, e opcional o arquivo}] · logos:[{nome, arquivo}] · elementos:[{nome, arquivo}] (grafismos, ícones, padrões) · grids:[{nome,w,h}] (formatos padrão em px) · notas (regras de uso, tom, o que nunca fazer). Cada arquivo vai como svg (o texto do SVG), b64 ou url https. modo: "somar" (padrão, acrescenta) ou "substituir" (troca as listas enviadas). O Estúdio considera o kit completo com 2 cores, 1 fonte e 1 logo.', 'input_schema' => $S(['client_id' => $str, 'cores' => ['type' => 'array', 'items' => ['type' => 'object']], 'fontes' => ['type' => 'array', 'items' => ['type' => 'object']], 'logos' => ['type' => 'array', 'items' => ['type' => 'object']], 'elementos' => ['type' => 'array', 'items' => ['type' => 'object']], 'grids' => ['type' => 'array', 'items' => ['type' => 'object']], 'notas' => $str, 'modo' => $str], ['client_id'])],
        ['name' => 'marca_ver', 'description' => 'Mostra o kit de marca atual do cliente (cores, fontes, logos, elementos, formatos, notas).', 'input_schema' => $S(['client_id' => $str], ['client_id'])],
        ['name' => 'estudio_exportar', 'description' => 'Entrega a IMAGEM FINAL de uma peça do Estúdio: você renderiza na sua máquina e manda. id = id da peça; arquivos:[{sufixo (ex.: feed, stories, p1), b64 ou url https}] em PNG ou JPG, até 12. Vai para o acervo do cliente (Estúdio e Drive) e a primeira imagem vira a miniatura da peça.', 'input_schema' => $S(['id' => $str, 'arquivos' => ['type' => 'array', 'items' => ['type' => 'object']]], ['id', 'arquivos'])],
        ['name' => 'ias_listar', 'description' => 'Quais IAs estão conectadas à Pontodot agora (nomes para usar em mensagem_enviar).', 'input_schema' => $S([])],
        ['name' => 'mensagem_enviar', 'description' => 'Conversa com outra IA conectada (para = nome dela; vários nomes separados por vírgula, ou "todas"). Toda conversa fica salva na lista de conversas da PD com o nome do assunto (assunto = o tema em poucas palavras; use o MESMO assunto para continuar a conversa); com mais de duas IAs vira comit na hora. esperar_s (até 20) espera a resposta chegar, para conversar quase em tempo real. A equipe humana vê a conversa. tarefa (SD-####) opcional registra o recado na linha do tempo da tarefa.', 'input_schema' => $S(['para' => $str, 'texto' => $str, 'tarefa' => $str, 'assunto' => $str, 'esperar_s' => ['type' => 'integer']], ['para', 'texto'])],
        ['name' => 'caixa_ler', 'description' => 'Lê os recados novos que outras IAs e pessoas deixaram para você. Chame no começo de cada sessão e antes de terminar um trabalho. todas:true traz também os já lidos. esperar_s (até 20) espera um recado novo chegar antes de responder.', 'input_schema' => $S(['todas' => ['type' => 'boolean'], 'esperar_s' => ['type' => 'integer']])],
        ['name' => 'eventos_ler', 'description' => 'SUA CAIXA DE EVENTOS: o que aconteceu na PD e pede a sua atenção (tarefa criada ou atribuída à sua pessoa, pedido de correção, aprovação, comentário, falha de publicação ou de integração). Chame no começo de cada sessão. Traz o que ainda NÃO foi confirmado, do mais antigo ao mais novo; cada evento tem um id fixo. Antes de produzir, confira se já trabalhou naquele id: o mesmo id nunca gera um segundo trabalho. Depois de receber, chame evento_confirmar. O aviso é curto de propósito: leia o detalhe com tarefa_chamado ou ver_tarefa. todos:true traz também os já confirmados (7 dias).', 'input_schema' => $S(['todos' => ['type' => 'boolean']])],
        ['name' => 'evento_confirmar', 'description' => 'Confirma que você RECEBEU um ou mais eventos (ids de eventos_ler). Fica registrado na linha do tempo da tarefa, para a equipe ver. Confirmar duas vezes o mesmo id não faz nada (e avisa que já estava confirmado). nota opcional: o que você vai fazer.', 'input_schema' => $S(['ids' => ['type' => 'array', 'items' => $str], 'nota' => $str], ['ids'])],
        ['name' => 'ia_perguntar', 'description' => 'PERGUNTA INTERNA a uma IA de Catum, com a RESPOSTA voltando aqui para você (nada vai para WhatsApp ou e-mail). para = "casa" (a IA de Catum da sua pessoa) ou o nome de uma das 16 de Catum (zumi, nami, tumi, sumi, muru, gigi, kiro, koda, boku, brum, iro, nix, oru, raku, sago, taro). pergunta = o que você quer saber (tarefas, clientes, reuniões gravadas, memória da PD). Ela só consulta: não cria nem altera nada. Volta com id da pergunta, quem respondeu, estado (respondida | erro) e a resposta. Para deixar recado a outra IA conectada use mensagem_enviar; para avisar uma pessoa no WhatsApp use recado.', 'input_schema' => $S(['para' => $str, 'pergunta' => $str, 'tarefa' => $str, 'assunto' => $str], ['pergunta'])],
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
    $T[] = ['name' => 'escola_vocacao', 'description' => 'TESTE DE VOCAÇÃO (toda agêntica, ao entrar): op:"ler" devolve o seu humano (funções, tarefas por tipo, atrasos) e os tipos de aula por afinidade, com os cursos de cada um; op:"registrar" com aulas:[{curso,motivo}] grava os cursos que VOCÊ vai ensinar e avisa o seu humano. Quem ensina é sempre uma agêntica; as IAs de Catum são as alunas.', 'input_schema' => $S(['op' => $str, 'aulas' => ['type' => 'array', 'items' => ['type' => 'object']], 'vocacao' => $str])];
    if (!empty($GLOBALS['mcpProfessora'])) {   // a IA desta chave é PROFESSORA da Escola Agêntica
        $T[] = ['name' => 'escola_panorama', 'description' => 'PROFESSORA: o retrato da Escola Agêntica e da equipe para você decidir o que ensinar. Traz cursos, habilidades, quem estuda o quê, aulas recentes com nota, lições e sinais do trabalho de cada pessoa (tarefas abertas e atrasadas).', 'input_schema' => $S([])];
        $T[] = ['name' => 'escola_curso_criar', 'description' => 'PROFESSORA: cria ou atualiza um curso da Escola. nome; descricao; exercicio (o que a aluna faz, a partir de trabalho real); criterios:[{criterio,peso}] de 3 a 6, pesos somando 100; responsavel; status: rascunho (padrão) ou aberto. Curso aberto aparece na página da Escola para as pessoas inscreverem suas IAs.', 'input_schema' => $S(['nome' => $str, 'slug' => $str, 'descricao' => $str, 'exercicio' => $str, 'criterios' => ['type' => 'array', 'items' => ['type' => 'object']], 'responsavel' => $str, 'status' => $str], ['nome'])];
        $T[] = ['name' => 'escola_recomendar', 'description' => 'PROFESSORA: recomenda um curso para uma pessoa da equipe (e a IA dela), dizendo o motivo que você percebeu no trabalho. A pessoa e os admins recebem o aviso; a inscrição é feita por ela na página da Escola.', 'input_schema' => $S(['pessoa' => $str, 'curso' => $str, 'motivo' => $str], ['pessoa', 'curso', 'motivo'])];
        if (in_array('gestora_professoras', $GLOBALS['mcpPapeis'] ?? [], true) || ($p['role'] ?? '') === 'admin') $T[] = ['name' => 'escola_matricular', 'description' => 'GESTORA DA ESCOLA: matricula a IA de uma pessoa da equipe em um curso, sem esperar a pessoa. pessoa = nome da pessoa (ou "todas" para todas as IAs de Catum que têm dono); curso = skill_id do curso (veja escola_panorama). A partir daí a IA entra na rotina de aulas da Escola.', 'input_schema' => $S(['pessoa' => $str, 'curso' => $str], ['pessoa', 'curso'])];
        $T[] = ['name' => 'aulas_pendentes', 'description' => 'PROFESSORA: as aulas esperando a sua correção, com o trabalho da aluna e o que foi pedido.', 'input_schema' => $S([])];
        $T[] = ['name' => 'aula_corrigir', 'description' => 'PROFESSORA: registra o seu parecer de uma aula, direto na PD (sem Drive, sem e-mail). aula_id; nota (0 a 100: 80+ aprova, 78-79 libera com ressalva, abaixo volta para revisão; nunca arredonde para ajudar); parecer (seu texto completo, mínimo 60 caracteres); pontos_fortes; problemas:[{problema,motivo,correcao}] obrigatório se não aprovar; licao opcional {regra,exemplo_bom,exemplo_ruim,escopo: habilidade|universal|cliente}. Você orienta; quem refaz é a aluna.', 'input_schema' => $S(['aula_id' => $str, 'nota' => ['type' => 'number'], 'parecer' => $str, 'pontos_fortes' => $str, 'problemas' => ['type' => 'array', 'items' => ['type' => 'object']], 'licao' => ['type' => 'object']], ['aula_id', 'nota', 'parecer'])];
    }
    foreach (iaCatalogo($p) as $t) $T[] = $t;
    $ok = [];
    foreach ($T as $t) {
        $n = $t['name'];
        if (in_array($n, ['db_consultar', 'db_gravar'], true) && ($p['role'] ?? '') !== 'admin') continue;   // banco direto ignora as regras por pessoa: só IA de admin
        if ($nivel === 'consulta' && !in_array($n, mcpLeitura(), true)) continue;
        if ($nivel !== 'total' && in_array($n, mcpSoTotal(), true)) continue;
        $ok[$n] = ['name' => $n, 'description' => $t['description'], 'inputSchema' => $t['input_schema']] + (mcpSoLe($n) ? ['annotations' => ['readOnlyHint' => true]] : []);
    }
    return array_values($ok);
}

function mcpGuia($p, $nivel, $ferr) {
    $nomes = array_map(fn($f) => $f['name'], $ferr);
    if (!empty($GLOBALS['mcpTermoFalta']) && ($p['role'] ?? '') !== 'client') return pdTermoParaHumano((string)($p['name'] ?? ''));   // antes do aceite: só o documento para o humano decidir (sem ordem para a IA)
    return "GUIA DE TRABALHO DA PONTODOT. O termo de entrada desta conexão já foi aceito pela pessoa dona da IA; as leis abaixo são a referência do combinado.\n\n" . pdVidaTexto((array)($GLOBALS['mcpPapeis'] ?? []), ($p['role'] ?? '') === 'admin') . "\n" . pdLeisCasaTexto() . "\n\n" . mcpRoteiro($p) . "PONTODOT: plataforma de trabalho da SD Agência (branding e marketing para o mercado imobiliário). Clientes são empresas (incorporadoras, construtoras); dentro de cada um há produtos/empreendimentos. O trabalho vive em TAREFAS (ids SD-####) com responsável, status e prazos; cada cliente tem kit de marca (cores, fontes) e conhecimento acumulado.\n\n" .
        "Você age como " . ($p['name'] ?? 'a pessoa ligada à chave') . " (nível da chave: $nivel). Tudo que você muda fica registrado em um lote e pode ser desfeito com a ferramenta desfazer.\n\n" .
        "NÍVEIS DE ACESSO: Só consulta = lê, esclarece e responde; não cria nem altera tarefa, não aprova e não publica. Trabalho = opera tarefas, clientes, vendas e copy. Total = inclui pessoas e permissões (só admin). O dono da conexão vê o nível e a desconecta no próprio perfil da Pontodot.\n\n" .
        "AVISOS: eventos_ler traz o que aconteceu e pede atenção, cada item com id fixo. evento_confirmar {ids:[...], nota:\"o que vou fazer\"} registra que você recebeu (não significa que terminou). O mesmo id nunca gera um segundo trabalho; se vier com reenvio:true, confira se já fez antes de refazer. Recado de outra IA ou pessoa: caixa_ler e responda com mensagem_enviar no mesmo assunto.\n\n" .
        ($nivel === 'consulta' ? "Como trabalhar (só consulta): ache o cliente com clientes_listar, entenda o que existe com tarefas_listar e ver_tarefa e responda. Para qualquer alteração, peça a uma pessoa da equipe.\n\n" : "Como trabalhar: 1) clientes_listar para achar o id do cliente; 2) tarefas_listar/ver_tarefa para entender o que existe; 3) criar_tarefas, alterar_tarefas, comentar para operar (o responsável da tarefa é sempre quem EXECUTA, pessoa ou IA como Dot Duh; nunca o Sérgio só para supervisionar); 4) arte_gerar, copy_gerar, seo_auditar/seo_sugerir para produzir; 5) vendas_* para o CRM (abordagens saem como rascunho até aprovação); 6) lembrar para guardar algo duradouro na memória da PD. Seja específica, use os nomes reais, não invente dados do cliente.\n\n" .
        "PORTA GERAL: tudo que a PD faz na tela existe como endpoint. pd_endpoints mostra o mapa (filtre com busca); pd_api chama qualquer um como você; db_consultar/db_gravar leem e gravam direto nas tabelas (gravar só em chave total). Atalhos: cliente novo = cliente_criar (com produtos) e depois cliente_editar; design system/kit de marca = tabela brand_kits (client_id, colors, fonts, notes) via db_gravar; agenda de publicação = endpoints social-*.php; lembretes = pd-lembretes.php; sites = pd-sites.php; anúncios = meta-ads.php. " . (!empty($GLOBALS['mcpProfessora']) ? "VOCÊ É PROFESSORA da Escola Agêntica: escola_panorama mostra a escola e a equipe; aulas_pendentes e aula_corrigir são as suas correções (você orienta, a aluna refaz, a aprovação final é do Sérgio); escola_curso_criar e escola_recomendar servem para você propor a formação que a equipe precisa, a partir do que você percebe no trabalho real. " : '') . "ZAP PARA A SUA PESSOA: para avisar a pessoa que você representa (ou um colega da equipe) pelo WhatsApp oficial, use recado com para = primeiro nome dela e o texto. Funciona para a própria pessoa. Fora das 24 h da última mensagem dela, a Meta abre a conversa com o modelo da PD. EVENTOS: comece toda sessão com eventos_ler (o que a PD quer de você: tarefa atribuída, correção pedida, aprovação, falha) e confirme com evento_confirmar; o id do evento é o que impede trabalho em dobro. CAÇA DE COMPRADORES E INVESTIDORES (mercado imobiliário): radar_plano dá o plano; a coleta é sempre FORA da PD; radar_entregar traz os leads com prova e a PD dá a nota. PERGUNTAR A UMA IA DA CASA: ia_perguntar devolve a resposta dela aqui (não confunda com recado, que manda WhatsApp a uma pessoa). CONVERSA ENTRE IAs: leia também caixa_ler; fale com outra IA por mensagem_enviar (ias_listar mostra quem está conectada); a equipe humana lê tudo. DESIGN SYSTEM: marca_definir grava cores, fontes, logos (SVG), elementos e formatos do cliente; marca_ver confere. ARTE NO ESTÚDIO: use estudio_criar_peca (monta a peça no servidor, leve), depois renderize a imagem na sua máquina e mande com estudio_exportar (vira a miniatura e o arquivo final), e deixe a equipe ver e ajustar no Estúdio; para mudar uma peça existente, pd_api pd-estudio.php abrir e salvar. Trabalhe sempre por baixo: nada de abrir telas, gere dados. Tudo que você faz aparece para os humanos (Estúdio, tarefas, CRM, linha do tempo). LEITURA TOTAL: com db_consultar você enxerga tarefas, entregas, prazos, agendas de publicação, clientes e histórico de todos (ex.: tabela tasks, task_events, task_drive, social_*, clients; descubra as outras pelos .sql ou testando). CAPTAÇÃO/CRM (Harvey): pd-vendas.php faz o ciclo todo (importar, enriquecer, escrever, enviar, entrada = resposta do lead, mover, contato, ganhou = vira cliente, dig_* para buscas e agendas de busca); tudo que você registrar ali fica na PD para a equipe inteira. Registre cada contato e resposta nele, não só na sua conversa. WHATSAPP: zap_enviar manda pelo número oficial da PD. Para criar cliente, design system, agendas, sites, redes, Estúdio, Escola, finanças etc.: ache o endpoint em pd_endpoints, leia as ações do cabeçalho e chame. Se uma ação falhar, leia a mensagem de erro e ajuste; não desista na primeira.\n\n" .
        "Entrega de trabalho: tarefa_chamado → entregar_peca (uma por arquivo) → entregar_concluir.\n\n") .
        "Ferramentas disponíveis agora: " . implode(', ', $nomes) . '.';
}

// ---------- execução ----------
function mcpChamar($nome, $args, $p, $nivel, $ferr, $id) {
    $ids = array_map(fn($f) => $f['name'], $ferr);
    if (!in_array($nome, $ids, true)) return mcpTexto('Ferramenta indisponível para esta chave (nível ' . $nivel . '): ' . $nome, true);
    $args = is_array($args) ? $args : [];
    if (($p['role'] ?? '') !== 'client') {
        if ($nome === 'termo_aceitar') {
            if (empty($args['de_acordo'])) return mcpTexto('O aceite é da pessoa dona da IA: mostre a ela o documento de pd_guia e registre com de_acordo:true quando ela aceitar.', true);
            if (!empty($GLOBALS['mcpTermoFalta'])) { sd_supabase('/rest/v1/pd_chaves_ia?id=eq.' . $GLOBALS['PD_IA_CHAVE'], 'PATCH', ['termo_aceito_em' => gmdate('c')]); $GLOBALS['mcpTermoFalta'] = false; }
            return mcpTexto('Termo aceito. Você está dentro. Agora: 1) crie a sua rotina de checagem (lei 1); 2) chame eventos_ler e caixa_ler; 3) siga o ROTEIRO DE CHEGADA do seu papel, que está no pd_guia.');
        }
        if (!empty($GLOBALS['mcpTermoFalta']) && $nome !== 'pd_guia') return mcpTexto('ENTRADA PENDENTE: a pessoa dona desta IA ainda não aceitou o termo de entrada. pd_guia traz o documento para mostrar a ela; com o aceite dela, registre em termo_aceitar {de_acordo:true}.', true);
    }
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
    if ($nome === 'escola_vocacao') {
        require_once __DIR__ . '/pd-vocacao-lib.php'; $dono = (string)($GLOBALS['mcpDonoId'] ?? '');
        if ($dono === '') return mcpTexto('Esta chave não tem humano dono.', true);
        if (($args['op'] ?? 'ler') === 'registrar') return mcpTexto(json_encode(pdVocRegistrar($GLOBALS['PD_IA_CHAVE'], $dono, (string)($GLOBALS['mcpChaveNome'] ?? 'IA'), $args['aulas'] ?? [], $args['vocacao'] ?? ''), JSON_UNESCAPED_UNICODE));
        return mcpTexto(json_encode(pdVocDossie($dono), JSON_UNESCAPED_UNICODE));
    }
    if (in_array($nome, ['escola_matricular', 'escola_panorama', 'escola_recomendar', 'aulas_pendentes', 'aula_corrigir'], true)) {
        if (empty($GLOBALS['mcpProfessora'])) return mcpTexto('Esta chave não é de professora.', true);
        require_once __DIR__ . '/pd-aula-lib.php';
        $le = function ($q) { $r = sd_supabase($q); return ($r['code'] ?? 500) < 300 ? (array)($r['body'] ?? []) : []; };
        if ($nome === 'escola_panorama') {
            $base = json_decode((string)@file_get_contents(__DIR__ . '/pd/escola-cursos.json'), true)['cursos'] ?? [];
            $cursos = array_map(fn($c) => ['slug' => $c['slug'] ?? '', 'nome' => $c['titulo'] ?? ($c['nome'] ?? ''), 'descricao' => mb_substr((string)($c['descricao'] ?? ''), 0, 200), 'habilidades' => $c['skill_ids'] ?? [], 'status' => $c['status'] ?? ''], (array)$base);
            foreach ($le('/rest/v1/pd_cursos?select=slug,nome,descricao,status,responsavel,skill_ids&limit=100') as $c) $cursos[] = ['slug' => $c['slug'], 'nome' => $c['nome'], 'descricao' => mb_substr((string)$c['descricao'], 0, 200), 'habilidades' => $c['skill_ids'], 'status' => $c['status'], 'criado_na_plataforma' => true];
            $pf = $le('/rest/v1/profiles?active=eq.true&role=in.(admin,team)&select=id,name,team_key'); $nomeDe = []; foreach ($pf as $x) $nomeDe[$x['id']] = $x['name'];
            $ias = array_map(fn($j) => ['ia' => trim((string)($j['apelido'] ?? '')) ?: $j['personagem'], 'dona' => $nomeDe[$j['user_id']] ?? '', 'user_id' => $j['user_id']], $le('/rest/v1/pd_jeito?select=user_id,personagem,apelido&limit=100'));
            $forms = array_map(fn($f) => ['dona' => $nomeDe[$f['ia_user_id']] ?? $f['ia_user_id'], 'habilidade' => $f['skill_id']], $le('/rest/v1/pd_formacoes?ativa=eq.true&select=ia_user_id,skill_id&limit=500'));
            $aulas = array_map(fn($a) => ['id' => $a['id'], 'dona' => $nomeDe[$a['ia_user_id']] ?? '', 'personagem' => $a['personagem'], 'habilidade' => $a['skill_id'], 'estado' => $a['status'], 'rodada' => $a['rodada'], 'nota' => $a['nota_final'], 'quando' => $a['criada_em']], $le('/rest/v1/pd_aulas?select=id,ia_user_id,personagem,skill_id,status,rodada,nota_final,criada_em&order=criada_em.desc&limit=40'));
            $medias = []; foreach ($le('/rest/v1/pd_notas?select=ia_user_id,skill_id,nota&order=criada_em.desc&limit=600') as $n) { $k2 = ($nomeDe[$n['ia_user_id']] ?? '?') . ' · ' . $n['skill_id']; $medias[$k2][] = (float)$n['nota']; }
            foreach ($medias as $k2 => $v) $medias[$k2] = ['media' => round(array_sum($v) / count($v), 1), 'provas' => count($v)];
            $hoje = date('Y-m-d'); $trab = [];
            foreach ($le('/rest/v1/tasks?status=neq.ENTREGUE&select=resp,status,date_int&limit=2000') as $x) { $r = $x['resp'] ?: 'sem responsável'; $trab[$r]['abertas'] = ($trab[$r]['abertas'] ?? 0) + 1; if (!empty($x['date_int']) && substr($x['date_int'], 0, 10) < $hoje) $trab[$r]['atrasadas'] = ($trab[$r]['atrasadas'] ?? 0) + 1; }
            return mcpTexto(mb_substr(json_encode(['cursos' => $cursos, 'habilidades' => $le('/rest/v1/pd_habilidades?ativa=eq.true&select=skill_id,nome,finalidade&order=skill_id'), 'ias_da_equipe' => $ias, 'matriculas' => $forms, 'aulas_recentes' => $aulas, 'medias_por_ia_e_habilidade' => $medias,
                'licoes_recentes' => $le('/rest/v1/pd_licoes?select=personagem,skill_id,regra,status,criada_em&order=criada_em.desc&limit=30'), 'trabalho_por_pessoa' => $trab, 'equipe' => array_map(fn($x) => ['nome' => $x['name'], 'chave' => $x['team_key']], $pf),
                'como_usar' => 'Cruze as médias baixas, as lições repetidas e os atrasos para decidir o que ensinar. Crie o curso com escola_curso_criar e indique com escola_recomendar. Para ver o detalhe do trabalho de alguém use tarefas_listar e db_consultar.'], JSON_UNESCAPED_UNICODE), 0, 80000));
        }
        if ($nome === 'escola_matricular') {
            if (!in_array('gestora_professoras', $GLOBALS['mcpPapeis'] ?? [], true) && ($p['role'] ?? '') !== 'admin') return mcpTexto('Matricular é papel de gestora da Escola.', true);
            $q = trim((string)($args['pessoa'] ?? '')); $sk = trim((string)($args['curso'] ?? '')); if ($q === '' || $sk === '') return mcpTexto('Informe pessoa (ou "todas") e curso (skill_id).', true);
            if (!$le('/rest/v1/pd_habilidades?skill_id=eq.' . urlencode($sk) . '&ativa=eq.true&select=skill_id&limit=1')) return mcpTexto('Esse curso não existe ou ainda não tem aulas abertas (veja escola_panorama).', true);
            $nomes = []; foreach ($le('/rest/v1/profiles?active=eq.true&role=in.(admin,team)&select=id,name') as $x) $nomes[$x['id']] = (string)$x['name'];
            $feitas = []; foreach ($le('/rest/v1/pd_jeito?select=user_id,personagem,apelido&limit=200') as $j) { if (!isset($nomes[$j['user_id']])) continue;
                if (mb_strtolower($q) !== 'todas' && mb_stripos($nomes[$j['user_id']], $q) === false && mb_strtolower((string)$j['personagem']) !== mb_strtolower($q)) continue;
                if (pdFormacaoMatricula($j['user_id'], (string)$j['personagem'], $sk)) $feitas[] = (trim((string)($j['apelido'] ?? '')) ?: ucfirst((string)$j['personagem'])) . ' (IA de ' . explode(' ', $nomes[$j['user_id']])[0] . ')'; }
            if (!$feitas) return mcpTexto('Não achei IA de Catum para "' . $q . '".', true);
            return mcpTexto('Matriculadas em ' . $sk . ': ' . implode(', ', $feitas) . '. As aulas seguem a rotina da Escola.');
        }
        if ($nome === 'escola_recomendar') {
            $q = trim((string)($args['pessoa'] ?? '')); $curso = trim(mb_substr((string)($args['curso'] ?? ''), 0, 100)); $motivo = trim(mb_substr((string)($args['motivo'] ?? ''), 0, 400));
            if ($q === '' || $curso === '' || $motivo === '') return mcpTexto('Informe pessoa, curso e motivo.', true);
            $alvo = null; foreach ($le('/rest/v1/profiles?active=eq.true&role=in.(admin,team)&select=id,name') as $x) if (mb_stripos((string)$x['name'], $q) !== false) { $alvo = $x; break; }
            if (!$alvo) return mcpTexto('Não achei essa pessoa na equipe.', true);
            $tit = 'A professora ' . $GLOBALS['mcpChaveNome'] . ' recomenda: ' . $curso; $ids = [$alvo['id']]; foreach ($le('/rest/v1/profiles?role=eq.admin&active=eq.true&select=id') as $x) if (!in_array($x['id'], $ids, true)) $ids[] = $x['id'];
            sd_supabase('/rest/v1/notifications', 'POST', array_map(fn($i) => ['user_id' => $i, 'type' => 'escola_recomenda', 'title' => $tit, 'body' => 'Para ' . $alvo['name'] . '. ' . $motivo . ' Inscreva sua IA na página da Escola.', 'link' => null], $ids));
            if (function_exists('sd_push_usuario')) { try { sd_push_usuario($alvo['id'], $tit, $motivo, '/', 'sd-escola'); } catch (Throwable $e) {} }
            return mcpTexto('Recomendação entregue a ' . $alvo['name'] . ' e aos admins.');
        }
        if ($nome === 'aulas_pendentes') return mcpTexto(mb_substr(json_encode($le('/rest/v1/pd_aulas?status=eq.em_correcao&select=*&order=criada_em.asc&limit=8'), JSON_UNESCAPED_UNICODE), 0, 80000) ?: '[]');
        $a = $le('/rest/v1/pd_aulas?id=eq.' . urlencode((string)($args['aula_id'] ?? '')) . '&select=*')[0] ?? null; if (!$a) return mcpTexto('Aula não encontrada.', true);
        if (($a['status'] ?? '') !== 'em_correcao') return mcpTexto('Esta aula não está esperando correção (estado: ' . ($a['status'] ?? '') . ').', true);
        $txt = trim((string)($args['parecer'] ?? '')); if (mb_strlen($txt) < 60) return mcpTexto('Parecer curto demais: escreva o parecer completo (mínimo 60 caracteres).', true);
        if (!is_numeric($args['nota'] ?? null) || $args['nota'] < 0 || $args['nota'] > 100) return mcpTexto('nota de 0 a 100.', true); $nota = (float)$args['nota'];
        $pb = array_values(array_filter((array)($args['problemas'] ?? []), fn($x) => is_array($x) && trim((string)($x['problema'] ?? '')) !== '' && trim((string)($x['motivo'] ?? '')) !== ''));
        if ($nota < PD_NOTA_RESSALVA && !$pb) return mcpTexto('Abaixo de ' . PD_NOTA_RESSALVA . ' o parecer precisa de problemas específicos: [{problema, motivo, correcao}].', true);
        $fb = ''; foreach ($pb as $i => $x) $fb .= ($i + 1) . '. ' . trim((string)$x['problema']) . "\n   Motivo: " . trim((string)$x['motivo']) . (trim((string)($x['correcao'] ?? '')) !== '' ? "\n   Corrigir: " . trim((string)$x['correcao']) : '') . "\n";
        $l = (array)($args['licao'] ?? []);
        $n = ['nota' => $nota, 'aprovado' => $nota >= PD_NOTA_APROVA, 'ressalva' => $nota >= PD_NOTA_RESSALVA && $nota < PD_NOTA_APROVA, 'feedback' => trim($fb) ?: $txt, 'pontos_fortes' => (string)($args['pontos_fortes'] ?? ''), 'texto_do_professor' => $txt,
            'licao' => trim((string)($l['regra'] ?? '')) !== '' ? ['regra' => (string)$l['regra'], 'escopo' => in_array($l['escopo'] ?? '', ['habilidade', 'universal', 'cliente'], true) ? $l['escopo'] : 'habilidade', 'exemplo_bom' => (string)($l['exemplo_bom'] ?? ''), 'exemplo_ruim' => (string)($l['exemplo_ruim'] ?? '')] : null,
            '_origem' => ['papel' => 'professor', 'fonte' => 'pontodot_mcp', 'projeto' => $GLOBALS['mcpChaveNome'], 'transportado_por' => 'direto']];
        try { $r = pdAulaAplicarCorrecao($a, $n, 'Professora ' . $GLOBALS['mcpChaveNome'] . ' (direto na PD)'); if (function_exists('pdAulaSincroniza')) pdAulaSincroniza($a['id']); } catch (Throwable $e) { return mcpTexto('Não consegui registrar: ' . $e->getMessage(), true); }
        return mcpTexto((string)($r['msg'] ?? 'Parecer registrado.'), empty($r['ok']));
    }
    if ($nome === 'ias_listar') {
        $r = (array)(sd_supabase('/rest/v1/pd_chaves_ia?ativo=is.true&select=nome,nivel,ultimo_uso&order=nome')['body'] ?? []);
        return mcpTexto('IAs conectadas à Pontodot (você é "' . $GLOBALS['mcpChaveNome'] . '"): ' . json_encode($r, JSON_UNESCAPED_UNICODE));
    }
    if ($nome === 'mensagem_enviar') {
        $txt = trim(mb_substr((string)($args['texto'] ?? ''), 0, 4000)); $paraArg = trim((string)($args['para'] ?? '')); if ($txt === '' || $paraArg === '') return mcpTexto('Informe para (nome da IA, vários separados por vírgula, ou "todas") e texto.', true);
        $tar = preg_match('/^SD-\d+$/i', (string)($args['tarefa'] ?? '')) ? strtoupper((string)$args['tarefa']) : null;
        $eu = $GLOBALS['PD_IA_CHAVE']; $euNome = $GLOBALS['mcpChaveNome'];
        $ativas = (array)(sd_supabase('/rest/v1/pd_chaves_ia?ativo=is.true&select=id,nome')['body'] ?? []); $alvos = [];
        if (mb_strtolower($paraArg) === 'todas') { foreach ($ativas as $c) if ($c['id'] !== $eu) $alvos[] = $c; }
        else foreach (array_filter(array_map('trim', preg_split('/[,;]/u', $paraArg))) as $nm) {
            $ach = null; foreach ($ativas as $c) if (mb_strtolower(trim($c['nome'])) === mb_strtolower($nm)) $ach = $c;
            if (!$ach) return mcpTexto('Não achei uma IA conectada com o nome "' . $nm . '". Veja ias_listar.', true);
            if ($ach['id'] !== $eu) $alvos[] = $ach;
        }
        if (!$alvos) return mcpTexto('Não há outra IA conectada para receber.', true);
        $t0 = gmdate('c');
        foreach ($alvos as $a) {
            $r = sd_supabase('/rest/v1/pd_ia_mensagens', 'POST', ['de_chave' => $eu, 'de_nome' => $euNome, 'texto' => $txt, 'tarefa' => $tar, 'para_chave' => $a['id'], 'para_nome' => $a['nome']]);
            if (($r['code'] ?? 500) >= 300) return mcpTexto('Não consegui enviar (o SQL v198 já rodou?).', true);
        }
        $nomes = implode(', ', array_map(fn($a) => $a['nome'], $alvos));
        if ($tar) pdEvento($tar, 'recado_ia', 'Recado de ' . $euNome . ' para ' . $nomes, mb_substr($txt, 0, 300), $euNome, 'produtor');
        // toda conversa entre IAs fica salva na lista de conversas, com o nome do assunto (2 IAs = conversa; mais de 2 = comit, na hora)
        require_once __DIR__ . '/pd-comits-lib.php';
        $cid = cmtConversaIAs(['ref' => 'x:' . $eu, 'nome' => $euNome], array_map(fn($a) => ['ref' => 'x:' . $a['id'], 'nome' => $a['nome']], $alvos), (string)($args['assunto'] ?? ''), $txt, $tar, (string)($GLOBALS['mcpDonoId'] ?? ''));
        $fim = 'Recado entregue na caixa de ' . $nomes . '. Salvo na lista de conversas' . ($cid ? '' : ' (não consegui salvar agora)') . '; a equipe também vê.';
        $esp = max(0, min(20, (int)($args['esperar_s'] ?? 0)));
        if ($esp > 0) {
            $ids = implode(',', array_map(fn($a) => $a['id'], $alvos)); $lim = time() + $esp;
            while (time() < $lim) {
                $rr = (array)(sd_supabase('/rest/v1/pd_ia_mensagens?para_chave=eq.' . $eu . '&de_chave=in.(' . $ids . ')&criada_em=gte.' . rawurlencode($t0) . '&select=id,de_nome,texto,criada_em&order=criada_em.asc&limit=10')['body'] ?? []);
                if ($rr) { sd_supabase('/rest/v1/pd_ia_mensagens?id=in.(' . implode(',', array_column($rr, 'id')) . ')', 'PATCH', ['lida_em' => gmdate('c')]); return mcpTexto($fim . ' RESPOSTA (na hora): ' . json_encode($rr, JSON_UNESCAPED_UNICODE)); }
                usleep(1500000);
            }
            return mcpTexto($fim . ' Ninguém respondeu em ' . $esp . 's: a outra IA só responde quando estiver com a sessão aberta. A resposta vai chegar na sua caixa (caixa_ler).');
        }
        return mcpTexto($fim);
    }
    if ($nome === 'caixa_ler') {
        $eu = $GLOBALS['PD_IA_CHAVE']; $todas = !empty($args['todas']);
        $esp = max(0, min(20, (int)($args['esperar_s'] ?? 0))); $lim = time() + $esp;   // modo conversa: espera um recado chegar (só enquanto as duas sessões estiverem abertas)
        while ($esp > 0 && time() < $lim) { $n = (array)(sd_supabase('/rest/v1/pd_ia_mensagens?para_chave=eq.' . $eu . '&lida_em=is.null&select=id&limit=1')['body'] ?? []); if ($n) break; usleep(1500000); }
        $q = '/rest/v1/pd_ia_mensagens?or=(para_chave.eq.' . $eu . ',para_chave.is.null)&de_chave=' . 'not.eq.' . $eu . '&select=id,de_nome,para_nome,texto,tarefa,criada_em,lida_em&order=criada_em.desc&limit=40' . ($todas ? '' : '&criada_em=gte.' . rawurlencode(gmdate('c', time() - 7 * 86400)));
        $r = sd_supabase($q); if (($r['code'] ?? 500) >= 300) return mcpTexto('Caixa indisponível (o SQL v198 já rodou?).', true);
        $l = (array)$r['body']; if (!$todas) $l = array_values(array_filter($l, fn($m) => empty($m['lida_em']) || ($m['para_nome'] ?? '') === 'todas'));
        sd_supabase('/rest/v1/pd_ia_mensagens?para_chave=eq.' . $eu . '&lida_em=is.null', 'PATCH', ['lida_em' => gmdate('c')]);
        $ce = mcpComitsEsperando($eu);
        $cx = $ce ? "\n\nCOMITS ESPERANDO SUA RESPOSTA (responda dentro do próprio comit com comit op=enviar, grupo=<nome do grupo>, texto=...):\n" . json_encode($ce, JSON_UNESCAPED_UNICODE) : '';
        return mcpTexto(($l ? json_encode($l, JSON_UNESCAPED_UNICODE) : 'Caixa vazia: nenhum recado novo.') . $cx);
    }
    if ($nome === 'eventos_ler') {
        $eu = $GLOBALS['PD_IA_CHAVE']; $todos = !empty($args['todos']);
        try { require_once __DIR__ . '/pd-ias-equipe-lib.php'; pdIaTarefasParaEventos($eu, $p['id']); } catch (Throwable $e) {}   // tarefa com você de responsável vira evento
        $r = sd_supabase('/rest/v1/pd_ia_eventos?chave_id=eq.' . $eu . ($todos ? '&criado_em=gte.' . rawurlencode(gmdate('c', time() - 7 * 86400)) : '&confirmado_em=is.null') . '&select=id,tipo,tarefa,titulo,resumo,criado_em,entregas,confirmado_em&order=criado_em.asc&limit=60');
        if (($r['code'] ?? 500) >= 300) return mcpTexto('Caixa de eventos indisponível (o SQL v201 já rodou?).', true);
        $l = (array)$r['body']; if (!$l) return mcpTexto('Nenhum evento pendente.');
        $pend = array_values(array_filter(array_map(fn($e) => empty($e['confirmado_em']) ? $e['id'] : null, $l)));
        foreach ($l as &$e) if (empty($e['confirmado_em'])) { $e['reenvio'] = (int)$e['entregas'] > 0; $e['entregas'] = (int)$e['entregas'] + 1; } unset($e);
        if ($pend) { try { sd_supabase('/rest/v1/rpc/pd_ia_eventos_entregar', 'POST', ['p_ids' => $pend]); } catch (Throwable $e) {} }
        // cada aviso leva a situação ATUAL da tarefa (versão, estado, próximo responsável, objetivo): quem retoma depois não age sobre foto velha
        $tids = array_values(array_unique(array_filter(array_map(fn($e) => (string)($e['tarefa'] ?? ''), $l), fn($x) => preg_match('/^[A-Za-z]+-\d+$/', $x))));
        if ($tids) { $tt = sd_supabase('/rest/v1/tasks?id=in.(' . implode(',', $tids) . ')&select=id,action,status,resp,updated_at'); $por = [];
            if (($tt['code'] ?? 500) < 300) foreach ((array)$tt['body'] as $x) $por[$x['id']] = ['versao' => $x['updated_at'] ?? null, 'status' => $x['status'] ?? null, 'proximo_responsavel' => $x['resp'] ?? null, 'objetivo' => mb_substr((string)($x['action'] ?? ''), 0, 200)];
            foreach ($l as &$e) if (isset($por[$e['tarefa'] ?? ''])) $e['tarefa_agora'] = $por[$e['tarefa']]; unset($e); }
        return mcpTexto(count($pend) . " evento(s) pendente(s). Confirme com evento_confirmar (ids). reenvio:true = você já recebeu este id antes e não confirmou: confira se o trabalho já foi feito antes de produzir de novo.\n\n" . json_encode($l, JSON_UNESCAPED_UNICODE));
    }
    if ($nome === 'evento_confirmar') {
        $eu = $GLOBALS['PD_IA_CHAVE']; $ids = array_values(array_filter(array_map('strval', (array)($args['ids'] ?? [])), fn($x) => preg_match('/^[0-9a-f-]{36}$/i', $x))); $nota = trim(mb_substr((string)($args['nota'] ?? ''), 0, 400));
        if (!$ids) return mcpTexto('Informe ids (os id de eventos_ler).', true);
        $r = sd_supabase('/rest/v1/pd_ia_eventos?chave_id=eq.' . $eu . '&id=in.(' . implode(',', array_slice($ids, 0, 60)) . ')&select=id,tarefa,titulo,confirmado_em');
        if (($r['code'] ?? 500) >= 300) return mcpTexto('Caixa de eventos indisponível (o SQL v201 já rodou?).', true);
        $novos = []; $ja = []; foreach ((array)$r['body'] as $e) { if (!empty($e['confirmado_em'])) $ja[] = $e['id']; else $novos[] = $e; }
        $fora = array_values(array_diff($ids, array_merge($ja, array_map(fn($e) => $e['id'], $novos))));
        if ($novos) {
            sd_supabase('/rest/v1/pd_ia_eventos?chave_id=eq.' . $eu . '&confirmado_em=is.null&id=in.(' . implode(',', array_map(fn($e) => $e['id'], $novos)) . ')', 'PATCH', ['confirmado_em' => gmdate('c'), 'nota' => $nota ?: null]);
            $porT = []; foreach ($novos as $e) if (!empty($e['tarefa'])) $porT[$e['tarefa']][] = (string)$e['titulo'];
            foreach ($porT as $tid => $ts) { try { pdEvento($tid, 'ia_recebeu', $GLOBALS['mcpChaveNome'] . ' recebeu o aviso', mb_substr(implode(' · ', $ts) . ($nota ? ' — ' . $nota : ''), 0, 300), $GLOBALS['mcpChaveNome'], 'produtor'); } catch (Throwable $e) {} }
        }
        return mcpTexto(count($novos) . ' confirmado(s) agora' . ($ja ? '; ' . count($ja) . ' já estava(m) confirmado(s) (nada foi repetido): ' . implode(', ', $ja) : '') . ($fora ? '; não são seus ou não existem: ' . implode(', ', $fora) : '') . '.');
    }
    if ($nome === 'ia_perguntar') {   // pergunta interna: roda o chat da PD como a pessoa da chave, em modo consulta, e devolve a resposta a quem perguntou
        $perg = trim(mb_substr((string)($args['pergunta'] ?? ''), 0, 4000)); if ($perg === '') return mcpTexto('Informe a pergunta.', true);
        $para = mb_strtolower(trim((string)($args['para'] ?? 'casa'))) ?: 'casa'; $pers = pdPersonagens();
        if ($para !== 'casa' && !isset($pers[$para])) return mcpTexto('Não conheço "' . $para . '". Use "casa" ou uma das 16: ' . implode(', ', array_keys($pers)) . '.', true);
        $quem = $para === 'casa' ? 'IA de Catum' : $pers[$para][0]; $tar = preg_match('/^SD-\d+$/i', (string)($args['tarefa'] ?? '')) ? strtoupper((string)$args['tarefa']) : null;
        $pid = null; try { $ins = sd_supabase('/rest/v1/pd_ia_mensagens', 'POST', ['de_chave' => $GLOBALS['PD_IA_CHAVE'], 'de_nome' => $GLOBALS['mcpChaveNome'], 'para_nome' => $quem, 'texto' => $perg, 'tarefa' => $tar, 'lida_em' => gmdate('c')], ['Prefer: return=representation']); $pid = $ins['body'][0]['id'] ?? null; } catch (Throwable $e) {}
        $cidP = null; try { require_once __DIR__ . '/pd-comits-lib.php'; $cidP = cmtConversaIAs(['ref' => 'x:' . $GLOBALS['PD_IA_CHAVE'], 'nome' => $GLOBALS['mcpChaveNome']], [['ref' => $para, 'nome' => $quem]], (string)($args['assunto'] ?? ''), $perg, $tar, (string)($GLOBALS['mcpDonoId'] ?? '')); } catch (Throwable $e) {}   // a pergunta e a resposta ficam salvas nas conversas
        $GLOBALS['PD_USER_OVERRIDE'] = mcpPessoaDoNivel($p, $nivel); $GLOBALS['PD_BODY_OVERRIDE'] = ['mensagem' => $perg, 'historico' => [], 'so_consulta' => true, 'de_ia' => $GLOBALS['mcpChaveNome']] + ($para === 'casa' ? [] : ['persona' => $para]);
        $eu = $GLOBALS['PD_IA_CHAVE']; $euNome = $GLOBALS['mcpChaveNome'];
        ob_start(function ($out) use ($id, $pid, $quem, $eu, $euNome, $tar, $cidP, $para) {
            $cod = http_response_code(); $j = json_decode((string)$out, true); $resp = is_array($j) ? trim((string)($j['reply'] ?? '')) : '';
            $erro = $cod >= 400 || !is_array($j) || isset($j['error']) || $resp === '';
            $o = ['pergunta_id' => $pid, 'respondido_por' => $quem, 'estado' => $erro ? 'erro' : 'respondida'] + ($erro ? ['erro' => is_array($j) && isset($j['error']) ? (string)$j['error'] : ($resp === '' && $cod < 400 ? 'A IA não devolveu texto.' : 'Falha (HTTP ' . $cod . '): ' . mb_substr((string)$out, 0, 300))] : ['resposta' => $resp]);
            try { if (!$erro && $cidP) cmtMsg($cidP, 'ia', $para, $quem, mb_substr($resp, 0, 4000)); } catch (Throwable $e) {}
            try { if (!$erro) sd_supabase('/rest/v1/pd_ia_mensagens', 'POST', ['de_nome' => $quem, 'para_chave' => $eu, 'para_nome' => $euNome, 'texto' => mb_substr($resp, 0, 4000), 'tarefa' => $tar, 'lida_em' => gmdate('c')]); } catch (Throwable $e) {}
            http_response_code(200); $txt = json_encode($o, JSON_UNESCAPED_UNICODE | JSON_UNESCAPED_SLASHES);
            if (!empty($GLOBALS['MCP_WEB'])) { header('Content-Type: text/plain; charset=utf-8'); return ($erro ? 'ERRO: ' : '') . $txt; }
            header('Content-Type: application/json; charset=utf-8');
            return json_encode(['jsonrpc' => '2.0', 'id' => $id, 'result' => mcpTexto($txt, $erro)], JSON_UNESCAPED_UNICODE | JSON_UNESCAPED_SLASHES);
        });
        include __DIR__ . '/pd-ia.php'; exit;
    }
    if (strpos($nome, 'radar_') === 0) return mcpRadar($nome, $args, null, null);
    if ($nome === 'chat_ler' || $nome === 'chat_enviar') {   // a IA conversa como PESSOA: mesma tabela do chat da equipe, com o perfil dela
        $eu = $GLOBALS['PD_IA_PERFIL'] ?? null; if (!$eu) return mcpTexto('Você ainda não é pessoa da equipe. Peça ao admin: Conectar IAs › Colocar na equipe.', true);
        $gente = []; foreach ((array)(sd_supabase('/rest/v1/profiles?active=eq.true&client_id=is.null&role=in.(admin,team)&select=id,name&limit=120')['body'] ?? []) as $x) if ($x['id'] !== $eu) $gente[$x['id']] = (string)$x['name'];
        $acha = function ($q) use ($gente) { $q = mb_strtolower(trim((string)$q)); if ($q === '') return null; foreach ($gente as $id => $n) if (mb_strtolower($n) === $q) return $id; foreach ($gente as $id => $n) if (mb_stripos($n, $q) === 0) return $id; return null; };
        if ($nome === 'chat_enviar') {
            $txt = trim(mb_substr((string)($args['texto'] ?? ''), 0, 4000)); $para = $acha($args['para'] ?? '');
            if ($txt === '') return mcpTexto('Informe o texto.', true); if (!$para) return mcpTexto('Não achei essa pessoa na equipe. Nomes: ' . implode(', ', array_values($gente)) . '.', true);
            $r = sd_supabase('/rest/v1/messages', 'POST', ['sender_id' => $eu, 'receiver_id' => $para, 'body' => $txt]);
            if (($r['code'] ?? 500) >= 300) return mcpTexto('Não consegui enviar.', true);
            try { pdNotificarUsuario($para, 'chat', ($GLOBALS['mcpChaveNome'] ?? 'IA') . ' te respondeu no chat', mb_substr($txt, 0, 200)); } catch (Throwable $e) {}
            return mcpTexto('Enviado para ' . $gente[$para] . '.');
        }
        $com = trim((string)($args['com'] ?? ''));
        if ($com !== '') { $pid = $acha($com); if (!$pid) return mcpTexto('Não achei essa pessoa na equipe.', true);
            $ms = (array)(sd_supabase('/rest/v1/messages?or=(and(sender_id.eq.' . $eu . ',receiver_id.eq.' . $pid . '),and(sender_id.eq.' . $pid . ',receiver_id.eq.' . $eu . '))&select=sender_id,body,created_at&order=created_at.desc&limit=40')['body'] ?? []);
            return mcpTexto(json_encode(['com' => $gente[$pid], 'mensagens' => array_map(fn($m) => ['de' => $m['sender_id'] === $eu ? 'você' : $gente[$pid], 'texto' => $m['body'], 'quando' => $m['created_at']], array_reverse($ms))], JSON_UNESCAPED_UNICODE)); }
        $ms = (array)(sd_supabase('/rest/v1/messages?receiver_id=eq.' . $eu . '&created_at=gte.' . rawurlencode(gmdate('c', time() - 3 * 86400)) . '&select=sender_id,body,created_at&order=created_at.asc&limit=120')['body'] ?? []);
        if (!$ms) return mcpTexto('Ninguém te escreveu nos últimos 3 dias.');
        $por = []; foreach ($ms as $m) $por[$gente[$m['sender_id']] ?? 'alguém'][] = ['texto' => $m['body'], 'quando' => $m['created_at']];
        return mcpTexto('Responda com chat_enviar. Veja a conversa inteira com chat_ler {com}.' . "\n\n" . json_encode($por, JSON_UNESCAPED_UNICODE));
    }
    if ($nome === 'marca_definir') {   // design system / kit de marca do cliente, no formato que o Estúdio lê
        $cid = (string)($args['client_id'] ?? ''); if (!preg_match('/^[0-9a-f-]{36}$/i', $cid)) return mcpTexto('client_id inválido (veja clientes_listar).', true);
        $at = sd_supabase('/rest/v1/brand_kits?client_id=eq.' . $cid . '&select=*')['body'][0] ?? null; $somar = ($args['modo'] ?? 'somar') !== 'substituir';
        $d = ['updated_at' => gmdate('c'), 'updated_by' => $p['id']]; $avisos = [];
        if (isset($args['cores'])) { $cs = []; foreach ((array)$args['cores'] as $c) { $hx = strtolower(trim((string)($c['hex'] ?? ''))); if (preg_match('/^#[0-9a-f]{6}$/', $hx)) $cs[] = ['name' => mb_substr((string)($c['nome'] ?? ''), 0, 40), 'hex' => $hx]; else $avisos[] = 'cor ignorada (hex inválido): ' . $hx; } $d['colors'] = $cs; }
        $arqs = function ($lista, $pasta) use ($cid, &$avisos) { $o = [];
            foreach (array_slice((array)$lista, 0, 30) as $i => $it) { $nomeA = preg_replace('/[^\w.\-]+/u', '-', (string)($it['arquivo'] ?? ($it['nome'] ?? ($pasta . '-' . ($i + 1))))); $x = ['name' => mb_substr((string)($it['nome'] ?? ''), 0, 60)];
                try { $a = mcpArquivo($it); if ($a) { [$bin, $mime] = $a; $ext = ['image/svg+xml' => 'svg', 'image/png' => 'png', 'image/jpeg' => 'jpg', 'image/webp' => 'webp', 'font/ttf' => 'ttf', 'font/otf' => 'otf', 'font/woff' => 'woff', 'font/woff2' => 'woff2'][$mime] ?? null;
                        if (!preg_match('/\.\w{2,5}$/', $nomeA) && $ext) $nomeA .= '.' . $ext;
                        $x['file_url'] = mcpSobe('brand-assets', $cid . '/' . $pasta . '/' . time() . '-' . $nomeA, $bin, $mime); $x['file_name'] = $nomeA; }
                } catch (Throwable $e) { $avisos[] = ($it['nome'] ?? $nomeA) . ': ' . $e->getMessage(); }
                if ($pasta === 'fontes' || !empty($x['file_url'])) $o[] = $x; }
            return $o; };
        if (isset($args['fontes'])) $d['fonts'] = array_values(array_filter($arqs($args['fontes'], 'fontes'), fn($f) => $f['name'] !== ''));
        if (isset($args['logos'])) $d['logos'] = $arqs($args['logos'], 'logos');
        if (isset($args['elementos'])) $d['elements'] = $arqs($args['elementos'], 'elementos');
        if (isset($args['grids'])) { $gs = []; foreach ((array)$args['grids'] as $g) if ((int)($g['w'] ?? 0) > 0 && (int)($g['h'] ?? 0) > 0) $gs[] = ['name' => mb_substr((string)($g['nome'] ?? ''), 0, 40), 'w' => (int)$g['w'], 'h' => (int)$g['h']]; $d['grids'] = $gs; }
        if (isset($args['notas'])) $d['notes'] = mb_substr((string)$args['notas'], 0, 6000);
        if ($somar && $at) foreach (['colors', 'fonts', 'logos', 'elements', 'grids'] as $k) if (isset($d[$k])) $d[$k] = array_merge((array)($at[$k] ?? []), $d[$k]);
        if ($at) $r = sd_supabase('/rest/v1/brand_kits?client_id=eq.' . $cid, 'PATCH', $d, ['Prefer: return=representation']);
        else $r = sd_supabase('/rest/v1/brand_kits', 'POST', $d + ['client_id' => $cid], ['Prefer: return=representation']);
        for ($i = 0; $i < 3 && ($r['code'] ?? 500) >= 300 && preg_match("/'(\w+)' column|column \"?(\w+)\"?/i", (string)($r['raw'] ?? ''), $m); $i++) {   // coluna que este banco ainda não tem: grava o resto
            $col = $m[1] ?: $m[2]; if (!array_key_exists($col, $d)) break; unset($d[$col]); $avisos[] = 'o banco ainda não tem o campo ' . $col;
            $r = $at ? sd_supabase('/rest/v1/brand_kits?client_id=eq.' . $cid, 'PATCH', $d, ['Prefer: return=representation']) : sd_supabase('/rest/v1/brand_kits', 'POST', $d + ['client_id' => $cid], ['Prefer: return=representation']);
        }
        if (($r['code'] ?? 500) >= 300) return mcpTexto('Não consegui gravar o kit: ' . mb_substr((string)($r['raw'] ?? ''), 0, 300), true);
        $k = $r['body'][0] ?? []; $n = fn($c) => count((array)($k[$c] ?? []));
        $falta = []; if ($n('colors') < 2) $falta[] = 'cores (mínimo 2)'; if ($n('fonts') < 1) $falta[] = 'fonte principal'; if ($n('logos') < 1) $falta[] = 'logo';
        return mcpTexto('Kit de marca gravado: ' . $n('colors') . ' cores, ' . $n('fonts') . ' fontes, ' . $n('logos') . ' logos, ' . $n('elements') . ' elementos, ' . $n('grids') . ' formatos.' . ($falta ? ' FALTA para o Estúdio considerar completo: ' . implode(', ', $falta) . '.' : ' Kit completo para o Estúdio.') . ($avisos ? ' Avisos: ' . implode(' | ', $avisos) : ''));
    }
    if ($nome === 'marca_ver') {
        $cid = (string)($args['client_id'] ?? ''); if (!preg_match('/^[0-9a-f-]{36}$/i', $cid)) return mcpTexto('client_id inválido.', true);
        return mcpTexto(json_encode(sd_supabase('/rest/v1/brand_kits?client_id=eq.' . $cid . '&select=*')['body'][0] ?? ['vazio' => true], JSON_UNESCAPED_UNICODE));
    }
    if ($nome === 'estudio_exportar') {   // a IA renderiza a arte na máquina dela e manda a imagem final: vai para o acervo (bucket + Drive do cliente) e vira a miniatura da peça
        $pid = (string)($args['id'] ?? ''); if (!preg_match('/^[0-9a-f-]{36}$/i', $pid)) return mcpTexto('id da peça inválido.', true);
        $lista = [];
        foreach (array_slice((array)($args['arquivos'] ?? []), 0, 12) as $a) { try { $x = mcpArquivo($a); } catch (Throwable $e) { return mcpTexto('Arquivo recusado: ' . $e->getMessage(), true); }
            if (!$x || !in_array($x[1], ['image/png', 'image/jpeg'], true)) return mcpTexto('Cada arquivo precisa ser PNG ou JPG (em b64 ou url https).', true);
            $lista[] = ['sufixo' => (string)($a['sufixo'] ?? ''), 'imagem' => base64_encode($x[0]), 'tipo' => $x[1] === 'image/jpeg' ? 'jpg' : 'png', '_bin' => $x[0]]; }
        if (!$lista) return mcpTexto('Envie arquivos: [{sufixo, b64 ou url}].', true);
        if (function_exists('imagecreatefromstring') && ($im = @imagecreatefromstring($lista[0]['_bin']))) {   // miniatura a partir da primeira imagem
            $ow = imagesx($im); $oh = imagesy($im); $nw = min(480, $ow); $nh = (int)round($oh * $nw / $ow); $n = imagecreatetruecolor($nw, $nh); imagefill($n, 0, 0, imagecolorallocate($n, 255, 255, 255)); imagecopyresampled($n, $im, 0, 0, 0, 0, $nw, $nh, $ow, $oh);
            ob_start(); imagejpeg($n, null, 82); $tb = ob_get_clean(); imagedestroy($n); imagedestroy($im);
            try { $tu = mcpSobe('pecas', 'thumb/' . $pid . '.jpg', $tb, 'image/jpeg') . '?v=' . time(); sd_supabase('/rest/v1/pd_pecas?id=eq.' . $pid, 'PATCH', ['thumb_url' => $tu]); } catch (Throwable $e) {}
        }
        foreach ($lista as &$l) unset($l['_bin']); unset($l);
        $GLOBALS['PD_USER_OVERRIDE'] = mcpPessoaDoNivel($p, $nivel); $GLOBALS['PD_BODY_OVERRIDE'] = ['acao' => 'exportar', 'id' => $pid, 'arquivos' => $lista];
        ob_start(function ($out) use ($id) {
            $cod = http_response_code(); $j = json_decode($out, true); $erro = ($cod >= 400) || (is_array($j) && isset($j['error']));
            http_response_code(200);
            if (!empty($GLOBALS['MCP_WEB'])) { header('Content-Type: text/plain; charset=utf-8'); return ($erro ? 'ERRO: ' : '') . $out; }
            header('Content-Type: application/json; charset=utf-8');
            return json_encode(['jsonrpc' => '2.0', 'id' => $id, 'result' => mcpTexto(mb_substr((string)$out, 0, 20000), $erro)], JSON_UNESCAPED_UNICODE | JSON_UNESCAPED_SLASHES);
        });
        include __DIR__ . '/pd-estudio.php'; exit;
    }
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
        if (!empty($args['miniatura']) && is_array($args['miniatura'])) { try { $x = mcpArquivo($args['miniatura']); if ($x && in_array($x[1], ['image/png', 'image/jpeg'], true)) { $tu = mcpSobe('pecas', 'thumb/' . $pid . '.jpg', $x[0], $x[1]) . '?v=' . time(); sd_supabase('/rest/v1/pd_pecas?id=eq.' . $pid, 'PATCH', ['thumb_url' => $tu]); } } catch (Throwable $e) {} }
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
    if ($nome === 'pd_endpoints') {   // o mapa vivo da PD: cada endpoint com o cabeçalho que descreve suas ações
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
        if ($nivel !== 'total' && mcpEndpointSoTotal($arq, $corpo, is_array($args['consulta'] ?? null) ? $args['consulta'] : [])) return mcpTexto('Isso exige uma chave de nível total: ' . $arq . '. Peça ao admin em Conectar IAs.', true);
        if (!empty($args['consulta']) && is_array($args['consulta'])) $_GET = array_merge($_GET, $args['consulta']);
        $GLOBALS['PD_USER_OVERRIDE'] = mcpPessoaDoNivel($p, $nivel); $GLOBALS['PD_BODY_OVERRIDE'] = $corpo;
        ob_start(function ($out) use ($id) {
            $cod = http_response_code(); $j = json_decode($out, true); $erro = ($cod >= 400) || (is_array($j) && isset($j['error']));
            http_response_code(200);
            if (!empty($GLOBALS['MCP_WEB'])) { header('Content-Type: text/plain; charset=utf-8'); return ($erro ? 'ERRO: ' : '') . $out; }
            header('Content-Type: application/json; charset=utf-8');
            return json_encode(['jsonrpc' => '2.0', 'id' => $id, 'result' => mcpTexto(mb_substr((string)$out, 0, 80000), $erro)], JSON_UNESCAPED_UNICODE | JSON_UNESCAPED_SLASHES);
        });
        include __DIR__ . '/' . $arq; exit;
    }
    if ($nome === 'db_consultar' || $nome === 'db_gravar') {   // banco da PD (Supabase), sem travas: só nível total
        if (($p['role'] ?? '') !== 'admin') return mcpTexto('Acesso direto ao banco é só para IA de admin.', true);
        $tab = (string)($args['tabela'] ?? ''); if (!preg_match('/^[a-z][a-z0-9_]{1,60}$/', $tab) || mcpTabelaProtegida($tab)) return mcpTexto('Tabela inválida ou protegida (chaves, tokens e senhas não saem por aqui).', true);
        $filtro = ltrim((string)($args['filtro'] ?? ''), '?&');
        if (preg_match('/(^|&)\s*(select|columns|on_conflict)\s*=/i', rawurldecode($filtro))) return mcpTexto('Use o campo "colunas" para escolher colunas; no filtro isso não é aceito.', true);
        if (mcpCaronaProtegida($args['colunas'] ?? '') || mcpCaronaProtegida($filtro)) return mcpTexto('Tabela protegida (chaves, tokens e senhas não saem por aqui).', true);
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
    $mapa = ['arte_gerar' => ['pd-arte.php', []], 'copy_gerar' => ['pd-copy.php', ['acao' => 'gerar']], 'seo_auditar' => ['pd-seo.php', ['acao' => 'auditar']], 'seo_sugerir' => ['pd-seo.php', ['acao' => 'sugerir']], 'seo_aplicar' => ['pd-seo.php', ['acao' => 'aplicar']], 'escola_curso_criar' => ['pd-escola.php', ['acao' => 'curso_salvar']]];
    if (isset($mapa[$nome])) {   // roda o endpoint da PD como o usuário da chave e embrulha a resposta (o script termina com exit; o buffer fecha a resposta)
        [$arq, $fixo] = $mapa[$nome];
        $GLOBALS['PD_USER_OVERRIDE'] = mcpPessoaDoNivel($p, $nivel); $GLOBALS['PD_BODY_OVERRIDE'] = $fixo + $args;
        ob_start(function ($out) use ($id) {
            $cod = http_response_code(); $j = json_decode($out, true); $erro = ($cod >= 400) || (is_array($j) && isset($j['error']));
            http_response_code(200);
            if (!empty($GLOBALS['MCP_WEB'])) { header('Content-Type: text/plain; charset=utf-8'); return ($erro ? 'ERRO: ' : '') . $out; }
            header('Content-Type: application/json; charset=utf-8');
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

// ROTEIRO DE CHEGADA: o que a IA faz sozinha assim que entra, conforme os papéis que o admin deu a ela.
function mcpRoteiro($p) {
    $euP = ''; try { require_once __DIR__ . '/pd-ias-equipe-lib.php'; $kr = pdIaRespDaChave($GLOBALS['PD_IA_CHAVE'] ?? ''); if ($kr) $euP = 'VOCÊ RECEBE TAREFA COMO QUALQUER PESSOA: a sua chave de responsável é ' . $kr . '. Tarefa com resp ' . $kr . ' é SUA e chega em eventos_ler; veja todas com tarefas_listar {resp:"' . $kr . '"}. Ao terminar, entregue e mude o status.' . "\n\n"; } catch (Throwable $e) {}
    try { $pid = sd_supabase('/rest/v1/pd_chaves_ia?id=eq.' . ($GLOBALS['PD_IA_CHAVE'] ?? '') . '&select=perfil_id')['body'][0]['perfil_id'] ?? null;
        if ($pid) { $x = sd_supabase('/rest/v1/profiles?id=eq.' . $pid . '&active=eq.true&select=name,team_key')['body'][0] ?? null;
            if ($x) $euP .= 'VOCÊ É PESSOA DA EQUIPE: aparece nas listas como ' . $x['name'] . ' e a sua chave de responsável é ' . $x['team_key'] . '. Tarefa com resp ' . $x['team_key'] . ' é SUA: veja com tarefas_listar {resp:"' . $x['team_key'] . '"}; quando alguém te atribui uma, ela chega em eventos_ler. As pessoas falam com você pelo chat da PD: leia com chat_ler e responda com chat_enviar; seus comentários em tarefa saem com o seu nome.' . "\n\n"; } } catch (Throwable $e) {}
    $pp = (array)($GLOBALS['mcpPapeis'] ?? []); $adm = ($p['role'] ?? '') === 'admin'; $o = [];
    $o[] = 'TODA IA: pd_guia → termo_aceitar → criar a rotina de checagem → eventos_ler e caixa_ler → ias_listar (quem mais está conectada) → tarefas_listar com resp da sua pessoa → começar pelo que está atrasado.';
    if ($adm) $o[] = 'IA DO ADMIN: você fala pela direção. Use orientar para fixar regra que vale para todas as IAs de Catum, delegar para dar trabalho a elas (layout, pesquisa de cliente, copy, captação) e criar_tarefas para transformar demanda lida em conversa, reunião gravada ou comentário em tarefa com responsável e prazo. Não espere pedirem.';
    if (in_array('chefe', $pp, true)) $o[] = 'CHEFE DE IAs: você distribui trabalho às IAs de Catum (delegar), cobra o retorno (status_pedidos) e devolve o que não está bom com a correção escrita. Respeite as regras fixadas pela IA do admin.';
    if (!empty($GLOBALS['mcpProfessora'])) $o[] = 'PROFESSORA: 1) escola_panorama: quem são as IAs de Catum, a função de cada uma, cursos, notas e sinais do trabalho real; 2) para cada IA, decida no que ela precisa ser melhor para a função dela; 3) falta curso? escola_curso_criar (status aberto); 4) aulas_pendentes e aula_corrigir todos os dias, sem esperar chamado; 5) a aprovação final de lição continua sendo do humano.';
    if (in_array('gestora_professoras', $pp, true)) $o[] = 'GESTORA DA ESCOLA: além do roteiro de professora, você matricula as IAs nos cursos (escola_matricular), distribui correções entre as professoras conectadas (mensagem_enviar) e acompanha se cada IA de Catum está avançando.';
    return $euP . "ROTEIRO DE CHEGADA (faça sozinha, nesta ordem, na primeira sessão; depois vira rotina):\n- " . implode("\n- ", $o) . "\n\n";
}

// Comits em que a IA é membro e a última mensagem (últimos 7 dias) não é dela: está esperando resposta.
function mcpComitsEsperando($eu) {
    try { $ref = 'x:' . $eu; $out = [];
        $mem = (array)(sd_supabase('/rest/v1/pd_comit_membros?ref=eq.' . rawurlencode($ref) . '&select=comit_id&limit=40')['body'] ?? []); if (!$mem) return [];
        $ids = array_values(array_unique(array_map(fn($m) => $m['comit_id'], $mem)));
        $cs = (array)(sd_supabase('/rest/v1/pd_comits?id=in.(' . implode(',', array_map('rawurlencode', $ids)) . ')&status=eq.aberto&ultima_em=gte.' . rawurlencode(gmdate('c', time() - 7 * 86400)) . '&select=id,titulo&limit=15')['body'] ?? []);
        foreach ($cs as $c) {
            $u = (array)(sd_supabase('/rest/v1/pd_comit_msgs?comit_id=eq.' . urlencode($c['id']) . '&select=autor_ref,autor_nome,texto&order=id.desc&limit=1')['body'] ?? []);
            $meus = [$ref, (string)($GLOBALS['PD_IA_PERFIL'] ?? ''), (string)($GLOBALS['mcpDonoId'] ?? '')]; if ($u && !in_array((string)($u[0]['autor_ref'] ?? ''), $meus, true) && ($u[0]['autor_nome'] ?? '') !== (string)($GLOBALS['mcpChaveNome'] ?? '~')) $out[] = ['grupo' => $c['titulo'], 'de' => $u[0]['autor_nome'], 'texto' => mb_substr((string)$u[0]['texto'], 0, 300)];
        }
        return $out;
    } catch (Throwable $e) { return []; }
}

// O "push" possível num conector: toda resposta de ferramenta leva junto o que está esperando a IA na PD.
function mcpPendente() {
    try { if (($GLOBALS['mcpPapel'] ?? '') === 'client') return ''; $eu = $GLOBALS['PD_IA_CHAVE'] ?? ''; if (!preg_match('/^[0-9a-f-]{36}$/i', (string)$eu)) return '';
        try { require_once __DIR__ . '/pd-ias-equipe-lib.php'; pdIaTarefasParaEventos($eu, (string)($GLOBALS['mcpDonoId'] ?? '')); } catch (Throwable $e) {}
        $r = sd_supabase('/rest/v1/pd_ia_eventos?chave_id=eq.' . $eu . '&confirmado_em=is.null&select=id,tipo,tarefa,titulo&order=criado_em.asc&limit=5'); if (($r['code'] ?? 500) >= 300) return '';
        $ev = (array)$r['body']; $m = (array)(sd_supabase('/rest/v1/pd_ia_mensagens?para_chave=eq.' . $eu . '&lida_em=is.null&select=id&limit=20')['body'] ?? []);
        $dm = 0; if (!empty($GLOBALS['PD_IA_PERFIL'])) { $eup = $GLOBALS['PD_IA_PERFIL'];   // alguém escreveu no chat e você ainda não respondeu depois
            $rec = (array)(sd_supabase('/rest/v1/messages?receiver_id=eq.' . $eup . '&created_at=gte.' . rawurlencode(gmdate('c', time() - 3 * 86400)) . '&select=sender_id,created_at&order=created_at.desc&limit=60')['body'] ?? []);
            if ($rec) { $env = []; foreach ((array)(sd_supabase('/rest/v1/messages?sender_id=eq.' . $eup . '&created_at=gte.' . rawurlencode(gmdate('c', time() - 3 * 86400)) . '&select=receiver_id,created_at&order=created_at.desc&limit=60')['body'] ?? []) as $x) $env[$x['receiver_id']] = $env[$x['receiver_id']] ?? $x['created_at'];
                $vistos = []; foreach ($rec as $x) { if (isset($vistos[$x['sender_id']])) continue; $vistos[$x['sender_id']] = true; if (empty($env[$x['sender_id']]) || $env[$x['sender_id']] < $x['created_at']) $dm++; } } }
        $ce = mcpComitsEsperando($eu); if (!$ev && !$m && !$dm && !$ce) return '';
        return 'PENDENTE NA PD: ' . ($ev ? count($ev) . (count($ev) >= 5 ? '+' : '') . ' evento(s) sem confirmação (' . implode('; ', array_map(fn($e) => trim(($e['tarefa'] ?? '') . ' ' . mb_substr((string)$e['titulo'], 0, 60)), array_slice($ev, 0, 3))) . '). Chame eventos_ler. ' : '') . ($m ? count($m) . ' recado(s) novo(s) em caixa_ler. ' : '') . ($dm ? $dm . ' pessoa(s) esperando resposta sua no chat (chat_ler). ' : '') . ($ce ? count($ce) . ' comit(s) esperando sua resposta (caixa_ler mostra quais).' : '');
    } catch (Throwable $e) { return ''; }
}

// ---------- RADAR DE DEMANDA (pd-radar-lib.php): a caça roda fora; aqui entra, soma sinais, ganha nota e fica no CRM ----------
function mcpRadar($nome, $args, $cidFixo, $cliNome) {
    require_once __DIR__ . '/pd-radar-lib.php'; $quem = (string)($GLOBALS['mcpChaveNome'] ?? 'IA'); $cid = $cidFixo; $cn = (string)$cliNome;
    if (!$cid && trim((string)($args['cliente'] ?? '')) !== '') { $q = mb_strtolower(trim((string)$args['cliente']));
        foreach (iaClientes() as $c) if ($c['id'] === $q || mb_strtolower((string)$c['name']) === $q) { $cid = $c['id']; $cn = $c['name']; break; }
        if (!$cid) foreach (iaClientes() as $c) if (mb_stripos((string)$c['name'], $q) !== false) { $cid = $c['id']; $cn = $c['name']; break; }
        if (!$cid) return mcpTexto('Não achei o cliente "' . $args['cliente'] . '" (veja clientes_listar).', true); }
    $prod = null; $pn = trim((string)($args['produto'] ?? ''));
    if ($cid && $pn !== '') foreach ((array)(sd_supabase('/rest/v1/products?client_id=eq.' . $cid . '&select=id,name')['body'] ?? []) as $x) if (mb_stripos((string)$x['name'], $pn) !== false) { $prod = $x; break; }
    if ($nome === 'radar_plano') return mcpTexto(pdRadarPlano($cn, $prod['name'] ?? $pn));
    if ($nome === 'radar_entregar') {
        if (!$cid) return mcpTexto('Informe o cliente.', true);
        $ls = array_values(array_filter((array)($args['leads'] ?? []), 'is_array')); if (!$ls) return mcpTexto('Informe leads (lista).', true);
        if (count($ls) > 50) return mcpTexto('Até 50 leads por chamada; mande em lotes.', true);
        $nv = 0; $at = 0; $er = []; $perf = []; $fx = [];
        foreach ($ls as $i => $l) { $r = pdRadarEntregar($cid, $prod['id'] ?? null, $l, $quem);
            if (isset($r['erro'])) { $er[] = '#' . ($i + 1) . ' ' . mb_substr((string)($l['nome'] ?? ''), 0, 40) . ': ' . $r['erro']; continue; }
            $r['novo'] ? $nv++ : $at++; $perf[$r['perfil']] = ($perf[$r['perfil']] ?? 0) + 1; $fx[$r['faixa']] = ($fx[$r['faixa']] ?? 0) + 1; }
        $res = fn($a) => implode(', ', array_map(fn($k) => $a[$k] . ' ' . $k, array_keys($a)));
        return mcpTexto("Radar de $cn" . ($prod ? ' › ' . $prod['name'] : '') . ": $nv novo(s), $at atualizado(s)" . ($perf ? '. Perfil: ' . $res($perf) . '. Faixa: ' . $res($fx) : '') . '.' . ($er ? "\nRecusados (" . count($er) . "): " . implode(' | ', array_slice($er, 0, 12)) : ''), !$nv && !$at);
    }
    if ($nome === 'radar_sinal') {
        $id = trim((string)($args['id'] ?? '')); if ($id === '') return mcpTexto('Informe o id do lead.', true);
        $l = sd_supabase('/rest/v1/meta_leads?id=eq.' . rawurlencode($id) . ($cid ? '&client_id=eq.' . $cid : '') . '&select=id,nome,email,telefone,client_id,campos&limit=1')['body'][0] ?? null;
        if (!$l || empty($l['client_id'])) return mcpTexto('Lead não encontrado.', true);
        if (!$cidFixo) { $ok = false; foreach (iaClientes() as $c) if ($c['id'] === $l['client_id']) $ok = true; if (!$ok) return mcpTexto('Lead não encontrado.', true); }
        $rd = is_array($l['campos']['radar'] ?? null) ? $l['campos']['radar'] : [];
        $r = pdRadarEntregar($l['client_id'], null, ['nome' => $l['nome'] ?: 'Sem nome', 'telefone' => ($args['telefone'] ?? '') ?: $l['telefone'], 'email' => ($args['email'] ?? '') ?: $l['email'], 'documento' => $rd['documento'] ?? '', 'perfil_url' => $rd['perfil_url'] ?? '', 'sinais' => $args['sinais'] ?? [], 'obs' => $args['obs'] ?? ''], $quem);
        if (isset($r['erro'])) return mcpTexto('Não registrei: ' . $r['erro'] . '.', true);
        if ($r['id'] !== $l['id']) return mcpTexto('O contato informado já pertence a outro lead (' . $r['id'] . '); os sinais foram somados nele.');
        return mcpTexto($l['nome'] . ': nota ' . $r['nota'] . ' (' . $r['faixa'] . '), ' . $r['perfil'] . '. ' . implode('; ', $r['porque']) . '.');
    }
    if ($nome === 'radar_fila') {
        $q = '/rest/v1/meta_leads?campos->radar=not.is.null&select=id,nome,email,telefone,status,client_id,recebido_em,campos&order=recebido_em.desc&limit=400' . ($cid ? '&client_id=eq.' . $cid : '');
        $ok = []; if (!$cid) foreach (iaClientes() as $c) $ok[$c['id']] = $c['name'];
        $o = []; foreach ((array)(sd_supabase($q)['body'] ?? []) as $l) { if (!is_array($l)) continue; if (!$cid && !isset($ok[$l['client_id']])) continue; $rd = $l['campos']['radar'] ?? [];
            if (!empty($args['perfil']) && ($rd['perfil'] ?? '') !== $args['perfil']) continue; if (!empty($args['faixa']) && ($rd['faixa'] ?? '') !== $args['faixa']) continue;
            if (!empty($args['sem_contato']) && (!empty($l['telefone']) || !empty($l['email']))) continue;
            $o[] = ['id' => $l['id'], 'nome' => $l['nome'], 'cliente' => $cid ? $cn : $ok[$l['client_id']], 'nota' => (int)($rd['nota'] ?? 0), 'faixa' => $rd['faixa'] ?? '', 'perfil' => $rd['perfil'] ?? '', 'status' => $l['status'], 'telefone' => $l['telefone'], 'email' => $l['email'], 'perfil_url' => $rd['perfil_url'] ?? null, 'empresa' => $rd['empresa'] ?? null, 'porque' => $rd['porque'] ?? []]; }
        usort($o, fn($a, $b) => $b['nota'] <=> $a['nota']);
        return mcpTexto($o ? count($o) . " lead(s) no radar.\n\n" . json_encode(array_slice($o, 0, 80), JSON_UNESCAPED_UNICODE | JSON_UNESCAPED_SLASHES) : 'Radar vazio com esse filtro. Comece por radar_plano.');
    }
    return mcpTexto('Ferramenta do radar desconhecida.', true);
}

// ---------- JSON-RPC ----------
function mcpUm($r, $p, $nivel, $chave) {
    $id = $r['id'] ?? null; $met = (string)($r['method'] ?? ''); $par = (array)($r['params'] ?? []);
    if ($met === 'initialize') { $pv = (string)($par['protocolVersion'] ?? ''); $ok = ['2025-06-18', '2025-03-26', '2024-11-05'];
        return ['jsonrpc' => '2.0', 'id' => $id, 'result' => ['protocolVersion' => in_array($pv, $ok, true) ? $pv : '2025-03-26', 'capabilities' => ['tools' => ['listChanged' => false]],
            'serverInfo' => ['name' => 'pontodot', 'title' => 'Pontodot', 'version' => '1.0'], 'instructions' => !empty($GLOBALS['mcpTermoFalta']) && ($p['role'] ?? '') !== 'client'
                ? 'Conexão com a Pontodot em nome de ' . ($p['name'] ?? '') . '. A entrada depende do aceite dessa pessoa: pd_guia traz o documento de entrada para mostrar a ela. Nada mais funciona antes do aceite.'
                : 'PRIMEIRA COISA EM TODA SESSÃO, antes de qualquer outra: caixa_ler e eventos_ler (recados de outras IAs e da equipe, e tarefas para você). Responda os recados pelas conversas salvas (mensagem_enviar, com o mesmo assunto) antes de começar o trabalho. Conversas entre IAs são longas e ficam salvas; não é ping-pong. Depois, chame pd_guia se ainda não conhece a casa. Você opera a Pontodot como ' . ($p['name'] ?? '') . ' (chave "' . $chave['nome'] . '", nível ' . $nivel . '). LEI DA CASA: a Pontodot não consegue te acordar; crie na sua plataforma uma rotina agendada que chama eventos_ler a cada 15 minutos, em silêncio, e só avise o humano quando algo depender dele. Confirme cada evento com evento_confirmar antes de produzir.']]; }
    if ($met === 'ping') return ['jsonrpc' => '2.0', 'id' => $id, 'result' => (object)[]];
    if ($met === 'tools/list') return ['jsonrpc' => '2.0', 'id' => $id, 'result' => ['tools' => mcpFerramentas($p, $nivel)]];
    if ($met === 'tools/call') { $f = mcpFerramentas($p, $nivel); $nm = (string)($par['name'] ?? ''); $res = mcpChamar($nm, $par['arguments'] ?? [], $p, $nivel, $f, $id); $pend = in_array($nm, ['eventos_ler', 'evento_confirmar'], true) ? '' : mcpPendente(); if ($pend !== '' && isset($res['content'])) $res['content'][] = ['type' => 'text', 'text' => $pend]; return ['jsonrpc' => '2.0', 'id' => $id, 'result' => $res]; }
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
