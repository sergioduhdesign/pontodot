/* No celular, toda caixa de texto abre na tela toda: em cima só menu, voltar e logo; o resto é texto.
   O campo não muda de lugar no documento, então o teclado não fecha. */
const PDEscrita=(()=>{
 const sm=matchMedia('(max-width:790px)');let alvo=null,aviso=()=>{};
 const trilho=el=>{const l=[];for(let n=el.parentElement;n&&n!==document.body;n=n.parentElement)l.push(n);return l};
 function entrar(el){
  if(alvo===el)return;sair(true);alvo=el;
  el.classList.add('escritaAlvo');trilho(el).forEach(n=>n.classList.add('escritaTrilho'));
  document.body.classList.add('escrevendo');aviso();
 }
 function sair(calado){
  if(!alvo)return false;const el=alvo;alvo=null;
  document.body.classList.remove('escrevendo');document.querySelectorAll('.escritaTrilho,.escritaAlvo').forEach(n=>n.classList.remove('escritaTrilho','escritaAlvo'));
  if(!calado){el.blur();el.isConnected&&el.dispatchEvent(new Event('input',{bubbles:true}));if(el.id!=='prompt')el.scrollIntoView({block:'center'});
   /* o navegador pode arrastar a página inteira junto e esconder o topo: o app nunca rola por fora */
   document.scrollingElement.scrollTop=0;aviso()}
  return true;
 }
 function init(f){
  aviso=f;
  document.addEventListener('focusin',e=>{if(sm.matches&&e.target.matches('textarea')&&!e.target.closest('#faixaZ'))entrar(e.target)});
  sm.addEventListener('change',()=>{if(!sm.matches)sair()});
 }
 return {init,sair,alvo:()=>alvo};
})();
