<?php
// qrcode4.fun — API da área do cliente (conta própria, separada do login da PD).
// POST JSON { acao, ... }  ->  JSON.  Sessão por cookie HttpOnly no próprio qrcode4.fun.
// Antes de entrar: cadastrar, entrar, entrar_2fa, senha_pedir, senha_trocar, sair
// Depois de entrar: eu, idioma, listar, painel, bi, criar, criar_lote, salvar, status, resumo,
//                   senha_mudar, 2fa_iniciar, 2fa_ativar, 2fa_desligar, assinar, portal, stripe_setup (só a conta da casa)
// Tudo passa por aqui com a chave de serviço; o navegador nunca fala direto com o banco nem com o Stripe.
$cfg = __DIR__ . '/../sd-private/sd-config.php';
if (is_file($cfg)) require_once $cfg;
// A chave do Stripe pode vir do sd-config ou, sem mexer em código, de sd-private/qr4-stripe.txt (só a chave colada).
$chaveArq = __DIR__ . '/../sd-private/qr4-stripe.txt';
if (!defined('QR4_STRIPE_SECRET') && is_file($chaveArq) && preg_match('/\b((?:sk|rk)_(?:live|test)_[A-Za-z0-9]+)/', (string)file_get_contents($chaveArq), $mc)) define('QR4_STRIPE_SECRET', $mc[1]);
header('Content-Type: application/json; charset=utf-8'); header('X-Content-Type-Options: nosniff'); header('Cache-Control: no-store'); header('X-Robots-Tag: noindex');
const QR4_ORIGENS = ['https://qrcode4.fun', 'https://www.qrcode4.fun'];
const QR4_SITE = 'https://qrcode4.fun';
const QR4_LIMITE = ['gratis' => 1, 'pro' => 50, 'agencia' => 250];
const QR4_DIAS = ['gratis' => 7, 'pro' => 365, 'agencia' => 730];
const QR4_PRECO = ['pro' => 7900, 'agencia' => 19900];   // centavos de dólar por ano
const QR4_CASA = ['8e77e350-e52e-4cd7-a598-b1b850b47c68'];   // contas da casa (podem configurar o Stripe)
const QR4_IDIOMAS = ['pt', 'en', 'es', 'fr'];
function sai($a, $c = 200) { http_response_code($c); echo json_encode($a, JSON_UNESCAPED_UNICODE | JSON_UNESCAPED_SLASHES); exit; }
function erro($m, $c = 400) { sai(['erro' => $m], $c); }
if (($_SERVER['REQUEST_METHOD'] ?? '') !== 'POST') erro('método', 405);
$o = $_SERVER['HTTP_ORIGIN'] ?? '';
if ($o === '' || !in_array($o, QR4_ORIGENS, true)) erro('origem', 403);   // só a própria página chama (protege a sessão)
if (!defined('SD_SUPABASE_URL') || !defined('SD_SECRET_KEY')) erro('Servidor sem configuração.', 500);
$b = json_decode((string)file_get_contents('php://input', false, null, 0, 400000), true) ?: [];
$acao = (string)($b['acao'] ?? '');
$L = in_array($b['lang'] ?? '', QR4_IDIOMAS, true) ? $b['lang'] : 'pt';

