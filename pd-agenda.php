<?php
// =====================================================================
// Pontodot: a agenda Google de cada pessoa no calendário. Sem OAuth e sem banco: a pessoa cola o
// "endereço secreto no formato iCal" da própria agenda; ele fica num arquivo fora da pasta pública
// (sd-private), só dela, e a leitura acontece aqui. Ninguém mais recebe o endereço.
//   POST {acao:"eventos", de:"AAAA-MM-DD", ate:"AAAA-MM-DD"} | {acao:"salvar", url} | {acao:"remover"}
// =====================================================================
require_once __DIR__ . '/sd-auth.php';
require_once __DIR__ . '/pd-agenda-lib.php';
$u = sd_require_role(['admin', 'team']);
$b = sd_body(); $acao = (string)($b['acao'] ?? 'eventos');
$pasta = dirname(__DIR__) . '/sd-private/agenda';
$arq = $pasta . '/' . preg_replace('/[^a-z0-9-]/i', '', (string)$u['id']) . '.url';

if ($acao === 'salvar') {
    $url = trim((string)($b['url'] ?? ''));
    if (!pdAgendaUrlOk($url)) sd_fail('Cole o endereço secreto no formato iCal do Google Agenda (começa com https://calendar.google.com/calendar/ical/ e termina em .ics).');
    if (pdAgendaBaixa($url) === null) sd_fail('Não consegui ler essa agenda. Confira se copiou o endereço inteiro.', 502);
    if (!is_dir($pasta) && !@mkdir($pasta, 0700, true)) sd_fail('Não consegui guardar o endereço no servidor.', 500);
    if (@file_put_contents($arq, $url) === false) sd_fail('Não consegui guardar o endereço no servidor.', 500);
    @chmod($arq, 0600);
    echo json_encode(['ok' => true]); exit;
}
if ($acao === 'remover') { @unlink($arq); echo json_encode(['ok' => true]); exit; }
if ($acao !== 'eventos') sd_fail('Ação desconhecida.');

if (!is_file($arq)) { echo json_encode(['ok' => true, 'ligada' => false, 'eventos' => []]); exit; }
$de = (string)($b['de'] ?? ''); $ate = (string)($b['ate'] ?? '');
if (!preg_match('/^\d{4}-\d{2}-\d{2}$/', $de) || !preg_match('/^\d{4}-\d{2}-\d{2}$/', $ate) || strtotime($ate) - strtotime($de) > 100 * 86400 || $ate < $de) sd_fail('Período inválido.');
$ics = pdAgendaBaixa((string)file_get_contents($arq));
if ($ics === null) { echo json_encode(['ok' => true, 'ligada' => true, 'eventos' => [], 'erro' => 'A agenda Google não respondeu agora.'], JSON_UNESCAPED_UNICODE); exit; }
echo json_encode(['ok' => true, 'ligada' => true, 'eventos' => pdAgendaEventos($ics, $de, $ate)], JSON_UNESCAPED_UNICODE);
