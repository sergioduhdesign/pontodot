# Envia a linha de medição para os sites, pela API do cPanel. Só grava se o arquivo no ar ainda for
# o mesmo que serviu de base (senão pula e avisa). Não imprime conteúdo nem segredos (o log é público).
import json, os, subprocess, sys, tempfile, urllib.parse, zipfile

U, H, T = os.environ['U'], os.environ['H'], os.environ['T']
H = H.replace('https://', '').split('/')[0]
if ':' not in H:
    H += ':2083'
AUT = 'Authorization: cpanel %s:%s' % (U, T)

PASTAS = {'pontodot.com.br': 'public_html', 'pontodot.dev': 'pontodot.dev', 'pontodot.app': 'pontodot.app',
          'catum.world': 'catum.world', 'catum.store': 'catum.store', 'catum.work': 'catum.work',
          'qrcode4.fun': 'qrcode4.fun', 'stratesign.com.br': 'stratesign.com.br'}

TAG = '<script src="https://sd.sergioduh.com/medir/pd-medir.js" defer></script>\n'
JS = ("\n;(function(){if(window.__pdMedir)return;var s=document.createElement('script');"
      "s.src='https://sd.sergioduh.com/medir/pd-medir.js';s.defer=true;(document.head||document.documentElement).appendChild(s)})();\n")


TEXTOS = [('medição da Meta para', 'medição do Google e da Meta para'), ('use Meta measurement', 'use Google and Meta measurement'),
          ('medición de Meta para', 'medición de Google y Meta para'), ('mesure de Meta pour', 'mesure de Google et Meta pour'),
          ('بالقياس من Meta لنفهم', 'بالقياس من Google وMeta لنفهم')]


def antes(novo):
    for velho, atualizado in TEXTOS:
        novo = novo.replace(atualizado, velho)
    return novo.replace(TAG, '').replace(JS, '').replace('assets/site.js?v=29', 'assets/site.js?v=28').replace(
        '/assets/pd-funil.js?v=2', '/assets/pd-funil.js?v=1')


def curl(*args):
    r = subprocess.run(['curl', '-sS', '--max-time', '120', '-H', AUT] + list(args), capture_output=True, text=True)
    try:
        return json.loads(r.stdout)
    except ValueError:
        return {}


home = curl('https://%s/execute/Variables/get_user_information' % H)['data']['home']
falhas = 0
for site, pasta in PASTAS.items():
    z = zipfile.ZipFile('_pacotes/medir-%s.zip' % site)
    for nome in z.namelist():
        novo = z.read(nome).decode('utf-8')
        sub, arq = os.path.split(nome)
        d = home + '/' + pasta + ('/' + sub if sub else '')
        r = curl('https://%s/execute/Fileman/get_file_content?%s' % (H, urllib.parse.urlencode(
            {'dir': d, 'file': arq, 'from_charset': 'utf-8', 'to_charset': 'utf-8'})))
        atual = (r.get('data') or {}).get('content')
        rotulo = '%s/%s' % (pasta, nome)
        if atual is None:
            print('falhou a leitura ', rotulo); falhas += 1; continue
        limpo = lambda s: s.replace('\r\n', '\n').rstrip('\n')
        if arq == 'index.html' and site in ('pontodot.com.br', 'pontodot.dev'):
            # só troca as frases do aviso no próprio arquivo que está no ar (a cópia do repositório difere em quebras de linha)
            novo = atual
            for velho, atualizado in TEXTOS:
                if atualizado not in novo:
                    novo = novo.replace(velho, atualizado)
            if novo == atual:
                print('ja estava        ', rotulo); continue
        else:
            if 'medir/pd-medir.js' in atual and arq != 'index.html':
                print('ja estava        ', rotulo); continue
            if limpo(atual) == limpo(novo):
                print('ja estava        ', rotulo); continue
            if limpo(atual) != limpo(antes(novo)):
                print('MUDOU NO AR, pulei', rotulo); falhas += 1; continue
        with tempfile.NamedTemporaryFile('wb', delete=False) as f:
            f.write(novo.encode('utf-8'))
        r = curl('https://%s/execute/Fileman/upload_files' % H, '-F', 'dir=' + d, '-F', 'overwrite=1',
                 '-F', 'file-1=@%s;filename=%s' % (f.name, arq))
        ok = r.get('status') == 1 and (r.get('data') or {}).get('succeeded', 0) >= 1
        print('enviado          ' if ok else 'falhou o envio   ', rotulo)
        falhas += 0 if ok else 1
sys.exit(1 if falhas else 0)
