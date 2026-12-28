/* Dados reais da PD para o novo modelo. Lê e grava direto no banco, com as permissões de quem entrou.
   No sd.sergioduh.com o trabalho do dia grava; envio, publicação, IA e exclusão ficam travados. */
const PDReal=(()=>{
 const URL_='https://ibkflplbraltewsjjsqm.supabase.co',CHAVE='sb_publishable_M5Wws9n27ONN9JmG_qXbSg_e3U1xFxD';
 const ensaio=/(^|\.)sergioduh\.com$|^localhost$|^127\.0\.0\.1$/.test(location.hostname);
 const CAMPOS='id,client_id,product_id,project,action,resp,status,week,date_int,date_cli,obs,cover_url,link,created_by,created_at,updated_at,client_last_action,client_last_comment,recurrence,tarefa_mae_id,total_seconds,prompt_ia,checklist,clients(name,color,logo_url,active),products(name)';
 let sb,ses,eu,perfis=[],clientes=[],produtos=[],aprov={},internos={},sessoes={},jeitos={},avisa=()=>{};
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
 /* trava usada pelas telas da PD que abrem aqui dentro */
 const LEITURAS=/\/rpc\/(next_task_id|sd_ia_consumo|pd_saude|sd_ia_config_ler|qr_resumo|pd_lixeira_lista|pd_ias_participantes|pd_fila_carga|pd_escola_alunos|pd_elegiveis|pd_coringa_clientes|my_perms|fin_meu_acesso|get_[a-z_]+)(\?|$)/;
 /* O trabalho do dia grava de verdade. O que mandaria algo para fora ou acionaria IA fica travado nesta cópia. */
 const LIVRES=/\/rest\/v1\/(tasks|comments|task_sessions|approval_items|approval_comments|approval_sets)(\?|$)/,RPCS=/\/rpc\/(set_internal_review|update_approval_item|review_approval_item(_v)?|register_approval_version)(\?|$)/;
 const TRAVA='Aqui no sd isso fica travado: envio, publicação e IA só na Pontodot atual.';
 function libera(u,m,corpo){
  if(m==='GET'||m==='HEAD'||m==='OPTIONS')return true;
  /* as escolhas da própria pessoa (home, atalhos): só o campo prefs do próprio perfil */
  if(m==='PATCH'&&eu&&u===URL_+'/rest/v1/profiles?id=eq.'+eu.id){try{return Object.keys(JSON.parse(corpo)).join()==='prefs'}catch{return false}}
  if(!u.startsWith(URL_))return !/^https?:/.test(u)||u.startsWith(location.origin);   /* os endereços PHP desta cópia têm a própria trava, no servidor */
  if(u.includes('/auth/v1/token'))return true;
  if(u.includes('/functions/v1/')||u.includes('/auth/v1/'))return false;
  if(/\/storage\/v1\/object\/(sign|list|info)/.test(u)||LEITURAS.test(u)||RPCS.test(u))return true;
  if(u.includes('/storage/v1/object/'))return m!=='DELETE'&&u.includes('/object/aprovacao/');
  /* CRM: anota e organiza. Nada que o robô de envio pegue (mensagem aprovada ou próximo passo agendado) sai daqui. */
  if(/\/rest\/v1\/(pd_prospects|pd_prospect_contatos|pd_prospect_conversas|meta_leads)(\?|$)/.test(u))return (m==='POST'||m==='PATCH')&&!/"proximo_passo"/.test(corpo||'')&&!/"status":"(aguardando|aprovada|enviada)"/.test(u.includes('conversas')?corpo||'':'');
  if(!LIVRES.test(u)||m==='DELETE')return false;
  return !(u.includes('approval_sets')&&/"interno":false/.test(corpo)&&m!=='POST');   /* liberar lote para o cliente é envio */
 }
 let ultimo=0;
 if(ensaio)window.PD_ENSAIO={libera,aprende(){},barrou:clique=>{if(clique&&Date.now()-ultimo>4000){ultimo=Date.now();avisa(TRAVA)}}};
 D.avisar=f=>avisa=f;
 async function tudo(q){const o=[],P=500;for(let i=0;i<10;i++){const {data,error}=await q().range(i*P,i*P+P-1);if(error)throw error;o.push(...data);if(data.length<P)break}return o}
 function base(t){return JSON.stringify([t.title,t.client,t.product,t.project,t.lane,t.owner,t.due,t.dueCli,t.brief,t.mae||'',(t.check||[]).map(c=>[c.t,c.ok])])}
 function monta(r){
  const v=aprov[r.id],dono=D.nomeDe(r.resp),it=internos[r.id];
  const t={id:r.id,raw:r,title:r.action||'Sem nome',client:r.clients?.name||'Pontodot',product:r.products?.name||r.project||'GERAL',project:r.project||'GERAL',owner:dono,agent:dono,lane:r.status||'BRIEFING',due:dia(r.date_int)||dia(r.date_cli),dueCli:dia(r.date_cli),brief:r.obs||'',mae:r.tarefa_mae_id||'',capa:r.cover_url||'',check:(Array.isArray(r.checklist)?r.checklist:[]).map(c=>({...c,ok:!!c.f})),messages:[],history:[],status:it&&r.status!=='ENTREGUE'?'review':'todo',set:it||v?.set_id||'',v,crono:!!sessoes[r.id],opened:visitas()[r.id]||0};
  t._b=base(t);return t;
 }
 const visitas=()=>{try{return JSON.parse(localStorage.getItem('pd.novo.visitas.'+eu.id)||'{}')}catch{return {}}};
 D.visitou=id=>{const v=visitas();v[id]=Date.now();const l=Object.entries(v).sort((a,b)=>b[1]-a[1]).slice(0,60);try{localStorage.setItem('pd.novo.visitas.'+eu.id,JSON.stringify(Object.fromEntries(l)))}catch{}};
 /* Dados de trabalho só em memória. Revalidar acesso antes da primeira pintura. */
 const GUARDA='pd.novo.dados';
 async function buscar(uid){
  const antes=new Date(Date.now()-30*864e5).toISOString();
  const ok=r=>{if(r.error)throw r.error;return r.data||[]};
  const [me,ab,en,pf,cl,pr,va,si,ss,je,perms]=await Promise.all([
   sb.from('profiles').select('id,name,role,client_id,avatar_url,team_key,active,funcoes,studio_areas,prefs').eq('id',uid).maybeSingle().then(r=>{if(r.error)throw r.error;return r.data}),
   tudo(()=>sb.from('tasks').select(CAMPOS).neq('status','ENTREGUE').order('date_int',{ascending:true,nullsFirst:false}).order('id')),
   sb.from('tasks').select(CAMPOS).eq('status','ENTREGUE').gte('updated_at',antes).order('updated_at',{ascending:false}).limit(60).then(ok),
   sb.from('profiles').select('id,name,role,client_id,avatar_url,team_key,active,funcoes').then(ok),
   sb.from('clients').select('id,name,color,logo_url,active,drive_url').order('name').then(ok),
   sb.from('products').select('id,name,client_id,status').order('name').then(ok),
   tudo(()=>sb.from('v_task_approval').select('*').order('set_id')),
   sb.from('approval_sets').select('id,task_id,client_id,title,status,interno,created_at').order('created_at',{ascending:false}).limit(600).then(ok),
   sb.from('task_sessions').select('id,task_id').eq('user_id',uid).is('ended_at',null).then(ok),
   sb.from('pd_jeito').select('user_id,personagem,apelido').then(r=>r.data||[]),
   sb.rpc('my_perms').then(r=>Array.isArray(r.data)?r.data:[])]);
  return {me,ab,en,pf,cl,pr,va,si,ss,je,perms};
 }
 function montar(b){
  eu={...b.me,perms:b.perms};perfis=b.pf;clientes=b.cl;produtos=b.pr;jeitos=Object.fromEntries(b.je.map(j=>[j.user_id,j]));
  const va=b.va;
  aprov={};for(const v of va)if(v.set_status!=='cancelado'&&(!aprov[v.task_id]||String(v.ultima_revisao||'')>String(aprov[v.task_id].ultima_revisao||'')))aprov[v.task_id]=v;
  internos={};const vistos={};for(const x of b.si){if(!x.task_id||vistos[x.task_id]||x.status==='cancelado')continue;vistos[x.task_id]=x;if(x.interno)internos[x.task_id]=x.id;const v=va.find(v=>v.set_id===x.id);aprov[x.task_id]=v||{set_id:x.id,total:0,pendentes:0,aprovados:0,ajustes:0}}
  sessoes=Object.fromEntries(b.ss.map(x=>[x.task_id,x.id]));
  const tem=new Set([...b.ab,...b.en].map(r=>r.id));
  return [...b.ab,...b.en,...antigas.filter(r=>!tem.has(r.id))].map(monta);
 }
 let retrato='',antigas=[],lidas=0;
 /* Entregues além das recentes, 60 por vez, só quando a pessoa pede. */
 D.maisEntregues=async()=>{const r=await sb.from('tasks').select(CAMPOS).eq('status','ENTREGUE').order('updated_at',{ascending:false}).order('id').range(lidas,lidas+59);if(r.error)throw r.error;const l=r.data||[];lidas+=l.length;const ja=new Set(antigas.map(x=>x.id)),novas=l.filter(x=>!ja.has(x.id));antigas.push(...novas);return {linhas:novas.map(monta),fim:l.length<60}};
 const guardar=b=>{const t=JSON.stringify(b),mudou=t!==retrato;retrato=t;return mudou};
 D.esquece=()=>{retrato=''};
 D.limpaGuardado=()=>{retrato='';antigas=[];lidas=0;try{for(const k of Object.keys(localStorage))if(k===GUARDA||k.startsWith('pd.novo.caixas.'))localStorage.removeItem(k)}catch{}};
 D.carregar=async soSeMudou=>{const b=await buscar(ses.user.id);if(!b.me||b.me.active===false||b.me.id!==eu.id||b.me.role!==eu.role||
   JSON.stringify([b.me.studio_areas,b.me.funcoes,b.perms,b.me.client_id])!==JSON.stringify([eu.studio_areas,eu.funcoes,eu.perms,eu.client_id])){
    D.limpaGuardado();document.body.replaceChildren();location.reload();return null}const mudou=guardar(b);return soSeMudou&&!mudou?null:montar(b)};
 let frescar=null,esperando=null;
 D.aoFrescar=f=>{frescar=f;if(esperando){const l=esperando;esperando=null;f(l)||D.esquece()}};
 D.prefs=()=>eu?.prefs?.pd_novo||null;
 /* junta com o que já existe no perfil: a Pontodot atual guarda as coisas dela no mesmo campo */
 D.guardaPrefs=async dado=>{const r=await sb.from('profiles').select('prefs').eq('id',eu.id).maybeSingle();if(r.error)throw r.error;const prefs={...(r.data?.prefs||{}),pd_novo:dado};const w=await sb.from('profiles').update({prefs}).eq('id',eu.id);if(w.error)throw w.error;eu.prefs=prefs};
 D.conversa=async t=>{
  const {data}=await sb.from('comments').select('id,body,created_at,meta,user_id,profiles(name)').eq('task_id',t.id).order('created_at',{ascending:false}).limit(60);
  t.messages=(data||[]).reverse().map(c=>({by:c.profiles?.name||c.meta?.author||'Cliente',text:c.body||'',at:Date.parse(c.created_at),db:1}));t.lida=true;
 };
 D.comentar=async(t,texto)=>{
  const {error}=await sb.from('comments').insert({task_id:t.id,user_id:eu.id,body:texto});if(error)throw error;
 };
 /* compara com o que veio do banco e grava só o que mudou */
 D.gravar=async t=>{
  if(!t||base(t)===t._b)return false;
  const [title,client,product,project,lane,owner,due,dueCli,brief,mae,check]=JSON.parse(t._b);
  const volta=()=>Object.assign(t,{title,client,product,project,lane,owner,agent:owner,due,dueCli,brief,mae,check:t.raw.checklist?.map?.(c=>({...c,ok:!!c.f}))||[]});
  const up={};
  if(t.title!==title)up.action=t.title;if(t.lane!==lane)up.status=t.lane;if(t.owner!==owner)up.resp=D.respDe(t.owner);
  if(t.due!==due)up.date_int=t.due||null;if(t.dueCli!==dueCli)up.date_cli=t.dueCli||null;if(t.brief!==brief)up.obs=t.brief||null;if(t.project!==project)up.project=t.project||'GERAL';
  if(t.client!==client){const c=clientes.find(c=>c.name===t.client);if(!c){volta();throw new Error('Escolha um cliente da lista.')}up.client_id=c.id;up.product_id=null}
  if(t.product!==product){const p=produtos.find(p=>p.name===t.product&&p.client_id===(up.client_id||t.raw.client_id));if(!p){volta();throw new Error('Escolha um produto da lista.')}up.product_id=p.id}
  if(JSON.stringify(t.check.map(c=>[c.t,c.ok]))!==JSON.stringify(check))up.checklist=t.check.map(({ok,...c})=>({...c,f:ok,por:ok?(c.f?c.por:eu.name):null,em:ok?(c.f?c.em:new Date().toISOString()):null}));
  const {data,error}=await sb.from('tasks').update(up).eq('id',t.id).select('id');
  if(error||!data?.length){volta();throw new Error('Não salvou: '+(error?.message||'confira o seu acesso a esta tarefa.'))}
  Object.assign(t.raw,up);t._b=base(t);return true;
 };
 D.criar=async d=>{
  const c=clientes.find(c=>c.name===d.client);if(!c)throw new Error('Escolha um cliente da lista.');
  const p=produtos.find(p=>p.name===d.product&&p.client_id===c.id);
  const {data:id,error:e1}=await sb.rpc('next_task_id');if(e1||!id)throw new Error('Não consegui o número da tarefa.');
  const nova={id,action:d.title,status:'BRIEFING',resp:D.respDe(d.owner),project:d.project||'GERAL',week:'ESTA SEMANA',created_by:eu.id,client_id:c.id,product_id:p?.id||null,date_int:d.due||null,date_cli:d.dueCli||null,obs:d.brief||null,tarefa_mae_id:d.mae||null};
  if(d.itens?.length)nova.checklist=d.itens.map(t=>({t,f:false}));
  const {data,error}=await sb.from('tasks').insert(nova).select(CAMPOS).single();if(error)throw new Error('Não criou: '+error.message);
  return monta(data);
 };
 D.excluir=async t=>{if(ensaio)throw new Error('Excluir fica travado aqui no sd: não tem volta. Use a Pontodot atual.');const {error}=await sb.from('tasks').delete().eq('id',t.id);if(error)throw error};
 D.crono=async t=>{
  if(sessoes[t.id]){const {data,error}=await sb.from('task_sessions').update({ended_at:new Date().toISOString()}).eq('id',sessoes[t.id]).select('id');if(error)throw error;if(!data?.length)throw new Error('O tempo não parou: essa contagem é de outra pessoa.');delete sessoes[t.id]}
  else{const {data,error}=await sb.from('task_sessions').insert({task_id:t.id,user_id:eu.id}).select('id').single();if(error)throw error;sessoes[t.id]=data.id}
  t.crono=!!sessoes[t.id];
 };
 /* sair em outro aparelho encerra a sessão deste: aí não adianta insistir, é entrar de novo */
 D.php=async(arq,corpo)=>{const chama=async()=>{const {data:{session}}=await sb.auth.getSession();return fetch('/'+arq,{method:'POST',headers:{'Content-Type':'application/json',Authorization:'Bearer '+session?.access_token},body:JSON.stringify(corpo)})};let r=await chama();
  if(r.status===401){const f=await sb.auth.refreshSession();if(f.error&&f.error.status>=400&&f.error.status<500){D.limpaGuardado();try{localStorage.removeItem('sb-ibkflplbraltewsjjsqm-auth-token')}catch{}location.replace('/index.html?login=1');throw new Error('Sua sessão terminou. Entre de novo.')}if(!f.error)r=await chama()}
  const j=await r.json().catch(()=>({error:'sem resposta'}));if(!r.ok||j.error)throw Object.assign(new Error(j.error||'erro '+r.status),{status:r.status});return j};
 const CURSO={LP_ESTRUTURA:'nami',LP_REVISAO_ESTRUTURA:'kiro',ARTE_POST:'arte-social',ARTE_STORY:'arte-social',ARTE_CAPA_CARROSSEL:'arte-social',ESTRATEGIA_SOCIAL:'social'};
 const cursoDe=k=>CURSO[k]||(/^CURSO_/.test(k)?k.slice(6).toLowerCase():'');
 D.escola=async()=>{
  const j=await D.php('pd-aula.php',{acao:'painel'}),ia=Object.fromEntries((j.ias||[]).map(i=>[i.id,i.personagem]));
  const EST={aberta:'aula',em_exercicio:'refaz',em_correcao:'correcao',validacao_humana:'decisao'};
  const nota={};for(const n of j.notas||[])(nota[n.ia_user_id+'|'+n.skill_id]??=[]).push(+n.nota);
  const salas=(j.aulas||[]).filter(a=>a.modo!=='teste'&&EST[a.status]&&PDEscola.curso(cursoDe(a.skill_id))).map(a=>({uuid:a.id,ia:a.personagem,curso:cursoDe(a.skill_id),estado:a.status==='em_exercicio'&&!a.rodada?'aula':EST[a.status],rodada:a.rodada||0,nota:a.nota_final,desde:dia(a.criada_em).split('-').reverse().slice(0,2).join('/')}));
  const medias=Object.entries(nota).map(([k,l])=>{const [u,s]=k.split('|');return [ia[u],cursoDe(s),Math.round(l.reduce((a,b)=>a+b)/l.length*10)/10,l.length]}).filter(m=>m[0]&&PDEscola.curso(m[1])).sort((a,b)=>b[2]-a[2]);
  const mat={};for(const f of j.formacoes||[])if(f.ativa&&ia[f.ia_user_id]&&PDEscola.curso(cursoDe(f.skill_id))){const p=ia[f.ia_user_id],c=cursoDe(f.skill_id),s=salas.find(s=>s.ia===p&&s.curso===c);(mat[p]??=[]).some(x=>x[0]===c)||mat[p].push([c,s?s.estado:'aula'])}
  return {salas,medias,mat,ia};
 };
 D.aula=async id=>{const j=await D.php('pd-aula.php',{acao:'ver',aula_id:id}),a=j.aula;return {pedido:a.exercicio?.brief||'',criterios:a.exercicio?.criterios||[],rodadas:(a.entregas||[]).map(e=>{const c=(a.correcoes||[]).find(c=>c.rodada===e.rodada);return {r:e.rodada,svg:e.svg||'',texto:e.texto||'',nota:c?.nota??null,fortes:String(c?.fortes||'').split(/;\s+|\.\s+(?=[A-ZÀ-Ú])/).filter(Boolean).slice(0,5),corrigir:[...String(c?.feedback||'').matchAll(/^\d+\.\s+(.+)$/gm)].map(m=>m[1])}})}};
 D.mural=async()=>{const {data}=await sb.from('posts').select('id,body,image_url,created_at,profiles:user_id(name)').order('created_at',{ascending:false}).limit(3);return data||[]};
 D.iniciar=async app=>{
  const erro=t=>{document.getElementById('view').innerHTML='<div class="page"><h1>Não consegui abrir</h1><p class="copy">'+t+'</p><p><a href="/index.html?login=1">Ir para a entrada da Pontodot</a></p></div>'};
  try{
   sb=supabase.createClient(URL_,CHAVE);window.sb=sb;
   ses=(await sb.auth.getSession()).data.session;if(!ses){D.limpaGuardado();try{localStorage.removeItem('sb-ibkflplbraltewsjjsqm-auth-token')}catch{}location.replace('/index.html?login=1');return}
   const pode=p=>{if(!p||p.active===false){D.limpaGuardado();erro('Seu acesso não está ativo.');return false}if(p.role==='client'){D.limpaGuardado();location.replace('/index.html?classico=1');return false}return true};
   document.addEventListener('visibilitychange',()=>{if(!document.hidden)sb.auth.getSession()});
   D.limpaGuardado();
   sb.auth.onAuthStateChange((evento,atual)=>{
    if(evento==='SIGNED_OUT'||atual?.user?.id&&atual.user.id!==ses.user.id){
     D.limpaGuardado();document.body.replaceChildren();location.replace('/index.html?login=1');
    }
   });
   const b=await buscar(ses.user.id);if(!pode(b.me))return;guardar(b);app(montar(b));
  }catch(e){console.error(e);erro('A conexão com a Pontodot falhou. Recarregue a página. ('+String(e.message||e).replace(/</g,'&lt;')+')')}
 };
 return D;
})();
