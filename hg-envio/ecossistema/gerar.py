# Gera os blocos compartilhados do ecossistema Pontodot:
#   bloco-rodape.html  = rodape grande (links de todos os sites) + troca da palavra "Catum" pelo logo + barra "made by pontodot.dev"
#   bloco-assina.html  = so a barra "made by pontodot.dev" (para qualquer site, de cliente ou nosso)
#   pd-logo.svg / catum-logo.svg = logos usados por mascara (cor vem do texto)
import json, os
AQUI = os.path.dirname(os.path.abspath(__file__))

SITES = [
    # (grupo, dominio, rotulo-chave, catum?)
    ('pd', 'pontodot.ai', 'd_ai', False),
    ('pd', 'pontodot.dev', 'd_dev', False),
    ('pd', 'pontodot.com.br', 'd_br', False),
    ('ct', 'catum.world', 'd_world', True),
    ('ct', 'catum.store', 'd_store', True),
    ('ct', 'catum.work', 'd_work', True),
]
T = {
 'pt': {'tag': 'Plataforma de trabalho criativo com IA, feita para agências e equipes.', 'g_pd': 'Pontodot', 'g_ct': 'Catum', 'g_fx': 'Ferramentas', 'cta': 'Abrir a plataforma',
        'd_ai': 'A plataforma. Entre e trabalhe.', 'd_dev': 'Site internacional, em inglês.', 'd_br': 'Site em português.', 'd_app': 'Baixe o app da plataforma.',
        'd_world': 'Entre no mundo de Catum.', 'd_store': 'A loja de Catum, em breve.', 'd_work': 'As ferramentas de Catum, em breve.', 'd_qr': 'QR Codes para negócios.',
        'priv': 'Privacidade', 'termos': 'Termos', 'sup': 'Suporte', 'rights': 'Todos os direitos reservados.'},
 'en': {'tag': 'A creative work platform with AI, built for agencies and teams.', 'g_pd': 'Pontodot', 'g_ct': 'Catum', 'g_fx': 'Tools', 'cta': 'Open the platform',
        'd_ai': 'The platform. Sign in and work.', 'd_dev': 'International site, in English.', 'd_br': 'Site in Portuguese.', 'd_app': 'Get the platform app.',
        'd_world': 'Enter the world of Catum.', 'd_store': 'The Catum store, coming soon.', 'd_work': 'Catum tools, coming soon.', 'd_qr': 'QR Codes for business.',
        'priv': 'Privacy', 'termos': 'Terms', 'sup': 'Support', 'rights': 'All rights reserved.'},
 'es': {'tag': 'Plataforma de trabajo creativo con IA, hecha para agencias y equipos.', 'g_pd': 'Pontodot', 'g_ct': 'Catum', 'g_fx': 'Herramientas', 'cta': 'Abrir la plataforma',
        'd_ai': 'La plataforma. Entra y trabaja.', 'd_dev': 'Sitio internacional, en inglés.', 'd_br': 'Sitio en portugués.', 'd_app': 'Descarga la app de la plataforma.',
        'd_world': 'Entra al mundo de Catum.', 'd_store': 'La tienda de Catum, muy pronto.', 'd_work': 'Las herramientas de Catum, muy pronto.', 'd_qr': 'Códigos QR para negocios.',
        'priv': 'Privacidad', 'termos': 'Términos', 'sup': 'Soporte', 'rights': 'Todos los derechos reservados.'},
 'fr': {'tag': "Plateforme de travail créatif avec IA, conçue pour les agences et les équipes.", 'g_pd': 'Pontodot', 'g_ct': 'Catum', 'g_fx': 'Outils', 'cta': 'Ouvrir la plateforme',
        'd_ai': 'La plateforme. Connectez-vous et travaillez.', 'd_dev': 'Site international, en anglais.', 'd_br': 'Site en portugais.', 'd_app': "Téléchargez l'app de la plateforme.",
        'd_world': 'Entrez dans le monde de Catum.', 'd_store': 'La boutique de Catum, bientôt.', 'd_work': 'Les outils de Catum, bientôt.', 'd_qr': 'QR Codes pour les entreprises.',
        'priv': 'Confidentialité', 'termos': 'Conditions', 'sup': 'Assistance', 'rights': 'Tous droits réservés.'},
 'ar': {'tag': 'منصة عمل إبداعي بالذكاء الاصطناعي، مصممة للوكالات والفرق.', 'g_pd': 'Pontodot', 'g_ct': 'Catum', 'g_fx': 'أدوات', 'cta': 'افتح المنصة',
        'd_ai': 'المنصة. ادخل واعمل.', 'd_dev': 'الموقع الدولي، بالإنجليزية.', 'd_br': 'الموقع بالبرتغالية.', 'd_app': 'حمّل تطبيق المنصة.',
        'd_world': 'ادخل إلى عالم Catum.', 'd_store': 'متجر Catum، قريبًا.', 'd_work': 'أدوات Catum، قريبًا.', 'd_qr': 'رموز QR للأعمال.',
        'priv': 'الخصوصية', 'termos': 'الشروط', 'sup': 'الدعم', 'rights': 'جميع الحقوق محفوظة.'},
}

