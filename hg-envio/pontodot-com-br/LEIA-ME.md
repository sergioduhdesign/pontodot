# pontodot.com.br (LP da empresa)

Página única, estática: `index.html` + `img/`. Mesma identidade do convite da pontodot.ai.

## Para trocar (tudo no começo do `<script>` em `index.html`)
- `LANCAMENTO`: data e hora do lançamento da Pontodot.ai (hoje provisória, 15/01/2027 12h).
- `VIDEOS`: já ligados os 6 vídeos verticais da pasta "propaganda pd" (gigi, nami, oru, tumi, boku, brum), comprimidos para 720x1280 em `video/`. Tocam em sequência no banner. Para trocar ou acrescentar, edite a lista. Outros idiomas: `en:[...]`, `es:[...]`. O botão de som aparece no idioma do navegador quando existe vídeo nele.
- `ZAP_NUM`: zap da PD (5511976163494). Nunca o pessoal.

## Imagens da Dot (time HI Devs)
Salvar em `img/` com estes nomes (webp): `hi-1-wide.webp`, `hi-1-mobile.webp` (fundo branco, posando; vai na seção HI Devs), `hi-3-wide.webp`, `hi-3-mobile.webp` (fundo preto; vai no fundo do contato). `hi-2` e `hi-4` ficam reservadas. Enquanto não existirem, aparece um mosaico das 16 IAs de Catum.

## Publicar
Copiar o conteúdo desta pasta para a raiz do domínio pontodot.com.br. Sem PHP, sem banco.

## Logos (mural "marcas atendidas")
69 logos: os da Autoria (sem Romero Britto) mais os recortados dos slides "Clientes e projetos atendidos" da apresentação institucional Pontodot 2022. Todos brancos sobre transparente; o CSS do mural (.mural img) os deixa brancos sobre o fundo escuro. Para tirar ou pôr uma marca, é só apagar ou acrescentar um <li> na lista `.mural` e o arquivo em img/logos/.
