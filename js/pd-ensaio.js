/* ENSAIO do novo modelo: quando uma tela da PD abre dentro de /novo no servidor de testes, só o cliente fictício aceita gravação.
   Fora do ensaio (pontodot.ai, ou a tela aberta sozinha) este arquivo não faz nada. */
(function(){
  let E = null; try { if (window.self !== window.top) E = window.top.PD_ENSAIO; } catch(e){}
  if (!E || window._pdEnsaio) return; window._pdEnsaio = true;
  const orig = window.fetch.bind(window);
  const nao = 'Ensaio: só o Cliente Teste aceita mudanças.';
  window.fetch = async function(alvo, op){
    const pedido = typeof Request !== 'undefined' && alvo instanceof Request;
    const url = String(pedido ? alvo.url : alvo), metodo = String((op && op.method) || (pedido && alvo.method) || 'GET').toUpperCase();
    const corpo = op && typeof op.body === 'string' ? op.body : '';
    if (E.libera(url, metodo, corpo)) {
      const r = await orig(alvo, op);
      if (r.ok && metodo === 'POST') E.aprende(url, r.clone());   // o que nasce no Cliente Teste também pode ser mexido
      return r;
    }
    E.barrou(!!(navigator.userActivation && navigator.userActivation.isActive));
    return new Response(JSON.stringify({ code:'ENSAIO', message:nao, error:nao }), { status:403, headers:{ 'Content-Type':'application/json' } });
  };
})();