CSS_LOGO = '''.catum-l{display:inline-block;height:1.05em;aspect-ratio:1685.9/411.5;background:currentColor;-webkit-mask:url(/catum-logo.svg) center/contain no-repeat;mask:url(/catum-logo.svg) center/contain no-repeat;vertical-align:-.04em;margin:-.2em .08em}'''

CSS_BAR = '''#pd-assina{display:block!important;position:relative!important;width:100%!important;margin:0!important;padding:10px 16px!important;background:#000!important;text-align:center!important;font:500 11px/1.2 system-ui,-apple-system,"Segoe UI",Roboto,sans-serif!important;letter-spacing:.09em!important;text-transform:none!important;color:#8d8d8d!important;box-sizing:border-box!important}
#pd-assina a{color:#fff!important;text-decoration:none!important;font-weight:600!important;letter-spacing:.09em!important;border:0!important;padding:0!important}
#pd-assina a:hover{text-decoration:underline!important;text-underline-offset:3px}
#pd-assina span{color:#8d8d8d!important}'''
BAR_HTML = '<div id="pd-assina"><span>made by</span> <a href="https://pontodot.dev/" target="_blank" rel="noopener" title="Pontodot — sites e plataformas">pontodot.dev</a></div>'

CSS_FOOT = '''
.pdr{background:#000;color:#f3f1ea;font-family:'Inter Tight',system-ui,-apple-system,'Segoe UI',Roboto,sans-serif;position:relative;z-index:3;-webkit-font-smoothing:antialiased;font-size:14px;line-height:1.5;text-align:start}
.pdr *{box-sizing:border-box;margin:0}
.pdr a{color:inherit;text-decoration:none}
.pdr-w{max-width:1280px;margin:0 auto;padding:clamp(40px,5.5vw,76px) clamp(20px,4vw,56px) clamp(20px,2.4vw,30px)}
.pdr-m{display:grid;grid-template-columns:minmax(0,1fr) minmax(0,1.4fr);gap:36px clamp(32px,7vw,120px);align-items:start}
.pdr-logo{display:block;height:34px;aspect-ratio:1566.4/386;background:#fff;-webkit-mask:url(/pd-logo.svg) left center/contain no-repeat;mask:url(/pd-logo.svg) left center/contain no-repeat}
[dir=rtl] .pdr-logo{-webkit-mask-position:right center;mask-position:right center}
.pdr-tag{margin-top:16px;max-width:30ch;font-size:14px;color:rgba(243,241,234,.62);text-wrap:balance}
.pdr-ct{margin-top:18px;display:flex;flex-direction:column;gap:4px;font-size:13.5px}
.pdr-ct a{color:rgba(243,241,234,.86);width:fit-content;transition:color .25s}
.pdr-ct a:hover,.pdr-l a:hover,.pdr-leg nav a:hover{color:#fff}
.pdr-ct .pdr-em{font-size:11.5px;color:rgba(243,241,234,.5)}
.pdr-cols{display:grid;grid-template-columns:1fr 1fr;gap:28px clamp(24px,4vw,64px)}
.pdr-gl{display:flex;align-items:center;height:20px;margin-bottom:12px;font-size:11px;font-weight:600;letter-spacing:.16em;text-transform:uppercase;color:rgba(243,241,234,.42)}
.pdr-gl .catum-l{height:18px;margin:0;opacity:.8;vertical-align:baseline}
.pdr-l{display:flex;flex-direction:column;gap:2px}
.pdr-l a{display:flex;align-items:center;justify-content:space-between;gap:12px;padding:7px 0;border-bottom:1px solid rgba(243,241,234,.1);font-size:16px;font-weight:500;letter-spacing:-.01em;color:rgba(243,241,234,.9);transition:color .25s,padding .3s}
.pdr-l a:hover{padding-inline-start:6px}
.pdr-d{direction:ltr;unicode-bidi:isolate;white-space:nowrap}
.pdr-d .catum-l{height:1.15em;margin:0;vertical-align:-.1em}
.pdr-ar{width:13px;height:13px;flex:none;opacity:.45}
[dir=rtl] .pdr-ar{transform:scaleX(-1)}
.pdr-leg{display:flex;flex-wrap:wrap;gap:8px 28px;justify-content:space-between;align-items:flex-start;margin-top:clamp(28px,3.6vw,48px);padding-top:16px;border-top:1px solid rgba(243,241,234,.07);font-size:11px;line-height:1.6;color:rgba(243,241,234,.26)}
.pdr-leg p{max-width:92ch;text-wrap:pretty;margin:0}
.pdr-leg .nota{margin:0 0 6px!important;color:rgba(243,241,234,.22)!important;font-size:11px!important}
.pdr-leg nav{display:flex;gap:4px 18px;flex-wrap:wrap}
.pdr-leg nav a{color:rgba(243,241,234,.34);transition:color .25s}
.pdr a:focus-visible{outline:2px solid #f3f1ea;outline-offset:3px;border-radius:4px}
@media(max-width:820px){.pdr-m{grid-template-columns:1fr}.pdr-cols{grid-template-columns:1fr 1fr}}
@media(max-width:480px){.pdr-cols{grid-template-columns:1fr}}
@media(prefers-reduced-motion:reduce){.pdr *{transition:none!important}}
'''

