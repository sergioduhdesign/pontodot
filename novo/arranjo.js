// Perfis de trabalho são preferências visuais por pessoa e espaço. Não são permissões.
const PDArranjo=(()=>{
 const presets={
  'Social media':['copy','art','social'],
  Redator:['copy','voice'],
  Designer:['art','edit','video'],
  Atendimento:['clientes','zap','calendar'],
  'Tráfego':['campaign','leads','art','copy'],
  Vendas:['dig','leads','zap'],
  Gestor:['equipe','calendar','campaign','reports'],
  Geral:null
 };
 const roles=Object.keys(presets);
 const covers={
  'Social media':'social', Redator:'redator', Designer:'designer', Atendimento:'atendimento',
  'Tráfego':'trafego', Vendas:'vendas', Gestor:'gestor', Geral:'geral'
 };
 const cover=s=>'pd/faixa-'+covers[current(s)]+'.webp';
 const current=s=>roles.includes(s.jobProfile)?s.jobProfile:s.personal?'Geral':'Gestor';
 const forbidden=new Set(['admin','health','cofre','sitefiles','sala']);
 const allowed=(s,i)=>!!i&&(!s.personal||!forbidden.has(i.id));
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
