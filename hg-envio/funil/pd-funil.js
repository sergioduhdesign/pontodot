/* Pontodot — funil de pré-cadastro (formulário), banner de oferta e Gigi de recepção.
   Um arquivo só, usado nas LPs e sites da casa. Configuração em window.PD_FUNIL antes deste script:
   { funil:'autoria'|'pontodot'|'strat', lang:'pt', privacidade:'/privacidade', tema:{bg,fg,acc,accFg,raio},
     form:{titulo,texto,ok}, banner:{selo,titulo,texto,cta,href,form}, gigi:{site,avatar,nome,oi,chips:[]} }
   API: PDFunil.abrir({interesse, conversa}) abre o formulário. */
(function(){
'use strict';
if(window.PDFunil)return;
var C=window.PD_FUNIL||{},BASE=C.base||'https://sd.sergioduh.com',D=document;
function lang(){var l=C.lang||window.PD_LANG||'pt';return TX[l]?l:'pt'}
var TX={
pt:{t:'Pré-cadastro',p:'Deixe seus dados e a equipe retorna em breve, pelo WhatsApp.',nome:'Nome',email:'E-mail',doc:'CPF ou CNPJ',zap:'WhatsApp com DDD',ck:'Concordo em ser contatado e com a',pv:'Política de Privacidade',go:'Enviar pré-cadastro',wait:'Enviando...',ok:'Recebido. A equipe retorna em breve pelo WhatsApp.',x:'Fechar',err:'Não deu para enviar agora. Tente de novo em instantes.',cad:'Fazer pré-cadastro',ph:'Digite uma mensagem',send:'Enviar',on:'online',talk:'Conversar com a Gigi',min:'Minimizar conversa'},
en:{t:'Pre-registration',p:'Leave your details and the team will get back to you shortly, on WhatsApp.',nome:'Name',email:'Email',doc:'Company or tax ID',zap:'WhatsApp with country code',ck:'I agree to be contacted and to the',pv:'Privacy Policy',go:'Send pre-registration',wait:'Sending...',ok:'Received. The team will get back to you shortly on WhatsApp.',x:'Close',err:'We could not send this now. Please try again shortly.',cad:'Pre-register',ph:'Type a message',send:'Send',on:'online',talk:'Talk to Gigi',min:'Minimize chat'},
es:{t:'Pre-registro',p:'Deja tus datos y el equipo te responde pronto, por WhatsApp.',nome:'Nombre',email:'Correo',doc:'Documento fiscal',zap:'WhatsApp con prefijo',ck:'Acepto ser contactado y la',pv:'Política de Privacidad',go:'Enviar pre-registro',wait:'Enviando...',ok:'Recibido. El equipo te responde pronto por WhatsApp.',x:'Cerrar',err:'No pudimos enviar ahora. Inténtalo en unos instantes.',cad:'Hacer pre-registro',ph:'Escribe un mensaje',send:'Enviar',on:'en línea',talk:'Hablar con Gigi',min:'Minimizar chat'},
fr:{t:'Pré-inscription',p:'Laissez vos coordonnées et l’équipe vous répond rapidement, sur WhatsApp.',nome:'Nom',email:'E-mail',doc:'Numéro d’identification',zap:'WhatsApp avec indicatif',ck:'J’accepte d’être contacté et la',pv:'Politique de confidentialité',go:'Envoyer',wait:'Envoi...',ok:'Reçu. L’équipe vous répond rapidement sur WhatsApp.',x:'Fermer',err:'Envoi impossible pour le moment. Réessayez dans un instant.',cad:'Se pré-inscrire',ph:'Écrivez un message',send:'Envoyer',on:'en ligne',talk:'Parler à Gigi',min:'Réduire'},
ar:{t:'تسجيل مسبق',p:'اترك بياناتك وسيتواصل معك الفريق قريبًا عبر واتساب.',nome:'الاسم',email:'البريد الإلكتروني',doc:'رقم الهوية أو السجل',zap:'واتساب مع رمز الدولة',ck:'أوافق على التواصل معي وعلى',pv:'سياسة الخصوصية',go:'إرسال',wait:'جارٍ الإرسال...',ok:'تم الاستلام. سيتواصل معك الفريق قريبًا عبر واتساب.',x:'إغلاق',err:'تعذر الإرسال الآن. حاول بعد قليل.',cad:'سجّل الآن',ph:'اكتب رسالة',send:'إرسال',on:'متصل',talk:'تحدث مع جيجي',min:'تصغير'}};
function T(k){return TX[lang()][k]}
function el(t,c,h){var e=D.createElement(t);if(c)e.className=c;if(h!=null)e.textContent=h;return e}
var th=C.tema||{},css=
'.pf-ov{position:fixed;inset:0;z-index:2147483000;background:rgba(0,0,0,.62);display:flex;align-items:center;justify-content:center;padding:16px;opacity:0;transition:opacity .2s}.pf-ov.on{opacity:1}'+
'.pf-c{--b:'+(th.bg||'#0e0e0e')+';--f:'+(th.fg||'#f1efe9')+';--a:'+(th.acc||'#ffffff')+';--af:'+(th.accFg||'#000000')+';--r:'+(th.raio||'14px')+';position:relative;width:100%;max-width:400px;max-height:calc(100dvh - 32px);overflow:auto;background:var(--b);color:var(--f);border:1px solid rgba(128,128,128,.28);border-radius:var(--r);padding:26px 24px 22px;font:400 15px/1.45 system-ui,-apple-system,"Segoe UI",Roboto,sans-serif;box-sizing:border-box;text-align:start}'+
'.pf-c *{box-sizing:border-box}.pf-c h3{margin:0 28px 6px 0;font:700 20px/1.15 inherit;font-family:inherit;color:inherit;letter-spacing:-.01em;text-wrap:balance}.pf-c p{margin:0 0 16px;font-size:14px;opacity:.78;text-wrap:pretty}'+
'.pf-x{position:absolute;top:10px;inset-inline-end:10px;width:34px;height:34px;border:0;background:transparent;color:inherit;font:300 24px/1 system-ui;cursor:pointer;opacity:.7}.pf-x:hover{opacity:1}'+
'.pf-c label{display:block;font-size:12px;opacity:.72;margin:0 0 4px}.pf-c .pf-i{width:100%;height:44px;margin:0 0 12px;padding:0 12px;background:rgba(128,128,128,.12);color:inherit;border:1px solid rgba(128,128,128,.34);border-radius:calc(var(--r) * .6);font:400 16px/1 inherit;font-family:inherit;outline:0}.pf-c .pf-i:focus{border-color:var(--a)}'+
'.pf-c .pf-ck{display:flex;gap:9px;align-items:flex-start;font-size:12.5px;line-height:1.4;opacity:.85;margin:2px 0 14px;cursor:pointer}.pf-ck input{margin:2px 0 0;width:16px;height:16px;flex:none;accent-color:var(--a)}.pf-ck a{color:inherit;text-decoration:underline}'+
'.pf-go{width:100%;min-height:48px;border:0;border-radius:calc(var(--r) * .6);background:var(--a);color:var(--af);font:700 15px/1.1 inherit;font-family:inherit;cursor:pointer}.pf-go[disabled]{opacity:.6;cursor:default}'+
'.pf-er{min-height:18px;margin:8px 0 0;font-size:13px;color:#ff8a7a}.pf-hp{position:absolute;left:-9999px;width:1px;height:1px;opacity:0}'+
'.pf-ok{padding:14px 0 6px;font-size:16px;line-height:1.45;text-wrap:pretty}'+
/* banner de oferta, topo direito */
'.pf-bn{--b:'+(th.bg||'#0e0e0e')+';--f:'+(th.fg||'#f1efe9')+';--a:'+(th.acc||'#ffffff')+';--af:'+(th.accFg||'#000000')+';--r:'+(th.raio||'14px')+';position:fixed;top:84px;right:18px;z-index:80;width:min(340px,calc(100vw - 32px));background:var(--b);color:var(--f);border:1px solid rgba(128,128,128,.28);border-radius:var(--r);padding:20px 20px 18px;font:400 14px/1.45 system-ui,-apple-system,"Segoe UI",Roboto,sans-serif;box-shadow:0 22px 50px -22px rgba(0,0,0,.6);transform:translateY(-14px);opacity:0;transition:transform .45s cubic-bezier(.2,.7,.2,1),opacity .45s;box-sizing:border-box}.pf-bn.on{transform:none;opacity:1}'+
'.pf-bn small{display:block;font:700 10.5px/1 inherit;font-family:inherit;letter-spacing:.14em;text-transform:uppercase;opacity:.6;margin:0 30px 10px 0}.pf-bn b{display:block;font:700 19px/1.15 inherit;font-family:inherit;letter-spacing:-.01em;margin:0 0 8px;text-wrap:balance}.pf-bn p{margin:0 0 14px;opacity:.8;text-wrap:pretty}'+
'.pf-bn .pf-r{display:flex;gap:8px;flex-wrap:wrap;align-items:center}.pf-bn a,.pf-bn .pf-b2{display:inline-flex;align-items:center;min-height:40px;padding:0 16px;border-radius:999px;font:700 13px/1 inherit;font-family:inherit;text-decoration:none;cursor:pointer}.pf-bn a{background:var(--a);color:var(--af)}.pf-bn .pf-b2{background:transparent;color:inherit;border:1px solid rgba(128,128,128,.45)}'+
'@media(max-width:640px){.pf-bn{top:auto;bottom:12px;right:12px;left:12px;width:auto}}'+
/* Gigi */
'.pf-g{position:fixed;right:18px;bottom:18px;z-index:70;display:flex;flex-direction:column;align-items:flex-end;gap:10px;font:400 14px/1.4 system-ui,-apple-system,"Segoe UI",Roboto,sans-serif}'+
'.pf-gb{width:60px;height:60px;border-radius:50%;border:2px solid #25d366;padding:0;background:#111 center/cover no-repeat;cursor:pointer;box-shadow:0 10px 26px -8px rgba(0,0,0,.55)}'+
'.pf-gp{width:min(340px,calc(100vw - 24px));height:min(480px,calc(100dvh - 110px));display:flex;flex-direction:column;background:#efeae2;color:#111;border-radius:16px;overflow:hidden;box-shadow:0 24px 60px -20px rgba(0,0,0,.6)}.pf-gp[hidden]{display:none}'+
'.pf-gh{display:flex;align-items:center;gap:10px;padding:10px 12px;background:#075e54;color:#fff}.pf-gh img{width:38px;height:38px;border-radius:50%;object-fit:cover}.pf-gh b{display:block;font-size:14px}.pf-gh small{font-size:11.5px;opacity:.8}.pf-gh button{margin-inline-start:auto;border:0;background:transparent;color:#fff;font:300 22px/1 system-ui;width:34px;height:34px;cursor:pointer}'+
'.pf-gm{flex:1;overflow:auto;padding:12px;display:flex;flex-direction:column;gap:6px;scrollbar-width:thin}.pf-m{max-width:84%;padding:8px 11px;border-radius:10px;background:#fff;align-self:flex-start;white-space:pre-wrap;word-wrap:break-word;text-wrap:pretty}.pf-m.eu{align-self:flex-end;background:#d9fdd3}.pf-m.ty{opacity:.6}'+
'.pf-go2{align-self:flex-start;border:0;border-radius:999px;background:#075e54;color:#fff;font:700 13px/1 inherit;font-family:inherit;padding:11px 16px;cursor:pointer}.pf-ch{display:flex;flex-wrap:wrap;gap:6px}.pf-ch button{border:1px solid #075e54;background:#fff;color:#075e54;border-radius:999px;font:600 12.5px/1 inherit;font-family:inherit;padding:8px 12px;cursor:pointer}'+
'.pf-gf{display:flex;gap:6px;padding:8px;background:#f0f0f0}.pf-gf input{flex:1;min-width:0;height:40px;border:0;border-radius:999px;padding:0 14px;font:400 16px/1 inherit;font-family:inherit;outline:0}.pf-gf button{width:40px;height:40px;border:0;border-radius:50%;background:#075e54;color:#fff;font:700 16px/1 system-ui;cursor:pointer}'+
'@media(max-width:640px){.pf-g{right:12px;bottom:12px}}';
var st=el('style');st.textContent=css;D.head.appendChild(st);

function meta(nome){try{if(window.pdMeta)return window.pdMeta(nome);if(window.sdMeta)return window.sdMeta(nome);if(window.SD&&window.SD.track)return window.SD.track(nome==='Lead'?'lead':'whatsapp');if(window.fbq)window.fbq('track',nome)}catch(e){}}
function utm(){try{var q=new URLSearchParams(location.search),o=[];['utm_source','utm_medium','utm_campaign','utm_content'].forEach(function(k){var v=q.get(k);if(v)o.push(k.slice(4)+'='+v)});return o.join('|').slice(0,160)}catch(e){return ''}}

/* ---------- formulário ---------- */
var aberto=null;
function abrir(o){o=o||{};if(aberto)return;var F=C.form||{},ov=el('div','pf-ov'),c=el('div','pf-c');ov.setAttribute('role','dialog');ov.setAttribute('aria-modal','true');if(lang()==='ar')c.dir='rtl';
 var x=el('button','pf-x','×');x.type='button';x.setAttribute('aria-label',T('x'));
 var h=el('h3',null,F.titulo||T('t')),p=el('p',null,F.texto||T('p')),f=el('form');f.noValidate=true;
 function campo(id,rot,tipo,auto,modo){var l=el('label',null,rot);l.htmlFor='pf-'+id;var i=el('input','pf-i');i.id='pf-'+id;i.name=id;i.type=tipo;if(auto)i.autocomplete=auto;if(modo)i.inputMode=modo;i.required=true;f.appendChild(l);f.appendChild(i);return i}
 var n=campo('nome',T('nome'),'text','name'),e=campo('email',T('email'),'email','email','email'),d=campo('doc',T('doc'),'text','off'),z=campo('zap',T('zap'),'tel','tel','tel');
 var hp=el('input','pf-hp');hp.type='text';hp.name='site';hp.tabIndex=-1;hp.autocomplete='off';hp.setAttribute('aria-hidden','true');f.appendChild(hp);
 var ck=el('label','pf-ck'),cb=el('input');cb.type='checkbox';var sp=el('span');sp.appendChild(D.createTextNode(T('ck')+' '));var a=el('a',null,T('pv'));a.href=C.privacidade||'/privacidade';a.target='_blank';a.rel='noopener';sp.appendChild(a);sp.appendChild(D.createTextNode('.'));ck.appendChild(cb);ck.appendChild(sp);f.appendChild(ck);
 var go=el('button','pf-go',T('go'));go.type='submit';f.appendChild(go);var er=el('div','pf-er');er.setAttribute('role','alert');f.appendChild(er);
 c.appendChild(x);c.appendChild(h);c.appendChild(p);c.appendChild(f);ov.appendChild(c);D.body.appendChild(ov);aberto=ov;
 var ant=D.activeElement;requestAnimationFrame(function(){ov.classList.add('on');n.focus()});
 function fecha(){if(!aberto)return;aberto=null;ov.remove();D.removeEventListener('keydown',tecla);if(ant&&ant.focus)try{ant.focus()}catch(_){}}
 function tecla(ev){if(ev.key==='Escape')fecha()}
 D.addEventListener('keydown',tecla);x.addEventListener('click',fecha);ov.addEventListener('mousedown',function(ev){if(ev.target===ov)fecha()});
 f.addEventListener('submit',function(ev){ev.preventDefault();if(go.disabled)return;er.textContent='';go.disabled=true;go.textContent=T('wait');
  var corpo={funil:C.funil||'pontodot',nome:n.value,email:e.value,doc:d.value,whatsapp:z.value,aceite:cb.checked,interesse:o.interesse||'',conversa:o.conversa||'',lang:lang(),utm:utm(),ref:(location.host+location.pathname).slice(0,150),site:hp.value};
  fetch(BASE+'/lead.php',{method:'POST',headers:{'Content-Type':'text/plain'},body:JSON.stringify(corpo)}).then(function(r){return r.json().then(function(j){return{s:r.status,j:j}})}).then(function(r){
   if(r.j&&r.j.ok){meta('Lead');f.remove();p.remove();h.textContent=F.titulo||T('t');var okp=el('div','pf-ok',F.ok||T('ok'));c.appendChild(okp);try{sessionStorage.setItem('pf_ok','1')}catch(_){}if(typeof o.feito==='function')o.feito()}
   else{er.textContent=(r.j&&r.j.erro&&r.j.erro.length>8)?r.j.erro:T('err');go.disabled=false;go.textContent=T('go')}
  }).catch(function(){er.textContent=T('err');go.disabled=false;go.textContent=T('go')})});
 meta('Contact');
}

/* ---------- banner (topo direito) ---------- */
function banner(){var B=C.banner;if(!B)return;try{if(sessionStorage.getItem('pf_bn')||sessionStorage.getItem('pf_ok'))return}catch(e){}
 var b=el('aside','pf-bn');b.setAttribute('aria-label',B.titulo||'');var x=el('button','pf-x','×');x.type='button';x.setAttribute('aria-label',T('x'));
 b.appendChild(x);if(B.selo)b.appendChild(el('small',null,B.selo));b.appendChild(el('b',null,B.titulo||''));if(B.texto)b.appendChild(el('p',null,B.texto));
 var r=el('div','pf-r');if(B.href){var a=el('a',null,B.cta||'Conhecer');a.href=B.href;r.appendChild(a)}
 if(B.form){var q=el('button','pf-b2',B.form);q.type='button';q.addEventListener('click',function(){some();abrir({interesse:'banner: '+(B.titulo||'')})});r.appendChild(q)}
 b.appendChild(r);D.body.appendChild(b);
 function some(){try{sessionStorage.setItem('pf_bn','1')}catch(e){}b.classList.remove('on');setTimeout(function(){b.remove()},450)}
 x.addEventListener('click',some);setTimeout(function(){b.classList.add('on')},60);
}

/* ---------- Gigi de recepção (para sites que ainda não têm a conversa) ---------- */
function gigi(){var G=C.gigi;if(!G)return;var W=el('div','pf-g'),P=el('div','pf-gp'),B=el('button','pf-gb');P.hidden=true;B.type='button';B.setAttribute('aria-label',T('talk'));B.setAttribute('aria-expanded','false');if(G.avatar)B.style.backgroundImage='url('+G.avatar+')';
 var H=el('div','pf-gh'),im=el('img');im.src=G.avatar||'';im.alt='';var hd=el('div');hd.appendChild(el('b',null,G.nome||'Gigi'));hd.appendChild(el('small',null,T('on')));var mx=el('button',null,'–');mx.type='button';mx.setAttribute('aria-label',T('min'));H.appendChild(im);H.appendChild(hd);H.appendChild(mx);
 var M=el('div','pf-gm');M.setAttribute('aria-live','polite');var F=el('form','pf-gf'),I=el('input');I.type='text';I.placeholder=T('ph');I.setAttribute('aria-label',T('ph'));I.maxLength=400;var S=el('button',null,'↑');S.type='submit';S.setAttribute('aria-label',T('send'));F.appendChild(I);F.appendChild(S);
 P.appendChild(H);P.appendChild(M);P.appendChild(F);W.appendChild(P);W.appendChild(B);D.body.appendChild(W);
 var hist=[],busy=false,first=true;
 function fim(){M.scrollTop=M.scrollHeight}
 function msg(t,eu){var m=el('div','pf-m'+(eu?' eu':''),t);M.appendChild(m);fim();return m}
 function resumo(){return hist.filter(function(h){return h.de==='eu'}).map(function(h){return h.t}).join(' | ').slice(0,880)}
 function botao(){var b=el('button','pf-go2',T('cad'));b.type='button';b.addEventListener('click',function(){abrir({interesse:'conversa com a Gigi',conversa:resumo(),feito:function(){msg(T('ok'),false)}})});M.appendChild(b);fim()}
 function chips(){if(!G.chips||!G.chips.length)return;var c=el('div','pf-ch');G.chips.forEach(function(t){var b=el('button',null,t);b.type='button';b.addEventListener('click',function(){c.remove();ask(t)});c.appendChild(b)});M.appendChild(c);fim()}
 function ask(t){t=(t||'').trim();if(busy||!t)return;busy=true;var h=hist.slice(-10);msg(t,true);hist.push({de:'eu',t:t});var ty=msg('...',false);ty.classList.add('ty');
  var ctl=window.AbortController?new AbortController():null,to=setTimeout(function(){if(ctl)ctl.abort()},28000);
  fetch(BASE+'/gigi-site.php',{method:'POST',headers:{'Content-Type':'text/plain'},body:JSON.stringify({site:G.site,mensagem:t,historico:h,lang:lang()}),signal:ctl?ctl.signal:undefined})
  .then(function(r){if(!r.ok)throw 0;return r.json()}).then(function(j){clearTimeout(to);ty.remove();msg(j.reply,false);hist.push({de:'ia',t:j.reply});if(j.form||j.zap||j.fila)botao();busy=false})
  .catch(function(){clearTimeout(to);ty.remove();msg(G.falha||T('p'),false);botao();busy=false})}
 function abre(){P.hidden=false;B.hidden=true;B.setAttribute('aria-expanded','true');if(first){first=false;msg(G.oi||'Oi! Eu sou a Gigi. Como posso ajudar?',false);chips();meta('Contact')}setTimeout(function(){try{I.focus({preventScroll:true})}catch(e){}},50)}
 function fecha(){P.hidden=true;B.hidden=false;B.setAttribute('aria-expanded','false')}
 B.addEventListener('click',abre);mx.addEventListener('click',fecha);F.addEventListener('submit',function(e){e.preventDefault();var v=I.value;I.value='';ask(v)});
 D.addEventListener('keydown',function(e){if(e.key==='Escape'&&!P.hidden&&!aberto)fecha()});
 window.PDFunil.gigi=abre;
}
window.PDFunil={abrir:abrir,t:T};
function init(){gigi();if(C.banner)setTimeout(banner,(C.banner.espera||2500))}
if(D.readyState==='loading')D.addEventListener('DOMContentLoaded',init);else init();
})();