ARROW = '<svg class="pdr-ar" viewBox="0 0 24 24" aria-hidden="true"><path d="M6 6h12v12M18 6 6 18" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="square"/></svg>'

def row(dom, key, catum):
    nome, resto = dom.split('.', 1)
    d = ('<span class="catum-l" role="img" aria-label="Catum"></span>.' + resto) if catum else dom
    return '<a href="https://%s/"><span class="pdr-d">%s</span>%s</a>' % (dom, d, ARROW)

def footer_html(legal_extra=''):
    g = {'pd': [], 'ct': []}
    for gr, dom, key, c in SITES: g[gr].append(row(dom, key, c))
    return ('<div class="pdr" id="pd-rodape" role="contentinfo" aria-label="Pontodot"><div class="pdr-w">'
        '<div class="pdr-m"><div><a class="pdr-logo" href="https://pontodot.dev/" role="img" aria-label="Pontodot"></a>'
        '<p class="pdr-tag" data-pdr="tag"></p>'
        '<div class="pdr-ct"><a href="https://instagram.com/pontodot.ai" target="_blank" rel="noopener">@pontodot.ai</a>'
        '<a class="pdr-em" href="mailto:contato@pontodot.com.br">contato@pontodot.com.br</a></div></div>'
        '<div class="pdr-cols"><div><div class="pdr-gl">Pontodot</div><div class="pdr-l">' + ''.join(g['pd']) + '</div></div>'
        '<div><div class="pdr-gl"><span class="catum-l" role="img" aria-label="Catum"></span></div><div class="pdr-l">' + ''.join(g['ct']) + '</div></div></div></div>'
        '<div class="pdr-leg"><div>' + legal_extra + '<p>&copy; 2026 Pontodot &middot; NOVA HORDA SERVICOS &amp; NEGOCIOS LTDA &middot; CNPJ 43.383.376/0001-35 &middot; <span data-pdr="rights"></span></p></div>'
        '<nav><a href="https://pontodot.ai/privacidade.html" data-pdr="priv">Privacidade</a><a href="https://pontodot.ai/termos.html" data-pdr="termos">Termos</a><a href="https://pontodot.ai/suporte.html" data-pdr="sup">Suporte</a></nav></div>'
        '</div></div>')

