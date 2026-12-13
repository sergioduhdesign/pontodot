"""Aplica o rodape grande do ecossistema (e a barra made by pontodot.dev) em paginas HTML.
uso: python3 aplicar.py rodape <pasta-do-site>   -> troca o <footer> antigo pelo rodape novo, copia os logos
     python3 aplicar.py assina <arquivo.html>...  -> so injeta a barra antes do </body>
Idempotente: usa marcadores <!--pd-rodape--> / <!--pd-assina-->."""
import re, sys, os, shutil
import gerar
AQUI = os.path.dirname(os.path.abspath(__file__))

def limpa(h):
    h = re.sub(r'<!--pd-rodape-->.*?<!--/pd-rodape-->', '', h, flags=re.S)
    h = re.sub(r'<!--pd-assina-->.*?<!--/pd-assina-->', '', h, flags=re.S)
    return h

def rodape(pasta, arq='index.html'):
    p = os.path.join(pasta, arq)
    h = open(p, encoding='utf-8').read()
    m = re.search(r'<footer\b.*?</footer>', h, flags=re.S)
    extra = ''
    n = re.search(r'<p class="nota pers".*?</p>', h, flags=re.S)
    if n:
        extra = n.group(0)
        if 'style=' not in extra: extra = extra.replace('class="nota pers"', 'class="nota pers" style="margin:0 0 14px;color:rgba(243,241,234,.4);font-size:12px;line-height:1.55;max-width:78ch;text-wrap:pretty"')
    h = limpa(h)
    bloco = gerar.bloco_rodape(extra)
    if m and re.search(r'<footer\b.*?</footer>', h, flags=re.S):
        h = re.sub(r'<footer\b.*?</footer>', lambda _: bloco, h, count=1, flags=re.S)
    else:
        i = h.lower().rfind('</body>')
        h = h[:i] + bloco + '\n' + h[i:]
    open(p, 'w', encoding='utf-8').write(h)
    for f in ('pd-logo.svg', 'catum-logo.svg'):
        shutil.copy(os.path.join(AQUI, f), os.path.join(pasta, f))
    print('rodape ok', p)

def assina(arq):
    h = open(arq, encoding='utf-8', errors='surrogateescape').read()
    h = re.sub(r'<!--pd-assina-->.*?<!--/pd-assina-->', '', h, flags=re.S)
    i = h.lower().rfind('</body>')
    if i < 0: print('sem </body>', arq); return False
    h = h[:i] + gerar.bloco_assina() + '\n' + h[i:]
    open(arq, 'w', encoding='utf-8', errors='surrogateescape').write(h)
    print('assina ok', arq); return True

if __name__ == '__main__':
    if sys.argv[1] == 'rodape': rodape(sys.argv[2], *(sys.argv[3:4]))
    else:
        for a in sys.argv[2:]: assina(a)
