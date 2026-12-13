import json,os,subprocess,urllib.parse,re
U,T=os.environ['U'],os.environ['T']
H=os.environ['H'].replace('https://','').split('/')[0]
if ':' not in H: H+=':2083'
def api(m,f,**q):
    u='https://%s/execute/%s/%s?%s'%(H,m,f,urllib.parse.urlencode(q))
    r=subprocess.run(['curl','-sS','--max-time','60','-H','Authorization: cpanel %s:%s'%(U,T),u],capture_output=True,text=True)
    try: return json.loads(r.stdout)
    except Exception: return {}
d=api('DomainInfo','domains_data',format='hash').get('data') or {}
home=api('Variables','get_user_information').get('data',{}).get('home','')
sites=[(d['main_domain']['domain'],d['main_domain']['documentroot'])]+[(x['domain'],x['documentroot']) for x in d.get('addon_domains',[])]
seen=set()
for dom,root in sorted(sites):
    if root in seen: print(dom,'(mesma pasta)',root.replace(home,'~')); continue
    seen.add(root)
    l=api('Fileman','list_files',dir=root,include_mime='0').get('data') or []
    nomes=[f['file'] for f in l]
    tipo=[]
    if 'wp-config.php' in nomes or 'wp-content' in nomes: tipo.append('WP')
    if 'index.html' in nomes: tipo.append('index.html')
    if 'index.php' in nomes: tipo.append('index.php')
    if 'public' in nomes or 'public_html' in nomes: tipo.append('subpasta-public')
    r=subprocess.run(['curl','-sL','--max-time','25','-A','Mozilla/5.0','-o','/tmp/p.html','-w','%{http_code} %{url_effective}','https://'+dom+'/'],capture_output=True,text=True)
    h=open('/tmp/p.html',errors='ignore').read() if os.path.exists('/tmp/p.html') else ''
    gen=re.findall(r'<meta name="generator" content="([^"]+)"',h)[:1]
    wix='wix' in h.lower()[:20000]
    print(dom,'|',root.replace(home,'~'),'|',','.join(tipo) or '-','|',r.stdout,'|',gen,'wix' if wix else '','| n=%d'%len(nomes),'| rodape:','mademade' if 'pontodot.dev' in h else '-')
    try: os.remove('/tmp/p.html')
    except: pass
