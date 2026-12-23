<?php
// =====================================================================
// PD — quem pode mandar aviso para quem (usado por push-send e beams-send)
// Equipe e admin avisam qualquer pessoa. Cliente avisa só a equipe
// e as pessoas da própria conta.
// =====================================================================

function sd_pode_avisar($me, $paraId) {
    if (in_array($me['role'] ?? '', ['admin', 'team'], true)) return true;
    $r = sd_supabase('/rest/v1/profiles?id=eq.' . rawurlencode($paraId) . '&select=role,client_id,active&limit=1');
    $p = $r['body'][0] ?? null;
    if (($r['code'] ?? 500) >= 300 || !is_array($p) || empty($p['active'])) return false;
    if (in_array($p['role'] ?? '', ['admin', 'team'], true)) return true;
    return !empty($me['client_id']) && ($p['client_id'] ?? null) === $me['client_id'];
}
