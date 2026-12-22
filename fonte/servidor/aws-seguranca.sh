#!/usr/bin/env bash
# Servidor da AWS (nginx): cabeçalhos de segurança em TODA página e pastas de bastidor fechadas.
# Pode rodar mais de uma vez. Guarda cópia da configuração e volta sozinho se o nginx não aprovar.
#   sudo bash /var/www/pontodot/fonte/servidor/aws-seguranca.sh
set -eu
CONF=/etc/nginx/sites-available/pd; SNIP=/etc/nginx/snippets/pd-seguranca.conf; MAPA=/etc/nginx/conf.d/pd-seguranca-mapas.conf
BK=/root/nginx-pd-$(date +%Y%m%d-%H%M%S); cp "$CONF" "$BK"
cat > "$MAPA" <<'M'
# Catum usa microfone, câmera e tela, e pode abrir dentro de catum.world. O resto da PD, não.
map $request_uri $pd_frame { default "SAMEORIGIN"; ~^/catum(/|\?|$) ""; }
map $request_uri $pd_csp {
  default "frame-ancestors 'self'; base-uri 'self'; object-src 'none'; upgrade-insecure-requests";
  ~^/catum(/|\?|$) "frame-ancestors 'self' https://catum.world https://www.catum.world; base-uri 'self'; object-src 'none'; upgrade-insecure-requests";
}
map $request_uri $pd_perm {
  default "camera=(), microphone=(self), geolocation=()";
  ~^/catum(/|\?|$) "camera=(self), microphone=(self), display-capture=(self), geolocation=()";
}
M
cat > "$SNIP" <<'S'
add_header X-Content-Type-Options nosniff always;
add_header X-Frame-Options $pd_frame always;
add_header Referrer-Policy strict-origin-when-cross-origin always;
add_header Permissions-Policy $pd_perm always;
add_header Content-Security-Policy $pd_csp always;
add_header Strict-Transport-Security "max-age=86400" always;
S
python3 - "$CONF" <<'P'
import re, sys
f = sys.argv[1]; s = open(f).read()
INC = 'include snippets/pd-seguranca.conf;'
if INC not in s:
    s = re.sub(r'^\s*add_header (X-Content-Type-Options|X-Frame-Options|Referrer-Policy|Permissions-Policy|Content-Security-Policy|Strict-Transport-Security) .*\n', '', s, flags=re.M)
    velho = 'add_header Cache-Control $pdcache; add_header X-Content-Type-Options nosniff always; add_header X-Frame-Options SAMEORIGIN always;'
    assert s.count(velho) == 1, 'regra de cache nao encontrada'
    s = s.replace(velho, 'add_header Cache-Control $pdcache; ' + INC)
    ancora = ' location ~* \\.(sql|md|log|zip|bak|old|ini|env)$'
    assert s.count(ancora) == 1, 'ancora nao encontrada'
    s = s.replace(ancora, ' ' + INC + '\n location ~ ^/(oficina|ponte|reunioes|hg-envio|supabase-functions|_pacotes|fonte|backups|refs|sql)(/|$) { return 404; }\n location = /LEIAME.txt { return 404; }\n' + ancora)
    open(f, 'w').write(s)
P
if nginx -t 2>/tmp/pd-nginx.txt; then systemctl reload nginx; echo "PRONTO: seguranca aplicada. Copia em $BK"
else cat /tmp/pd-nginx.txt; cp "$BK" "$CONF"; rm -f "$MAPA"; nginx -t && systemctl reload nginx; echo "VOLTEI: configuracao anterior restaurada"; exit 1; fi
