<?php
// Pontodot — INTERRUPTOR DA CÓPIA: põe ESTE servidor para dormir ou o acorda. Só admin.
// Serve para a virada de hospedagem: duas cópias no ar ligadas ao mesmo banco, uma só agindo.
// POST {acao: 'estado' | 'dormir' | 'acordar'}
require_once __DIR__ . '/sd-auth.php';
header('Content-Type: application/json; charset=utf-8');
$u = sd_current_user(); if (($u['role'] ?? '') !== 'admin') sd_fail('Só o admin.', 403);
$b = sd_body(); $acao = (string)($b['acao'] ?? 'estado'); $arq = pdDormenteArquivo();
if ($acao === 'dormir') {
    if (@file_put_contents($arq, json_encode(['desde' => gmdate('c'), 'por' => (string)($u['name'] ?? '')], JSON_UNESCAPED_UNICODE)) === false) sd_fail('Não consegui gravar o interruptor neste servidor (pasta sd-private sem permissão de escrita).', 500);
    error_log('pd-dormente: copia posta para dormir por ' . ($u['name'] ?? ''));
} elseif ($acao === 'acordar') {
    if (@is_file($arq) && !@unlink($arq)) sd_fail('Não consegui remover o interruptor neste servidor.', 500);
    error_log('pd-dormente: copia acordada por ' . ($u['name'] ?? ''));
}
$d = @is_file($arq) ? (json_decode((string)@file_get_contents($arq), true) ?: []) : null;
echo json_encode(['dormente' => $d !== null, 'desde' => $d['desde'] ?? null, 'por' => $d['por'] ?? null,
    'servidor' => (string)(gethostname() ?: ''), 'endereco' => (string)($_SERVER['HTTP_HOST'] ?? '')], JSON_UNESCAPED_UNICODE);
