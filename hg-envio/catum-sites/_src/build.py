import json, os, shutil, html, sys
sys.path.insert(0, os.path.dirname(__file__))
from conteudo import SITES, UI, L
sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', '..', 'ecossistema'))
import gerar  # rodape do ecossistema + barra made by pontodot.dev
OUT = os.path.join(os.path.dirname(__file__), '..', 'out')
AS = os.path.join(os.path.dirname(__file__), 'assets')
ZAP = ''   # zap da PD fora dos sites por enquanto (a Gigi e o e-mail atendem)
CSS = r'''
:root{--ink:#121212;--mut:#5b5b5b;--ok:#22b765;--papel:#f6f2e7;--bd:#e4dfd0}
*{box-sizing:border-box;margin:0;padding:0}
html,body{height:100%}
body{font-family:'Inter Tight',system-ui,-apple-system,'Segoe UI',Roboto,sans-serif;color:var(--ink);background:#0d0d0d;-webkit-font-smoothing:antialiased;overflow-x:hidden}
.bg{position:fixed;inset:0;z-index:0;background:#0d0d0d url(assets/voo.jpg) center/cover no-repeat}
.bg video{width:100%;height:100%;object-fit:cover;display:block}
.bg:after{content:"";position:absolute;inset:0;background:linear-gradient(180deg,rgba(0,0,0,.25),rgba(0,0,0,.45))}
.top{position:fixed;top:0;left:0;right:0;z-index:5;display:flex;align-items:center;justify-content:space-between;padding:18px 22px}
.top img{height:20px;width:auto;display:block}
.sel{appearance:none;-webkit-appearance:none;background:rgba(255,255,255,.92);border:0;border-radius:999px;font:500 14px 'Inter Tight',sans-serif;padding:9px 34px 9px 16px;color:var(--ink);cursor:pointer;background-image:linear-gradient(45deg,transparent 50%,#121212 50%),linear-gradient(135deg,#121212 50%,transparent 50%);background-position:calc(100% - 17px) 52%,calc(100% - 12px) 52%;background-size:5px 5px;background-repeat:no-repeat}
[dir=rtl] .sel{padding:9px 16px 9px 34px;background-position:17px 52%,12px 52%}
main{position:relative;z-index:2;min-height:100%;display:flex;align-items:center;justify-content:center;padding:84px 16px 64px}
.card{background:#fff;border-radius:28px;max-width:520px;width:100%;padding:44px 40px 34px;text-align:center;box-shadow:0 30px 80px rgba(0,0,0,.35)}
.wm{display:flex;align-items:baseline;justify-content:center;gap:2px;direction:ltr;margin-bottom:22px;line-height:1}
.wm img{height:46px;width:auto;display:block}
.wm b{font-weight:600;font-size:40px;letter-spacing:-.04em;color:var(--ink)}
.wm.tx b{font-size:44px}
.tag{display:inline-block;font-size:12px;font-weight:600;letter-spacing:.08em;text-transform:uppercase;background:var(--papel);color:var(--ink);border-radius:999px;padding:7px 14px;margin-bottom:18px}
h1{font-weight:600;font-size:clamp(26px,5.4vw,34px);letter-spacing:-.03em;line-height:1.1;margin-bottom:14px;text-wrap:balance}
.card>p{font-size:16px;line-height:1.5;color:var(--mut);margin:0 auto 24px;max-width:420px;text-wrap:pretty}
form{display:flex;flex-direction:column;gap:10px;text-align:start}
input[type=text],input[type=email],input[type=tel]{width:100%;height:52px;border:1px solid var(--bd);border-radius:14px;padding:0 16px;font:400 16px 'Inter Tight',sans-serif;color:var(--ink);background:#fff;outline:0}
input:focus{border-color:var(--ink)}
.hp{position:absolute;inset-inline-start:0;top:0;width:1px;height:1px;opacity:0;pointer-events:none;overflow:hidden}form{position:relative}
.cons{display:flex;gap:10px;align-items:flex-start;font-size:12.5px;line-height:1.45;color:var(--mut);margin:4px 0 4px;text-wrap:pretty}
.cons input{margin-top:2px;width:18px;height:18px;flex:none;accent-color:#121212}
.cons a{color:var(--ink)}
.btn{height:54px;border:0;border-radius:999px;background:var(--ink);color:#fff;font:600 16px 'Inter Tight',sans-serif;cursor:pointer;display:inline-flex;align-items:center;justify-content:center;text-decoration:none;padding:0 28px}
.btn:disabled{opacity:.6;cursor:default}
.btn.ghost{background:transparent;color:var(--ink);border:1px solid var(--ink);height:48px}
.msg{min-height:18px;font-size:13px;color:#b3261e;text-align:center}
.ok{display:none}
.ok h2{font-weight:600;font-size:24px;letter-spacing:-.02em;margin:6px 0 8px;text-wrap:balance}
.ok .chk{width:54px;height:54px;border-radius:50%;background:var(--ok);margin:0 auto 10px;position:relative}
.ok .chk:after{content:"";position:absolute;left:19px;top:12px;width:10px;height:20px;border:solid #fff;border-width:0 3px 3px 0;transform:rotate(45deg)}
.ok p{color:var(--mut);font-size:15px;margin-bottom:16px;text-wrap:pretty}
.enj{margin-top:22px;padding-top:20px;border-top:1px solid var(--bd);display:flex;flex-direction:column;gap:12px;align-items:center}
.enj span{font-size:15px;font-weight:500;text-wrap:balance}
.steps{text-align:start;margin:0 0 20px;display:flex;flex-direction:column;gap:10px}
.steps h2{font-size:14px;font-weight:600;text-transform:uppercase;letter-spacing:.06em;color:var(--mut);margin-bottom:2px}
.steps p{font-size:14.5px;line-height:1.45;color:var(--ink);background:var(--papel);border-radius:14px;padding:12px 14px;text-wrap:pretty}
.leg{margin-top:22px;font-size:11.5px;color:#8a8a8a;line-height:1.5;text-wrap:balance}
.leg a{color:#8a8a8a}
#world{position:fixed;inset:0;z-index:20;background:#0d0d0d;display:none}
#world iframe{width:100%;height:100%;border:0;display:block}
#world .x{position:absolute;top:10px;left:10px;z-index:3;height:38px;border-radius:999px;background:rgba(255,255,255,.92);border:0;padding:0 16px;font:500 14px 'Inter Tight',sans-serif;cursor:pointer}
#gb{position:fixed;right:18px;bottom:18px;z-index:30;width:60px;height:60px;border-radius:50%;border:0;background:#fff;box-shadow:0 8px 28px rgba(0,0,0,.35);cursor:pointer;padding:0;overflow:hidden}
[dir=rtl] #gb{right:auto;left:18px}
#gb img{width:100%;height:100%;object-fit:cover;display:block}
#gp{position:fixed;right:18px;bottom:90px;z-index:31;width:min(380px,calc(100vw - 24px));height:min(520px,calc(100vh - 120px));background:#fff;border-radius:22px;box-shadow:0 20px 60px rgba(0,0,0,.4);display:none;flex-direction:column;overflow:hidden}
[dir=rtl] #gp{right:auto;left:18px}
#gp.on{display:flex}
#gh{display:flex;align-items:center;gap:10px;padding:14px 16px;border-bottom:1px solid var(--bd);font-weight:600;font-size:15px}
#gh img{width:34px;height:34px;border-radius:50%;object-fit:cover}
#gh button{margin-inline-start:auto;border:0;background:none;font-size:15px;cursor:pointer;color:var(--mut);font-family:inherit}
#gm{flex:1;overflow-y:auto;padding:14px;display:flex;flex-direction:column;gap:8px;scrollbar-width:thin}
.m{max-width:86%;padding:10px 13px;border-radius:16px;font-size:14.5px;line-height:1.42;white-space:pre-wrap;text-wrap:pretty}
.m.g{background:var(--papel);align-self:flex-start;border-end-start-radius:4px}
.m.u{background:var(--ink);color:#fff;align-self:flex-end;border-end-end-radius:4px}
.ac{align-self:flex-start;display:flex;gap:8px;flex-wrap:wrap}
.ac a,.ac button{font:500 13px 'Inter Tight',sans-serif;border:1px solid var(--ink);background:#fff;color:var(--ink);border-radius:999px;padding:8px 14px;cursor:pointer;text-decoration:none}
#gf{display:flex;gap:8px;padding:10px;border-top:1px solid var(--bd)}
#gf input{height:44px;border-radius:999px;padding:0 16px;font-size:15px}
#gf button{height:44px;padding:0 18px;border:0;border-radius:999px;background:var(--ink);color:#fff;font:600 14px 'Inter Tight',sans-serif;cursor:pointer}
@media(max-width:520px){.card{padding:34px 22px 26px;border-radius:24px}.wm img{height:38px}.wm b{font-size:33px}.wm.tx b{font-size:36px}}
'''
JS = r'''
(function(){
var D=__DATA__,S=__SITE__,LANGS=['pt','en','es','fr','ar'],API='https://pontodot.ai/',ZAP='__ZAP__';
var lang='en';
function sg(k,v){try{if(v===undefined)return localStorage.getItem(k);localStorage.setItem(k,v)}catch(e){}return null}
function pick(){var q=(location.search.match(/[?&]lang=(\w\w)/)||[])[1];if(q&&LANGS.indexOf(q)>-1)return q;var s=sg('lang_'+S);if(s&&LANGS.indexOf(s)>-1)return s;var n=((navigator.languages&&navigator.languages[0])||navigator.language||'en').slice(0,2).toLowerCase();return LANGS.indexOf(n)>-1?n:'en'}
function $(i){return document.getElementById(i)}
function setLang(l){lang=l;sg('lang_'+S,l);var t=D[l];document.documentElement.lang=l;document.documentElement.dir=l==='ar'?'rtl':'ltr';document.title=t.title;
 var m=document.querySelector('meta[name=description]');if(m)m.content=t.meta;
 document.querySelectorAll('[data-k]').forEach(function(e){var v=t[e.getAttribute('data-k')];if(v!==undefined)e.textContent=v});
 document.querySelectorAll('[data-ph]').forEach(function(e){e.placeholder=t[e.getAttribute('data-ph')]});
 document.querySelectorAll('[data-aria]').forEach(function(e){e.setAttribute('aria-label',t[e.getAttribute('data-aria')])});
 var en=document.querySelector('.enj');if(en&&!t.enj)en.style.display='none';
 $('sel').value=l;document.querySelectorAll('[data-lg]').forEach(function(e){e.hidden=e.getAttribute('data-lg')!==l});semViuva()}
function semViuva(){document.querySelectorAll('h1,.card>p,.m.g,.ok p,.steps p,.enj span').forEach(function(e){if(e.children.length)return;var s=e.textContent.trim();var i=s.lastIndexOf(' ');if(i>0&&s.split(' ').length>3){e.textContent=s.slice(0,i)+' '+s.slice(i+1)}})}
function openWorld(){var w=$('world');if(!w)return;if(!w.getAttribute('data-l')){w.querySelector('iframe').src=API+'catum/';w.setAttribute('data-l','1')}w.style.display='block';document.body.style.overflow='hidden'}
function done(ja){var f=$('f');f.style.display='none';var o=$('ok');o.style.display='block';var en=document.querySelector('.enj');if(en&&D[lang].enj)en.style.display='';
 if(S==='world'){sg('cw_ok','1');setTimeout(openWorld,1100)}}
function submit(ev){ev.preventDefault();var b=$('go'),m=$('msg');m.textContent='';
 var d={lista:S,nome:$('nome').value.trim(),email:$('email').value.trim(),whatsapp:$('zap').value.trim(),aceite:$('cons').checked,lang:lang,site:$('hp').value};
 try{var p=new URLSearchParams(location.search);['utm_source','utm_medium','utm_campaign','utm_content'].forEach(function(k){if(p.get(k)){d.utm=d.utm||{};d.utm[k]=p.get(k)}});if(document.referrer)d.ref=document.referrer.slice(0,200)}catch(e){}
 b.disabled=true;var old=b.textContent;b.textContent=D[lang].enviando+'…';
 fetch(API+'fila.php',{method:'POST',headers:{'Content-Type':'text/plain;charset=UTF-8'},body:JSON.stringify(d)}).then(function(r){return r.json().catch(function(){return{}})}).then(function(j){
  if(j&&j.ok){sg('fila_'+S,'1');done(j.ja)}else{m.textContent=(j&&j.erro)||D[lang].erro;b.disabled=false;b.textContent=old}
 }).catch(function(){m.textContent=D[lang].erro;b.disabled=false;b.textContent=old})}
/* Gigi */
var hist=[],gopen=false;
function addm(c,t){var e=document.createElement('div');e.className='m '+c;e.textContent=t;$('gm').appendChild(e);$('gm').scrollTop=1e9;return e}
function gtoggle(){gopen=!gopen;$('gp').classList.toggle('on',gopen);if(gopen&&!$('gm').children.length){addm('g',D[lang].hello)}if(gopen)setTimeout(function(){$('gi').focus()},50)}
function gsend(ev){ev.preventDefault();var i=$('gi'),t=i.value.trim();if(!t)return;i.value='';addm('u',t);var w=addm('g','…');
 fetch(API+'gigi-site.php',{method:'POST',headers:{'Content-Type':'text/plain;charset=UTF-8'},body:JSON.stringify({site:S,mensagem:t,historico:hist.slice(-8),lang:lang})}).then(function(r){return r.json()}).then(function(j){
  var r=(j&&j.reply)||D[lang].gerr;w.textContent=r;hist.push({role:'user',content:t},{role:'assistant',content:r});
  if(j&&(j.fila||j.zap)){var a=document.createElement('div');a.className='ac';
   if(j.fila){var b=document.createElement('button');b.type='button';b.textContent=D[lang].gfila;b.onclick=function(){gtoggle();var f=$('nome');if(f){f.scrollIntoView({block:'center'});f.focus()}};a.appendChild(b)}
   $('gm').appendChild(a);$('gm').scrollTop=1e9}
 }).catch(function(){w.textContent=D[lang].gerr})}
document.addEventListener('DOMContentLoaded',function(){
 setLang(pick());$('sel').addEventListener('change',function(){setLang(this.value)});
 var f=$('f');if(f)f.addEventListener('submit',submit);
 $('gb').addEventListener('click',gtoggle);$('gx').addEventListener('click',gtoggle);$('gf').addEventListener('submit',gsend);
 var x=$('wx');if(x)x.addEventListener('click',function(){$('world').style.display='none';document.body.style.overflow=''});
 if(S==='world'&&sg('cw_ok')==='1'){openWorld()}
 document.addEventListener('keydown',function(e){if(e.key==='Escape'){if(gopen)gtoggle()}});
 var v=document.querySelector('.bg video');if(v){var p=v.play();if(p&&p.catch)p.catch(function(){})}
});
})();
'''
def page(key, s):
    dom = s['dominio']
    data = {}
    for l in L:
        t = {k: UI[k][l] for k in UI if k not in ('gzaptxt', 'legal')}
        t['gzaptxt'] = UI['gzaptxt'][l].replace('{s}', dom)
        for k in ('tag','h1','p','btn','okt','okp','enj','enjb','hello','meta','steps_t','ios','and','pc','open'):
            if k in s: t[k] = s[k][l]
        t['title'] = {'pt': s['nome'] + ' · Pontodot', 'en': s['nome'] + ' · Pontodot', 'es': s['nome'] + ' · Pontodot', 'fr': s['nome'] + ' · Pontodot', 'ar': s['nome'] + ' · Pontodot'}[l]
        data[l] = t
    en = data['en']
    legal = ''.join('<span data-lang="%s"%s>%s</span>' % (l, '' if l == 'en' else ' hidden', html.escape(UI['legal'][l])) for l in L)
    if s['wm'] == 'catum':
        wm = '<div class="wm"><img src="assets/catum.svg" alt="Catum" height="46"><b>%s</b></div>' % s['suf']
    elif s['wm'] == 'pontodot':
        wm = '<div class="wm"><img src="assets/pontodot.svg" alt="Pontodot" height="46"><b>%s</b></div>' % s['suf']
    else:
        wm = '<div class="wm tx"><b>qrcode4%s</b></div>' % s['suf']
    form = '''<form id="f" novalidate autocomplete="on">
<input type="text" id="nome" name="name" autocomplete="name" data-ph="nome" placeholder="%(nome)s" aria-label="%(nome)s" maxlength="120" required>
<input type="email" id="email" name="email" autocomplete="email" data-ph="email" placeholder="%(email)s" aria-label="%(email)s" maxlength="160" required inputmode="email">
<input type="tel" id="zap" name="tel" autocomplete="tel" data-ph="zap" placeholder="%(zap)s" aria-label="%(zap)s" maxlength="30" required inputmode="tel">
<input class="hp" type="text" id="hp" name="site" tabindex="-1" autocomplete="off" aria-hidden="true">
<label class="cons"><input type="checkbox" id="cons" required><span><span data-k="cons">%(cons)s</span> <a href="https://pontodot.ai/privacidade.html" target="_blank" rel="noopener" data-k="priv">%(priv)s</a> · <a href="https://pontodot.ai/termos.html" target="_blank" rel="noopener" data-k="termos">%(termos)s</a></span></label>
<button class="btn" id="go" type="submit" data-k="btn">%(btn)s</button>
<div class="msg" id="msg" role="alert"></div>
</form>''' % {**en}
    steps = ''
    if key == 'app':
        steps = '<div class="steps"><h2 data-k="steps_t">%s</h2><p data-k="ios">%s</p><p data-k="and">%s</p><p data-k="pc">%s</p></div><a class="btn" style="margin-bottom:22px" href="https://pontodot.ai/" data-k="open">%s</a>' % (en['steps_t'], en['ios'], en['and'], en['pc'], en['open'])
    ok = '<div class="ok" id="ok"><div class="chk"></div><h2 data-k="okt">%s</h2><p data-k="okp">%s</p></div>' % (en['okt'], en['okp'])
    enj = ''
    if en['enj']:
        target = 'https://catum.world/' if s['wm'] == 'catum' or key == 'app' else 'https://pontodot.dev/'
        if key == 'qrcode': target = 'https://pontodot.dev/'
        enj = '<div class="enj"><span data-k="enj">%s</span><a class="btn ghost" href="%s" data-k="enjb">%s</a></div>' % (en['enj'], target, en['enjb'])
    world = ''
    if key == 'world':
        world = '<div id="world"><button class="x" id="wx" type="button">&larr;</button><iframe src="about:blank" title="Catum" allow="camera; microphone; fullscreen; autoplay" referrerpolicy="strict-origin-when-cross-origin"></iframe></div>'
    ld = {"@context": "https://schema.org", "@graph": [
        {"@type": "WebSite", "@id": "https://%s/#site" % dom, "url": "https://%s/" % dom, "name": s['nome'], "inLanguage": ["pt-BR", "en", "es", "fr", "ar"], "description": s['meta']['en'], "publisher": {"@id": "https://pontodot.ai/#org"}},
        {"@type": "Organization", "@id": "https://pontodot.ai/#org", "name": "Pontodot", "legalName": "NOVA HORDA SERVICOS & NEGOCIOS LTDA", "url": "https://pontodot.ai/", "email": "contato@pontodot.com.br", "logo": "https://%s/assets/pontodot.svg" % dom},
    ]}
    hl = ''.join('<link rel="alternate" hreflang="%s" href="https://%s/?lang=%s">' % ({'pt': 'pt-BR'}.get(l, l), dom, l) for l in L) + '<link rel="alternate" hreflang="x-default" href="https://%s/">' % dom
    opts = ''.join('<option value="%s">%s</option>' % (l, n) for l, n in zip(L, ['Português', 'English', 'Español', 'Français', 'العربية']))
    js = JS.replace('__DATA__', json.dumps(data, ensure_ascii=False)).replace('__SITE__', json.dumps(key)).replace('__ZAP__', ZAP)
    h = '''<!doctype html>
<html lang="en" dir="ltr"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1,viewport-fit=cover">
<title>%(title)s</title>
<meta name="description" content="%(meta)s">
<link rel="canonical" href="https://%(dom)s/">%(hl)s
<meta name="theme-color" content="#0d0d0d">
<meta property="og:type" content="website"><meta property="og:site_name" content="%(nome)s"><meta property="og:title" content="%(title)s"><meta property="og:description" content="%(meta)s"><meta property="og:url" content="https://%(dom)s/"><meta property="og:image" content="https://%(dom)s/assets/og.jpg">
<meta name="twitter:card" content="summary_large_image"><meta name="twitter:image" content="https://%(dom)s/assets/og.jpg">
<meta name="robots" content="index,follow,max-image-preview:large">
<link rel="icon" href="assets/icon.png" type="image/png"><link rel="apple-touch-icon" href="assets/icon.png">
<link rel="preconnect" href="https://fonts.googleapis.com"><link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
<link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Inter+Tight:wght@400;500;600&display=swap">
<script type="application/ld+json">%(ld)s</script>
<style>%(css)s</style></head>
<body>
<div class="bg"><video autoplay muted loop playsinline preload="metadata" poster="assets/voo.jpg" aria-hidden="true"><source src="assets/voo.mp4" type="video/mp4"></video></div>
<div class="top"><img src="assets/pontodot-branco.svg" alt="Pontodot" height="20"><select class="sel" id="sel" data-aria="lang" aria-label="%(langl)s">%(opts)s</select></div>
<main><section class="card">%(wm)s
<span class="tag" data-k="tag">%(tag)s</span>
<h1 data-k="h1">%(h1)s</h1>
<p data-k="p">%(p)s</p>
%(steps)s%(form)s%(ok)s%(enj)s
<div class="leg">%(legal)s</div>
</section></main>
%(rodape)s
%(world)s
<button id="gb" type="button" aria-label="Gigi"><img src="assets/gigi.webp" alt="Gigi" width="60" height="60"></button>
<div id="gp" role="dialog" aria-label="Gigi"><div id="gh"><img src="assets/gigi.webp" alt="" width="34" height="34"><span data-k="gt">%(gt)s</span><button id="gx" type="button">&times;</button></div><div id="gm"></div><form id="gf" autocomplete="off"><input type="text" id="gi" data-ph="gph" placeholder="%(gph)s" maxlength="500"><button type="submit">&rarr;</button></form></div>
<script>%(js)s</script>
</body></html>''' % dict(title=html.escape(en['title']), meta=html.escape(en['meta'], True), dom=dom, hl=hl, nome=html.escape(s['nome']), ld=json.dumps(ld, ensure_ascii=False), css=CSS, langl=en['lang'], opts=opts, wm=wm, tag=en['tag'], h1=en['h1'], p=en['p'], steps=steps, form=form if True else '', ok=ok, enj=enj, legal=legal.replace('data-lang', 'data-lg'), world=world, rodape=(gerar.bloco_assina() if key == 'qrcode' else gerar.bloco_rodape()), gt=en['gt'], gph=en['gph'], js=js)
    # legal line: single language dynamic -> keep simple: replaced by JS below
    return h
