<?php
// Leitura de agenda no formato iCal (o que o Google Agenda entrega), com as repetições já abertas no período pedido.
function pdAgendaUrlOk($url) { return (bool)preg_match('~^https://calendar\.google\.com/calendar/ical/[A-Za-z0-9%._@+-]+/private-[a-z0-9]+/basic\.ics$~', (string)$url); }

function pdAgendaBaixa($url) {
    if (!pdAgendaUrlOk($url) || !function_exists('curl_init')) return null;
    $ch = curl_init($url);
    curl_setopt_array($ch, [CURLOPT_RETURNTRANSFER => true, CURLOPT_TIMEOUT => 12, CURLOPT_FOLLOWLOCATION => false,
        CURLOPT_NOPROGRESS => false, CURLOPT_PROGRESSFUNCTION => function ($c, $total, $veio) { return $veio > 8388608 ? 1 : 0; }]);
    $r = curl_exec($ch); $code = curl_getinfo($ch, CURLINFO_HTTP_CODE); curl_close($ch);
    return $code === 200 && is_string($r) && strpos($r, 'BEGIN:VCALENDAR') !== false ? $r : null;
}

function pdAgendaData($valor, $params, $sp) {
    if (preg_match('/^(\d{8})$/', $valor)) return [DateTime::createFromFormat('!Ymd', $valor, $sp), true];
    $utc = substr($valor, -1) === 'Z';
    $tz = $sp;
    if ($utc) $tz = new DateTimeZone('UTC');
    elseif (preg_match('/TZID=([^;:]+)/', $params, $m)) { try { $tz = new DateTimeZone(trim($m[1], '"')); } catch (Exception $e) {} }
    $d = DateTime::createFromFormat('!Ymd\THis', rtrim($valor, 'Z'), $tz);
    return [$d ?: null, false];
}

function pdAgendaTexto($v) { return trim(str_replace(['\\n', '\\N', '\\,', '\\;', '\\\\'], ["\n", "\n", ',', ';', '\\'], $v)); }

/** Datas de início (no fuso do próprio evento) que caem entre $ini e $fim. */
function pdAgendaRepete(DateTime $base, $regra, DateTime $ini, DateTime $fim) {
    $r = []; foreach (explode(';', $regra) as $p) { $kv = explode('=', $p, 2); if (count($kv) === 2) $r[$kv[0]] = $kv[1]; }
    $freq = $r['FREQ'] ?? ''; $int = max(1, (int)($r['INTERVAL'] ?? 1)); $count = (int)($r['COUNT'] ?? 0);
    $ate = null; if (!empty($r['UNTIL'])) { [$ate] = pdAgendaData($r['UNTIL'], '', $base->getTimezone()); if ($ate && strlen($r['UNTIL']) === 8) $ate->setTime(23, 59, 59); }
    $dias = ['SU' => 0, 'MO' => 1, 'TU' => 2, 'WE' => 3, 'TH' => 4, 'FR' => 5, 'SA' => 6];
    $byday = []; foreach (array_filter(explode(',', $r['BYDAY'] ?? '')) as $x) if (preg_match('/^([+-]?\d)?(SU|MO|TU|WE|TH|FR|SA)$/', $x, $m)) $byday[] = [(int)$m[1], $dias[$m[2]]];
    $out = []; $n = 0; $d = clone $base; $h = (int)$base->format('H'); $mi = (int)$base->format('i');
    for ($i = 0; $i < 1500; $i++) {
        $cand = [];
        if ($freq === 'DAILY') { $c = (clone $base)->modify('+' . ($i * $int) . ' day'); if (!$byday || in_array((int)$c->format('w'), array_column($byday, 1), true)) $cand[] = $c; }
        elseif ($freq === 'WEEKLY') {
            $seg = (clone $base)->modify('-' . (((int)$base->format('w') + 6) % 7) . ' day')->modify('+' . ($i * $int * 7) . ' day');
            foreach ($byday ?: [[0, (int)$base->format('w')]] as $bd) $cand[] = (clone $seg)->modify('+' . (($bd[1] + 6) % 7) . ' day');
        } elseif ($freq === 'MONTHLY') {
            $p = (clone $base)->setDate((int)$base->format('Y'), (int)$base->format('n') + $i * $int, 1);
            if ($byday) foreach ($byday as [$ord, $wd]) {
                $nomes = ['sunday', 'monday', 'tuesday', 'wednesday', 'thursday', 'friday', 'saturday'];
                $qual = [1 => 'first', 2 => 'second', 3 => 'third', 4 => 'fourth', 5 => 'fifth', -1 => 'last'][$ord ?: (int)($r['BYSETPOS'] ?? 1)] ?? 'first';
                $c = (clone $p)->modify("$qual {$nomes[$wd]} of this month")->setTime($h, $mi);
                if ($c->format('Ym') === $p->format('Ym')) $cand[] = $c;
            } else { $dm = (int)($r['BYMONTHDAY'] ?? $base->format('j')); if ($dm <= (int)$p->format('t') && $dm > 0) $cand[] = (clone $p)->setDate((int)$p->format('Y'), (int)$p->format('n'), $dm); }
        } elseif ($freq === 'YEARLY') { $c = (clone $base)->modify('+' . ($i * $int) . ' year'); if ($c->format('md') === $base->format('md')) $cand[] = $c; }
        else return [clone $base];
        usort($cand, function ($a, $b) { return $a <=> $b; });
        foreach ($cand as $c) {
            if ($c < $base) continue;
            if (($ate && $c > $ate) || ($count && $n >= $count) || $c > $fim) return $out;
            $n++; if ($c >= $ini) $out[] = $c;
        }
    }
    return $out;
}