JS = r'''<script>
(function(){
var T=__T__;
function L(){var l=(document.documentElement.lang||'en').slice(0,2).toLowerCase();return T[l]?l:'en'}
function pdr(){var t=T[L()];document.querySelectorAll('[data-pdr]').forEach(function(e){var v=t[e.getAttribute('data-pdr')];if(v!==undefined&&e.textContent!==v)e.textContent=v})}
/* a palavra "Catum" (e "catum" em endereços) sempre aparece com o logo */
var RX=/\bcatum\b/gi,SKIP={SCRIPT:1,STYLE:1,TEXTAREA:1,INPUT:1,OPTION:1,SELECT:1,TITLE:1,NOSCRIPT:1,CODE:1,PRE:1};
function logo(){
  var w=document.createTreeWalker(document.body,NodeFilter.SHOW_TEXT,{acceptNode:function(n){
    var p=n.parentNode;if(!p||SKIP[p.nodeName]||(p.closest&&p.closest('.catum-l,[data-no-logo]')))return NodeFilter.FILTER_REJECT;
    RX.lastIndex=0;return RX.test(n.nodeValue)?NodeFilter.FILTER_ACCEPT:NodeFilter.FILTER_REJECT}});
  var ns=[],n;while((n=w.nextNode()))ns.push(n);
  ns.forEach(function(n){var f=document.createDocumentFragment(),s=n.nodeValue,i=0,m;RX.lastIndex=0;
    while((m=RX.exec(s))){if(m.index>i)f.appendChild(document.createTextNode(s.slice(i,m.index)));
      var e=document.createElement('span');e.className='catum-l';e.setAttribute('role','img');e.setAttribute('aria-label','Catum');f.appendChild(e);i=m.index+m[0].length}
    if(i<s.length)f.appendChild(document.createTextNode(s.slice(i)));n.parentNode.replaceChild(f,n)});
}
var tm=0;function tudo(){pdr();logo()}
function agenda(){clearTimeout(tm);tm=setTimeout(tudo,60)}
if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',tudo);else tudo();
new MutationObserver(agenda).observe(document.documentElement,{attributes:true,attributeFilter:['lang']});
new MutationObserver(agenda).observe(document.body,{childList:true,subtree:true,characterData:true});
})();
</script>'''

def bloco_rodape(legal_extra=''):
    return ('<!--pd-rodape-->\n<style>' + CSS_LOGO + CSS_FOOT + CSS_BAR + '</style>\n' + footer_html(legal_extra) + '\n' + BAR_HTML + '\n'
            + JS.replace('__T__', json.dumps(T, ensure_ascii=False)) + '\n<!--/pd-rodape-->')

def bloco_assina():
    return '<!--pd-assina--><style>' + CSS_BAR + '</style>' + BAR_HTML + '<!--/pd-assina-->'

if __name__ == '__main__':
    open(os.path.join(AQUI, 'bloco-rodape.html'), 'w', encoding='utf-8').write(bloco_rodape())
    open(os.path.join(AQUI, 'bloco-assina.html'), 'w', encoding='utf-8').write(bloco_assina())
    print(len(bloco_rodape()), len(bloco_assina()))