def main():
    if os.path.isdir(OUT): shutil.rmtree(OUT)
    for key, s in SITES.items():
        if s.get('dominio') == 'qrcode4.fun': continue   # o qrcode4.fun virou produto: o site mora em hg-envio/qrcode4/site
        d = os.path.join(OUT, s['dominio']); os.makedirs(d + '/assets')
        for f in ('catum.svg', 'pontodot.svg', 'pontodot-branco.svg', 'gigi.webp', 'voo.mp4', 'voo.jpg'): shutil.copy(os.path.join(AS, f), d + '/assets/' + f)
        for f in ('og.jpg', 'icon.png'):
            p = os.path.join(AS, f)
            if os.path.exists(p): shutil.copy(p, d + '/assets/' + f)
        for f in ('pd-logo.svg', 'catum-logo.svg'): shutil.copy(os.path.join(os.path.dirname(os.path.abspath(gerar.__file__)), f), d + '/' + f)
        open(d + '/index.html', 'w', encoding='utf-8').write(page(key, s))
        dom = s['dominio']
        open(d + '/robots.txt', 'w').write('User-agent: *\nAllow: /\n\nUser-agent: GPTBot\nAllow: /\nUser-agent: ClaudeBot\nAllow: /\nUser-agent: PerplexityBot\nAllow: /\nUser-agent: Google-Extended\nAllow: /\n\nSitemap: https://%s/sitemap.xml\n' % dom)
        open(d + '/sitemap.xml', 'w').write('<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9" xmlns:xhtml="http://www.w3.org/1999/xhtml">\n<url><loc>https://%s/</loc><lastmod>2026-12-12</lastmod>%s</url>\n</urlset>\n' % (dom, ''.join('<xhtml:link rel="alternate" hreflang="%s" href="https://%s/?lang=%s"/>' % ({'pt': 'pt-BR'}.get(l, l), dom, l) for l in L)))
        open(d + '/llms.txt', 'w', encoding='utf-8').write('# %s\n\n> %s\n\nEcosystem: Pontodot (https://pontodot.ai/). Languages: Portuguese, English, Spanish, French, Arabic.\nOperator: NOVA HORDA SERVICOS & NEGOCIOS LTDA (trade name Pontodot), CNPJ 43.383.376/0001-35.\nContact: contato@pontodot.com.br\nPrivacy: https://pontodot.ai/privacidade.html\n' % (s['nome'], s['meta']['en']))
        open(d + '/.htaccess', 'w').write('''RewriteEngine On
RewriteCond %{REQUEST_URI} !^/\\.well-known/ [NC]
RewriteCond %{HTTPS} !=on [OR]
RewriteCond %{HTTP_HOST} ^www\\. [NC]
RewriteRule ^ https://''' + dom + '''%{REQUEST_URI} [L,R=301]
<IfModule mod_deflate.c>
AddOutputFilterByType DEFLATE text/html text/css application/javascript application/json image/svg+xml text/plain application/xml
</IfModule>
<IfModule mod_expires.c>
ExpiresActive On
ExpiresByType image/webp "access plus 30 days"
ExpiresByType image/jpeg "access plus 30 days"
ExpiresByType image/png "access plus 30 days"
ExpiresByType image/svg+xml "access plus 30 days"
ExpiresByType video/mp4 "access plus 30 days"
ExpiresByType text/html "access plus 0 seconds"
</IfModule>
<IfModule mod_headers.c>
Header always set X-Content-Type-Options "nosniff"
Header always set Referrer-Policy "strict-origin-when-cross-origin"
Header always set Strict-Transport-Security "max-age=31536000"
Header always set Permissions-Policy 'camera=(self "https://pontodot.ai"), microphone=(self "https://pontodot.ai"), geolocation=()'
</IfModule>
DirectoryIndex index.html
''')
        if dom == 'qrcode4.fun':   # link curto do QR dinâmico: qrcode4.fun/c/<código> -> c.php (enviado pelo fluxo "qrcode4.fun — enviar redirecionador")
            h = open(d + '/.htaccess').read().replace('[L,R=301]\n', '[L,R=301]\nRewriteRule ^c/([A-Za-z0-9]{4,12})/?$ c.php?s=$1 [L,QSA]\n', 1)
            open(d + '/.htaccess', 'w').write(h)
        shutil.make_archive(os.path.join(OUT, '..', 'zip-' + dom), 'zip', d)
        print(dom, os.path.getsize(os.path.join(OUT, '..', 'zip-' + dom + '.zip')))
main()
