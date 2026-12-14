# -*- coding: utf-8 -*-
# Copia o Estúdio da PD para o qrcode4.fun (Studio AI), trocando o que é da PD pelo shim local. Uso: python3 _src/estudio.py
import os, re, shutil
AQUI = os.path.dirname(os.path.abspath(__file__)); PD = os.path.abspath(os.path.join(AQUI, '..', '..', '..')); OUT = os.path.join(AQUI, '..', 'site', 'estudio')
os.makedirs(os.path.join(OUT, 'pd', 'js'), exist_ok=True)
EXT = {'/icone-ia.php': 'https://pontodot.ai/icone-ia.php', '/pd/personagens/': 'https://pontodot.ai/pd/personagens/', '/pd/tour/': 'https://pontodot.ai/pd/tour/', '/assets/logo-pontodot-bolinha': 'https://pontodot.ai/assets/logo-pontodot-bolinha'}
def fora(t):
    for a, b in EXT.items(): t = t.replace('"' + a, '"' + b).replace("'" + a, "'" + b)
    return t
ARQS = ['pd-tema.js', 'pd-x.css', 'pd-studio.js', 'js/pd-abre.js', 'js/pd-leg.js', 'js/pd-sheet.js', 'js/pd-ajuda.js', 'js/pd-canva.js', 'js/pd-tour-ferr.js']
for a in ARQS:
    t = open(os.path.join(PD, a), encoding='utf-8').read()
    if a == 'pd-studio.js': t = t.replace('async function vincularTarefa(c){', 'async function vincularTarefa(c){ return null;', 1)   # no qrcode4.fun não há funil de tarefas
    open(os.path.join(OUT, 'pd', a), 'w', encoding='utf-8').write(fora(t))
h = open(os.path.join(PD, 'estudio.html'), encoding='utf-8').read()
h = re.sub(r'<script src="https://cdn\.jsdelivr\.net/npm/@supabase/[^"]*"></script>', '', h)
for a in ARQS: h = h.replace('"/' + a, '"/estudio/pd/' + a)
h = fora(h)
TROCA = [('Gerar e guardar no Drive', 'Gerar e baixar'), ('Recortes que vão para o Drive', 'Recortes'), ('formato no Drive', 'formato'), ('Gerando arquivos e guardando no Drive…', 'Gerando os arquivos…'),
         ('Lendo a pasta MÍDIA no Drive…', 'Abrindo a galeria…'), ('Subindo para o Drive…', 'Guardando no navegador…'), ('Sai pela oficina e cai em cliente › ESTÚDIO › peça (1 a 3 min).', 'Abre numa janela: escolha Salvar como PDF.'),
         ('<title>Studio Design · Pontodot</title>', '<title>Estúdio · qrcode4.fun</title>'), ('Entre na PD primeiro.', 'Entre na sua conta do qrcode4.fun.'), ('Recortes → Drive', 'Gerar recortes'), ('e guarda no Drive', 'e baixa no seu computador')]
for a, b in TROCA: h = h.replace(a, b)
A = "const AREA=q.get('area')==='grafica'?'grafica':'digital';"
assert A in h; h = h.replace(A, "const AREA='grafica';")   # no qrcode4.fun abre só o editor gráfico (impressos)
# bancos do Drive, banco de mídia e biblioteca são da PD: ficam fora no qrcode4.fun
i = h.find('<h3>Bancos no Drive'); j = h.find('<div id="mlib" class="grade"></div>', i)
if i > 0 and j > i: h = h[:i] + '<div class="q4fora">' + h[i:j] + '<div id="mlib" class="grade"></div></div>' + h[j + len('<div id="mlib" class="grade"></div>'):]
h = h.replace('<h3>Galeria do cliente <small id="galPasta"></small></h3>', '<h3>Galeria <small id="galPasta" style="display:none"></small></h3>')
cabeca = ('<meta name="robots" content="noindex,nofollow"><link rel="icon" href="/img/qr4f-icone.svg" type="image/svg+xml">'
          '<script src="/js/qr-arte.js?v=2"></script><script src="/estudio/shim.js?v=1"></script>'
          '<style>#btnTarefa,#pdIA,#btnPlay,.q4fora{display:none!important}.q4v{display:inline-grid;place-items:center;text-decoration:none;color:inherit}.q4v img{width:26px;height:26px;border-radius:6px;display:block}</style>')
h = h.replace('<head>', '<head>' + cabeca, 1)
volta = ('<a class="btn i q4v" href="/app/" title="Voltar para o qrcode4.fun"><img src="/img/qr4f-icone.svg" alt="qrcode4.fun"></a>'
         '<button class="btn s" onclick="QR4_ESTUDIO.exporta()" title="Baixa todas as peças deste navegador num arquivo">Backup</button>'
         '<button class="btn s" onclick="(function(){var i=document.createElement(\'input\');i.type=\'file\';i.accept=\'.json\';i.onchange=function(){QR4_ESTUDIO.importa(i.files[0]).then(function(){location.reload()})};i.click()})()" title="Abre um backup">Abrir backup</button><span class="sep"></span>')
h = h.replace('<div class="top">', '<div class="top">' + volta, 1)
open(os.path.join(OUT, 'index.html'), 'w', encoding='utf-8').write(h)
shutil.copy(os.path.join(AQUI, 'estudio-shim.js'), os.path.join(OUT, 'shim.js'))
print('estudio ok', len(h))
