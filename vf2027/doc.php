<?php
// Documento final da aprovação: ?t=TOKEN&fmt=html|csv
require __DIR__ . '/_cfg.php';
if (!hash_equals(VF_TOKEN, (string)($_GET['t'] ?? ''))) { http_response_code(403); exit('link inválido'); }
$cat = json_decode(file_get_contents(__DIR__ . '/catalogo.json'), true) ?: [];
$est = json_decode(@file_get_contents(VF_DADOS . '/vf2027.json') ?: '[]', true) ?: [];
$its = $est['itens'] ?? [];
$rot = ['a' => 'Aprovado', 'r' => 'Recusado', '' => 'Sem decisão'];
$dt = fn($s) => $s ? date('d/m/Y H:i', strtotime($s)) : '';
$h = fn($s) => htmlspecialchars((string)$s, ENT_QUOTES, 'UTF-8');
if (($_GET['fmt'] ?? 'html') === 'csv') {
    header('Content-Type: text/csv; charset=utf-8');
    header('Content-Disposition: attachment; filename="VF-2027-aprovacao-' . date('Ymd') . '.csv"');
    $o = fopen('php://output', 'w'); fwrite($o, "\xEF\xBB\xBF");
    fputcsv($o, ['Pasta', 'Arquivo', 'Referência', 'Decisão', 'Decidido por', 'Quando', 'Comentários', 'Link'], ';');
    foreach ($cat as $g) foreach ($g['itens'] as $i) {
        $x = $its[$i['k']] ?? ['s' => '', 'c' => []];
        $cm = implode(' | ', array_map(fn($c) => $c['n'] . ' (' . $dt($c['t']) . '): ' . $c['x'], $x['c'] ?? []));
        fputcsv($o, [$g['nome'], $i['c'] . ' ' . $i['t'], $i['p'], $rot[$x['s'] ?? ''], $x['sn'] ?? '', $dt($x['st'] ?? ''), $cm, 'https://drive.google.com/file/d/' . $i['id'] . '/view'], ';');
    }
    exit;
}
$tot = ['a' => 0, 'r' => 0, '' => 0]; $com = 0; $n = 0;
foreach ($cat as $g) foreach ($g['itens'] as $i) { $n++; $x = $its[$i['k']] ?? []; $tot[$x['s'] ?? '']++; if (!empty($x['c'])) $com++; }
header('Content-Type: text/html; charset=utf-8'); header('X-Robots-Tag: noindex');
?><!DOCTYPE html><html lang="pt-BR"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta name="robots" content="noindex">
<title>VF 2027 · Documento final de aprovação</title>
<style>
:root{color-scheme:light}*{box-sizing:border-box}body{font:14px/1.5 system-ui,-apple-system,Segoe UI,Roboto,sans-serif;color:#111;margin:0;background:#fff}
.w{max-width:980px;margin:0 auto;padding:24px 16px 60px}h1{font-size:26px;letter-spacing:-.02em;margin:0 0 4px;text-wrap:balance}h2{font-size:18px;margin:30px 0 8px;border-bottom:2px solid #111;padding-bottom:6px;text-wrap:balance}
.sub{color:#666;margin:0 0 18px;text-wrap:pretty}.bar{display:flex;gap:8px;flex-wrap:wrap;margin:14px 0 20px}.bar a,.bar button{font:inherit;font-weight:600;border:1.5px solid #111;background:#111;color:#fff;border-radius:999px;padding:8px 16px;text-decoration:none;cursor:pointer}.bar a.o{background:#fff;color:#111}
.res{display:grid;grid-template-columns:repeat(auto-fit,minmax(130px,1fr));gap:8px;margin-bottom:10px}.res div{border:1px solid #ddd;border-radius:12px;padding:10px 12px}.res b{display:block;font-size:24px}
table{width:100%;border-collapse:collapse}td,th{padding:6px 8px;border-bottom:1px solid #eee;text-align:left;vertical-align:top;font-size:13px}th{font-size:11px;letter-spacing:.06em;text-transform:uppercase;color:#666}
td.im{width:60px}td.im img{width:52px;height:68px;object-fit:cover;border-radius:6px;background:#eee;display:block}
.a{color:#0a7d3b;font-weight:700}.r{color:#c0281c;font-weight:700}.s{color:#888}.cm{color:#333;white-space:pre-wrap}
@media print{.bar{display:none}h2{break-after:avoid}tr{break-inside:avoid}}
</style></head><body><div class="w">
<h1>VF 2027 · Documento final de aprovação</h1>
<p class="sub">Gerado em <?= date('d/m/Y H:i') ?><?php if (!empty($est['concluido'])): ?> · revisão concluída por <?= $h($est['concluido']['n']) ?> em <?= $h($dt($est['concluido']['t'])) ?><?php else: ?> · revisão em andamento<?php endif; ?></p>
<div class="bar"><button onclick="window.print()">Imprimir ou salvar em PDF</button><a class="o" href="?t=<?= $h($_GET['t']) ?>&fmt=csv">Baixar planilha (CSV)</a></div>
<div class="res"><div><b><?= $n ?></b>imagens</div><div><b class="a"><?= $tot['a'] ?></b>uso aprovado</div><div><b class="r"><?= $tot['r'] ?></b>uso recusado</div><div><b><?= $tot[''] ?></b>sem decisão</div><div><b><?= $com ?></b>com comentário</div></div>
<?php foreach ($cat as $g):
    $c = ['a' => 0, 'r' => 0, '' => 0]; foreach ($g['itens'] as $i) $c[($its[$i['k']]['s'] ?? '')]++; ?>
<h2><?= $h($g['nome']) ?> <small style="font-weight:400;color:#666;font-size:13px">· <?= count($g['itens']) ?> imagens · <?= $c['a'] ?> aprovadas · <?= $c['r'] ?> recusadas · <?= $c[''] ?> sem decisão</small></h2>
<table><tr><th></th><th>Arquivo</th><th>Decisão</th><th>Comentários</th></tr>
<?php foreach ($g['itens'] as $i): $x = $its[$i['k']] ?? ['s' => '', 'c' => []]; $cl = $x['s'] === 'a' ? 'a' : ($x['s'] === 'r' ? 'r' : 's'); ?>
<tr><td class="im"><img loading="lazy" src="https://drive.google.com/thumbnail?id=<?= $h($i['id']) ?>&sz=w160" alt=""></td>
<td><b><?= $h($i['c']) ?></b><br><span class="s"><?= $h($i['t']) ?></span></td>
<td class="<?= $cl ?>"><?= $h($rot[$x['s']]) ?><?php if (!empty($x['sn'])): ?><br><span class="s" style="font-weight:400"><?= $h($x['sn']) ?> · <?= $h($dt($x['st'] ?? '')) ?></span><?php endif; ?></td>
<td class="cm"><?php foreach ($x['c'] ?? [] as $cm): ?><?= $h($cm['x']) ?> <span class="s">(<?= $h($cm['n']) ?>, <?= $h($dt($cm['t'])) ?>)</span><br><?php endforeach; ?></td></tr>
<?php endforeach; ?></table>
<?php endforeach; ?>
</div></body></html>
