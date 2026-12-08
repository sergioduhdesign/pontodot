// Divide o index.html da PD em arquivos por assunto, SEM mudar o comportamento:
//  - funções de topo vão para js/app/NN-assunto.js (função só roda quando chamada; a ordem entre elas não importa)
//  - todo o resto do topo (variáveis, chamadas, ligações de evento) fica, NA MESMA ORDEM, em js/app/99-estado-e-inicio.js, carregado por último
//  - o CSS do cabeçalho vira css/pd-app.css
const fs=require('fs'),path=require('path'),acorn=require('acorn');
const RAIZ=process.argv[2],SECO=process.argv[3]==='--seco';
let html=fs.readFileSync(path.join(RAIZ,'index.html'),'utf8');
// ---------- JS ----------
const re=/<script(?![^>]*\bsrc=)([^>]*)>([\s\S]*?)<\/script>/g;let m,big=null;
while((m=re.exec(html)))if(!big||m[2].length>big.code.length)big={attrs:m[1],code:m[2],ini:m.index,fim:m.index+m[0].length};
if(big.attrs.trim())throw new Error('o bloco grande tem atributos: '+big.attrs);
const code=big.code,ast=acorn.parse(code,{ecmaVersion:'latest',sourceType:'script'});
if(ast.body[0].type==='ExpressionStatement'&&ast.body[0].directive)throw new Error('tem diretiva no topo: '+ast.body[0].directive);
const slug=s=>s.normalize('NFD').replace(/[̀-ͯ]/g,'').toLowerCase().replace(/[^a-z0-9]+/g,'-').replace(/^-|-$/g,'').split('-').slice(0,4).join('-');
const titulo=tr=>{   // título de seção num comentário-faixa
  let t=null;const r1=/\/\/ ?[=─-]{6,}[^\n]*\n\/\/ ?([^\n=─-][^\n]*)\n/g,r2=/\/\/ ?-{4,} ?([^\n-][^\n]*?) ?-{3,}/g;let x;
  while((x=r1.exec(tr)))t=x[1];if(!t)while((x=r2.exec(tr)))t=x[1];return t?t.replace(/[—:(].*$/,'').trim():null};
// assuntos, pelo índice do trecho de topo onde cada um começa (levantado dos títulos de seção do próprio código)
const MAPA=[[0,'home-e-caixas','Home, caixas e conversa'],[207,'verso-lembretes-zap','Verso, lembretes, WhatsApp e aprovações'],[303,'publicacao-anuncios-campanhas','Publicação, anúncios e campanhas'],
 [375,'ias-de-area','IAs de área (Campanhas e Social)'],[499,'social','Social'],[589,'escola-midia-oficina','Escola, banco de mídia e Oficina'],[664,'seo-relatorio-estudio','Wallet, SEO, relatório e Estúdio'],
 [700,'catum-ias-pedidos','Hora de Catum, IAs da casa, pedidos do cliente e revisão'],[794,'ia-da-pessoa','Cliente coringa e a IA de cada pessoa'],[900,'topo-tema-perfil','Topo, tema, celular, som e perfil'],
 [1000,'school-teste-avisos','School, teste, avisos, go live e preferências'],[1095,'lote-e-navegacao','Robô do lote, navegação e blocos da tarefa'],[1159,'ia-do-verso-e-chat','IA do verso, cadeia, maestro, memória e chat']];
const grupos=MAPA.map(x=>({ini:x[0],arq:x[1],nome:x[2],partes:[],bytes:0}));const estado=[];let prev=0,idx=0;
for(const n of ast.body){
  const tr=code.slice(prev,n.start),src=code.slice(n.start,n.end);prev=n.end;
  if(n.type==='FunctionDeclaration'){let g=grupos[0];for(const x of grupos)if(idx>=x.ini)g=x;g.partes.push(tr.replace(/^\s*\n/,'')+src);g.bytes+=tr.length+src.length}
  else estado.push(tr.replace(/^\s*\n/,'')+src);
  idx++}
const rabo=code.slice(prev);
const arquivos=[];const usados={};
grupos.forEach((g,i)=>{arquivos.push({nome:String(i+1).padStart(2,'0')+'-'+g.arq+'.js',txt:'// Pontodot · '+g.nome+' (funções). Saiu do index.html na divisão por assunto; edite aqui.\n'+g.partes.join('\n')+'\n'})});
arquivos.push({nome:'99-estado-e-inicio.js',txt:'// Pontodot · estado e início: variáveis de topo, ligações de evento e a partida do app, NA ORDEM ORIGINAL.\n// Carregado por último: quando roda, todas as funções dos outros arquivos já existem.\n'+estado.join('\n')+'\n'+rabo});
// confere que nada se perdeu: todo trecho do código original está em algum arquivo
const junto=arquivos.map(a=>a.txt).join('\n');for(const n of ast.body){const s=code.slice(n.start,n.end);if(!junto.includes(s))throw new Error('perdi um trecho: '+s.slice(0,80))}
for(const a of arquivos){try{acorn.parse(a.txt,{ecmaVersion:'latest',sourceType:'script'})}catch(e){throw new Error(a.nome+': '+e.message)}}
const tags=arquivos.map(a=>'<script src="js/app/'+a.nome+'"></script>').join('\n');
html=html.slice(0,big.ini)+tags+html.slice(big.fim);
// ---------- CSS: os blocos <style> simples e seguidos do cabeçalho ----------
const rs=/<style>([\s\S]*?)<\/style>/g;let s,css=[],primeiro=-1,ultimo=-1,fimAnt=-1;const corpo=html.indexOf('<body');
while((s=rs.exec(html))&&s.index<corpo){ if(primeiro<0)primeiro=s.index; else if(html.slice(fimAnt,s.index).trim()!=='')break; css.push(s[1]);fimAnt=ultimo=s.index+s[0].length }
if(css.length){html=html.slice(0,primeiro)+'<link rel="stylesheet" href="css/pd-app.css">'+html.slice(ultimo)}
console.log(arquivos.map(a=>a.nome.padEnd(34)+String(a.txt.length).padStart(8)+' bytes '+String(a.txt.split('\n').length).padStart(6)+' linhas').join('\n'));
console.log('css blocos',css.length,'bytes',css.join('\n').length,'· index.html novo',html.length,'bytes',html.split('\n').length,'linhas');
if(!SECO){fs.mkdirSync(path.join(RAIZ,'js/app'),{recursive:true});fs.mkdirSync(path.join(RAIZ,'css'),{recursive:true});
  arquivos.forEach(a=>fs.writeFileSync(path.join(RAIZ,'js/app',a.nome),a.txt));
  if(css.length)fs.writeFileSync(path.join(RAIZ,'css/pd-app.css'),'/* Pontodot · estilos do app (saíram do index.html). */\n'+css.join('\n')+'\n');
  fs.writeFileSync(path.join(RAIZ,'js/app/.htaccess'),'# Arquivos do app: o navegador sempre confere se mudou (responde 304 quando não mudou). Sem cache cego.\n<IfModule mod_expires.c>\n  ExpiresActive Off\n</IfModule>\n<IfModule mod_headers.c>\n  Header set Cache-Control "no-cache"\n</IfModule>\n');
  fs.writeFileSync(path.join(RAIZ,'index.html'),html)}
