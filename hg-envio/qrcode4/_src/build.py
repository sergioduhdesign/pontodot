# -*- coding: utf-8 -*-
# Gera o site do qrcode4.fun nas 4 línguas: / (pt), /en/, /es/, /fr/ e as páginas legais de cada língua.
# Uso: python3 _src/build.py   (escreve em site/)
import os, json, html, re, sys
sys.path.insert(0, os.path.dirname(__file__))
from legal_txt import T as LEG, NOMES, ATUAL
AQUI = os.path.dirname(os.path.abspath(__file__)); SITE = os.path.join(AQUI, '..', 'site')
LANGS = ['pt', 'en', 'es', 'fr']; HL = {'pt': 'pt-BR', 'en': 'en', 'es': 'es', 'fr': 'fr'}; OGL = {'pt': 'pt_BR', 'en': 'en_US', 'es': 'es_ES', 'fr': 'fr_FR'}
URL = 'https://qrcode4.fun'
EMP = 'NOVA HORDA SERVIÇOS & NEGÓCIOS LTDA, CNPJ 43.383.376/0001-35'
MAIL = 'contato@pontodot.com.br'
CSS = open(os.path.join(AQUI, 'lp.css')).read()
pre = lambda l: '' if l == 'pt' else '/' + l
D = {
 'title': ['qrcode4.fun · QR personalizado com IA', 'qrcode4.fun · Custom QR codes with AI', 'qrcode4.fun · QR personalizado con IA', 'qrcode4.fun · QR personnalisé avec IA'],
 'desc': ['QR code for fun: a IA desenha seu QR com a cara da sua marca, testa a leitura antes de imprimir e deixa você trocar o destino sem reimprimir. Grátis para começar.', 'QR code for fun: AI designs your QR with your brand, tests the scan before you print and lets you change the link without reprinting. Free to start.', 'QR code for fun: la IA diseña tu QR con tu marca, prueba la lectura antes de imprimir y te deja cambiar el destino sin reimprimir. Gratis para empezar.', 'QR code for fun : l\'IA dessine votre QR à votre image, teste le scan avant impression et vous laisse changer le lien sans réimprimer. Gratuit pour commencer.'],
 'ogt': ['Seu QR não pode morrer.', 'Your QR can\'t die.', 'Tu QR no puede morir.', 'Votre QR ne peut pas mourir.'],
 'ogd': ['QR personalizado com IA. Troca o link, o papel fica.', 'Custom QR with AI. Change the link, keep the print.', 'QR personalizado con IA. Cambia el enlace, el papel queda.', 'QR personnalisé avec IA. Changez le lien, gardez l\'imprimé.'],
 'entrar': ['Entrar', 'Sign in', 'Entrar', 'Connexion'],
 'h1': ['Seu QR não pode <em>morrer.</em>', 'Your QR can\'t <em>die.</em>', 'Tu QR no puede <em>morir.</em>', 'Votre QR ne peut pas <em>mourir.</em>'],
 'sub': ['A IA desenha seu QR com a cara da sua marca e testa antes de você imprimir. Troca o link, o papel fica.', 'AI designs your QR with your brand and tests it before you print. Change the link, keep the print.', 'La IA diseña tu QR con tu marca y lo prueba antes de que imprimas. Cambia el enlace, el papel queda.', 'L\'IA dessine votre QR à votre image et le teste avant impression. Changez le lien, gardez l\'imprimé.'],
 'cole': ['Cole o link aqui', 'Paste your link here', 'Pega el enlace aquí', 'Collez votre lien ici'], 'gerar': ['Gerar', 'Create', 'Generar', 'Créer'], 'linkqr': ['Link do QR', 'QR link', 'Enlace del QR', 'Lien du QR'],
 'baixa': ['Baixar PNG', 'Download PNG', 'Descargar PNG', 'Télécharger PNG'], 'commarca': ['Com a minha marca', 'With my brand', 'Con mi marca', 'Avec ma marque'],
 'nota': ['Este QR é fixo. Para trocar o destino depois e ver quem leu, <a href="{app}#criar">crie um dinâmico grátis</a>.', 'This QR is static. To change the link later and see who scanned, <a href="{app}#criar">create a free dynamic one</a>.', 'Este QR es fijo. Para cambiar el destino después y ver quién leyó, <a href="{app}#criar">crea uno dinámico gratis</a>.', 'Ce QR est statique. Pour changer le lien plus tard et voir qui a scanné, <a href="{app}#criar">créez un QR dynamique gratuit</a>.'],
 'gratis': ['Grátis, sem cadastro. Só aparece o estilo que o celular lê.', 'Free, no sign-up. Only styles that phones can read appear.', 'Gratis, sin registro. Solo aparece el estilo que el móvil lee.', 'Gratuit, sans inscription. Seuls les styles lisibles par téléphone apparaissent.'],
 'q4h': ['qrcode<i>4</i>.fun é QR code <i>for</i> fun.', 'qrcode<i>4</i>.fun is QR code <i>for</i> fun.', 'qrcode<i>4</i>.fun es QR code <i>for</i> fun.', 'qrcode<i>4</i>.fun, c\'est QR code <i>for</i> fun.'],
 'q4p': ['O 4 do nome é o “for” em inglês. E são 4 passos: você cola o link, a IA faz o resto.', 'The 4 in the name is “for”. And there are 4 steps: you paste the link, AI does the rest.', 'El 4 del nombre es el “for” en inglés. Y son 4 pasos: pegas el enlace, la IA hace el resto.', 'Le 4 du nom, c\'est le « for » anglais. Et il y a 4 étapes : vous collez le lien, l\'IA fait le reste.'],
 'p1h': ['Cola o link', 'Paste the link', 'Pega el enlace', 'Collez le lien'], 'p1p': ['Site, cardápio, vídeo, WhatsApp, o que for.', 'Website, menu, video, WhatsApp, anything.', 'Sitio, menú, video, WhatsApp, lo que sea.', 'Site, menu, vidéo, WhatsApp, n\'importe quoi.'],
 'p2h': ['A IA desenha', 'AI designs it', 'La IA diseña', 'L\'IA dessine'], 'p2p': ['Lê a sua marca e monta estilos com a cor, o logo e o formato dela.', 'Reads your brand and builds styles with its color, logo and shape.', 'Lee tu marca y arma estilos con su color, logo y forma.', 'Lit votre marque et crée des styles avec sa couleur, son logo et sa forme.'],
 'p3h': ['A IA testa', 'AI tests it', 'La IA prueba', 'L\'IA teste'], 'p3p': ['Lê cada QR em 3 tamanhos e diz o tamanho mínimo pra gráfica.', 'Scans each QR at 3 sizes and tells you the minimum print size.', 'Lee cada QR en 3 tamaños y dice el tamaño mínimo para imprenta.', 'Scanne chaque QR en 3 tailles et indique la taille minimale d\'impression.'],
 'p4h': ['Você troca quando quiser', 'Change it anytime', 'Lo cambias cuando quieras', 'Changez quand vous voulez'], 'p4p': ['Muda o destino e vê quem leu, sem reimprimir nada.', 'Change the destination and see who scanned, without reprinting.', 'Cambia el destino y ve quién leyó, sin reimprimir nada.', 'Changez la destination et voyez qui a scanné, sans rien réimprimer.'],
 'c1h': ['Troca o link. O papel fica.', 'Change the link. Keep the print.', 'Cambia el enlace. El papel queda.', 'Changez le lien. L\'imprimé reste.'], 'c1p': ['Mudou o site, a campanha ou o vídeo? O QR impresso segue valendo.', 'New website, campaign or video? The printed QR keeps working.', '¿Cambió el sitio, la campaña o el video? El QR impreso sigue valiendo.', 'Nouveau site, campagne ou vidéo ? Le QR imprimé continue de marcher.'],
 'c2h': ['QR personalizado de verdade.', 'Truly custom QR codes.', 'QR personalizado de verdad.', 'Des QR vraiment personnalisés.'], 'c2p': ['Cor, logo, formato, textura. A IA desenha e o celular lê.', 'Color, logo, shape, texture. AI designs, phones read.', 'Color, logo, forma, textura. La IA diseña y el móvil lee.', 'Couleur, logo, forme, texture. L\'IA dessine, le téléphone lit.'],
 'c3h': ['Lido antes de impresso.', 'Scanned before printed.', 'Leído antes de impreso.', 'Scanné avant d\'être imprimé.'], 'c3p': ['Se o celular não lê, você nem consegue baixar. Zero tiragem perdida.', 'If phones can\'t read it, you can\'t even download it. Zero wasted prints.', 'Si el móvil no lo lee, ni siquiera puedes descargarlo. Cero tiraje perdido.', 'Si le téléphone ne le lit pas, impossible de le télécharger. Zéro tirage perdu.'],
 'c4h': ['White label com precinho amigo.', 'White label at a friendly price.', 'Marca blanca a precio amigo.', 'Marque blanche à petit prix.'], 'c4p': ['Sem dor de cabeça: você transfere seu QR oficial para a 4fun em dois cliques.', 'No headache: move your official QR to 4fun in two clicks.', 'Sin dolor de cabeza: transfieres tu QR oficial a 4fun en dos clics.', 'Sans prise de tête : transférez votre QR officiel vers 4fun en deux clics.'],
 'alt1': ['QR com logo no meio', 'QR with logo in the middle', 'QR con logo en el centro', 'QR avec logo au centre'], 'alt2': ['QR com logo por baixo', 'QR with logo underneath', 'QR con logo por debajo', 'QR avec logo en dessous'],
 'comece': ['Comece agora', 'Start now', 'Empieza ahora', 'Commencez maintenant'], 'tsub': ['Valores em dólar, no plano anual. Cancele quando quiser.', 'Prices in US dollars, billed yearly. Cancel anytime.', 'Valores en dólares, plan anual. Cancela cuando quieras.', 'Prix en dollars US, facturés à l\'année. Résiliable à tout moment.'],
 'comp': ['Comparação dos planos', 'Plan comparison', 'Comparación de planes', 'Comparaison des forfaits'],
 'privac': ['Privacidade', 'Privacy', 'Privacidad', 'Confidentialité'], 'termos': ['Termos', 'Terms', 'Términos', 'Conditions'], 'reemb': ['Reembolso', 'Refunds', 'Reembolso', 'Remboursement'], 'uso': ['Uso aceitável', 'Acceptable use', 'Uso aceptable', 'Utilisation acceptable'],
 'legal': ['qrcode4.fun é um produto Pontodot, nome comercial de {EMP}. Valores em dólar americano, cobrados por ano no cartão pelo Stripe; o banco do cartão pode cobrar IOF e câmbio. 7 dias para desistir com reembolso integral. Itens marcados como “em breve” ainda não estão disponíveis. Ao cancelar, o QR segue redirecionando por 90 dias. Leituras contadas sem cookie e sem identificar quem leu; robôs e prévias de link não entram na conta. A leitura testada pela IA não substitui a prova impressa na gráfica. As marcas exibidas nos exemplos são demonstrativas.',
           'qrcode4.fun is a Pontodot product, trade name of {EMP}. Prices in US dollars, billed yearly by card through Stripe; your bank may charge FX fees. 7-day full refund on your first subscription. Items marked “soon” are not available yet. After cancellation, QR codes keep redirecting for 90 days. Scans are counted without cookies or personal identification; bots and link previews are excluded. The AI scan test does not replace a printed proof. Brands shown in examples are for demonstration.',
           'qrcode4.fun es un producto Pontodot, nombre comercial de {EMP}. Valores en dólares estadounidenses, cobrados por año con tarjeta mediante Stripe; tu banco puede cobrar comisiones de cambio. 7 días para desistir con reembolso total. Lo marcado como “pronto” aún no está disponible. Al cancelar, el QR sigue redirigiendo 90 días. Lecturas contadas sin cookies y sin identificar a nadie; robots y vistas previas no cuentan. La prueba de la IA no reemplaza la prueba impresa. Las marcas de los ejemplos son demostrativas.',
           'qrcode4.fun est un produit Pontodot, nom commercial de {EMP}. Prix en dollars US, facturés à l\'année par carte via Stripe ; votre banque peut appliquer des frais de change. Remboursement intégral sous 7 jours au premier abonnement. Les éléments « bientôt » ne sont pas encore disponibles. Après résiliation, les QR redirigent encore 90 jours. Scans comptés sans cookie ni identification ; robots et aperçus exclus. Le test de l\'IA ne remplace pas une épreuve imprimée. Les marques des exemples sont démonstratives.'],
 'voltarSite': ['Voltar ao site', 'Back to site', 'Volver al sitio', 'Retour au site'], 'atualiz': ['Atualizado em {0}', 'Updated {0}', 'Actualizado el {0}', 'Mis à jour le {0}'],
}
J = {  # textos usados pelo JavaScript da página
 'desenhando': ['A IA está desenhando e testando a leitura…', 'AI is designing and testing the scan…', 'La IA está diseñando y probando la lectura…', 'L\'IA dessine et teste le scan…'],
 'passaram': ['Todos os estilos acima passaram no teste de leitura.', 'Every style above passed the scan test.', 'Todos los estilos de arriba pasaron la prueba de lectura.', 'Tous les styles ci-dessus ont passé le test de scan.'],
 'nenhum': ['Não consegui um QR que leia com esse link. Confira o endereço.', 'Could not make a readable QR with this link. Check the address.', 'No logré un QR legible con ese enlace. Revisa la dirección.', 'Impossible de créer un QR lisible avec ce lien. Vérifiez l\'adresse.'],
 'erro': ['Algo deu errado. Tente de novo.', 'Something went wrong. Try again.', 'Algo salió mal. Inténtalo de nuevo.', 'Une erreur est survenue. Réessayez.'],
 'trocar': ['Trocar logo', 'Change logo', 'Cambiar logo', 'Changer de logo'], 'arquivo': ['Não consegui ler esse arquivo.', 'Could not read this file.', 'No pude leer ese archivo.', 'Impossible de lire ce fichier.'],
 'seuqr': ['Seu QR', 'Your QR', 'Tu QR', 'Votre QR'],
 'parasempre': ['Para sempre', 'Forever', 'Para siempre', 'Pour toujours'], 'porano': ['por ano', 'per year', 'por año', 'par an'], 'studiod': ['por ano · studio gráfico agêntico', 'per year · agentic graphic studio', 'por año · estudio gráfico agéntico', 'par an · studio graphique agentique'],
 'criarGratis': ['Criar conta grátis', 'Create free account', 'Crear cuenta gratis', 'Créer un compte gratuit'], 'quero': ['Assinar o {0}', 'Get {0}', 'Contratar {0}', 'Prendre {0}'],
 'oquetem': ['O que tem', 'What\'s included', 'Qué incluye', 'Inclus'], 'valorano': ['Valor por ano', 'Price per year', 'Valor por año', 'Prix par an'], 'embreve': ['em breve', 'soon', 'pronto', 'bientôt'],
 'ilimitado': ['Ilimitado', 'Unlimited', 'Ilimitado', 'Illimité'], 'd7': ['7 dias', '7 days', '7 días', '7 jours'], 'm12': ['12 meses', '12 months', '12 meses', '12 mois'], 'm24': ['24 meses', '24 months', '24 meses', '24 mois'],
 'umdom': ['1 domínio', '1 domain', '1 dominio', '1 domaine'], 'porcli': ['Um por cliente', 'One per client', 'Uno por cliente', 'Un par client'],
 'gigi': ['Gigi, a IA', 'Gigi, the AI', 'Gigi, la IA', 'Gigi, l\'IA'], 'gigimail': ['Gigi + e-mail', 'Gigi + email', 'Gigi + correo', 'Gigi + e-mail'], 'prior': ['Prioritário', 'Priority', 'Prioritario', 'Prioritaire'],
}
# [item, free, pro, studio, em breve?] 1 = tem, 0 = não tem, 'chave' = texto do J
ITENS = [
 (['QR fixo', 'Static QR', 'QR fijo', 'QR statique'], 'ilimitado', 'ilimitado', 'ilimitado'),
 (['QR dinâmico', 'Dynamic QR', 'QR dinámico', 'QR dynamique'], '1', '50', '250'),
 (['IA desenha o QR com a sua marca', 'AI designs the QR with your brand', 'La IA diseña el QR con tu marca', 'L\'IA dessine le QR à votre image'], 1, 1, 1),
 (['IA testa a leitura antes de baixar', 'AI tests the scan before download', 'La IA prueba la lectura antes de descargar', 'L\'IA teste le scan avant téléchargement'], 1, 1, 1),
 (['Troca de destino sem reimprimir', 'Change the link without reprinting', 'Cambia el destino sin reimprimir', 'Changez le lien sans réimprimer'], 1, 1, 1),
 (['Tamanho mínimo de impressão', 'Minimum print size', 'Tamaño mínimo de impresión', 'Taille minimale d\'impression'], 1, 1, 1),
 (['Histórico de leituras', 'Scan history', 'Historial de lecturas', 'Historique des scans'], 'd7', 'm12', 'm24'),
 (['Verificação em 2 passos', 'Two-step verification', 'Verificación en 2 pasos', 'Vérification en 2 étapes'], 1, 1, 1),
 (['Leituras por hora, aparelho e sistema', 'Scans by hour, device and system', 'Lecturas por hora, dispositivo y sistema', 'Scans par heure, appareil et système'], 0, 1, 1),
 (['Destinos anteriores com volta em um clique', 'Previous links with one-click restore', 'Destinos anteriores con vuelta en un clic', 'Liens précédents restaurables en un clic'], 0, 1, 1),
 (['Pastas por campanha', 'Campaign folders', 'Carpetas por campaña', 'Dossiers par campagne'], 0, 1, 1),
 (['QR em lote por planilha', 'Bulk QR from spreadsheet', 'QR en lote por planilla', 'QR en lot par tableur'], 0, 1, 1),
 (['Baixar todos os PNG num ZIP', 'Download all PNGs in a ZIP', 'Descargar todos los PNG en un ZIP', 'Tous les PNG dans un ZIP'], 0, 1, 1),
 (['Relatório de leituras em PDF', 'PDF scan report', 'Informe de lecturas en PDF', 'Rapport de scans en PDF'], 0, 1, 1),
 (['Suporte', 'Support', 'Soporte', 'Assistance'], 'gigi', 'gigimail', 'prior'),
 (['Clientes separados', 'Separate clients', 'Clientes separados', 'Clients séparés'], 0, 0, 1),
 (['Relatório com a marca do cliente', 'Report with the client\'s brand', 'Informe con la marca del cliente', 'Rapport à la marque du client'], 0, 0, 1),
 (['Estúdio de design: o editor da Pontodot com a marca do cliente', 'Design studio: the Pontodot editor with the client brand', 'Estudio de diseño: el editor de Pontodot con la marca del cliente', 'Studio de design : l\'éditeur Pontodot à la marque du client'], 0, 0, 1),
 (['Estúdio de impressão: etiquetas, adesivos, cartões e placas', 'Print studio: labels, stickers, cards and signs', 'Estudio de impresión: etiquetas, adhesivos, tarjetas y placas', 'Studio d\'impression : étiquettes, autocollants, cartes, panneaux'], 0, 0, 1),
 (['Seu domínio no QR (white label)', 'Your domain on the QR (white label)', 'Tu dominio en el QR (marca blanca)', 'Votre domaine sur le QR (marque blanche)'], 0, 'umdom', 'porcli', 1),
 (['Migração do seu QR oficial', 'Migrate your official QR', 'Migración de tu QR oficial', 'Migration de votre QR officiel'], 0, 1, 1, 1),
 (['Pessoas na conta', 'People on the account', 'Personas en la cuenta', 'Personnes sur le compte'], '1', '3', '10', 1),
 (['API para os seus sistemas', 'API for your systems', 'API para tus sistemas', 'API pour vos systèmes'], 0, 0, 1, 1),
]
def d(k, l): return D[k][LANGS.index(l)]
def alts(caminho):
    return ''.join(f'<link rel="alternate" hreflang="{HL[x]}" href="{URL}{pre(x)}{caminho}">' for x in LANGS) + f'<link rel="alternate" hreflang="x-default" href="{URL}/en{caminho}">'
