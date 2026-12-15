"""Troca textos exatos em um arquivo da conta cPanel (sem baixar o site inteiro).
env: CAMINHO (relativo à pasta da conta), TROCAS (JSON [[antigo, novo], ...]), MODO (ver | aplicar).
ver: mostra quantas vezes cada texto aparece. aplicar: guarda cópia em ~/_arquivo/trocas e grava."""
import json, os, subprocess, urllib.parse, time, sys
U, T = os.environ['U'], os.environ['T']
H = os.environ['H'].replace('https://', '').split('/')[0]
if ':' not in H: H += ':2083'
BASE = 'https://%s/execute/' % H; AUTH = 'Authorization: cpanel %s:%s' % (U, T)
def api(m, f, post=None, **q):
    c = ['curl', '-sS', '--max-time', '90', '-H', AUTH, BASE + '%s/%s?%s' % (m, f, urllib.parse.urlencode(q))]
    if post:
        for k, v in post.items():
            fn = '/tmp/_post_%s' % k; open(fn, 'w', encoding='utf-8', errors='surrogateescape').write(v); c += ['--data-urlencode', '%s@%s' % (k, fn)]
    r = subprocess.run(c, capture_output=True, text=True)
    try: return json.loads(r.stdout)
    except Exception: return {}
home = api('Variables', 'get_user_information').get('data', {}).get('home', '')
cam = os.environ['CAMINHO'].strip('/'); d, f = (home + '/' + cam).rsplit('/', 1)
php_ok = os.environ.get('PHP_OK') == 'sim' and cam.startswith('datastore.com.br/wp-content/themes/datastore-2026/')
if '..' in cam or (f.endswith('.php') and not php_ok): sys.exit('caminho recusado')
txt = (api('Fileman', 'get_file_content', dir=d, file=f).get('data') or {}).get('content')
if txt is None: sys.exit('não li o arquivo')
trocas = json.loads(os.environ['TROCAS']); novo = txt
for a, b in trocas:
    n = novo.count(a); print('%3d×  %s' % (n, a[:90]))
    novo = novo.replace(a, b)
if os.environ.get('MODO') != 'aplicar' or novo == txt: print('nada gravado'); sys.exit(0)
api('Fileman', 'mkdir', path=home + '/_arquivo', name='trocas')
api('Fileman', 'save_file_content', post={'content': txt}, dir=home + '/_arquivo/trocas', file=cam.replace('/', '__') + '.' + time.strftime('%Y%m%d%H%M%S'), **{'from_charset': 'utf-8', 'to_charset': 'utf-8'})
r = api('Fileman', 'save_file_content', post={'content': novo}, dir=d, file=f, **{'from_charset': 'utf-8', 'to_charset': 'utf-8'})
print('gravado' if r.get('status') == 1 else 'FALHOU ' + json.dumps(r)[:300]); sys.exit(0 if r.get('status') == 1 else 1)
