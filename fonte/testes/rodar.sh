#!/usr/bin/env bash
# Testes do caminho das IAs: quem pode o quê. Roda com um Supabase de mentira, sem tocar em produção.
#   bash fonte/testes/rodar.sh
set -u
RAIZ="$(cd "$(dirname "$0")/../.." && pwd)"; AQUI="$RAIZ/fonte/testes"; CFG="$RAIZ/../sd-private"; CRIEI=0
if [ ! -f "$CFG/sd-config.php" ]; then mkdir -p "$CFG"; CRIEI=1
  printf "<?php\ndefine('SD_SUPABASE_URL', 'http://127.0.0.1:8899');\ndefine('SD_SECRET_KEY', 'teste');\n" > "$CFG/sd-config.php"; fi
rm -f "$AQUI/db.json"
(cd "$AQUI" && php -S 127.0.0.1:8899 mock.php >/dev/null 2>&1 &) ; (cd "$RAIZ" && php -S 127.0.0.1:8898 >/dev/null 2>&1 &) ; sleep 2
H=http://127.0.0.1:8898; OK=0; FALHA=0
ADM=pdk_ADMINadminADMINadminADMIN1; EQ=pdk_EQUIPEequipeEQUIPEequipe22; CLI=pdk_CLIENTEclienteCLIENTEcli33; CON=pdk_CONSULTAconsultaCONSULTA44; REV=pdk_REVOGADArevogadaREVOGADA55; ATR=pdk_ADMTRABadmtrabADMTRAB66; ACO=pdk_ADMCONadmconADMCONadm77
rpc() { curl -s -X POST "$H/mcp.php" -H "Authorization: Bearer $1" -H 'Content-Type: application/json' -d "$2"; }
lista() { rpc "$1" '{"jsonrpc":"2.0","id":1,"method":"tools/list"}'; }
chama() { rpc "$1" "{\"jsonrpc\":\"2.0\",\"id\":1,\"method\":\"tools/call\",\"params\":{\"name\":\"$2\",\"arguments\":$3}}"; }
tem()   { if echo "$2" | grep -q "$3"; then OK=$((OK+1)); else FALHA=$((FALHA+1)); echo "FALHOU: $1 (esperava achar: $3)"; fi; }
naotem(){ if echo "$2" | grep -q "$3"; then FALHA=$((FALHA+1)); echo "FALHOU: $1 (não podia ter: $3)"; else OK=$((OK+1)); fi; }