def seletor(l, caminho):
    return '<nav class="lgs" aria-label="Language">' + ''.join(f'<a href="{pre(x) or ""}{caminho}" hreflang="{HL[x]}" class="{"on" if x == l else ""}" data-lg="{x}">{x.upper()}</a>' for x in LANGS) + '</nav>'
EXTRA_CSS = '''
.lgs{display:flex;gap:2px}.lgs a{font-size:12.5px;font-weight:700;text-decoration:none;color:var(--mu);padding:6px 8px;border-radius:999px}.lgs a.on{color:var(--br);background:rgba(244,243,240,.1)}.lgs a:hover{color:var(--br)}
.topo .dir{display:flex;align-items:center;gap:10px}
@media(max-width:520px){.topo .lgs a{padding:6px 5px;font-size:12px}.marca span{display:none}}
.estilos button{opacity:0;transform:translateY(10px) scale(.94)}.estilos button.chega{animation:chega .5s cubic-bezier(.2,.8,.2,1) forwards}
@keyframes chega{to{opacity:1;transform:none}}
.qrbox img{transition:opacity .18s ease,transform .18s ease}.qrbox img.sai{opacity:0;transform:scale(.97)}.qrbox img.sur{animation:fadein .3s ease both}@keyframes fadein{from{opacity:0;transform:scale(.97)}to{opacity:1;transform:none}}
.res.on{animation:fadein .35s ease both}
.rv{opacity:0;transform:translateY(22px);transition:opacity .6s ease,transform .6s cubic-bezier(.2,.8,.2,1)}.rv.vi{opacity:1;transform:none}
@media(prefers-reduced-motion:reduce){.rv,.estilos button{opacity:1;transform:none;animation:none;transition:none}}
.p .bt{width:100%}
.rod .links{display:flex;flex-wrap:wrap;gap:6px 16px}
'''
def lp(l):
    app = '/app/?lang=' + l
    i = LANGS.index(l)
    jd = {k: v[i] for k, v in J.items()}
    itens = [[it[0][i]] + list(it[1:]) for it in ITENS]
    can = URL + pre(l) + '/'
    ld = {"@context": "https://schema.org", "@type": "SoftwareApplication", "name": "qrcode4.fun", "applicationCategory": "DesignApplication", "operatingSystem": "Web", "inLanguage": HL[l], "url": can, "description": d('desc', l),
          "offers": [{"@type": "Offer", "name": "Free", "price": "0", "priceCurrency": "USD"}, {"@type": "Offer", "name": "Pro AI", "price": "79", "priceCurrency": "USD"}, {"@type": "Offer", "name": "Studio AI", "price": "199", "priceCurrency": "USD"}],
          "publisher": {"@type": "Organization", "name": "Pontodot", "url": "https://pontodot.dev/"}}
    leg = lambda s: f'{pre(l)}/legal/{s}.html'
    return f'''<!doctype html>
<html lang="{HL[l]}">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">
<title>{html.escape(d('title', l))}</title>
<meta name="description" content="{html.escape(d('desc', l), True)}">
<link rel="canonical" href="{can}">{alts('/')}
<meta name="theme-color" content="#0C0C0D">
<meta property="og:type" content="website"><meta property="og:locale" content="{OGL[l]}">
<meta property="og:title" content="qrcode4.fun · {html.escape(d('ogt', l), True)}">
<meta property="og:description" content="{html.escape(d('ogd', l), True)}">
<meta property="og:url" content="{can}">
<meta property="og:image" content="{URL}/img/og.png"><meta property="og:image:width" content="1200"><meta property="og:image:height" content="630">
<meta name="twitter:card" content="summary_large_image">
<link rel="icon" href="/img/qr4f-icone.svg" type="image/svg+xml"><link rel="apple-touch-icon" href="/img/apple-touch-icon.png">
<link rel="preconnect" href="https://fonts.googleapis.com"><link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
<link href="https://fonts.googleapis.com/css2?family=Inter+Tight:wght@400;500;600;700;800&display=swap" rel="stylesheet">
<script type="application/ld+json">{json.dumps(ld, ensure_ascii=False)}</script>
<script>(function(){{try{{if(localStorage.getItem('qr4lang'))return;var n=(navigator.language||'').slice(0,2),c={json.dumps(l)};var a={{pt:'/',en:'/en/',es:'/es/',fr:'/fr/'}};var q=a[n]?n:'en';if(q!==c&&c==='pt'&&!/bot|crawl|spider|lighthouse/i.test(navigator.userAgent)){{localStorage.setItem('qr4lang',q);location.replace(a[q]+location.search+location.hash);}}}}catch(e){{}}}})();</script>
<style>{CSS}{EXTRA_CSS}</style>
</head>
<body>
<header class="topo"><div class="w"><a class="marca" href="{pre(l)}/" id="marcaTopo"><img src="/img/qr4f-icone.svg" alt="QR4F" width="42" height="42"><span>qrcode<i>4</i>.fun</span></a><div class="dir">{seletor(l, '/')}<a class="bt cl pq" href="{app}">{d('entrar', l)}</a></div></div></header>

<main>
<section class="hero"><div class="w">
  <div>
    <img class="logoHero" id="logoHero" src="/img/qr4f-h.svg" alt="QR4F · qrcode4.fun" width="480" height="203">
    <h1 id="tHero">{d('h1', l)}</h1>
    <p class="sub">{d('sub', l)}</p>
  </div>
  <div class="gera" id="gera">
    <form class="campo" id="fGera" autocomplete="off"><input id="iLink" type="text" inputmode="url" placeholder="{html.escape(d('cole', l), True)}" aria-label="{html.escape(d('linkqr', l), True)}"><button class="bt li" id="bGera" type="submit">{d('gerar', l)}</button></form>
    <div class="res" id="res">
      <div class="qrbox" id="qrbox"></div>
      <div class="estilos" id="estilos"></div>
      <div class="linha"><button class="bt es" id="bBaixa" type="button">{d('baixa', l)}</button><button class="bt lin" id="bLogo" type="button">{d('commarca', l)}</button><input type="file" id="fLogo" accept="image/png,image/jpeg,image/svg+xml,image/webp,application/pdf,.pdf,.svg" hidden></div>
      <div class="nota" id="nota">{d('nota', l).replace('{app}', app)}</div>
    </div>
    <p class="pq" id="pqGera">{d('gratis', l)}</p>
  </div>
</div></section>

<section class="q4"><div class="w">
  <div class="rv">
    <h2>{d('q4h', l)}</h2>
    <p class="ex4">{d('q4p', l)}</p>
  </div>
  <div class="passos">
    <div class="ps a rv"><b>1</b><div><h3>{d('p1h', l)}</h3><p>{d('p1p', l)}</p></div></div>
    <div class="ps b rv"><b>2</b><div><h3>{d('p2h', l)}<span class="ia">{'AI' if l == 'en' else 'IA'}</span></h3><p>{d('p2p', l)}</p></div></div>
    <div class="ps c rv"><b>3</b><div><h3>{d('p3h', l)}<span class="ia">{'AI' if l == 'en' else 'IA'}</span></h3><p>{d('p3p', l)}</p></div></div>
    <div class="ps d rv"><b>4</b><div><h3>{d('p4h', l)}</h3><p>{d('p4p', l)}</p></div></div>
  </div>
</div></section>

<section class="w cxs">
  <div class="cx ro rv"><h2>{d('c1h', l)}</h2><p>{d('c1p', l)}</p></div>
  <div class="cx az rv"><h2>{d('c2h', l)}</h2><p>{d('c2p', l)}</p><div class="exs"><div class="imp"><img src="/img/ex-centro.webp" alt="{html.escape(d('alt1', l), True)}" loading="lazy" width="280" height="280"></div><div class="imp"><img src="/img/ex-reticula.webp" alt="{html.escape(d('alt2', l), True)}" loading="lazy" width="200" height="200"></div></div></div>
  <div class="cx li rv"><h2>{d('c3h', l)}</h2><p>{d('c3p', l)}</p></div>
  <div class="cx la rv"><h2>{d('c4h', l)}</h2><p>{d('c4p', l)}</p></div>
</section>

<section class="w planos" id="planos">
  <h2 class="tt">{d('comece', l)}</h2>
  <p class="tsub">{d('tsub', l)}</p>
  <div class="pl" id="pl"></div>
  <div class="tw"><table id="tab" aria-label="{html.escape(d('comp', l), True)}"></table></div>
</section>
</main>

<footer class="rod"><div class="w">
  <div class="l1"><a class="pdl" href="https://pontodot.dev/" aria-label="Pontodot"><img src="/img/pontodot.svg" alt="pontodot" width="92" height="23"></a><span class="links"><a href="mailto:{MAIL}">{MAIL}</a><a href="{leg('termos')}">{d('termos', l)}</a><a href="{leg('privacidade')}">{d('privac', l)}</a><a href="{leg('reembolso')}">{d('reemb', l)}</a><a href="{leg('uso')}">{d('uso', l)}</a></span>{seletor(l, '/')}</div>
  <p class="legal">{html.escape(d('legal', l)).replace('{EMP}', html.escape(EMP))}</p>
</div></footer>

<script src="/js/qr-arte.js?v=2"></script>
<script>
(function(){{
'use strict';
const $ = s => document.querySelector(s), L = {json.dumps(jd, ensure_ascii=False)}, APP = {json.dumps(app)};
const semViuva = el => {{ let n = el.lastChild; while (n && n.nodeType === 3 && !n.textContent.trim()) n = n.previousSibling; if (!n) return; if (n.nodeType === 1) return semViuva(n); n.textContent = n.textContent.replace(/(\\S)\\s+(\\S+)(\\s*)$/, '$1\\u00a0$2$3'); }};
try {{ document.querySelectorAll('[data-lg]').forEach(a => a.addEventListener('click', () => localStorage.setItem('qr4lang', a.dataset.lg))); }} catch(e){{}}
const OK = '<i class="s"><svg viewBox="0 0 14 14" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"><path d="M2.5 7.5l3 3 6-7"/></svg></i>', NAO = '<span class="n">—</span>';
const ITENS = {json.dumps(itens, ensure_ascii=False)};
const val = v => typeof v === 'string' ? (L[v] || v) : v;
const PLANOS = [
  {{ nome: 'Free', ia: false, pr: 'US$ 0', pd: L.parasempre, bt: `<a class="bt cl" href="${{APP}}#criar">${{L.criarGratis}}</a>`, n: 6, k: 1 }},
  {{ nome: 'Pro', ia: true, pr: 'US$ 79', pd: L.porano, bt: `<a class="bt es" href="${{APP}}&plano=pro#criar">${{L.quero.replace('{{0}}', 'Pro AI')}}</a>`, n: 12, k: 2, cls: 'dest' }},
  {{ nome: 'Studio', ia: true, pr: 'US$ 199', pd: L.studiod, bt: `<a class="bt li" href="${{APP}}&plano=agencia#criar">${{L.quero.replace('{{0}}', 'Studio AI')}}</a>`, n: 18, k: 3, cls: 'st' }}
];
const txt = (it, k) => {{ const v = it[k]; return typeof v === 'string' ? it[0] + ': ' + String(val(v)).toLowerCase() : it[0]; }};
$('#pl').innerHTML = PLANOS.map(p => {{ const fora = p.k === 3 ? [0, 3, 4, 5, 7] : []; const lst = ITENS.filter((it, j) => it[p.k] !== 0 && !fora.includes(j)).slice(0, p.n);
  return `<div class="p ${{p.cls || ''}} rv"><h3>${{p.nome}}${{p.ia ? '<span class="ia">AI</span>' : ''}}</h3><div><div class="pr">${{p.pr}}</div><div class="pd">${{p.pd}}</div></div><ul>${{lst.map(it => `<li>${{txt(it, p.k)}}${{it[4] ? `<em>${{L.embreve}}</em>` : ''}}</li>`).join('')}}</ul>${{p.bt}}</div>`; }}).join('');
const cel = v => v === 1 ? OK : v === 0 ? NAO : val(v);
$('#tab').innerHTML = `<thead><tr><th style="text-align:left;padding-left:18px">${{L.oquetem}}</th><th>Free</th><th class="ds">Pro AI</th><th class="ds">Studio AI</th></tr></thead><tbody>`
  + `<tr class="pc"><th scope="row">${{L.valorano}}</th><td>US$ 0</td><td>US$ 79</td><td>US$ 199</td></tr>`
  + ITENS.map(it => `<tr><th scope="row">${{it[0]}}${{it[4] ? `<span class="eb">${{L.embreve}}</span>` : ''}}</th><td>${{cel(it[1])}}</td><td>${{cel(it[2])}}</td><td>${{cel(it[3])}}</td></tr>`).join('') + '</tbody>';
document.querySelectorAll('h1,h2,h3,p,li').forEach(semViuva);
// entra devagar quando aparece na tela
if ('IntersectionObserver' in window) {{ const io = new IntersectionObserver(es => es.forEach(e => {{ if (e.isIntersecting) {{ e.target.classList.add('vi'); io.unobserve(e.target); }} }}), {{ rootMargin: '0px 0px -8% 0px' }}); document.querySelectorAll('.rv').forEach((el, i) => {{ el.style.transitionDelay = (i % 4) * 70 + 'ms'; io.observe(el); }}); }} else document.querySelectorAll('.rv').forEach(el => el.classList.add('vi'));
(function(){{ const lg = document.getElementById('logoHero'), t = document.getElementById('tHero'), topo = document.querySelector('.topo'); if (!lg || !t) return;
  const mede = () => {{ const r = document.createRange(); r.selectNodeContents(t); let w = 0; for (const b of r.getClientRects()) w = Math.max(w, b.width); if (w) lg.style.width = Math.round(w) + 'px'; }};
  mede(); window.addEventListener('resize', mede); if (document.fonts && document.fonts.ready) document.fonts.ready.then(mede);
  if ('IntersectionObserver' in window) new IntersectionObserver(es => es.forEach(e => topo.classList.toggle('solto', e.isIntersecting)), {{ rootMargin: '-60px 0px 0px 0px' }}).observe(lg);
}})();
// ---------------- gerador grátis (no navegador): os estilos entram um a um e a prévia troca com fade
let LOGO = null, LISTA = [], ESC = 'classico', LINK = '';
function normal(u){{ u = (u || '').trim(); if (!u) return ''; if (!/^[a-z][a-z0-9+.-]*:/i.test(u)) u = 'https://' + u; return u; }}
async function gera(){{
  LINK = normal($('#iLink').value); if (!LINK) {{ $('#iLink').focus(); return; }}
  $('#bGera').disabled = true; $('#pqGera').textContent = L.desenhando;
  try {{
    const r = await QRArte.gerar(LINK, LOGO, {{ modulo: 12 }});
    LISTA = r.estilos.filter(e => e.le);
    if (!LISTA.some(e => e.id === ESC)) ESC = (LOGO && (LISTA.find(e => !['classico', 'invertido'].includes(e.id)) || {{}}).id) || (LISTA[0] || {{}}).id;
    $('#estilos').innerHTML = LISTA.map(e => `<button type="button" data-v="${{e.id}}" class="${{e.id === ESC ? 'on' : ''}}" style="background:${{e.id === 'invertido' ? '#0C0C0D' : '#fff'}}"><img src="${{e.canvas.toDataURL('image/png')}}" alt=""></button>`).join('');
    $('#estilos').querySelectorAll('button').forEach((b, i) => {{ setTimeout(() => b.classList.add('chega'), 90 * i); b.onclick = () => {{ if (ESC === b.dataset.v) return; ESC = b.dataset.v; mostra(); }}; }});
    $('#res').classList.add('on'); $('#pqGera').textContent = LISTA.length ? L.passaram : L.nenhum;
    mostra(true);
  }} catch(e){{ $('#pqGera').textContent = L.erro; }}
  $('#bGera').disabled = false;
}}
function mostra(primeira){{
  const e = LISTA.find(x => x.id === ESC); if (!e) return; const box = $('#qrbox'), velha = box.querySelector('img');
  const poe = () => {{ box.style.background = e.id === 'invertido' ? '#0C0C0D' : '#fff'; box.innerHTML = `<img src="${{e.canvas.toDataURL('image/png')}}" alt="${{L.seuqr}}" class="sur">`; }};
  if (velha && !primeira) {{ velha.classList.add('sai'); setTimeout(poe, 180); }} else poe();
  $('#estilos').querySelectorAll('button').forEach(b => b.classList.toggle('on', b.dataset.v === ESC));
}}
$('#fGera').onsubmit = ev => {{ ev.preventDefault(); gera(); }};
$('#bBaixa').onclick = async () => {{
  const e = await QRArte.desenhar(LINK, LOGO, ESC, 40); if (!e || !e.le) return;
  const b = await e.png(), a = document.createElement('a'); a.href = URL.createObjectURL(b); a.download = 'qrcode4fun-' + ESC + '.png'; document.body.appendChild(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(a.href), 4000);
}};
$('#bLogo').onclick = () => $('#fLogo').click();
$('#fLogo').onchange = async ev => {{ const f = ev.target.files[0]; if (!f) return; try {{ LOGO = await QRArte.carregar(f); ESC = ''; $('#bLogo').textContent = L.trocar; gera(); }} catch(e){{ $('#pqGera').textContent = e.message || L.arquivo; }} }};
}})();
</script>
<script src="/js/qr4-gigi.js?v=1" defer></script>
</body>
</html>
'''
def pagina_legal(slug, l):
    i = LANGS.index(l); nome = NOMES[slug][l]
    def troca(t):
        t = html.escape(t).replace('{EMP}', html.escape(EMP)).replace('{MAIL}', f'<a href="mailto:{MAIL}">{MAIL}</a>')
        return re.sub(r'\{L:(\w+)\}', lambda m: f'<a href="{pre(l)}/legal/{m.group(1)}.html">{NOMES[m.group(1)][l]}</a>', t)
    corpo = ''.join(f'<h2>{html.escape(h)}</h2>' + ''.join(f'<p>{troca(p)}</p>' for p in ps) for h, ps in LEG[slug][l])
    AC = ' aria-current="page"'
    outros = ' · '.join(f'<a href="{pre(l)}/legal/{s}.html"{AC if s == slug else ""}>{NOMES[s][l]}</a>' for s in NOMES)
    return f'''<!doctype html>
<html lang="{HL[l]}">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">
<title>{html.escape(nome)} · qrcode4.fun</title>
<meta name="description" content="{html.escape(nome)} · qrcode4.fun">
<link rel="canonical" href="{URL}{pre(l)}/legal/{slug}.html">{alts('/legal/' + slug + '.html')}
<meta name="theme-color" content="#0C0C0D">
<link rel="icon" href="/img/qr4f-icone.svg" type="image/svg+xml">
<link rel="preconnect" href="https://fonts.googleapis.com"><link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
<link href="https://fonts.googleapis.com/css2?family=Inter+Tight:wght@400;500;600;700;800&display=swap" rel="stylesheet">
<style>
:root{{--pr:#0C0C0D;--br:#F4F3F0;--mu:#8D8D88;--li:#D4FF3A;--lin:rgba(244,243,240,.13)}}
*{{box-sizing:border-box}}body{{margin:0;background:var(--pr);color:var(--br);font:16px/1.6 'Inter Tight',system-ui,-apple-system,'Segoe UI',Roboto,sans-serif;-webkit-font-smoothing:antialiased}}
.w{{max-width:760px;margin:0 auto;padding:0 18px}}
header{{border-bottom:1px solid var(--lin)}}header .w{{display:flex;align-items:center;justify-content:space-between;height:68px;max-width:1120px}}
.marca{{display:flex;align-items:center;gap:8px;font-weight:800;font-size:19px;letter-spacing:-.04em;text-decoration:none;color:inherit}}.marca img{{width:36px;height:36px;border-radius:7px}}.marca i{{font-style:normal;color:var(--li)}}
.lgs{{display:flex;gap:2px}}.lgs a{{font-size:12.5px;font-weight:700;text-decoration:none;color:var(--mu);padding:6px 8px;border-radius:999px}}.lgs a.on{{color:var(--br);background:rgba(244,243,240,.1)}}
main{{padding:40px 0 60px}}h1{{font-size:clamp(34px,8vw,54px);letter-spacing:-.035em;line-height:1;margin:0 0 8px;text-wrap:balance}}
.at{{color:var(--mu);font-size:14px;margin:0 0 30px}}h2{{font-size:20px;letter-spacing:-.02em;margin:30px 0 8px;text-wrap:balance}}p{{color:#d5d4cf;margin:0 0 12px;text-wrap:pretty}}
a{{color:var(--li)}}.outros{{margin-top:44px;padding-top:18px;border-top:1px solid var(--lin);font-size:14px;color:var(--mu)}}.outros a{{color:var(--br)}}.outros a[aria-current]{{color:var(--li)}}
.legal{{font-size:12px;color:#5b5b5e;margin-top:14px}}
</style>
</head>
<body>
<header><div class="w"><a class="marca" href="{pre(l)}/"><img src="/img/qr4f-icone.svg" alt="" width="36" height="36"><span>qrcode<i>4</i>.fun</span></a>{seletor(l, '/legal/' + slug + '.html')}</div></header>
<main><div class="w">
<h1>{html.escape(nome)}</h1><p class="at">{D['atualiz'][i].replace('{0}', ATUAL[l])}</p>
{corpo}
<div class="outros">{outros} · <a href="{pre(l)}/">{D['voltarSite'][i]}</a></div>
<p class="legal">{html.escape(EMP)} · {MAIL}</p>
</div></main>
<script>document.querySelectorAll('[data-lg]').forEach(function(a){{a.addEventListener('click',function(){{try{{localStorage.setItem('qr4lang',a.dataset.lg)}}catch(e){{}}}})}});document.querySelectorAll('h1,h2,p').forEach(function(el){{var n=el.lastChild;if(n&&n.nodeType===3)n.textContent=n.textContent.replace(/(\\S)\\s+(\\S+)\\s*$/,'$1\\u00a0$2')}});</script>
<script src="/js/qr4-gigi.js?v=1" defer></script>
</body>
</html>
'''
def escreve(rel, txt):
    p = os.path.join(SITE, rel); os.makedirs(os.path.dirname(p), exist_ok=True); open(p, 'w').write(txt)
for l in LANGS:
    escreve((l + '/' if l != 'pt' else '') + 'index.html', lp(l))
    for s in NOMES: escreve((l + '/' if l != 'pt' else '') + 'legal/' + s + '.html', pagina_legal(s, l))
urls = [URL + pre(l) + '/' for l in LANGS] + [URL + pre(l) + '/legal/' + s + '.html' for l in LANGS for s in NOMES]
escreve('sitemap.xml', '<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n' + ''.join(f'<url><loc>{u}</loc></url>\n' for u in urls) + '</urlset>\n')
print('ok', len(urls), 'páginas')