function pdAgendaEventos($ics, $de, $ate) {
    $sp = new DateTimeZone('America/Sao_Paulo');
    $ini = new DateTime("$de 00:00:00", $sp); $fim = new DateTime("$ate 23:59:59", $sp);
    $linhas = preg_split('/\r\n|\n|\r/', preg_replace('/\r?\n[ \t]/', '', $ics));
    $evs = []; $e = null; $fundo = 0;
    foreach ($linhas as $l) {
        if ($l === 'BEGIN:VEVENT') { $e = ['ex' => []]; $fundo = 0; continue; }
        if ($e === null) continue;
        if (strpos($l, 'BEGIN:') === 0) { $fundo++; continue; }          // alarmes dentro do evento
        if (strpos($l, 'END:') === 0 && $l !== 'END:VEVENT') { $fundo--; continue; }
        if ($l === 'END:VEVENT') { $evs[] = $e; $e = null; continue; }
        if ($fundo || !preg_match('/^([A-Z0-9-]+)((?:;[^:="]+=(?:"[^"]*"|[^;:"]*))*):(.*)$/', $l, $m)) continue;
        [, $nome, $params, $v] = $m;
        if ($nome === 'EXDATE') { foreach (explode(',', $v) as $x) { [$d] = pdAgendaData($x, $params, $sp); if ($d) $e['ex'][$d->getTimestamp()] = 1; } }
        elseif (in_array($nome, ['DTSTART', 'DTEND', 'RECURRENCE-ID'], true)) $e[$nome] = pdAgendaData($v, $params, $sp);
        elseif (in_array($nome, ['SUMMARY', 'LOCATION', 'DESCRIPTION', 'UID', 'RRULE', 'STATUS', 'X-GOOGLE-CONFERENCE'], true)) $e[$nome] = $v;
    }
    // ocorrência remarcada ou cancelada substitui a da série
    foreach ($evs as $x) if (!empty($x['RECURRENCE-ID'][0]) && !empty($x['UID']))
        foreach ($evs as $k => $s) if (!empty($s['RRULE']) && ($s['UID'] ?? '') === $x['UID']) $evs[$k]['ex'][$x['RECURRENCE-ID'][0]->getTimestamp()] = 1;
    $out = [];
    foreach ($evs as $x) {
        if (empty($x['DTSTART'][0]) || ($x['STATUS'] ?? '') === 'CANCELLED') continue;
        [$d, $diaInteiro] = $x['DTSTART'];
        $datas = !empty($x['RRULE']) ? pdAgendaRepete($d, $x['RRULE'], (clone $ini)->modify('-1 day'), (clone $fim)->modify('+1 day')) : [$d];
        $texto = pdAgendaTexto(($x['X-GOOGLE-CONFERENCE'] ?? '') . "\n" . ($x['LOCATION'] ?? '') . "\n" . ($x['DESCRIPTION'] ?? ''));
        $meet = preg_match('~https://(?:meet\.google\.com/[a-z0-9-]+|[a-z0-9.-]*zoom\.us/j/[^\s<>"\\\\]+|teams\.microsoft\.com/l/[^\s<>"\\\\]+)~i', $texto, $m) ? $m[0] : '';
        foreach ($datas as $o) {
            if (!empty($x['RRULE']) && isset($x['ex'][$o->getTimestamp()])) continue;
            $loc = $diaInteiro ? $o : (clone $o)->setTimezone($sp);
            $dia = $loc->format('Y-m-d');
            if ($dia < $de || $dia > $ate) continue;
            $out[] = ['dia' => $dia, 'hora' => $diaInteiro ? '' : $loc->format('H:i'), 'titulo' => mb_substr(pdAgendaTexto($x['SUMMARY'] ?? 'Sem título'), 0, 160),
                'local' => mb_substr(pdAgendaTexto($x['LOCATION'] ?? ''), 0, 120), 'meet' => $meet];
            if (count($out) >= 600) break 2;
        }
    }
    usort($out, function ($a, $b) { return [$a['dia'], $a['hora']] <=> [$b['dia'], $b['hora']]; });
    return $out;
}
