/* Pontodot LP: idiomas. O HTML-fonte é português; o motor troca textos, mantém o original para voltar e avisa o resto da página (evento pd-lang). */
(function(){
'use strict';
var W=window,DOC=document,H=DOC.documentElement;
var LANGS={pt:'Português',en:'English',es:'Español',fr:'Français',ar:'العربية'},ORDER=['en','pt','es','fr','ar'];
var LOC={pt:'pt-BR',en:'en',es:'es',fr:'fr',ar:'ar'},CODE={pt:'PT',en:'EN',es:'ES',fr:'FR',ar:'AR'};
var D=W.PDI18N||{},cur='pt',U=[],menus=[];
function nk(s){return String(s).replace(/&nbsp;| /g,' ').replace(/\s+/g,' ').trim()}
function T(s,l){l=l||cur;if(l==='pt')return s;var v=(D[l]||{})[nk(s)];return v==null?s:v}
W.PDT=T;
var INL={B:1,STRONG:1,EM:1,SPAN:1,SMALL:1,BR:1,I:1};
function skip(e){return /^(SCRIPT|STYLE|NOSCRIPT|SVG|SELECT|TEXTAREA)$/i.test(e.tagName)||(e.closest&&e.closest('.fl,.sr,.gz,.pdl,.noi18n'))}
function add(e,h){U.push({e:e,h:h,o:h?e.innerHTML:e.textContent,k:nk(h?e.innerHTML:e.textContent)})}
function walk(e){
  if(e.nodeType!==1||skip(e))return;
  if(e.matches('.hi h2')){var s=e.querySelector('small');if(s)add(s,0);return}
  var t=0,c=0,cx=0,ch=e.childNodes,i,n;
  for(i=0;i<ch.length;i++){n=ch[i];if(n.nodeType===3){if(n.nodeValue.trim())t++}else if(n.nodeType===1){c++;if(!INL[n.tagName]||n.querySelector('svg,img,video,input,button,a,div,p,ul,li'))cx++}}
  if(t&&!cx){add(e,c?1:0);return}
  for(i=0;i<ch.length;i++){n=ch[i];
    if(n.nodeType===3&&t&&n.nodeValue.trim())U.push({nd:n,o:n.nodeValue,k:nk(n.nodeValue)});
    else if(n.nodeType===1)walk(n)}
}
function coleta(){
  U=[];walk(DOC.body);
  [].slice.call(DOC.querySelectorAll('[alt],[aria-label],[placeholder],[title]')).forEach(function(e){if(skip(e))return;
    ['alt','aria-label','placeholder','title'].forEach(function(a){var v=e.getAttribute(a);if(v&&v.trim())U.push({e:e,at:a,o:v,k:nk(v)})})});
  [].slice.call(DOC.querySelectorAll('meta[name=description],meta[property="og:title"],meta[property="og:description"],meta[property="og:image:alt"],meta[name="twitter:title"],meta[name="twitter:description"]')).forEach(function(e){U.push({e:e,at:'content',o:e.content,k:nk(e.content)})});
  var ti=DOC.querySelector('title');if(ti)U.push({e:ti,h:0,o:ti.textContent,k:nk(ti.textContent)});
}
function put(u,l){
  var v=l==='pt'?null:(D[l]||{})[u.k];if(v==null)v=u.o;
  if(u.nd){var m=u.o.match(/^(\s*)[\s\S]*?(\s*)$/);u.nd.nodeValue=v===u.o?v:m[1]+v+m[2]}
  else if(u.at)u.e.setAttribute(u.at,v);
  else if(u.h)u.e.innerHTML=v;else u.e.textContent=v;
}
/* bandeiras: quadradinhos redondos, sem texto */
var FG={
 br:'<rect width="24" height="24" fill="#009c3b"/><path d="M12 3.6 22 12 12 20.4 2 12z" fill="#ffdf00"/><circle cx="12" cy="12" r="4.7" fill="#002776"/><path d="M7.5 11.1q4.6-1.3 9 1.3" stroke="#fff" stroke-width=".9" fill="none"/>',
 us:'<rect width="24" height="24" fill="#fff"/><g fill="#b22234"><rect y="0" width="24" height="1.85"/><rect y="3.7" width="24" height="1.85"/><rect y="7.4" width="24" height="1.85"/><rect y="11.1" width="24" height="1.85"/><rect y="14.8" width="24" height="1.85"/><rect y="18.5" width="24" height="1.85"/><rect y="22.15" width="24" height="1.85"/></g><rect width="13" height="12.95" fill="#3c3b6e"/><g fill="#fff"><circle cx="3" cy="3" r=".7"/><circle cx="7" cy="3" r=".7"/><circle cx="11" cy="3" r=".7"/><circle cx="5" cy="6.4" r=".7"/><circle cx="9" cy="6.4" r=".7"/><circle cx="3" cy="9.8" r=".7"/><circle cx="7" cy="9.8" r=".7"/><circle cx="11" cy="9.8" r=".7"/></g>',
 es:'<rect width="24" height="24" fill="#aa151b"/><rect y="6" width="24" height="12" fill="#f1bf00"/>',
 fr:'<rect width="24" height="24" fill="#fff"/><rect width="8" height="24" fill="#002395"/><rect x="16" width="8" height="24" fill="#ed2939"/>',
 ae:'<rect width="24" height="24" fill="#fff"/><rect width="24" height="8" fill="#00732f"/><rect y="16" width="24" height="8" fill="#000"/><rect width="7" height="24" fill="#ce1126"/>'
};
var FL={pt:'br',en:'us',es:'es',fr:'fr',ar:'ae'};
function flag(l){return '<svg class="fg" viewBox="0 0 24 24" width="18" height="18" aria-hidden="true" focusable="false">'+FG[FL[l]]+'</svg>'}
W.PDFLAG=flag;
/* menu de idioma: botão com bandeira + sigla, abre uma caixinha */
function el(t,c,h){var e=DOC.createElement(t);if(c)e.className=c;if(h!=null)e.innerHTML=h;return e}
function menu(slot){
  var w=el('div','pdl'),b=el('button','pdl-b');b.type='button';b.setAttribute('aria-haspopup','listbox');b.setAttribute('aria-expanded','false');
  var m=el('ul','pdl-m');m.setAttribute('role','listbox');m.hidden=true;
  ORDER.forEach(function(l){var li=el('li'),a=el('button','pdl-i',flag(l)+'<span>'+LANGS[l]+'</span><i aria-hidden="true"></i>');a.type='button';a.dataset.l=l;a.setAttribute('role','option');a.lang=LOC[l];
    a.addEventListener('click',function(){abre(false);escolha(l)});li.appendChild(a);m.appendChild(li)});
  w.appendChild(b);w.appendChild(m);slot.appendChild(w);
  function abre(on){m.hidden=!on;b.setAttribute('aria-expanded',on?'true':'false');w.classList.toggle('on',on)}
  b.addEventListener('click',function(e){e.stopPropagation();var on=m.hidden;menus.forEach(function(x){x.fecha()});abre(on)});
  menus.push({w:w,b:b,m:m,fecha:function(){abre(false)}});
}
function marca(){menus.forEach(function(x){x.b.innerHTML=flag(cur)+'<span>'+CODE[cur]+'</span><svg class="cv" viewBox="0 0 24 24" width="12" height="12" aria-hidden="true"><path d="m6 9 6 6 6-6" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"/></svg>';
  x.b.setAttribute('aria-label',(T('Idioma')||'Language')+': '+LANGS[cur]);
  [].forEach.call(x.m.querySelectorAll('.pdl-i'),function(a){var on=a.dataset.l===cur;a.setAttribute('aria-selected',on?'true':'false');a.classList.toggle('at',on)})})}
function aplica(l){
  U.forEach(function(u){put(u,l)});cur=l;W.PD_LANG=l;
  H.lang=LOC[l];H.dir=l==='ar'?'rtl':'ltr';H.classList.toggle('rtl',l==='ar');
  marca();if(W.semViuva)try{W.semViuva()}catch(e){}
  try{W.dispatchEvent(new CustomEvent('pd-lang',{detail:l}))}catch(e){}
}
function escolha(l){if(!LANGS[l])return;try{localStorage.setItem('pd_lang',l)}catch(e){}var s=DOC.getElementById('pdsug');if(s)s.classList.remove('on');if(l!==cur)aplica(l)}
W.pdSetLang=escolha;W.pdUnits=function(){return U.map(function(u){return u.k})};
/* sugestão pela região: idioma do navegador, depois fuso horário */
var TZ={pt:/^America\/(Sao_Paulo|Bahia|Fortaleza|Recife|Manaus|Belem|Cuiaba|Campo_Grande|Porto_Velho|Rio_Branco|Noronha|Araguaina|Maceio|Santarem|Boa_Vista|Eirunepe)|^Europe\/Lisbon|^Atlantic\/(Azores|Madeira)/,
 es:/^(Europe\/Madrid|America\/(Mexico_City|Bogota|Lima|Santiago|Argentina|Buenos_Aires|Caracas|Montevideo|Asuncion|La_Paz|Guayaquil|Costa_Rica|Panama|Havana|Guatemala|Tegucigalpa|El_Salvador|Managua|Santo_Domingo|Puerto_Rico))/,
 fr:/^(Europe\/(Paris|Brussels|Luxembourg|Monaco)|America\/Montreal|Africa\/(Dakar|Abidjan|Algiers|Tunis))/,
 ar:/^(Asia\/(Riyadh|Dubai|Qatar|Kuwait|Baghdad|Amman|Beirut|Muscat|Bahrain|Damascus|Aden)|Africa\/(Cairo|Casablanca|Tripoli|Khartoum))/};
function sugere(){var ls=navigator.languages||[navigator.language||''],i,k;
  for(i=0;i<ls.length;i++){k=String(ls[i]).slice(0,2).toLowerCase();if(k==='en')break;if(LANGS[k]&&k!=='en')return k}
  var z='';try{z=Intl.DateTimeFormat().resolvedOptions().timeZone||''}catch(e){}
  for(k in TZ)if(TZ[k].test(z))return k;return ''}
var SUG={pt:['Quer ver esta página em português?','Ver em português','Continuar em inglês'],es:['¿Quieres ver esta página en español?','Ver en español','Seguir en inglés'],fr:['Voulez-vous voir cette page en français ?','Voir en français','Rester en anglais'],ar:['هل تريد عرض هذه الصفحة بالعربية؟','العربية','البقاء بالإنجليزية']};
function oferta(){
  var st=null;try{st=localStorage.getItem('pd_lang')}catch(e){}if(st)return;
  var l=sugere();if(!l||l===cur||!SUG[l])return;
  var s=el('div','pdsug','<span></span><button type="button" class="go"></button><button type="button" class="no"></button>');s.id='pdsug';s.setAttribute('role','dialog');s.setAttribute('aria-live','polite');s.lang=LOC[l];s.dir=l==='ar'?'rtl':'ltr';
  s.firstChild.textContent=SUG[l][0];s.children[1].textContent=SUG[l][1];s.children[2].textContent=SUG[l][2];
  s.children[1].addEventListener('click',function(){escolha(l)});
  s.children[2].addEventListener('click',function(){s.classList.remove('on');try{localStorage.setItem('pd_lang','en')}catch(e){}});
  DOC.body.appendChild(s);setTimeout(function(){s.classList.add('on')},900);setTimeout(function(){s.classList.remove('on')},26000)}
/* menu mobile: a barrinha */
function barra(){
  var b=DOC.getElementById('bgr'),m=DOC.getElementById('ms');if(!b||!m)return;
  function set(on){m.hidden=!on;b.setAttribute('aria-expanded',on?'true':'false');H.classList.toggle('ms-on',on);menus.forEach(function(x){x.fecha()})}
  b.addEventListener('click',function(e){e.stopPropagation();set(m.hidden)});
  [].forEach.call(m.querySelectorAll('a'),function(a){a.addEventListener('click',function(){set(false)})});
  DOC.addEventListener('click',function(e){if(!m.hidden&&!e.target.closest('#ms,#bgr'))set(false)});
  DOC.addEventListener('keydown',function(e){if(e.key==='Escape'){set(false);menus.forEach(function(x){x.fecha()})}});
  matchMedia('(min-width:901px)').addEventListener&&matchMedia('(min-width:901px)').addEventListener('change',function(q){if(q.matches)set(false)});
}
function init(){
  coleta();
  ['pdl-d','pdl-m'].forEach(function(id){var s=DOC.getElementById(id);if(s)menu(s)});
  DOC.addEventListener('click',function(e){if(!e.target.closest('.pdl'))menus.forEach(function(x){x.fecha()})});
  barra();
  var l=W.PD_LANG||'en';if(!LANGS[l])l='en';
  if(l==='pt'){marca()}else aplica(l);
  H.classList.remove('pdw');
  oferta();
}
init();
})();
