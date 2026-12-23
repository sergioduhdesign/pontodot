/* Dados reais da PD para o novo modelo. Lê e grava direto no banco, com as permissões de quem entrou.
   No servidor de testes (ensaio) só o Cliente Teste aceita gravação. */
const PDReal=(()=>{
 const URL_='https://ibkflplbraltewsjjsqm.supabase.co',CHAVE='sb_publishable_M5Wws9n27ONN9JmG_qXbSg_e3U1xFxD';
 const TESTE='755a2d7a-9a71-4998-9649-6ec0febaa0df',ensaio=/(^|\.)sergioduh\.com$|^localhost$|^127\.0\.0\.1$/.test(location.hostname);
 const CAMPOS='id,client_id,product_id,project,action,resp,status,week,date_int,date_cli,obs,cover_url,link,created_by,created_at,updated_at,client_last_action,client_last_comment,recurrence,tarefa_mae_id,total_seconds,prompt_ia,checklist,clients(name,color,logo_url,active),products(name)';
 let sb,ses,eu,perfis=[],clientes=[],produtos=[],aprov={},internos={},sessoes={},jeitos={},liberados=new Set([TESTE]),avisa=()=>{};
 const D={sb:()=>sb,eu:()=>eu,ensaio,clientes:()=>clientes,produtos:()=>produtos,perfis:()=>perfis,aprov:()=>aprov,jeitos:()=>jeitos};
 const semAcento=x=>String(x||'').normalize('NFD').replace(/[\u0300-\u036f]/g,'').trim().toUpperCase();
 const chaveDe=p=>{const k=semAcento(p?.team_key);return k&&k!=='OUTROS'?k:semAcento(String(p?.name||'').split(' ')[0])};
 const url=u=>!u?'':/^https?:/.test(u)?u:(ensaio?'https://pontodot.ai':'')+(u[0]==='/'?'':'/')+u;
 const dia=v=>v?String(v).slice(0,10):'';
 D.url=url;D.chaveDe=chaveDe;
 D.nomeDe=r=>{const p=perfis.find(p=>chaveDe(p)===semAcento(r))||perfis.find(p=>semAcento(String(p.name).split(' ')[0])===semAcento(r));return p?p.name:r?String(r)[0]+String(r).slice(1).toLowerCase():'Sem responsável'};
 D.respDe=n=>{const p=perfis.find(p=>p.name===n);return p?chaveDe(p):semAcento(n)};
 D.foto=n=>{const p=perfis.find(p=>p.name===n);return p?url(p.avatar_url):''};
 D.logo=n=>url(clientes.find(c=>c.name===n)?.logo_url);
 D.ehIA=n=>{const p=perfis.find(p=>p.name===n);return !!p&&(/ias\/avatares|icone-ia/.test(p.avatar_url||'')||/^(dot|muse|claude|chatgpt|tod)\b/i.test(p.name))};
 D.time=()=>perfis.filter(p=>p.active!==false&&p.role!=='client'&&!p.client_id).map(p=>p.name).sort((a,b)=>(b===eu.name)-(a===eu.name)||D.ehIA(a)-D.ehIA(b)||a.localeCompare(b));
 D.podeGravar=t=>!ensaio||(t?.raw?t.raw.client_id===TESTE:t===TESTE);
 /* trava usada pelas telas da PD que abrem aqui dentro */
 const LEITURAS=/\/rpc\/(next_task_id|sd_ia_consumo|pd_saude|sd_ia_config_ler|qr_resumo|pd_lixeira_lista|pd_ias_participantes|pd_fila_carga|pd_escola_alunos|pd_elegiveis|pd_coringa_clientes|my_perms|fin_meu_acesso|get_[a-z_]+)(\?|$)/;
 const FORA=/\/rest\/v1\/(scheduled_posts|scheduled_post_targets|pd_publicacao|notifications|social_)/;   /* agenda de publicação e avisos: o robô da produção reagiria */
 const tem=x=>[...liberados].some(id=>x.includes(id));
 /* mudar ou apagar: algum filtro do endereço tem de apontar só para coisas do Cliente Teste */
 const soTeste=u=>[...new URL(u).searchParams].some(([k,v])=>{if(!/(^|_)id$/.test(k))return false;const m=v.match(/^(?:eq\.(.+)|in\.\((.+)\))$/);return !!m&&(m[1]?[m[1]]:m[2].split(',').map(x=>x.replace(/"/g,''))).every(x=>liberados.has(x))});
 function libera(u,m,corpo){
  if(m==='GET'||m==='HEAD'||m==='OPTIONS')return true;
  if(!u.startsWith(URL_))return !/^https?:/.test(u)||u.startsWith(location.origin);   /* os endereços PHP desta cópia têm a própria trava, no servidor */
  if(u.includes('/auth/v1/token'))return true;
  if(u.includes('/functions/v1/')||u.includes('/auth/v1/')||FORA.test(u))return false;
  if(/\/storage\/v1\/object\/(sign|list|info)/.test(u)||LEITURAS.test(u))return true;
  if(u.includes('/storage/v1/object/'))return tem(decodeURIComponent(u));
  if(u.includes('/rpc/'))return tem(corpo);
  if(m!=='POST')return soTeste(u);
  try{const b=JSON.parse(corpo),l=Array.isArray(b)?b:[b];return l.length>0&&l.every(x=>[...liberados].some(id=>Object.values(x).includes(id)))}catch{return false}
 }
 let ultimo=0;
 const aprende=async(u,r)=>{if(!u.startsWith(URL_+'/rest/v1/')||u.includes('/rpc/'))return;try{const j=await r.json();(Array.isArray(j)?j:[j]).forEach(x=>x?.id&&liberados.add(x.id))}catch{}};
 if(ensaio)window.PD_ENSAIO={libera,aprende,barrou:clique=>{if(clique&&Date.now()-ultimo>4000){ultimo=Date.now();avisa('Ensaio: só o Cliente Teste aceita mudanças.')}}};
 D.avisar=f=>avisa=f;
 async function tudo(q){const o=[],P=500;for(let i=0;i<10;i++){const {data,error}=await q().range(i*P,i*P+P-1);if(error)throw error;o.push(...data);if(data.length<P)break}return o}
 function base(t){return JSON.stringify([t.title,t.client,t.product,t.project,t.lane,t.owner,t.due,t.dueCli,t.brief,t.mae||'',(t.check||[]).map(c=>[c.t,c.ok])])}
 function monta(r){
  const v=aprov[r.id],dono=D.nomeDe(r.resp),it=internos[r.id];
  const t={id:r.id,raw:r,title:r.action||'Sem nome',client:r.clients?.name||'Pontodot',product:r.products?.name||r.project||'GERAL',project:r.project||'GERAL',owner:dono,agent:dono,lane:r.status||'BRIEFING',due:dia(r.date_int)||dia(r.date_cli),dueCli:dia(r.date_cli),brief:r.obs||'',mae:r.tarefa_mae_id||'',capa:r.cover_url||'',check:(Array.isArray(r.checklist)?r.checklist:[]).map(c=>({...c,ok:!!c.f})),messages:[],history:[],status:it&&r.status!=='ENTREGUE'?'review':'todo',set:it||v?.set_id||'',v,crono:!!sessoes[r.id],opened:visitas()[r.id]||0};
  t._b=base(t);return t;
 }
 const visitas=()=>{try{return JSON.parse(localStorage.getItem('pd.novo.visitas')||'{}')}catch{return {}}};
 D.visitou=id=>{const v=visitas();v[id]=Date.now();const l=Object.entries(v).sort((a,b)=>b[1]-a[1]).slice(0,60);try{localStorage.setItem('pd.novo.visitas',JSON.stringify(Object.fromEntries(l)))}catch{}};
 D.carregar=async()=>{
  const antes=new Date(Date.now()-30*864e5).toISOString();
  const [ab,en,pf,cl,pr,va,si,ss,je]=await Promise.all([
   tudo(()=>sb.from('tasks').select(CAMPOS).neq('status','ENTREGUE').order('date_int',{ascending:true,nullsFirst:false}).order('id')),
   sb.from('tasks').select(CAMPOS).eq('status','ENTREGUE').gte('updated_at',antes).order('updated_at',{ascending:false}).limit(60),
   sb.from('profiles').select('id,name,role,client_id,avatar_url,team_key,active,funcoes'),
   sb.from('clients').select('id,name,color,logo_url,active,drive_url').order('name'),
   sb.from('products').select('id,name,client_id,status').order('name'),
   tudo(()=>sb.from('v_task_approval').select('*').order('set_id')),
   sb.from('approval_sets').select('id,task_id,client_id,title,status,interno,created_at').order('created_at',{ascending:false}).limit(600),
   sb.from('task_sessions').select('id,task_id').eq('user_id',eu.id).is('ended_at',null),
   sb.from('pd_jeito').select('user_id,personagem,apelido')]);
  perfis=pf.data||[];clientes=cl.data||[];produtos=pr.data||[];jeitos=Object.fromEntries((je.data||[]).map(j=>[j.user_id,j]));
  aprov={};for(const v of va)if(v.set_status!=='cancelado'&&(!aprov[v.task_id]||String(v.ultima_revisao||'')>String(aprov[v.task_id].ultima_revisao||'')))aprov[v.task_id]=v;
  internos={};const vistos={};for(const x of si.data||[]){if(!x.task_id||vistos[x.task_id]||x.status==='cancelado')continue;vistos[x.task_id]=x;if(x.interno)internos[x.task_id]=x.id;const v=va.find(v=>v.set_id===x.id);aprov[x.task_id]=v||{set_id:x.id,total:0,pendentes:0,aprovados:0,ajustes:0}}
  sessoes=Object.fromEntries((ss.data||[]).map(x=>[x.task_id,x.id]));
  const l=[...ab,...(en.data||[])];
  if(ensaio){liberados=new Set([TESTE]);l.filter(t=>t.client_id===TESTE).forEach(t=>liberados.add(t.id));const ts=(si.data||[]).filter(x=>x.client_id===TESTE).map(x=>x.id);ts.forEach(i=>liberados.add(i));if(ts.length){const {data}=await sb.from('approval_items').select('id').in('set_id',ts);(data||[]).forEach(i=>liberados.add(i.id))}}
  return l.map(monta);
 };
 D.conversa=async t=>{
  const {data}=await sb.from('comments').select('id,body,created_at,meta,user_id,profiles(name)').eq('task_id',t.id).order('created_at',{ascending:false}).limit(60);
  t.messages=(data||[]).reverse().map(c=>({by:c.profiles?.name||c.meta?.author||'Cliente',text:c.body||'',at:Date.parse(c.created_at),db:1}));t.lida=true;
 };
 D.comentar=async(t,texto)=>{
  if(!D.podeGravar(t))throw new Error('Ensaio: só o Cliente Teste aceita mudanças.');
  const {error}=await sb.from('comments').insert({task_id:t.id,user_id:eu.id,body:texto});if(error)throw error;
 };
 /* compara com o que veio do banco e grava só o que mudou */
 D.gravar=async t=>{
  if(!t||base(t)===t._b)return false;
  const [title,client,product,project,lane,owner,due,dueCli,brief,mae,check]=JSON.parse(t._b);
  const volta=()=>Object.assign(t,{title,client,product,project,lane,owner,agent:owner,due,dueCli,brief,mae,check:t.raw.checklist?.map?.(c=>({...c,ok:!!c.f}))||[]});
  if(!D.podeGravar(t)){volta();throw new Error('Ensaio: só o Cliente Teste aceita mudanças.')}
  const up={};
  if(t.title!==title)up.action=t.title;if(t.lane!==lane)up.status=t.lane;if(t.owner!==owner)up.resp=D.respDe(t.owner);
  if(t.due!==due)up.date_int=t.due||null;if(t.dueCli!==dueCli)up.date_cli=t.dueCli||null;if(t.brief!==brief)up.obs=t.brief||null;if(t.project!==project)up.project=t.project||'GERAL';
  if(t.client!==client){const c=clientes.find(c=>c.name===t.client);if(!c||ensaio&&c.id!==TESTE){volta();throw new Error(c?'Ensaio: a tarefa fica no Cliente Teste.':'Escolha um cliente da lista.')}up.client_id=c.id;up.product_id=null}
  if(t.product!==product){const p=produtos.find(p=>p.name===t.product&&p.client_id===(up.client_id||t.raw.client_id));if(!p){volta();throw new Error('Escolha um produto da lista.')}up.product_id=p.id}
  if(JSON.stringify(t.check.map(c=>[c.t,c.ok]))!==JSON.stringify(check))up.checklist=t.check.map(({ok,...c})=>({...c,f:ok,por:ok?(c.f?c.por:eu.name):null,em:ok?(c.f?c.em:new Date().toISOString()):null}));
  const {error}=await sb.from('tasks').update(up).eq('id',t.id);
  if(error){volta();throw new Error('Não salvou: '+error.message)}
  Object.assign(t.raw,up);t._b=base(t);return true;
 };
 D.criar=async d=>{
  const c=clientes.find(c=>c.name===d.client);if(!c)throw new Error('Escolha um cliente da lista.');
  if(ensaio&&c.id!==TESTE)throw new Error('Ensaio: crie a tarefa no Cliente Teste.');
  const p=produtos.find(p=>p.name===d.product&&p.client_id===c.id);
  const {data:id,error:e1}=await sb.rpc('next_task_id');if(e1||!id)throw new Error('Não consegui o número da tarefa.');
  const nova={id,action:d.title,status:'BRIEFING',resp:D.respDe(d.owner),project:d.project||'GERAL',week:'ESTA SEMANA',created_by:eu.id,client_id:c.id,product_id:p?.id||null,date_int:d.due||null,date_cli:d.dueCli||null,obs:d.brief||null,tarefa_mae_id:d.mae||null};
  if(d.itens?.length)nova.checklist=d.itens.map(t=>({t,f:false}));
  const {data,error}=await sb.from('tasks').insert(nova).select(CAMPOS).single();if(error)throw new Error('Não criou: '+error.message);
  liberados.add(data.id);return monta(data);
 };
 D.excluir=async t=>{if(!D.podeGravar(t))throw new Error('Ensaio: só o Cliente Teste aceita mudanças.');const {error}=await sb.from('tasks').delete().eq('id',t.id);if(error)throw error};
 D.crono=async t=>{
  if(!D.podeGravar(t))throw new Error('Ensaio: só o Cliente Teste aceita mudanças.');
  if(sessoes[t.id]){const {error}=await sb.from('task_sessions').update({ended_at:new Date().toISOString()}).eq('id',sessoes[t.id]);if(error)throw error;delete sessoes[t.id]}
  else{const {data,error}=await sb.from('task_sessions').insert({task_id:t.id,user_id:eu.id}).select('id').single();if(error)throw error;sessoes[t.id]=data.id}
  t.crono=!!sessoes[t.id];
 };
 D.php=async(arq,corpo)=>{const {data:{session}}=await sb.auth.getSession();const r=await fetch('/'+arq,{method:'POST',headers:{'Content-Type':'application/json',Authorization:'Bearer '+session.access_token},body:JSON.stringify(corpo)});const j=await r.json().catch(()=>({error:'sem resposta'}));if(!r.ok||j.error)throw new Error(j.error||'erro '+r.status);return j};
 const CURSO={LP_ESTRUTURA:'nami',LP_REVISAO_ESTRUTURA:'kiro',ARTE_POST:'arte-social',ARTE_STORY:'arte-social',ARTE_CAPA_CARROSSEL:'arte-social',ESTRATEGIA_SOCIAL:'social'};
 const cursoDe=k=>CURSO[k]||(/^CURSO_/.test(k)?k.slice(6).toLowerCase():'');
 D.escola=async()=>{
  const j=await D.php('pd-aula.php',{acao:'painel'}),ia=Object.fromEntries((j.ias||[]).map(i=>[i.id,i.personagem]));
  const EST={aberta:'aula',em_exercicio:'refaz',em_correcao:'correcao',validacao_humana:'decisao'};
  const nota={};for(const n of j.notas||[])(nota[n.ia_user_id+'|'+n.skill_id]??=[]).push(+n.nota);
  const salas=(j.aulas||[]).filter(a=>a.modo!=='teste'&&EST[a.status]&&PDEscola.curso(cursoDe(a.skill_id))).map(a=>({uuid:a.id,ia:a.personagem,curso:cursoDe(a.skill_id),estado:a.status==='em_exercicio'&&!a.rodada?'aula':EST[a.status],rodada:a.rodada||0,nota:a.nota_final,desde:dia(a.criada_em).split('-').reverse().slice(0,2).join('/')}));
  const medias=Object.entries(nota).map(([k,l])=>{const [u,s]=k.split('|');return [ia[u],cursoDe(s),Math.round(l.reduce((a,b)=>a+b)/l.length*10)/10,l.length]}).filter(m=>m[0]&&PDEscola.curso(m[1])).sort((a,b)=>b[2]-a[2]);
  const mat={};for(const f of j.formacoes||[])if(f.ativa&&ia[f.ia_user_id]&&PDEscola.curso(cursoDe(f.skill_id))){const p=ia[f.ia_user_id],c=cursoDe(f.skill_id),s=salas.find(s=>s.ia===p&&s.curso===c);(mat[p]??=[]).some(x=>x[0]===c)||mat[p].push([c,s?s.estado:'aula'])}
  return {salas,medias,mat};
 };
 D.aula=async id=>{const j=await D.php('pd-aula.php',{acao:'ver',aula_id:id}),a=j.aula;return {pedido:a.exercicio?.brief||'',criterios:a.exercicio?.criterios||[],rodadas:(a.entregas||[]).map(e=>{const c=(a.correcoes||[]).find(c=>c.rodada===e.rodada);return {r:e.rodada,svg:e.svg||'',texto:e.texto||'',nota:c?.nota??null,fortes:String(c?.fortes||'').split(/;\s+|\.\s+(?=[A-ZÀ-Ú])/).filter(Boolean).slice(0,5),corrigir:[...String(c?.feedback||'').matchAll(/^\d+\.\s+(.+)$/gm)].map(m=>m[1])}})}};
 D.mural=async()=>{const {data}=await sb.from('posts').select('id,body,image_url,created_at,profiles:user_id(name)').order('created_at',{ascending:false}).limit(3);return data||[]};
 D.iniciar=async app=>{
  const erro=t=>{document.getElementById('view').innerHTML='<div class="page"><h1>Não consegui abrir</h1><p class="copy">'+t+'</p><p><a href="/index.html?login=1">Ir para a entrada da Pontodot</a></p></div>'};
  try{
   sb=supabase.createClient(URL_,CHAVE);window.sb=sb;
   ses=(await sb.auth.getSession()).data.session;if(!ses){location.replace('/index.html?login=1');return}
   const {data:p}=await sb.from('profiles').select('*').eq('id',ses.user.id).maybeSingle();eu=p;
   if(!eu||eu.active===false){erro('Seu acesso não está ativo.');return}
   if(eu.role==='client'){location.replace('/index.html');return}
   const work=await D.carregar();app(work);
   document.addEventListener('visibilitychange',()=>{if(!document.hidden)sb.auth.getSession()});
  }catch(e){console.error(e);erro('A conexão com a Pontodot falhou. Recarregue a página. ('+String(e.message||e).replace(/</g,'&lt;')+')')}
 };
 return D;
})();
