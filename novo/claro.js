/* Gera claro.css: o visual claro do Início vale para todas as telas abertas no main.
   Lê os estilos escuros e troca só as cores (cinzas invertidos, cores de marca mantidas), na mesma ordem e peso.
   Rodado pelo monta.sh. Ajustes feitos à mão ficam em claro-ajustes.css. */
const fs=require('fs'),path=require('path');
const FONTES=['app','arranjo','toque','faixa','originais','paginas','casa','real','inicio','telas','crm'];
/* partes que seguem como estão: fora do main, já claras (a Escola é sempre branca), ou texto sobre imagem */
const FORA=/#side|#sideScroll|#phoneBar|#faixaZ|\.falaZ|#shade|#catum\b|#toolList|#recent\b|\.banner|\.folhaTopo|\.land>\.volta|::backdrop|::-webkit-scrollbar/;
const COR=/^(--|color$|background|border|outline|box-shadow|text-shadow|fill$|stroke$|caret-color|accent-color|text-decoration|column-rule|scrollbar-color|color-scheme)/;
/* L (0..1) no escuro → L no claro */
const CURVA=[[0,1],[.035,.995],[.09,.958],[.14,.93],[.22,.885],[.33,.80],[.45,.60],[.6,.44],[.72,.36],[.85,.20],[1,.085]];
const curva=l=>{for(let i=1;i<CURVA.length;i++){const [a,x]=CURVA[i-1],[b,y]=CURVA[i];if(l<=b)return x+(y-x)*(l-a)/(b-a)}return .085};
const hx=n=>Math.max(0,Math.min(255,Math.round(n))).toString(16).padStart(2,'0');
const sai=(r,g,b,a)=>'#'+hx(r)+hx(g)+hx(b)+(a<1?hx(a*255):'');
function le(t){
 if(t==='white')return [255,255,255,1];if(t==='black')return [0,0,0,1];
 if(t[0]==='#'){let h=t.slice(1);if(h.length<5)h=[...h].map(c=>c+c).join('');const n=i=>parseInt(h.slice(i,i+2),16);return [n(0),n(2),n(4),h.length===8?n(6)/255:1]}
 const v=t.slice(t.indexOf('(')+1,-1).split(/[,\/\s]+/).filter(Boolean).map((x,i)=>x.endsWith('%')?parseFloat(x)/100*(i<3?255:1):parseFloat(x));return [v[0],v[1],v[2],v[3]??1];
}
const lum=([r,g,b])=>(Math.max(r,g,b)+Math.min(r,g,b))/510,neutra=([r,g,b])=>Math.max(r,g,b)-Math.min(r,g,b)<32;
const marca=v=>/var\(--green\)/.test(v)||(v.match(/#[0-9a-f]{3,8}\b|rgba?\([^)]*\)/gi)||[]).some(t=>{const c=le(t);return !neutra(c)&&c[3]>.6&&lum(c)>.35});
function troca(t,prop){
 const c=le(t),[r,g,b,a]=c,L=lum(c);
 if(a===0)return t;
 if(/shadow/.test(prop)){return L<.3?sai(0,0,0,Math.min(a,1)*.22):L>.7&&a<1?sai(0,0,0,a*.6):sai(...(neutra(c)?[curva(L)*255,curva(L)*255,curva(L)*255]:[r,g,b]),a)}
 if(neutra(c)){
  if(a<1){if(L>.6)return sai(10,10,10,a);if(/^background/.test(prop)&&L<.25)return a>.45?t:sai(0,0,0,a*.5);}
  const n=curva(L)*255,tom=(x)=>n+(x-(Math.max(r,g,b)+Math.min(r,g,b))/2)*.4;
  return sai(tom(r),tom(g),tom(b),a);
 }
 const letra=prop==='color'||/^(border|outline|fill|stroke|caret|accent|text-decoration)/.test(prop);
 if(letra&&L>.55){const k=.42/L;return sai(r*k,g*k,b*k,a)}
 if(/^(background|--)/.test(prop)&&L<.3){const m=x=>x+(255-x)*.9;return sai(m(r),m(g),m(b),a)}
 return t;
}
/* o verde-claro da marca some no branco: como letra ou traço, vira verde fechado */
const cores=(v,prop)=>(prop.startsWith('background')||prop.startsWith('--')?v:v.replace(/var\(--green\)/g,'#3f7d1f')).replace(/url\([^)]*\)|#[0-9a-fA-F]{3,8}\b|rgba?\([^)]*\)|(?<![\w-])(white|black)(?![\w-])/g,t=>t.startsWith('url(')?t:troca(t,prop));
/* leitor mínimo de CSS */
function blocos(css){const o=[];let i=0,ini=0,p=0,q='';for(;i<css.length;i++){const c=css[i];
  if(q){if(c==='\\')i++;else if(c===q)q='';continue}if(c==='"'||c==="'"){q=c;continue}
  if(c==='{'){if(!p)o.push([css.slice(ini,i).trim(),i+1]);p++}else if(c==='}'){p--;if(!p){o[o.length-1][1]=css.slice(o[o.length-1][1],i);ini=i+1}}else if(c===';'&&!p)ini=i+1}return o}
const partes=(s,sep)=>{const o=[];let p=0,q='',a=0;for(let i=0;i<s.length;i++){const c=s[i];if(q){if(c==='\\')i++;else if(c===q)q='';continue}if(c==='"'||c==="'")q=c;else if(c==='('||c==='[')p++;else if(c===')'||c===']')p--;else if(c===sep&&!p){o.push(s.slice(a,i));a=i+1}}o.push(s.slice(a));return o.map(x=>x.trim()).filter(Boolean)};
function seletor(s){
 if(/^(:root|html)$/.test(s)||s==='body')return 'main.claro';
 const m=s.match(/(::?(before|after)|::[\w-]+(\([^)]*\))?)$/),pe=m?m[0]:'',base=pe?s.slice(0,-pe.length):s;
 return (base||'*')+(base.endsWith(' ')||base.endsWith('>')?'*':'')+':is(main.claro,main.claro *):not(.school,.school *)'+pe;
}
function regras(css,arq){
 let out='';
 for(const [sel,corpo] of blocos(css)){
  if(sel[0]==='@'){if(/^@(media|container|supports)/.test(sel)){const d=regras(corpo,arq);if(d)out+=sel+'{'+d+'}\n'}continue}
  let sels=partes(sel,',').filter(s=>!FORA.test(s));
  /* no Início (já claro) só entram as regras da folha aberta e das outras telas */
  if(arq==='inicio')sels=sels.filter(s=>/:not\(\[data-tela=home\]\)/.test(s)||(/:has\(#folha\[open\]\)/.test(s)&&!/:not\(:has/.test(s)));
  else sels=sels.filter(s=>!/(?<!:not\()\[data-(tela|screen)=home\]/.test(s));
  if(!sels.length)continue;
  const decl=partes(corpo,';').map(d=>{const i=d.indexOf(':');return [d.slice(0,i).trim(),d.slice(i+1).trim()]}).filter(([k])=>COR.test(k));
  if(!decl.length)continue;
  const fundo=decl.filter(([k])=>/^background/.test(k)).map(([,v])=>v).join(' ');
  /* sobre cor de marca ou sobre foto, o texto fica como foi desenhado */
  const guarda=marca(fundo)||/url\((?!["']?chevron)/.test(fundo);
  const novo=decl.map(([k,v])=>{
   if(k==='color-scheme')return k+':'+v.replace('dark','light');
   const imp=/!important/.test(v)?'!important':'';v=v.replace(/\s*!important/,'');
   if(guarda&&(k==='color'||/^background/.test(k)))return k+':'+v+imp;
   return k+':'+cores(v,k)+imp}).join(';');
  out+=sels.map(seletor).join(',')+'{'+novo+'}\n';
 }
 return out;
}
const semNotas=c=>c.replace(/\/\*[\s\S]*?\*\//g,'');
fs.writeFileSync(path.join(__dirname,'claro.css'),'/* gerado por claro.js: não editar */\n'+FONTES.map(f=>regras(semNotas(fs.readFileSync(path.join(__dirname,f+'.css'),'utf8')),f)).join(''));
