"""Limpa o cache de um WordPress da conta (Elementor + cache de página da hospedagem) com um mu-plugin que roda uma vez e se apaga.
env: PASTA (pasta do site, relativa à conta, ex.: imovelbooks.com.br)"""
import json, os, subprocess, urllib.parse, sys
U, T = os.environ['U'], os.environ['T']
H = os.environ['H'].replace('https://', '').split('/')[0]
if ':' not in H: H += ':2083'
BASE = 'https://%s/execute/' % H; AUTH = 'Authorization: cpanel %s:%s' % (U, T)
def api(m, f, post=None, **q):
    c = ['curl', '-sS', '--max-time', '90', '-H', AUTH, BASE + '%s/%s?%s' % (m, f, urllib.parse.urlencode(q))]
    if post:
        for k, v in post.items():
            fn = '/tmp/_post_%s' % k; open(fn, 'w', encoding='utf-8').write(v); c += ['--data-urlencode', '%s@%s' % (k, fn)]
    r = subprocess.run(c, capture_output=True, text=True)
    try: return json.loads(r.stdout)
    except Exception: return {}
home = api('Variables', 'get_user_information').get('data', {}).get('home', '')
pasta = os.environ['PASTA'].strip('/')
if '..' in pasta: sys.exit('pasta recusada')
PHP = r"""<?php
// Pontodot: limpa o cache uma vez (Elementor e cache de página) e se apaga.
add_action('init', function () {
    if (did_action('pd_limpa_cache_feito')) return; do_action('pd_limpa_cache_feito');
    global $wpdb;
    $wpdb->query("DELETE FROM {$wpdb->postmeta} WHERE meta_key IN ('_elementor_element_cache','_elementor_css')");
    if (class_exists('\Elementor\Plugin')) { try { \Elementor\Plugin::$instance->files_manager->clear_cache(); } catch (\Throwable $e) {} }
    if (function_exists('wp_cache_flush')) wp_cache_flush();
    do_action('newfold_clear_cache'); do_action('epc_purge'); do_action('endurance_page_cache_purge');
    if (function_exists('rocket_clean_domain')) rocket_clean_domain();
    if (function_exists('w3tc_flush_all')) w3tc_flush_all();
    if (function_exists('litespeed_purge_all')) litespeed_purge_all(); do_action('litespeed_purge_all');
    $d = WP_CONTENT_DIR . '/cache'; if (is_dir($d)) { $it = new RecursiveIteratorIterator(new RecursiveDirectoryIterator($d, FilesystemIterator::SKIP_DOTS), RecursiveIteratorIterator::CHILD_FIRST); foreach ($it as $f) { if ($f->isFile() && preg_match('/\.(html|gz|br|_cache)$/i', $f->getFilename())) @unlink($f->getPathname()); } }
    @unlink(__FILE__);
}, 1);
"""
d = home + '/' + pasta + '/wp-content/mu-plugins'
r = api('Fileman', 'save_file_content', post={'content': PHP}, dir=d, file='pd-limpa-cache.php', **{'from_charset': 'utf-8', 'to_charset': 'utf-8'})
print('mu-plugin gravado' if r.get('status') == 1 else 'FALHOU ' + json.dumps(r)[:300])
sys.exit(0 if r.get('status') == 1 else 1)
