// Perfis de trabalho são preferências visuais por pessoa e espaço. Não são permissões.
const PDArranjo=(()=>{
 const presets={
  'Social media':['copy','art','social'],
  Redator:['copy','voice'],
  Designer:['art','edit','video'],
  Atendimento:['clientes','zap','mural'],
  'Tráfego':['campaign','leads','art','copy'],
  Vendas:['dig','leads','zap'],
  Gestor:['equipe','clientes','campaign','reports'],
  Geral:['copy','mural']
 };
 const roles=Object.keys(presets);
 const covers={
  'Social media':'social', Redator:'redator', Designer:'designer', Atendimento:'atendimento',
  'Tráfego':'trafego', Vendas:'vendas', Gestor:'gestor', Geral:'geral'
 };
 const cover=s=>'pd/faixa-'+covers[current(s)]+'.webp';
 function current(s){
  if(roles.includes(s.jobProfile))return s.jobProfile;
  const p=PDReal.eu(),f=[p?.funcoes].flat().map(x=>String(x).trim().toLowerCase());
  return roles.find(r=>f.includes(r.toLowerCase()))||(!s.personal&&p?.role==='admin'?'Gestor':'Geral');
 }
 // O perfil de trabalho nunca concede acesso. Usar o cadastro autenticado da PD.
 const fora=new Set(['chat','studio','oficina','calendar','listTasks','aprov','minhaIA','elenco','escola','conectar','admin','health','cofre','sitefiles','sala','portal','adbi','socialbi','retro','pedidos','clientReview','historico','modelos']);
 const areas={art:'digital',edit:'grafica',voice:'audio',video:'video',cuts:'video',dig:'vendas',leads:'vendas',zap:'zap'};
 const adm=new Set(['wallet','reports','qr']);
 function allowed(s,i){
  if(!i||fora.has(i.id))return false;
  const p=PDReal.eu();
  if(!p||p.active===false||p.role==='client')return false;
  if(p.role==='admin')return true;
  if(adm.has(i.id)||i.access==='Admin')return false;
  if(areas[i.id])return Array.isArray(p.studio_areas)&&p.studio_areas.includes(areas[i.id]);
  return true;
 }
 const catalog=(s,all)=>all.filter(i=>allowed(s,i));
 const base=(name,all)=>presets[name]||all.map(i=>i.id);
 function ids(s,all){
  const name=current(s),options=catalog(s,all),permitted=new Set(options.map(i=>i.id));
  const prev=s.arrangements?.[name];
  const legacy=name==='Geral'&&!prev&&Array.isArray(s.hiddenTools)?s.hiddenTools:[];
  return [...new Set(Array.isArray(prev)?prev:base(name,options))].filter(id=>permitted.has(id)&&!legacy.includes(id));
 }
 function select(s,name,all){
  if(!roles.includes(name))return false;
  if(!s.jobProfile&&s.hiddenTools?.length){
   (s.arrangements??={}).Geral=ids({...s,jobProfile:'Geral'},all);
  }
  s.jobProfile=name;return true
 }
 function set(s,id,show,all){
  if(typeof show!=='boolean'||!catalog(s,all).some(i=>i.id===id))return;
  const a=new Set(ids(s,all));show?a.add(id):a.delete(id);
  (s.arrangements??={})[current(s)]=[...a];
 }
 function shift(s,id,delta,all){
  let a=ids(s,all),from=a.indexOf(id),to=from+delta;
  if(from<0||![-1,1].includes(delta)||to<0||to>=a.length)return;
  [a[to],a[from]]=[a[from],a[to]];(s.arrangements??={})[current(s)]=a
 }
 function reset(s){
  const n=current(s);if(s.arrangements)delete s.arrangements[n];if(n==='Geral')delete s.hiddenTools;
 }
 return {roles,presets,current,cover,ids,select,set,shift,reset,catalog,allowed}
})();
if(typeof module!=='undefined')module.exports=PDArranjo;