# 1. entrada
tem    "sem chave recebe 401" "$(curl -s -o /dev/null -w '%{http_code}' -X POST "$H/mcp.php" -H 'Content-Type: application/json' -d '{}')" "401"
tem    "chave revogada recebe 401" "$(curl -s -o /dev/null -w '%{http_code}' -X POST "$H/mcp.php" -H "Authorization: Bearer $REV" -H 'Content-Type: application/json' -d '{}')" "401"
tem    "chave inventada recebe 401" "$(curl -s -o /dev/null -w '%{http_code}' -X POST "$H/mcp.php" -H "Authorization: Bearer pdk_INVENTADAinventadaINVENTADA" -H 'Content-Type: application/json' -d '{}')" "401"
# 2. o que cada um enxerga
LA="$(lista $ADM)"; LE="$(lista $EQ)"; LC="$(lista $CLI)"; LO="$(lista $CON)"
tem    "admin total tem banco direto" "$LA" '"db_gravar"'
tem    "admin total tem porta geral" "$LA" '"pd_api"'
naotem "equipe não lê o banco direto" "$LE" '"db_consultar"'
naotem "equipe não grava no banco direto" "$LE" '"db_gravar"'
naotem "equipe não mexe em permissões" "$LE" '"permissoes_definir"'
tem    "equipe cria tarefas" "$LE" '"criar_tarefas"'
naotem "consulta não cria tarefas" "$LO" '"criar_tarefas"'
naotem "consulta não manda zap" "$LO" '"zap_enviar"'
naotem "consulta não usa a porta geral" "$LO" '"pd_api"'
naotem "cliente não tem banco direto" "$LC" '"db_consultar"'
naotem "cliente não tem porta geral" "$LC" '"pd_api"'
naotem "cliente não manda zap" "$LC" '"zap_enviar"'
naotem "cliente não lista outros clientes" "$LC" '"clientes_listar"'
tem    "cliente tem o próprio painel" "$LC" '"meu_painel"'
# 3. tentar mesmo assim
tem    "equipe chamando banco direto é barrada" "$(chama $EQ db_consultar '{"tabela":"tasks"}')" 'indispon'
tem    "cliente chamando banco direto é barrado" "$(chama $CLI db_consultar '{"tabela":"tasks"}')" 'indispon'
tem    "cliente chamando porta geral é barrado" "$(chama $CLI pd_api '{"arquivo":"pd-vendas.php"}')" 'indispon'
tem    "admin não lê tabela de tokens" "$(chama $ADM db_consultar '{"tabela":"meta_user_tokens"}')" 'protegida'
tem    "admin não lê as chaves das IAs" "$(chama $ADM db_consultar '{"tabela":"pd_chaves_ia"}')" 'protegida'
tem    "admin não lê os tokens de login" "$(chama $ADM db_consultar '{"tabela":"pd_oauth_tokens"}')" 'protegida'
tem    "apagar exige confirmação" "$(chama $ADM db_gravar '{"tabela":"tasks","operacao":"apagar","filtro":"id=eq.SD-1"}')" 'confirmar'
tem    "atualizar exige filtro" "$(chama $ADM db_gravar '{"tabela":"tasks","operacao":"atualizar","dados":{"status":"X"}}')" 'exigem filtro'
tem    "porta geral não abre o cofre" "$(chama $ADM pd_api '{"arquivo":"pd-cofre.php"}')" 'liberado'
tem    "porta geral não abre a gestão de chaves" "$(chama $ADM pd_api '{"arquivo":"pd-chaves.php"}')" 'liberado'
tem    "porta geral não sai da pasta" "$(chama $ADM pd_api '{"arquivo":"../sd-private/sd-config.php"}')" 'liberado'
# 3b. o nível vale em toda porta (auditoria 22/12)
LT="$(lista $ATR)"; LQ="$(lista $ACO)"
tem    "admin de trabalho continua com a porta geral" "$LT" '"pd_api"'
naotem "admin de trabalho não lê o banco direto" "$LT" '"db_consultar"'
naotem "admin de consulta não lê o banco direto" "$LQ" '"db_consultar"'
tem    "admin de consulta chamando banco direto é barrado" "$(chama $ACO db_consultar '{"tabela":"tasks"}')" 'indispon'
for a in create-user delete-user pd-acesso pd-funcoes pd-arquivos pd-grana; do tem "admin de trabalho não chega em $a" "$(chama $ATR pd_api "{\"arquivo\":\"$a.php\",\"corpo\":{\"acao\":\"listar\"}}")" 'exige uma chave'; done
tem    "admin de trabalho não aplica SEO por fora" "$(chama $ATR pd_api '{"arquivo":"pd-seo.php","corpo":{"acao":"aplicar"}}')" 'exige uma chave'
tem    "admin de trabalho passa como equipe" "$(chama $ATR pd_api '{"arquivo":"pd-aula.php","corpo":{"acao":"painel"}}')" 'admin'
naotem "admin total passa da trava de nível" "$(chama $ADM pd_api '{"arquivo":"create-user.php","corpo":{}}')" 'exige uma chave'
tem    "admin total ainda lê tarefas" "$(chama $ADM db_consultar '{"tabela":"tasks"}')" 'SD-1'
tem    "tabela protegida não vem de carona" "$(chama $ADM db_consultar '{"tabela":"profiles","colunas":"id,x:pd_chaves_ia!user_id(hash)"}')" 'protegida'
tem    "carona disfarçada também não" "$(chama $ADM db_consultar '{"tabela":"profiles","colunas":"id,pd_chaves_ia%28hash%29"}')" 'protegida'
tem    "select escondido no filtro é recusado" "$(chama $ADM db_consultar '{"tabela":"profiles","filtro":"select=*,pd_chaves_ia(*)"}')" 'colunas'
tem    "contas do QR não saem" "$(chama $ADM db_consultar '{"tabela":"qr4_contas"}')" 'protegida'