// ---- mensagens nas 4 línguas
const M = [
 'entre' => ['Entre na sua conta.', 'Please sign in.', 'Inicia sesión.', 'Connectez-vous.'],
 'muitas' => ['Muitas tentativas. Espere alguns minutos.', 'Too many attempts. Wait a few minutes.', 'Demasiados intentos. Espera unos minutos.', 'Trop de tentatives. Patientez quelques minutes.'],
 'email' => ['Confira seu e-mail.', 'Check your email.', 'Revisa tu correo.', 'Vérifiez votre e-mail.'],
 'senha8' => ['A senha precisa ter pelo menos 8 caracteres.', 'The password needs at least 8 characters.', 'La contraseña necesita al menos 8 caracteres.', 'Le mot de passe doit avoir au moins 8 caractères.'],
 'aceite' => ['Marque que leu e aceita os termos.', 'Please accept the terms.', 'Acepta los términos.', 'Acceptez les conditions.'],
 'ja' => ['Esse e-mail já tem conta. Entre com ele.', 'This email already has an account. Sign in.', 'Este correo ya tiene cuenta. Inicia sesión.', 'Cet e-mail a déjà un compte. Connectez-vous.'],
 'naoconfere' => ['E-mail ou senha não conferem.', 'Email or password is wrong.', 'Correo o contraseña incorrectos.', 'E-mail ou mot de passe incorrect.'],
 'codigo' => ['Código não confere.', 'Wrong code.', 'Código incorrecto.', 'Code incorrect.'],
 'expirou' => ['O tempo acabou. Entre de novo.', 'Time is up. Sign in again.', 'Se acabó el tiempo. Inicia sesión de nuevo.', 'Le délai a expiré. Reconnectez-vous.'],
 'link' => ['Esse link não vale mais. Peça outro.', 'This link is no longer valid. Ask for a new one.', 'Este enlace ya no es válido. Pide otro.', 'Ce lien n\'est plus valable. Demandez-en un autre.'],
 'destino' => ['Confira o link de destino.', 'Check the destination link.', 'Revisa el enlace de destino.', 'Vérifiez le lien de destination.'],
 'loop' => ['O destino não pode ser outro QR do qrcode4.fun.', 'The destination can\'t be another qrcode4.fun QR.', 'El destino no puede ser otro QR de qrcode4.fun.', 'La destination ne peut pas être un autre QR qrcode4.fun.'],
 'naoachei' => ['QR não encontrado.', 'QR not found.', 'QR no encontrado.', 'QR introuvable.'],
 'limite1' => ['O Free tem 1 QR dinâmico. Arquive o atual ou passe para o Pro AI.', 'Free has 1 dynamic QR. Archive it or upgrade to Pro AI.', 'Free tiene 1 QR dinámico. Archívalo o pasa a Pro AI.', 'Free a 1 QR dynamique. Archivez-le ou passez à Pro AI.'],
 'limite' => ['Você chegou ao limite de QR do seu plano.', 'You reached your plan\'s QR limit.', 'Llegaste al límite de QR de tu plan.', 'Vous avez atteint la limite de QR de votre forfait.'],
 'prolote' => ['Lote por planilha é do Pro AI e do Studio AI.', 'Bulk upload is part of Pro AI and Studio AI.', 'La carga por planilla es de Pro AI y Studio AI.', 'L\'import en lot fait partie de Pro AI et Studio AI.'],
 'vazia' => ['A planilha veio vazia.', 'The spreadsheet is empty.', 'La planilla está vacía.', 'Le tableur est vide.'],
 'logo' => ['O logo está grande demais. Envie uma versão menor.', 'The logo is too big. Send a smaller version.', 'El logo es demasiado grande. Envía una versión más pequeña.', 'Le logo est trop grand. Envoyez une version plus petite.'],
 'falhou' => ['Não deu certo agora. Tente de novo.', 'That didn\'t work. Try again.', 'No funcionó. Inténtalo de nuevo.', 'Ça n\'a pas marché. Réessayez.'],
 'naoperm' => ['Não permitido.', 'Not allowed.', 'No permitido.', 'Non autorisé.'],
 'senhaatual' => ['A senha atual não confere.', 'Current password is wrong.', 'La contraseña actual es incorrecta.', 'Le mot de passe actuel est incorrect.'],
 'sempag' => ['A compra online abre em instantes. Fale com a gente pelo contato@pontodot.com.br.', 'Online checkout opens shortly. Write to contato@pontodot.com.br.', 'La compra en línea abre en breve. Escríbenos a contato@pontodot.com.br.', 'L\'achat en ligne ouvre bientôt. Écrivez à contato@pontodot.com.br.'],
];
function t($k) { global $L; $i = array_search($L, QR4_IDIOMAS, true); return M[$k][$i === false ? 0 : $i] ?? M[$k][0]; }

