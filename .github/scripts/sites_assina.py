"""Assina os sites do servidor com a barra "made by pontodot.dev".
modos (env MODO): listar (nao altera nada) | aplicar | desfazer
Estaticos: injeta a barra antes do ultimo </body> dos .html da raiz (guarda copia em ~/_arquivo/assina-bkp).
WordPress: cria wp-content/mu-plugins/pontodot-assina.php (wp_footer).
Idempotente (marcadores <!--pd-assina-->). Sites ja prontos (pontodot.*, catum.*, qrcode4.fun) sao pulados."""
import json, os, re, subprocess, urllib.parse, sys
U, T, MODO = os.environ['U'], os.environ['T'], os.environ.get('MODO', 'listar')
SO = [x.strip() for x in os.environ.get('SO', '').split(',') if x.strip()]
H = os.environ['H'].replace('https://', '').split('/')[0]
if ':' not in H: H += ':2083'
BASE = 'https://%s/execute/' % H
AUTH = 'Authorization: cpanel %s:%s' % (U, T)
BAR = open(os.path.join(os.path.dirname(__file__), 'bloco-assina.html'), encoding='utf-8').read().strip()
PULAR = {'pontodot.ai', 'pontodot.dev', 'pontodot.com.br', 'pontodot.app', 'catum.store', 'catum.work', 'catum.world', 'qrcode4.fun'}
def api(m, f, post=None, **q):
    u = BASE + '%s/%s?%s' % (m, f, urllib.parse.urlencode(q))
    c = ['curl', '-sS', '--max-time', '90', '-H', AUTH, u]
    tmp = []
    if post:
        for k, v in post.items():
            fn = '/tmp/_post_%s' % k; open(fn, 'w', encoding='utf-8', errors='surrogateescape').write(v); tmp.append(fn)
            c += ['--data-urlencode', '%s@%s' % (k, fn)]
    r = subprocess.run(c, capture_output=True, text=True)
    try: return json.loads(r.stdout)
    except Exception: return {}
d = api('DomainInfo', 'domains_data', format='hash').get('data') or {}
home = api('Variables', 'get_user_information').get('data', {}).get('home', '')
sites = [(d['main_domain']['domain'], d['main_domain']['documentroot'])] + [(x['domain'], x['documentroot']) for x in d.get('addon_domains', [])]
BKP = home + '/_arquivo/assina-bkp-20261212'
api('Fileman', 'mkdir', path=home + '/_arquivo', name='assina-bkp-20261212')
def ler(dir_, f):
    r = api('Fileman', 'get_file_content', dir=dir_, file=f)
    return (r.get('data') or {}).get('content')
def gravar(dir_, f, c):
    r = api('Fileman', 'save_file_content', post={'content': c}, dir=dir_, file=f, **{'from_charset': 'utf-8', 'to_charset': 'utf-8'})
    return r.get('status') == 1
