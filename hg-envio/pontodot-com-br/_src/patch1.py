import re,sys
p='index.html'
s=open(p,encoding='utf8').read()
def rep(a,b,cnt=1):
    global s
    assert s.count(a)==cnt,(s.count(a),a[:70])
    s=s.replace(a,b)

# 1. cabeça: idioma decidido antes de pintar
rep("<script>document.documentElement.className+=' js'</script>",
"""<script>document.documentElement.className+=' js';
/* idioma: o site sempre abre em inglês; quem já escolheu fica com a escolha; ?lang=pt força */
(function(){var H=document.documentElement,L=['pt','en','es','fr','ar'],l=null,q;
try{q=location.search.match(/[?&]lang=([a-z]{2})/);if(q&&L.indexOf(q[1])>-1){l=q[1];localStorage.setItem('pd_lang',l)}else l=localStorage.getItem('pd_lang')}catch(e){}
if(L.indexOf(l)<0)l='en';window.PD_LANG=l;
if(l!=='pt'){H.className+=' pdw';setTimeout(function(){H.className=H.className.replace(' pdw','')},2500)}})();
</script>""")

# 2. css base (depois de .lan .l2)
rep(".lan .l2{display:none}\n",""".lan .l2{display:none}
html.pdw body{visibility:hidden}
/* menu de idioma: bandeira + sigla, abre uma caixinha */
.pdl{position:relative}
.pdl-b{display:inline-flex;align-items:center;gap:8px;height:36px;padding:0 11px 0 9px;border-radius:999px;border:1px solid var(--line);background:transparent;color:var(--ink);font:inherit;font-size:12px;font-weight:600;letter-spacing:.08em;cursor:pointer;transition:background .2s,border-color .2s}
.pdl-b:hover,.pdl.on .pdl-b{background:var(--soft);border-color:rgba(0,0,0,.25)}
.pdl .fg{width:18px;height:18px;border-radius:50%;box-shadow:0 0 0 1px rgba(0,0,0,.14);flex:none;display:block}
.pdl .cv{opacity:.55;transition:transform .2s}.pdl.on .cv{transform:rotate(180deg)}
.pdl-m{position:absolute;top:calc(100% + 8px);inset-inline-end:0;min-width:178px;margin:0;padding:6px;list-style:none;background:#fff;border:1px solid var(--line);border-radius:16px;box-shadow:0 18px 50px rgba(0,0,0,.16);z-index:60;animation:pdlin .16s ease}
.pdl-m[hidden]{display:none}
@keyframes pdlin{from{opacity:0;transform:translateY(-4px)}}
.pdl-i{display:flex;align-items:center;gap:11px;width:100%;padding:9px 10px;border:0;background:transparent;border-radius:10px;font:inherit;font-size:14.5px;color:var(--ink);cursor:pointer;text-align:start}
.pdl-i:hover,.pdl-i.at{background:var(--soft)}
.pdl-i i{margin-inline-start:auto;width:6px;height:6px;border-radius:50%;background:var(--ok);opacity:0}.pdl-i.at i{opacity:1}
/* barrinha do mobile */
.bgr{display:none;position:relative;width:40px;height:40px;border:0;background:transparent;cursor:pointer;flex:none;margin-inline-end:-8px}
.bgr i{position:absolute;left:10px;right:10px;height:2px;border-radius:2px;background:var(--ink);transition:transform .25s,top .25s}
.bgr i:nth-child(1){top:15px}.bgr i:nth-child(2){top:23px}
.ms-on .bgr i:nth-child(1){top:19px;transform:rotate(45deg)}.ms-on .bgr i:nth-child(2){top:19px;transform:rotate(-45deg)}
.ms{display:none}
/* convite de idioma pela região */
.pdsug{position:fixed;left:50%;top:76px;z-index:60;transform:translate(-50%,-14px);opacity:0;pointer-events:none;display:flex;align-items:center;flex-wrap:wrap;justify-content:center;gap:8px 12px;max-width:calc(100vw - 24px);padding:12px 14px 12px 18px;background:#fff;border:1px solid var(--line);border-radius:20px;box-shadow:0 18px 50px rgba(0,0,0,.16);font-size:14.5px;transition:opacity .4s,transform .5s cubic-bezier(.2,.8,.2,1)}
.pdsug.on{opacity:1;transform:translate(-50%,0);pointer-events:auto}
.pdsug span{font-weight:550}
.pdsug button{font:inherit;font-size:13.5px;height:34px;padding:0 14px;border-radius:999px;cursor:pointer;border:1px solid var(--line);background:transparent;color:var(--ink)}
.pdsug .go{background:var(--ink);color:#fff;border-color:var(--ink)}
html.rtl body{text-align:start}
""")

# 3. css mobile
rep("  .hd{padding:12px 16px;gap:10px}.hd img{height:24px}.hd nav{display:none}.hd .btn{padding:0 14px}\n",
"""  .hd{padding:12px 16px;gap:10px}.hd img{height:24px}.hd nav{display:none}.hd .btn{padding:0 14px}
  .bgr{display:block}.hd-r>.btn,.hd #pdl-d{display:none}
  .ms{display:block;position:fixed;top:0;left:0;right:0;z-index:49;max-height:100svh;overflow:auto;padding:66px 20px 22px;background:#fff;box-shadow:0 24px 60px rgba(0,0,0,.18);border-radius:0 0 24px 24px}
  .ms[hidden]{display:none}
  .ms nav{display:flex;flex-direction:column}
  .ms nav a{padding:15px 0;border-bottom:1px solid var(--line);font-size:22px;font-weight:650;letter-spacing:-.02em;text-decoration:none;color:var(--ink)}
  .ms>.btn{width:100%;margin-top:20px;height:50px}
  .ms .pdl{margin-top:14px}.ms .pdl-b{width:100%;height:46px;font-size:13px}.ms .pdl-b .cv{margin-inline-start:auto}
  .ms .pdl-m{position:static;margin-top:8px;box-shadow:none;animation:none}
  .pdsug{top:66px}
""")

# 4. html cabeçalho + folha
rep("""<a class="btn" href="#gigi">Falar com a Gigi</a></div>
</header>""","""<a class="btn" href="#gigi">Falar com a Gigi</a><span id="pdl-d"></span><button class="bgr" id="bgr" type="button" aria-label="Menu" aria-expanded="false" aria-controls="ms"><i></i><i></i></button></div>
</header>
<div class="ms" id="ms" hidden><nav aria-label="Seções"><a href="#servicos">Serviços</a><a href="#historia">História</a><a href="#clientes">Clientes atendidos</a><a href="#gigi">Qual é o seu caso</a></nav><a class="btn vd" href="#gigi">Falar com a Gigi</a><div id="pdl-m"></div></div>""")

# 5. script do motor antes do script principal
rep("<script>\n(function(){\n'use strict';\n/* ====== CONFIGURAÇÃO","<script src=\"i18n.js?v=1\"></script>\n<script>\n(function(){\n'use strict';\n/* ====== CONFIGURAÇÃO")
open(p,'w',encoding='utf8').write(s)
print('ok')