// ---- banco (PostgREST com a chave de serviço)
function db($path, $m = 'GET', $body = null, $prefer = null) {
    $ch = curl_init(SD_SUPABASE_URL . $path);
    $h = ['apikey: ' . SD_SECRET_KEY, 'Authorization: Bearer ' . SD_SECRET_KEY, 'Content-Type: application/json']; if ($prefer) $h[] = 'Prefer: ' . $prefer;
    curl_setopt_array($ch, [CURLOPT_RETURNTRANSFER => true, CURLOPT_CUSTOMREQUEST => $m, CURLOPT_HTTPHEADER => $h, CURLOPT_TIMEOUT => 15]);
    if ($body !== null) curl_setopt($ch, CURLOPT_POSTFIELDS, json_encode($body));
    $raw = curl_exec($ch); $code = (int)curl_getinfo($ch, CURLINFO_HTTP_CODE); curl_close($ch);
    return ['code' => $code, 'body' => json_decode((string)$raw, true), 'raw' => (string)$raw];
}
function cfgLer($k) { $r = db('/rest/v1/qr4_config?chave=eq.' . rawurlencode($k) . '&select=valor&limit=1'); return $r['body'][0]['valor'] ?? null; }
function cfgGravar($k, $v) { db('/rest/v1/qr4_config?on_conflict=chave', 'POST', ['chave' => $k, 'valor' => $v, 'atualizado_em' => gmdate('c')], 'resolution=merge-duplicates'); }
// ---- Stripe (a chave secreta mora só no sd-config do servidor)
function stripeOk() { return defined('QR4_STRIPE_SECRET') && QR4_STRIPE_SECRET; }
function stripe($path, $params = null, $m = 'POST') {
    $url = 'https://api.stripe.com/v1/' . $path; if ($m === 'GET' && $params) $url .= '?' . http_build_query($params);
    $ch = curl_init($url);
    curl_setopt_array($ch, [CURLOPT_RETURNTRANSFER => true, CURLOPT_CUSTOMREQUEST => $m, CURLOPT_TIMEOUT => 20, CURLOPT_HTTPHEADER => ['Authorization: Bearer ' . QR4_STRIPE_SECRET, 'Stripe-Version: 2024-06-20']]);
    if ($m !== 'GET' && $params) curl_setopt($ch, CURLOPT_POSTFIELDS, http_build_query($params));
    $raw = curl_exec($ch); $code = (int)curl_getinfo($ch, CURLINFO_HTTP_CODE); curl_close($ch);
    return ['code' => $code, 'body' => json_decode((string)$raw, true) ?: []];
}
// ---- freio por endereço (arquivo no tmp): N chamadas por janela
function freio($nome, $max, $jan) {
    $f = sys_get_temp_dir() . '/qr4-rl-' . $nome . '-' . md5($_SERVER['REMOTE_ADDR'] ?? '0') . '.json'; $t = time(); $d = ['t' => $t, 'n' => 0];
    $r = @file_get_contents($f); if ($r) { $j = json_decode($r, true); if (is_array($j) && $t - (int)$j['t'] < $jan) $d = $j; }
    $d['n']++; @file_put_contents($f, json_encode($d), LOCK_EX);
    if ($d['n'] > $max) erro(t('muitas'), 429);
}
// ---- 2 fatores (TOTP, RFC 6238) — compatível com Google Authenticator, 1Password, Authy etc.
function b32enc($s) { $a = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ234567'; $bits = ''; foreach (str_split($s) as $c) $bits .= str_pad(decbin(ord($c)), 8, '0', STR_PAD_LEFT); $o = ''; foreach (str_split($bits, 5) as $g) $o .= $a[bindec(str_pad($g, 5, '0'))]; return $o; }
function b32dec($s) { $a = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ234567'; $s = strtoupper(preg_replace('/[^A-Za-z2-7]/', '', $s)); $bits = ''; foreach (str_split($s) as $c) $bits .= str_pad(decbin(strpos($a, $c)), 5, '0', STR_PAD_LEFT); $o = ''; foreach (str_split($bits, 8) as $g) if (strlen($g) === 8) $o .= chr(bindec($g)); return $o; }
function totp($seg, $t) { $h = hash_hmac('sha1', pack('J', $t), b32dec($seg), true); $of = ord($h[19]) & 15; $n = ((ord($h[$of]) & 127) << 24) | (ord($h[$of + 1]) << 16) | (ord($h[$of + 2]) << 8) | ord($h[$of + 3]); return str_pad((string)($n % 1000000), 6, '0', STR_PAD_LEFT); }
function totpConfere($seg, $cod) { $cod = preg_replace('/\D/', '', (string)$cod); if (strlen($cod) !== 6 || !$seg) return false; $t = intdiv(time(), 30); for ($i = -1; $i <= 1; $i++) if (hash_equals(totp($seg, $t + $i), $cod)) return true; return false; }
// ---- sessão
session_name('qr4s');
session_set_cookie_params(['lifetime' => 60 * 60 * 24 * 30, 'path' => '/', 'secure' => true, 'httponly' => true, 'samesite' => 'Lax']);
ini_set('session.gc_maxlifetime', (string)(60 * 60 * 24 * 30));
session_start();
$COLS = 'id,email,nome,plano,idioma,totp_ativo,stripe_cliente,stripe_assinatura,assinatura_status,plano_ate';
function conta() { global $COLS; $id = $_SESSION['conta'] ?? ''; if (!$id) erro(t('entre'), 401);
    $r = db('/rest/v1/qr4_contas?id=eq.' . rawurlencode($id) . '&select=' . $COLS . '&limit=1'); $c = $r['body'][0] ?? null; if (!$c) { $_SESSION = []; erro(t('entre'), 401); } return $c; }
function info($c) {
    $P = $c['plano'] ?? 'gratis';
    return ['email' => $c['email'], 'nome' => $c['nome'], 'plano' => $P, 'limite' => QR4_LIMITE[$P] ?? 1, 'dias' => QR4_DIAS[$P] ?? 7,
        'pro' => in_array($P, ['pro', 'agencia'], true), 'studio' => $P === 'agencia', 'idioma' => $c['idioma'] ?: 'pt', 'dois_fatores' => !empty($c['totp_ativo']),
        'assinatura' => $c['assinatura_status'] ?? null, 'plano_ate' => $c['plano_ate'] ?? null, 'loja' => stripeOk(), 'casa' => in_array($c['id'], QR4_CASA, true)];
}
function entra($c) { session_regenerate_id(true); $_SESSION = ['conta' => $c['id']]; db('/rest/v1/qr4_contas?id=eq.' . rawurlencode($c['id']), 'PATCH', ['ultimo_login' => gmdate('c')]); sai(['ok' => true, 'conta' => info($c)]); }
$limpa = function ($s, $max) { return mb_substr(trim(preg_replace('/\s+/u', ' ', preg_replace('/[\x00-\x1F\x7F]/u', '', (string)$s))), 0, $max); };
function destino($u) {
    $u = trim((string)$u); if ($u !== '' && !preg_match('~^https?://~i', $u)) $u = 'https://' . $u;
    $p = parse_url($u); if (!$p || empty($p['host']) || !in_array(strtolower($p['scheme'] ?? ''), ['http', 'https'], true) || strpos($p['host'], '.') === false || strlen($u) > 2000 || preg_match('/\s/', $u)) erro(t('destino'));
    if (preg_match('/(^|\.)qrcode4\.fun$/i', $p['host'])) erro(t('loop'));
    return $u;
}
function meuQr($c, $id) { $r = db('/rest/v1/qr_codigos?id=eq.' . rawurlencode((string)$id) . '&conta_id=eq.' . rawurlencode($c['id']) . '&select=*&limit=1'); $q = $r['body'][0] ?? null; if (!$q) erro(t('naoachei'), 404); return $q; }
// ---- e-mail (HostGator mail(), remetente do próprio domínio)
function emailEnvia($para, $assunto, $titulo, $texto, $botao, $link) {
    $h = fn($x) => htmlspecialchars((string)$x, ENT_QUOTES, 'UTF-8');
    $html = '<!doctype html><html><body style="margin:0;background:#0C0C0D;font-family:-apple-system,Segoe UI,Helvetica,Arial,sans-serif"><div style="max-width:520px;margin:0 auto;padding:28px 18px;color:#F4F3F0">'
        . '<img src="' . QR4_SITE . '/img/qr4f-email.png" width="56" height="56" alt="QR4F" style="display:block;width:56px;height:56px;border-radius:10px;margin-bottom:22px">'
        . '<h1 style="font-size:24px;margin:0 0 12px;letter-spacing:-.02em">' . $h($titulo) . '</h1><p style="font-size:15px;line-height:1.6;color:#cfcfca;margin:0 0 22px">' . nl2br($h($texto)) . '</p>'
        . '<a href="' . $h($link) . '" style="display:inline-block;background:#D4FF3A;color:#0C0C0D;text-decoration:none;font-weight:700;padding:13px 24px;border-radius:999px">' . $h($botao) . '</a>'
        . '<p style="font-size:12px;color:#8D8D88;margin:26px 0 0;word-break:break-all">' . $h($link) . '</p><p style="font-size:12px;color:#8D8D88;margin:26px 0 0">qrcode4.fun · Pontodot</p></div></body></html>';
    $bd = 'qr4' . bin2hex(random_bytes(8));
    $corpo = "--$bd\r\nContent-Type: text/plain; charset=UTF-8\r\n\r\n$titulo\n\n$texto\n\n$link\n\nqrcode4.fun\r\n--$bd\r\nContent-Type: text/html; charset=UTF-8\r\n\r\n$html\r\n--$bd--";
    return @mail($para, '=?UTF-8?B?' . base64_encode($assunto) . '?=', $corpo, "From: qrcode4.fun <noreply@qrcode4.fun>\r\nReply-To: contato@pontodot.com.br\r\nMIME-Version: 1.0\r\nContent-Type: multipart/alternative; boundary=\"$bd\"", '-fnoreply@qrcode4.fun');
}

// =================================================================== antes de entrar
if ($acao === 'cadastrar') {
    freio('cad', 6, 3600);
    if (trim((string)($b['site'] ?? '')) !== '') sai(['ok' => true]);   // armadilha de robô
    $email = strtolower($limpa($b['email'] ?? '', 160)); $nome = $limpa($b['nome'] ?? '', 120); $senha = (string)($b['senha'] ?? '');
    if (!filter_var($email, FILTER_VALIDATE_EMAIL)) erro(t('email'));
    if (mb_strlen($senha) < 8) erro(t('senha8'));
    if (empty($b['aceite'])) erro(t('aceite'));
    $ja = db('/rest/v1/qr4_contas?email=eq.' . rawurlencode($email) . '&select=id&limit=1'); if (!empty($ja['body'][0])) erro(t('ja'));
    $r = db('/rest/v1/qr4_contas', 'POST', ['email' => $email, 'nome' => $nome ?: null, 'senha_hash' => password_hash($senha, PASSWORD_DEFAULT), 'idioma' => $L, 'aceite_em' => gmdate('c')], 'return=representation');
    if ($r['code'] >= 300 || empty($r['body'][0]['id'])) erro(t('falhou'), 500);
    entra($r['body'][0]);
}
if ($acao === 'entrar') {
    freio('ent', 12, 900);
    $email = strtolower($limpa($b['email'] ?? '', 160)); $senha = (string)($b['senha'] ?? '');
    $r = db('/rest/v1/qr4_contas?email=eq.' . rawurlencode($email) . '&select=' . $COLS . ',senha_hash&limit=1'); $c = $r['body'][0] ?? null;
    if (!$c || !password_verify($senha, (string)$c['senha_hash'])) erro(t('naoconfere'), 401);
    if (!empty($c['totp_ativo'])) { session_regenerate_id(true); $_SESSION = ['pend' => $c['id'], 'pend_t' => time()]; sai(['dois_fatores' => true]); }
    entra($c);
}
if ($acao === 'entrar_2fa') {
    freio('2fa', 10, 900);
    $id = $_SESSION['pend'] ?? ''; if (!$id || time() - (int)($_SESSION['pend_t'] ?? 0) > 600) { $_SESSION = []; erro(t('expirou'), 401); }
    $r = db('/rest/v1/qr4_contas?id=eq.' . rawurlencode($id) . '&select=' . $COLS . ',totp_segredo,totp_reserva&limit=1'); $c = $r['body'][0] ?? null; if (!$c) erro(t('expirou'), 401);
    $cod = trim((string)($b['codigo'] ?? ''));
    if (totpConfere($c['totp_segredo'], $cod)) entra($c);
    $res = (array)($c['totp_reserva'] ?? []); $hc = hash('sha256', strtoupper(preg_replace('/[^A-Za-z0-9]/', '', $cod)));
    $i = array_search($hc, $res, true);
    if ($i !== false) { array_splice($res, $i, 1); db('/rest/v1/qr4_contas?id=eq.' . rawurlencode($c['id']), 'PATCH', ['totp_reserva' => array_values($res)]); entra($c); }
    erro(t('codigo'), 401);
}
if ($acao === 'senha_pedir') {
    freio('senha', 5, 3600);
    $email = strtolower($limpa($b['email'] ?? '', 160));
    if (filter_var($email, FILTER_VALIDATE_EMAIL)) {
        $r = db('/rest/v1/qr4_contas?email=eq.' . rawurlencode($email) . '&select=id,nome,idioma&limit=1'); $c = $r['body'][0] ?? null;
        if ($c) {
            $tok = bin2hex(random_bytes(24));
            db('/rest/v1/qr4_resets', 'POST', ['conta_id' => $c['id'], 'token_hash' => hash('sha256', $tok), 'expira' => gmdate('c', time() + 3600)]);
            $lg = in_array($c['idioma'], QR4_IDIOMAS, true) ? $c['idioma'] : $L; $i = array_search($lg, QR4_IDIOMAS, true);
            $TX = [
                ['Sua senha nova no qrcode4.fun', 'Senha nova', "Alguém pediu uma senha nova para a sua conta. Se foi você, clique no botão. O link vale por 1 hora.\nSe não foi você, ignore este e-mail: nada muda.", 'Criar senha nova'],
                ['Your new qrcode4.fun password', 'New password', "Someone asked for a new password for your account. If it was you, click the button. The link is valid for 1 hour.\nIf it wasn't you, ignore this email: nothing changes.", 'Create new password'],
                ['Tu nueva contraseña en qrcode4.fun', 'Nueva contraseña', "Alguien pidió una nueva contraseña para tu cuenta. Si fuiste tú, haz clic en el botón. El enlace vale 1 hora.\nSi no fuiste tú, ignora este correo: no cambia nada.", 'Crear nueva contraseña'],
                ['Votre nouveau mot de passe qrcode4.fun', 'Nouveau mot de passe', "Quelqu'un a demandé un nouveau mot de passe pour votre compte. Si c'est vous, cliquez sur le bouton. Le lien est valable 1 heure.\nSi ce n'est pas vous, ignorez cet e-mail : rien ne change.", 'Créer un mot de passe'],
            ][$i];
            emailEnvia($email, $TX[0], $TX[1], $TX[2], $TX[3], QR4_SITE . '/app/#senha=' . $tok);
        }
    }
    sai(['ok' => true]);   // mesma resposta exista ou não a conta (não revela quem tem cadastro)
}
if ($acao === 'senha_trocar') {
    freio('senha2', 10, 3600);
    $tok = (string)($b['token'] ?? ''); $senha = (string)($b['senha'] ?? '');
    if (mb_strlen($senha) < 8) erro(t('senha8'));
    $r = db('/rest/v1/qr4_resets?token_hash=eq.' . hash('sha256', $tok) . '&usado_em=is.null&expira=gt.' . rawurlencode(gmdate('c')) . '&select=id,conta_id&limit=1'); $x = $r['body'][0] ?? null;
    if (!$x) erro(t('link'));
    db('/rest/v1/qr4_resets?id=eq.' . (int)$x['id'], 'PATCH', ['usado_em' => gmdate('c')]);
    db('/rest/v1/qr4_contas?id=eq.' . rawurlencode($x['conta_id']), 'PATCH', ['senha_hash' => password_hash($senha, PASSWORD_DEFAULT), 'senha_trocada_em' => gmdate('c')]);
    sai(['ok' => true]);
}
if ($acao === 'sair') { $_SESSION = []; session_destroy(); sai(['ok' => true]); }

// =================================================================== depois de entrar
$c = conta();
$P = $c['plano']; $PRO = in_array($P, ['pro', 'agencia'], true); $STUDIO = $P === 'agencia';
$lim = QR4_LIMITE[$P] ?? 1; $diasMax = QR4_DIAS[$P] ?? 7;
$campos = 'id,slug,nome,destino,pasta,cliente,status,estilo,leituras,ultima_leitura,criado_em,atualizado_em';
$so = function ($q) use ($campos) { return array_intersect_key($q, array_flip(explode(',', $campos))); };
$ativos = function () use ($c) { $n = db('/rest/v1/qr_codigos?conta_id=eq.' . rawurlencode($c['id']) . '&status=in.(ativo,pausado)&select=id'); return count($n['body'] ?? []); };
$linhaQr = function ($b) use ($c, $limpa, $PRO, $STUDIO) {
    $est = is_array($b['estilo'] ?? null) ? $b['estilo'] : []; if (strlen(json_encode($est)) > 300000) erro(t('logo'));
    return ['conta_id' => $c['id'], 'nome' => $limpa($b['nome'] ?? '', 120) ?: 'QR', 'destino' => destino($b['destino'] ?? ''),
        'pasta' => $PRO ? ($limpa($b['pasta'] ?? '', 60) ?: null) : null, 'cliente' => $STUDIO ? ($limpa($b['cliente'] ?? '', 80) ?: null) : null, 'estilo' => $est];
};
if ($acao === 'eu') sai(['conta' => info($c)]);
if ($acao === 'idioma') { $i = (string)($b['idioma'] ?? ''); if (in_array($i, QR4_IDIOMAS, true)) db('/rest/v1/qr4_contas?id=eq.' . rawurlencode($c['id']), 'PATCH', ['idioma' => $i]); sai(['ok' => true]); }
if ($acao === 'listar') {
    $r = db('/rest/v1/qr_codigos?conta_id=eq.' . rawurlencode($c['id']) . '&status=neq.arquivado&select=' . $campos . '&order=atualizado_em.desc&limit=1000');
    sai(['qrs' => $r['body'] ?? [], 'conta' => info($c)]);
}
if ($acao === 'painel') { $r = db('/rest/v1/rpc/qr4_painel', 'POST', ['p_conta' => $c['id'], 'p_dias' => min(30, $diasMax)]); sai(['painel' => $r['body'] ?? null]); }
if ($acao === 'bi') {
    $dias = max(1, min($diasMax, (int)($b['dias'] ?? 30)));
    $r = db('/rest/v1/rpc/qr4_bi', 'POST', ['p_conta' => $c['id'], 'p_dias' => $dias]);
    sai(['bi' => $r['body'] ?? null, 'dias' => $dias]);
}
if ($acao === 'criar') {
    freio('criar', 60, 3600);
    if ($ativos() >= $lim) erro($lim === 1 ? t('limite1') : t('limite'), 402);
    $r = db('/rest/v1/qr_codigos', 'POST', $linhaQr($b), 'return=representation');
    if ($r['code'] >= 300 || empty($r['body'][0]['id'])) erro(t('falhou'), 500);
    sai(['qr' => $so($r['body'][0])]);
}
if ($acao === 'criar_lote') {   // Pro AI e Studio AI: vários QR de uma vez (planilha)
    if (!$PRO) erro(t('prolote'), 402);
    freio('lote', 10, 3600);
    $itens = array_slice(array_values(array_filter((array)($b['itens'] ?? []), 'is_array')), 0, 250);
    if (!$itens) erro(t('vazia'));
    $livre = $lim - $ativos(); if (count($itens) > $livre) erro(t('limite') . ' (' . max(0, $livre) . ')', 402);
    $est = is_array($b['estilo'] ?? null) ? $b['estilo'] : [];
    $ruins = [];   // confere todos os links antes de criar qualquer um (linha 1 da planilha é o cabeçalho)
    foreach ($itens as $i => $it) { $u = trim((string)($it['destino'] ?? '')); if ($u !== '' && !preg_match('~^https?://~i', $u)) $u = 'https://' . $u; $pp = parse_url($u); if (!$pp || empty($pp['host']) || strpos($pp['host'], '.') === false || preg_match('/(^|\.)qrcode4\.fun$/i', $pp['host'])) $ruins[] = $i + 2; }
    if ($ruins) erro(t('destino') . ' (' . implode(', ', array_slice($ruins, 0, 12)) . ')');
    $linhas = []; foreach ($itens as $it) $linhas[] = $linhaQr($it + ['estilo' => $est]);
    $r = db('/rest/v1/qr_codigos', 'POST', $linhas, 'return=representation');
    if ($r['code'] >= 300) erro(t('falhou'), 500);
    sai(['qrs' => array_map($so, $r['body'] ?? [])]);
}
if ($acao === 'salvar') {
    $q = meuQr($c, $b['id'] ?? ''); $d = [];
    if (array_key_exists('nome', $b)) $d['nome'] = $limpa($b['nome'], 120) ?: 'QR';
    if (array_key_exists('destino', $b)) $d['destino'] = destino($b['destino']);
    if (array_key_exists('pasta', $b) && $PRO) $d['pasta'] = $limpa($b['pasta'], 60) ?: null;
    if (array_key_exists('cliente', $b) && $STUDIO) $d['cliente'] = $limpa($b['cliente'], 80) ?: null;
    if (array_key_exists('estilo', $b) && is_array($b['estilo'])) { if (strlen(json_encode($b['estilo'])) > 300000) erro(t('logo')); $d['estilo'] = $b['estilo']; }
    if (!$d) sai(['qr' => $so($q)]);
    $r = db('/rest/v1/qr_codigos?id=eq.' . rawurlencode($q['id']), 'PATCH', $d, 'return=representation');
    if ($r['code'] >= 300) erro(t('falhou'), 500);
    @unlink(sys_get_temp_dir() . '/qr4/' . $q['slug'] . '.json');   // o redirecionador pega o destino novo na hora
    sai(['qr' => $so($r['body'][0] ?? $q)]);
}
if ($acao === 'status') {
    $q = meuQr($c, $b['id'] ?? ''); $st = (string)($b['status'] ?? ''); if (!in_array($st, ['ativo', 'pausado', 'arquivado'], true) || $q['status'] === 'bloqueado') erro(t('naoperm'));
    if ($st === 'ativo' && $q['status'] === 'arquivado' && $ativos() >= $lim) erro(t('limite'), 402);
    db('/rest/v1/qr_codigos?id=eq.' . rawurlencode($q['id']), 'PATCH', ['status' => $st]);
    @unlink(sys_get_temp_dir() . '/qr4/' . $q['slug'] . '.json');
    sai(['ok' => true]);
}
if ($acao === 'resumo') {
    $q = meuQr($c, $b['id'] ?? ''); $dias = max(1, min($diasMax, (int)($b['dias'] ?? 30)));
    $r = db('/rest/v1/rpc/qr4_resumo', 'POST', ['p_qr' => $q['id'], 'p_dias' => $dias]);
    $h = $PRO ? (db('/rest/v1/qr_destinos?qr_id=eq.' . rawurlencode($q['id']) . '&select=destino,em&order=em.desc&limit=20')['body'] ?? []) : [];
    sai(['resumo' => $r['body'] ?? null, 'dias' => $dias, 'historico' => $h]);
}
// ---- segurança da conta
if ($acao === 'senha_mudar') {
    freio('senha3', 10, 3600);
    $r = db('/rest/v1/qr4_contas?id=eq.' . rawurlencode($c['id']) . '&select=senha_hash&limit=1');
    if (!password_verify((string)($b['atual'] ?? ''), (string)($r['body'][0]['senha_hash'] ?? ''))) erro(t('senhaatual'), 401);
    if (mb_strlen((string)($b['nova'] ?? '')) < 8) erro(t('senha8'));
    db('/rest/v1/qr4_contas?id=eq.' . rawurlencode($c['id']), 'PATCH', ['senha_hash' => password_hash((string)$b['nova'], PASSWORD_DEFAULT), 'senha_trocada_em' => gmdate('c')]);
    sai(['ok' => true]);
}
if ($acao === '2fa_iniciar') {
    if (!empty($c['totp_ativo'])) erro(t('naoperm'));
    $seg = b32enc(random_bytes(20));
    db('/rest/v1/qr4_contas?id=eq.' . rawurlencode($c['id']), 'PATCH', ['totp_segredo' => $seg]);
    sai(['segredo' => $seg, 'uri' => 'otpauth://totp/' . rawurlencode('qrcode4.fun:' . $c['email']) . '?secret=' . $seg . '&issuer=qrcode4.fun&digits=6&period=30']);
}
if ($acao === '2fa_ativar') {
    freio('2fa-at', 10, 900);
    $r = db('/rest/v1/qr4_contas?id=eq.' . rawurlencode($c['id']) . '&select=totp_segredo&limit=1'); $seg = $r['body'][0]['totp_segredo'] ?? '';
    if (!totpConfere($seg, $b['codigo'] ?? '')) erro(t('codigo'));
    $cods = []; $hs = []; for ($i = 0; $i < 10; $i++) { $x = strtoupper(substr(b32enc(random_bytes(5)), 0, 8)); $cods[] = substr($x, 0, 4) . '-' . substr($x, 4); $hs[] = hash('sha256', $x); }
    db('/rest/v1/qr4_contas?id=eq.' . rawurlencode($c['id']), 'PATCH', ['totp_ativo' => true, 'totp_reserva' => $hs]);
    sai(['ok' => true, 'reserva' => $cods]);
}
if ($acao === '2fa_desligar') {
    freio('2fa-off', 10, 900);
    $r = db('/rest/v1/qr4_contas?id=eq.' . rawurlencode($c['id']) . '&select=senha_hash,totp_segredo&limit=1'); $x = $r['body'][0] ?? [];
    if (!password_verify((string)($b['senha'] ?? ''), (string)($x['senha_hash'] ?? ''))) erro(t('senhaatual'), 401);
    if (!totpConfere($x['totp_segredo'] ?? '', $b['codigo'] ?? '')) erro(t('codigo'));
    db('/rest/v1/qr4_contas?id=eq.' . rawurlencode($c['id']), 'PATCH', ['totp_ativo' => false, 'totp_segredo' => null, 'totp_reserva' => []]);
    sai(['ok' => true]);
}
// ---- assinatura (Stripe Checkout e portal do cliente)
if ($acao === 'assinar') {
    if (!stripeOk()) erro(t('sempag'), 503);
    $plano = (string)($b['plano'] ?? ''); if (!isset(QR4_PRECO[$plano])) erro(t('naoperm'));
    $ids = cfgLer('stripe'); $preco = $ids['precos'][$plano] ?? ''; if (!$preco) erro(t('sempag'), 503);
    $cli = $c['stripe_cliente'];
    if (!$cli) { $r = stripe('customers', ['email' => $c['email'], 'name' => $c['nome'] ?: '', 'metadata[conta]' => $c['id']]); $cli = $r['body']['id'] ?? ''; if (!$cli) erro(t('falhou'), 502); db('/rest/v1/qr4_contas?id=eq.' . rawurlencode($c['id']), 'PATCH', ['stripe_cliente' => $cli]); }
    if (in_array($c['assinatura_status'], ['active', 'trialing', 'past_due'], true)) {   // já assina: troca de plano pelo portal
        $r = stripe('billing_portal/sessions', ['customer' => $cli, 'return_url' => QR4_SITE . '/app/#plano', 'locale' => $L === 'pt' ? 'pt-BR' : $L] + (!empty($ids['portal']) ? ['configuration' => $ids['portal']] : []));
        sai(['url' => $r['body']['url'] ?? null]);
    }
    $r = stripe('checkout/sessions', ['mode' => 'subscription', 'customer' => $cli, 'client_reference_id' => $c['id'], 'line_items[0][price]' => $preco, 'line_items[0][quantity]' => 1,
        'allow_promotion_codes' => 'true', 'billing_address_collection' => 'auto', 'tax_id_collection[enabled]' => 'true', 'customer_update[name]' => 'auto', 'customer_update[address]' => 'auto',
        'locale' => $L === 'pt' ? 'pt-BR' : $L, 'subscription_data[metadata][conta]' => $c['id'], 'subscription_data[metadata][plano]' => $plano,
        'success_url' => QR4_SITE . '/app/#assinatura=ok', 'cancel_url' => QR4_SITE . '/app/#plano']);
    if (empty($r['body']['url'])) erro(t('falhou'), 502);
    sai(['url' => $r['body']['url']]);
}
if ($acao === 'portal') {
    if (!stripeOk() || !$c['stripe_cliente']) erro(t('naoperm'));
    $ids = cfgLer('stripe') ?: []; $r = stripe('billing_portal/sessions', ['customer' => $c['stripe_cliente'], 'return_url' => QR4_SITE . '/app/#plano', 'locale' => $L === 'pt' ? 'pt-BR' : $L] + (!empty($ids['portal']) ? ['configuration' => $ids['portal']] : []));
    sai(['url' => $r['body']['url'] ?? null]);
}
if ($acao === 'stripe_setup') {   // só a conta da casa: cria produtos, preços, aviso (webhook) e o portal, e guarda os ids
    if (!in_array($c['id'], QR4_CASA, true)) erro(t('naoperm'), 403);
    if (!stripeOk()) erro('Falta QR4_STRIPE_SECRET no sd-config.', 503);
    $ids = cfgLer('stripe') ?: []; $ids['precos'] = $ids['precos'] ?? [];
    foreach (['pro' => 'qrcode4.fun Pro AI', 'agencia' => 'qrcode4.fun Studio AI'] as $k => $nome) {
        if (!empty($ids['precos'][$k])) continue;
        $p = stripe('products', ['name' => $nome, 'metadata[plano]' => $k]); if (empty($p['body']['id'])) erro('Stripe produto: ' . json_encode($p['body']['error']['message'] ?? $p['body']), 502);
        $pr = stripe('prices', ['product' => $p['body']['id'], 'currency' => 'usd', 'unit_amount' => QR4_PRECO[$k], 'recurring[interval]' => 'year', 'metadata[plano]' => $k, 'lookup_key' => 'qr4_' . $k . '_ano']);
        if (empty($pr['body']['id'])) erro('Stripe preço: ' . json_encode($pr['body']['error']['message'] ?? $pr['body']), 502);
        $ids['precos'][$k] = $pr['body']['id']; $ids['produtos'][$k] = $p['body']['id'];
    }
    if (empty($ids['webhook_segredo'])) {
        $w = stripe('webhook_endpoints', ['url' => QR4_SITE . '/stripe.php', 'description' => 'qrcode4.fun assinaturas',
            'enabled_events[0]' => 'checkout.session.completed', 'enabled_events[1]' => 'customer.subscription.created', 'enabled_events[2]' => 'customer.subscription.updated',
            'enabled_events[3]' => 'customer.subscription.deleted', 'enabled_events[4]' => 'invoice.paid', 'enabled_events[5]' => 'invoice.payment_failed']);
        if (empty($w['body']['secret'])) erro('Stripe webhook: ' . json_encode($w['body']['error']['message'] ?? $w['body']), 502);
        $ids['webhook_id'] = $w['body']['id']; $ids['webhook_segredo'] = $w['body']['secret'];
    }
    if (empty($ids['portal'])) {
        $pc = stripe('billing_portal/configurations', ['business_profile[headline]' => 'qrcode4.fun', 'business_profile[privacy_policy_url]' => QR4_SITE . '/legal/privacidade.html', 'business_profile[terms_of_service_url]' => QR4_SITE . '/legal/termos.html',
            'features[invoice_history][enabled]' => 'true', 'features[payment_method_update][enabled]' => 'true', 'features[customer_update][enabled]' => 'true', 'features[customer_update][allowed_updates][0]' => 'email', 'features[customer_update][allowed_updates][1]' => 'address', 'features[customer_update][allowed_updates][2]' => 'tax_id',
            'features[subscription_cancel][enabled]' => 'true', 'features[subscription_cancel][mode]' => 'at_period_end',
            'features[subscription_update][enabled]' => 'true', 'features[subscription_update][default_allowed_updates][0]' => 'price', 'features[subscription_update][proration_behavior]' => 'create_prorations',
            'features[subscription_update][products][0][product]' => $ids['produtos']['pro'] ?? '', 'features[subscription_update][products][0][prices][0]' => $ids['precos']['pro'],
            'features[subscription_update][products][1][product]' => $ids['produtos']['agencia'] ?? '', 'features[subscription_update][products][1][prices][0]' => $ids['precos']['agencia'],
            'default_return_url' => QR4_SITE . '/app/#plano']);
        if (!empty($pc['body']['id'])) $ids['portal'] = $pc['body']['id'];
    }
    cfgGravar('stripe', $ids);
    sai(['ok' => true, 'precos' => $ids['precos'], 'webhook' => !empty($ids['webhook_segredo']), 'portal' => !empty($ids['portal'])]);
}
erro('?');
