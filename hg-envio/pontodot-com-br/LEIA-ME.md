# pontodot.com.br (LP da empresa)

Página única, estática: `index.html` + `img/`. Mesma identidade do convite da pontodot.ai.

## Para trocar (tudo no começo do `<script>` em `index.html`)
- `LANCAMENTO`: data e hora do lançamento da Pontodot.ai (hoje provisória, 15/01/2027 12h).
- `VIDEOS`: já ligados os 6 vídeos verticais da pasta "propaganda pd" (gigi, nami, oru, tumi, boku, brum), comprimidos para 720x1280 em `video/`. Tocam em sequência no banner. Para trocar ou acrescentar, edite a lista. Outros idiomas: `en:[...]`, `es:[...]`. O botão de som aparece no idioma do navegador quando existe vídeo nele.
- `ZAP_NUM`: zap da PD (5511976163494). Nunca o pessoal.

## Imagens da Dot (time HI Devs)
Salvar em `img/` com estes nomes (webp): `hi-1-wide.webp`, `hi-1-mobile.webp` (fundo branco, posando; vai na seção HI Devs), `hi-3-wide.webp`, `hi-3-mobile.webp` (fundo preto; vai no fundo do contato). `hi-2` e `hi-4` ficam reservadas. Já estão no ar (entrega do Dot, "Retratos de equipe em estúdio"): branco na seção HI Devs, preto no fundo do contato.

## Publicar
Copiar o conteúdo desta pasta para a raiz do domínio pontodot.com.br. Sem PHP, sem banco.

## Logos (mural "marcas atendidas")
69 logos: os da Autoria (sem Romero Britto) mais os recortados dos slides "Clientes e projetos atendidos" da apresentação institucional Pontodot 2022. Todos brancos sobre transparente; o CSS do mural (.mural img) os deixa brancos sobre o fundo escuro. Para tirar ou pôr uma marca, é só apagar ou acrescentar um <li> na lista `.mural` e o arquivo em img/logos/.


## Estrutura (dez/2026)
Números (5 linhas grandes), 3 cards de destaque (Performance, Site, Social com IA), catálogo de 21 serviços em 6 grupos, 6 combos, história com "ver mais", linha do tempo, mural de 70 logos em grade (7/5/3 colunas; no celular o 70º some para fechar a última linha), HI Devs, Gigi com imagem `img/gigi-apresenta.webp` (espelhada), contato. Zap sempre o da PD (5511976163494).


## v. 11/12 noite
- `img/passaro-voando.webp`: Zumi em voo (recorte da foto da prova de vida), único elemento com paralaxe.
- Sem zoom/paralaxe nas imagens de fundo; contato volta ao fundo preto apagado (`hi-3-*`, opacidade .3).
- Seta `.dn` no pé de cada roll (rola com easing). Menu: "Clientes atendidos".

- 11/12 20h: passarinho removido; 4 humanos `img/hum-a..d.webp` (cen, numeros, catalogo, combos); fundo do contato = `img/vila-wide|mobile.webp` (Vila de Catum, aerea); Gigi alinhada pelo topo; botao "Lancamento Pontodot.ai" no menu reabre o banner.

## 11/12 noite: humanos conforme os boards
- hum-a..d recortados pelo corpo (alpha>40), A e C já espelhados, D cortado na cintura com degradê embutido; medidas em % do contêiner (A 25,1% do painel, apoiado no topo; B à esquerda, 14,7%; C 16,4%; D 27,5%).
- Roll de contato: fundo preto liso (vila-*.webp removidos). Gigi: fundo alinhado pelo topo (desktop 62% 0, mobile 49% 0).
- Timeline: anos em 850/900, sem placar, texto ao lado no mobile. Logos mobile centralizados por célula. Títulos mobile maiores e mais pesados. Texto legal do rodapé menor (11px) e mais escuro.

## Idiomas (12/12)
- O HTML-fonte é português. `i18n.js` (gerado por `_src/build.py` a partir de `_src/i18n-a.py`, `i18n-b.py`, `i18n-w.py` + `engine.js`) troca textos, atributos e título no navegador. `_src` NÃO vai para o servidor.
- Abre sempre em inglês na primeira visita. Se o navegador/fuso indicar PT, ES, FR ou AR, aparece um convite no topo; a escolha fica em `localStorage.pd_lang`. `?lang=xx` força.
- Menu de idioma: bandeira + sigla, abre caixinha (`#pdl-d` no desktop, `#pdl-m` dentro da barrinha do mobile, `#bgr`/`#ms`).
- Filmes: os seis têm legenda em português gravada. `legendas.js` (gerado por `_src/legendas.py` + `cues.json`) põe a legenda do idioma escolhido por cima, no mesmo tempo e lugar. Ao trocar de idioma o filme segue de onde estava. Quando existirem filmes na língua, crie `VIDEOS.en=[...]` (etc.) no `index.html` e a legenda de cima desliga sozinha para aquele idioma.
- Texto novo na página: acrescentar a linha nos dicionários (`i18n-a.py`/`i18n-b.py`; texto montado por script em `i18n-w.py`), rodar `python3 _src/build.py` e subir o `?v=` do `i18n.js`.
