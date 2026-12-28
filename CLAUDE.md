# LEIA PRIMEIRO: toda tela/janela nova ou alterada segue o padrão, sem exceção
Antes de escrever uma linha de tela (ferramenta, janela, "Sala", "Gerenciar", painel admin, qualquer `.html` aberto dentro da PD):
1. Abra `seo.html` (moldura: `html.emb`, `.folha`, `.top` com seta `#btVolta`, `fecha()` por `postMessage`) e `abrirSeo()`/`fecharSeo()` em `index.html` (véu z-index 40, iframe, mensagem `x-fechar`, clique no menu do topo fecha).
2. COPIE esse par para a tela nova (trocando ids/mensagem). Nunca crie overlay próprio, botão "‹ Voltar" solto, X no canto, nem página com cabeçalho diferente. Exemplo de erro já cometido: `abrirSala()` com overlay z 9400 e "Voltar" próprio (corrigido na v620).
3. Se a tela já existe e só ganhou botão/seção, confira que o jeito de ABRIR também está no padrão.
4. Antes de entregar: lista de verificação abaixo (cabeçalho com seta, caixa branca no desktop, escuro no celular, sem X, Escape fecha, z 40, botões no topo, sem emoji, `SD_VERSAO` subida).
Quem refaz por não seguir isso gasta tempo e crédito do Sérgio: na dúvida, leia o modelo de novo.

# Onde mora o código da home/app (desde a v769)
O `index.html` ficou só com o HTML (cerca de 900 linhas). O resto saiu para arquivos por assunto:
- `js/app/01-…` a `13-…`: FUNÇÕES, uma pasta de assunto por arquivo (home, verso e zap, campanhas, social, escola, estúdio, perfil, chat…). Função nova entra no arquivo do assunto dela.
- `js/app/99-estado-e-inicio.js`: variáveis de topo, ligações de evento e a partida do app, na ordem original. É carregado POR ÚLTIMO. Código que RODA ao carregar a página (não é função) mora aqui, nunca nos arquivos de funções: lá, uma chamada solta pode rodar antes de a função existir.
- `css/pd-app.css`: os estilos que estavam no cabeçalho.
- `window.SD_VERSAO` continua no `index.html` (linha logo antes dos scripts do app): é ali que se sobe a versão.
- Esses arquivos não usam `?v=`: o servidor manda o navegador conferir a cada visita (`js/app/.htaccess`, `css/.htaccess`).
- Antes de entregar mudança em `js/app/`: `node --check` no arquivo mexido.
- `app.html` (o verso) ainda é um arquivo só.

# Modelo novo (`/novo`)
- A página carrega `pd.min.js` e `pd.min.css`. Depois de mexer em QUALQUER `.js`/`.css` de `novo/` (ou em `js/pd-mini.js`), rode `novo/monta.sh` e suba o pacote junto.
- Imagem em lista, avatar ou grade passa por `pdMini(url,largura)` (`js/pd-mini.js` + `mini.php`): nunca a original de centenas de KB para aparecer pequena.

# Regras fixas da PD (leia antes de criar/alterar qualquer tela)

## Ferramenta aberta na home / no app (iframe, `html.emb`)
- ESTRUTURA PADRÃO (não é X no canto): **caixa branca grande, central, com tudo dentro** (`.folha`), começando ABAIXO do menu do topo da PD (~68px), com a **seta de voltar** à esquerda do título (na primeira tela a seta fecha a ferramenta; nas internas volta um nível). Sem botão X de fechar. Escape também fecha. Modelo: `seo.html`.
- Desktop = caixa branca; celular (app) = tudo escuro, folha em tela cheia.
- O overlay da ferramenta usa z-index 40 (abaixo do menu do topo, z 41/400): clicar no menu fecha a ferramenta e segue.
- PDF: SEMPRE pelo `pdfDoc` do index.html (identidade da PD + logo do cliente + avatares, Baixar/Compartilhar/Copiar link, material de tela em wide 1920×1080, lista em A4). Nunca janela de impressão própria.
- Botões importantes no TOPO da janela, nunca no rodapé. Barra de rolagem fina só quando há conteúdo para rolar.
- Caixas/gadgets da home: mesma estrutura das outras (avatar do cliente, o que é, clica e vê o detalhe), "Ver todas" no topo, download pronto em PDF/Excel.
- Subir `SD_VERSAO` (index.html) e o `?v=` dos scripts a cada entrega.

- Sem emoji/ícone colorido (cadeado, 3D, desenhinho) nos rótulos e botões: texto limpo no estilo do site.

## Texto (padrão de design, vale para todo site e tela)
- Nunca deixar uma palavra sozinha na última linha de um título, parágrafo ou item: as duas últimas palavras descem juntas e as linhas ficam equilibradas. Em página nova: `text-wrap:balance` nos títulos, `text-wrap:pretty` nos textos e, como garantia nos navegadores que não seguem isso, a função `semViuva()` (modelo em `invite/index.html`), que une as duas últimas palavras com espaço que não quebra. Conferir no desktop e no celular antes de entregar.