seen = set()
for dom, root in sorted(sites):
    if dom in PULAR or root in seen: continue
    if SO and dom not in SO: continue
    seen.add(root)
    nomes = [f['file'] for f in (api('Fileman', 'list_files', dir=root, include_mime='0').get('data') or [])]
    wp = 'wp-config.php' in nomes or 'wp-content' in nomes
    tag = dom.replace('/', '_')
    for ex in [x for x in os.environ.get('EXTRA', '').split(',') if x.startswith(dom + ':')]:
        sub, fn = os.path.split(ex.split(':', 1)[1]); c = ler(root + '/' + sub, fn)
        if c and MODO == 'aplicar' and '</body>' in c.lower():
            gravar(BKP, '%s__%s__%s' % (tag, sub.replace('/', '_'), fn), c)
            c = re.sub(r'<!--pd-assina-->.*?<!--/pd-assina-->\n?', '', c, flags=re.S); i = c.lower().rfind('</body>')
            print(dom, ex, 'assinado' if gravar(root + '/' + sub, fn, c[:i] + BAR + '\n' + c[i:]) else 'FALHOU')
        else: print(dom, ex, 'nao aplicado')
    if wp and MODO != 'conferir':
        if MODO == 'listar': print(dom, 'WP -> mu-plugin'); continue
        mu = root + '/wp-content/mu-plugins'
        if MODO == 'desfazer':
            r = api('Fileman', 'fileop', op='unlink', sourcefiles=mu + '/pontodot-assina.php', doupdate='1'); print(dom, 'WP mu-plugin removido', r.get('status')); continue
        api('Fileman', 'mkdir', path=root + '/wp-content', name='mu-plugins')
        php = "<?php\n/* Plugin Name: Pontodot assina\n   Barra discreta \"made by pontodot.dev\" no fim das paginas (funciona mesmo em tema sem wp_footer). Para tirar: apague este arquivo. */\nadd_action('init', function(){\n  if (get_option('pd_assina_v') === '2') return;\n  update_option('pd_assina_v', '3', false);\n  if (function_exists('w3tc_flush_all')) w3tc_flush_all();\n  if (function_exists('rocket_clean_domain')) rocket_clean_domain();\n  if (function_exists('wp_cache_clear_cache')) wp_cache_clear_cache();\n  if (class_exists('autoptimizeCache')) autoptimizeCache::clearall();\n  do_action('litespeed_purge_all');\n  if (function_exists('sg_cachepress_purge_cache')) sg_cachepress_purge_cache();\n}, 99);\nadd_action('init', function(){\n  $u = isset($_SERVER['REQUEST_URI']) ? $_SERVER['REQUEST_URI'] : '';\n  if (is_admin() || preg_match('#/(wp-json|feed|wp-admin|wp-cron|xmlrpc|wp-login)#i', $u) || (defined('REST_REQUEST') && REST_REQUEST) || (function_exists('wp_doing_ajax') && wp_doing_ajax())) return;\n  ob_start(function($h){\n    if (stripos($h, '<html') === false || stripos($h, '</body>') === false || strpos($h, 'pd-assina') !== false) return $h;\n    $b = <<<'PDA'\n" + BAR + "\nPDA;\n    $i = strripos($h, '</body>');\n    return substr($h, 0, $i) . $b . \"\\n\" . substr($h, $i);\n  });\n}, 1);\n"
        print(dom, 'WP mu-plugin', 'ok' if gravar(mu, 'pontodot-assina.php', php) else 'FALHOU')
        continue
    if MODO == 'conferir':
        r = subprocess.run(['curl', '-sL', '--max-time', '25', '-A', 'Mozilla/5.0', 'https://' + dom + '/'], capture_output=True, text=True)
        print(dom, 'NO AR' if 'pontodot.dev' in r.stdout and 'made by' in r.stdout else 'sem barra', len(r.stdout)); continue
    htmls = [n for n in nomes if n.lower().endswith('.html') and not n.startswith('.')][:60]
    if not htmls:
        print(dom, 'sem .html na raiz (n=%d) -> pulado' % len(nomes), nomes[:14]); continue
    for n in htmls:
        c = ler(root, n)
        if c is None: print(dom, n, 'nao leu'); continue
        if re.search(r'<meta[^>]+charset=["\']?(?!utf-8)[\w-]+', c, re.I): print(dom, n, 'charset nao utf-8 -> pulado'); continue
        if MODO == 'listar': print(dom, n, 'ja assinado' if 'pd-assina' in c else ('injeta' if re.search(r'</body>', c, re.I) else 'sem </body>')); continue
        if MODO == 'desfazer':
            nc = re.sub(r'<!--pd-assina-->.*?<!--/pd-assina-->\n?', '', c, flags=re.S)
            if nc != c: print(dom, n, 'desfeito', gravar(root, n, nc))
            continue
        c = re.sub(r'<!--pd-assina-->.*?<!--/pd-assina-->\n?', '', c, flags=re.S)
        i = c.lower().rfind('</body>')
        if i < 0: print(dom, n, 'sem </body> -> pulado'); continue
        gravar(BKP, '%s__%s' % (tag, n), c)
        print(dom, n, 'assinado' if gravar(root, n, c[:i] + BAR + '\n' + c[i:]) else 'FALHOU')