# 4. cliente preso ao próprio cliente
MD="$(chama $CLI meus_dados '{"assunto":"tarefas"}')"
tem    "cliente vê a própria tarefa" "$MD" 'SD-1'
naotem "cliente não vê tarefa de outro cliente" "$MD" 'SD-2'
tem    "cliente não troca o filtro de cliente" "$(chama $CLI meus_dados '{"assunto":"tarefas","filtro":"client_id=eq.22222222-2222-2222-2222-222222222222"}')" 'permitido'
tem    "cliente não usa or= para escapar" "$(chama $CLI meus_dados '{"assunto":"tarefas","filtro":"or=(client_id.eq.22222222-2222-2222-2222-222222222222)"}')" 'permitido'
tem    "cliente não abre tarefa de outro cliente" "$(chama $CLI ver_tarefa '{"id":"SD-2"}')" 'deste cliente'
# 5. login OAuth
REG="$(curl -s -X POST "$H/oauth.php?acao=registrar" -H 'Content-Type: application/json' -d '{"client_name":"Teste","redirect_uris":["https://app.exemplo.test/retorno"]}')"
CID="$(echo "$REG" | sed -E 's/.*"client_id":"([^"]+)".*/\1/')"
tem    "registro de aplicativo devolve client_id" "$CID" 'pdc_'
tem    "endereço de retorno não registrado é recusado" "$(curl -s "$H/oauth.php?acao=cliente&client_id=$CID&redirect_uri=https%3A%2F%2Fmal.exemplo.test%2Fx")" 'invalid_request'
VER="verificadorDeTesteComMaisDeQuarentaETresCaracteresParaOPKCE123"; CHAL="$(printf '%s' "$VER" | openssl dgst -sha256 -binary | openssl base64 -A | tr '+/' '-_' | tr -d '=')"
cons() { curl -s -X POST "$H/oauth.php?acao=consentir" -H 'Content-Type: application/json' -H 'Authorization: Bearer sessao' -d "{\"client_id\":\"$CID\",\"redirect_uri\":\"https://app.exemplo.test/retorno\",\"state\":\"s\",\"response_type\":\"code\",\"code_challenge\":\"$1\",\"code_challenge_method\":\"$2\",\"permitir\":true,\"nivel\":\"trabalho\"}"; }
tem    "sem PKCE não autoriza" "$(cons '' 'S256')" 'PKCE'
tem    "PKCE fraco (plain) não autoriza" "$(cons "$CHAL" 'plain')" 'PKCE'
COD="$(cons "$CHAL" S256 | sed -E 's/.*code=([^&"]+).*/\1/')"
tem    "verificador errado não vira token" "$(curl -s -X POST "$H/oauth.php?acao=token" -d "grant_type=authorization_code&code=$COD&code_verifier=errado")" 'invalid_grant'
tem    "código queimado não vale de novo" "$(curl -s -X POST "$H/oauth.php?acao=token" -d "grant_type=authorization_code&code=$COD&code_verifier=$VER")" 'invalid_grant'
COD="$(cons "$CHAL" S256 | sed -E 's/.*code=([^&"]+).*/\1/')"
TOK="$(curl -s -X POST "$H/oauth.php?acao=token" -d "grant_type=authorization_code&code=$COD&code_verifier=$VER")"
AT="$(echo "$TOK" | sed -E 's/.*"access_token":"([^"]+)".*/\1/')"; RT="$(echo "$TOK" | sed -E 's/.*"refresh_token":"([^"]+)".*/\1/')"
tem    "código certo vira token" "$AT" 'pdo_'
tem    "token de login entra no MCP" "$(rpc "$AT" '{"jsonrpc":"2.0","id":1,"method":"ping"}')" '"result"'
curl -s -X POST "$H/oauth.php?acao=token" -d "grant_type=refresh_token&refresh_token=$RT" >/dev/null
tem    "renovação usada não vale de novo" "$(curl -s -X POST "$H/oauth.php?acao=token" -d "grant_type=refresh_token&refresh_token=$RT")" 'invalid_grant'
tem    "token inventado recebe 401" "$(curl -s -o /dev/null -w '%{http_code}' -X POST "$H/mcp.php" -H "Authorization: Bearer pdo_INVENTADOinventadoINVENTADOinventado" -H 'Content-Type: application/json' -d '{}')" "401"
# 6. sintaxe de todo PHP
ERR="$(cd "$RAIZ" && for f in *.php; do php -l "$f" 2>&1 | grep -v 'No syntax errors'; done)"
if [ -z "$ERR" ]; then OK=$((OK+1)); else FALHA=$((FALHA+1)); echo "FALHOU: sintaxe PHP"; echo "$ERR"; fi

pkill -f "php -S 127.0.0.1:889" >/dev/null 2>&1; rm -f "$AQUI/db.json"; [ "$CRIEI" = 1 ] && rm -rf "$CFG"
echo "passaram: $OK · falharam: $FALHA"; [ "$FALHA" = 0 ]
