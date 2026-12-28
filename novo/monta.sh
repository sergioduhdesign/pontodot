#!/bin/sh
# Junta o app do novo modelo num arquivo de código e um de estilo. RODE DEPOIS DE MEXER em qualquer .js/.css desta pasta.
# Precisa do esbuild (npm i -g esbuild).
set -e
cd "$(dirname "$0")"
JS="icons identity lateral arranjo escola catum-conteudo escrita toque ../js/pd-mini dados painel inicio telas crm zumi faixas-revisao catum-revisao app"
node claro.js
CSS="app arranjo toque faixa escola originais paginas casa real inicio painel telas crm zumi claro claro-ajustes revisao trabalho-revisao catum-revisao"
for f in $JS; do node --check "$f.js"; done
for f in $JS; do cat "$f.js"; printf '\n;\n'; done | esbuild --loader=js --minify --charset=utf8 --log-level=warning > pd.min.js
for f in $CSS; do cat "$f.css"; printf '\n'; done | esbuild --loader=css --minify --charset=utf8 --log-level=warning > pd.min.css
h() { sha1sum "$1" | cut -c1-8; }
sed -i -E "s#pd\.min\.js(\?h=[0-9a-f]+)?\"#pd.min.js?h=$(h pd.min.js)\"#; s#pd\.min\.css(\?h=[0-9a-f]+)?\"#pd.min.css?h=$(h pd.min.css)\"#" index.html
echo "pd.min.js $(wc -c < pd.min.js)  pd.min.css $(wc -c < pd.min.css)"
