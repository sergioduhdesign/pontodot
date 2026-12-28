/* qrcode4.fun · Gigi, a IA de atendimento (balão no canto). Usa a língua da página (<html lang>). */
(function(){
'use strict';
var API = 'https://pontodot.ai/gigi-site.php';
// dentro da área do cliente (/app) a Gigi ajuda a usar; no site público ela atende quem chega
var APP = /(^|\/)app(\/|$)/.test(location.pathname);
var D = {
  pt: { t: 'Gigi · atendimento', ph: 'Escreva sua dúvida', oiApp: 'Oi! Eu sou a Gigi. Estou aqui para te ajudar a usar o app: criar QR, trocar o destino, baixar em PNG, SVG ou PDF, ver as leituras. O que você quer fazer?', oi: 'Oi! Eu sou a Gigi. Posso explicar os planos, como o QR dinâmico funciona, como comprar ou qualquer outra dúvida.', err: 'Não consegui responder agora. Tente de novo ou escreva para contato@pontodot.com.br.', ab: 'Falar com a Gigi', fe: 'Fechar' },
  en: { t: 'Gigi · support', ph: 'Type your question', oiApp: 'Hi! I am Gigi. I am here to help you use the app: create a QR, change its destination, download PNG, SVG or PDF, check the scans. What do you want to do?', oi: 'Hi! I am Gigi. I can explain the plans, how dynamic QR works, how to buy or anything else.', err: 'I could not answer right now. Try again or write to contato@pontodot.com.br.', ab: 'Talk to Gigi', fe: 'Close' },
  es: { t: 'Gigi · atención', ph: 'Escribe tu duda', oiApp: '¡Hola! Soy Gigi. Estoy aquí para ayudarte a usar la app: crear un QR, cambiar el destino, descargar PNG, SVG o PDF, ver las lecturas. ¿Qué quieres hacer?', oi: '¡Hola! Soy Gigi. Te explico los planes, cómo funciona el QR dinámico, cómo comprar o cualquier otra duda.', err: 'No pude responder ahora. Inténtalo de nuevo o escribe a contato@pontodot.com.br.', ab: 'Hablar con Gigi', fe: 'Cerrar' },
  fr: { t: 'Gigi · assistance', ph: 'Écrivez votre question', oiApp: 'Bonjour ! Je suis Gigi. Je suis là pour vous aider à utiliser l\'app : créer un QR, changer la destination, télécharger en PNG, SVG ou PDF, voir les lectures. Que voulez-vous faire ?', oi: 'Bonjour ! Je suis Gigi. Je peux expliquer les forfaits, le QR dynamique, comment acheter ou toute autre question.', err: 'Je n\'ai pas pu répondre. Réessayez ou écrivez à contato@pontodot.com.br.', ab: 'Parler à Gigi', fe: 'Fermer' }
};
function lg(){ var l = (document.documentElement.lang || 'pt').slice(0, 2); return D[l] ? l : 'pt'; }
var css = '#qgB{position:fixed;right:16px;bottom:calc(16px + env(safe-area-inset-bottom));z-index:45;width:58px;height:58px;border-radius:50%;border:0;padding:0;background:#fff;box-shadow:0 10px 30px rgba(0,0,0,.45);cursor:pointer;overflow:hidden;transition:transform .25s ease}#qgB:hover{transform:scale(1.06)}#qgB img{width:100%;height:100%;object-fit:cover;display:block}'
 + '#qgP{position:fixed;right:16px;bottom:calc(86px + env(safe-area-inset-bottom));z-index:46;width:min(380px,calc(100vw - 24px));height:min(520px,calc(100vh - 130px));background:#151517;color:#F4F3F0;border:1px solid rgba(244,243,240,.13);border-radius:22px;box-shadow:0 24px 70px rgba(0,0,0,.55);display:flex;flex-direction:column;overflow:hidden;opacity:0;transform:translateY(14px) scale(.98);pointer-events:none;transition:opacity .22s ease,transform .22s ease;font-family:inherit}'
 + '#qgP.on{opacity:1;transform:none;pointer-events:auto}#qgH{display:flex;align-items:center;gap:10px;padding:12px 12px 12px 14px;border-bottom:1px solid rgba(244,243,240,.13);font-weight:700;font-size:15px}#qgH img{width:34px;height:34px;border-radius:50%;object-fit:cover}#qgH span{flex:1}'
 + '#qgX{border:1px solid rgba(244,243,240,.13);background:transparent;color:inherit;border-radius:10px;padding:6px 10px;font:inherit;font-size:13px;cursor:pointer}'
 + '#qgM{flex:1;overflow:auto;padding:14px;display:flex;flex-direction:column;gap:8px;scrollbar-width:thin}#qgM .m{max-width:86%;padding:9px 12px;border-radius:16px;font-size:14.5px;line-height:1.45;white-space:pre-wrap;animation:qgIn .25s ease both}'
 + '#qgM .g{background:rgba(244,243,240,.08);align-self:flex-start;border-bottom-left-radius:6px}#qgM .u{background:#D4FF3A;color:#0C0C0D;align-self:flex-end;border-bottom-right-radius:6px}'
 + '#qgF{display:flex;gap:8px;padding:10px;border-top:1px solid rgba(244,243,240,.13)}#qgI{flex:1;min-width:0;border:1.5px solid rgba(244,243,240,.13);background:rgba(244,243,240,.05);color:inherit;border-radius:999px;padding:10px 14px;font:inherit;font-size:16px;outline:none}#qgI:focus{border-color:#F4F3F0}'
 + '#qgS{border:0;border-radius:999px;background:#D4FF3A;color:#0C0C0D;font-weight:800;padding:0 16px;cursor:pointer;font:inherit;font-weight:800}@keyframes qgIn{from{opacity:0;transform:translateY(6px)}to{opacity:1;transform:none}}';
var hist = [], aberto = false, M, I;
function add(c, t){ var e = document.createElement('div'); e.className = 'm ' + c; e.textContent = t; M.appendChild(e); M.scrollTop = 1e9; return e; }
function abre(){ aberto = !aberto; document.getElementById('qgP').classList.toggle('on', aberto); if (aberto && !M.children.length) add('g', APP ? D[lg()].oiApp : D[lg()].oi); if (aberto) setTimeout(function(){ I.focus(); }, 60); }
function envia(ev){ ev.preventDefault(); var t = I.value.trim(); if (!t) return; I.value = ''; add('u', t); var w = add('g', '…');
  fetch(API, { method: 'POST', headers: { 'Content-Type': 'text/plain;charset=UTF-8' }, body: JSON.stringify({ site: APP ? 'qrcode_app' : 'qrcode', mensagem: t, historico: hist.slice(-8), lang: lg() }) })
    .then(function(r){ return r.json(); }).then(function(j){ var r = (j && j.reply) || D[lg()].err; w.textContent = r; hist.push({ de: 'eu', t: t }, { de: 'ia', t: r }); })
    .catch(function(){ w.textContent = D[lg()].err; });
}
function monta(){
  if (document.getElementById('qgB')) return;
  var s = document.createElement('style'); s.textContent = css; document.head.appendChild(s);
  var d = D[lg()], w = document.createElement('div');
  w.innerHTML = '<button id="qgB" type="button" aria-label="' + d.ab + '"><img src="/img/gigi.webp" alt="Gigi" width="58" height="58"></button>'
    + '<div id="qgP" role="dialog" aria-label="Gigi"><div id="qgH"><img src="/img/gigi.webp" alt="" width="34" height="34"><span>' + d.t + '</span><button id="qgX" type="button">' + d.fe + '</button></div><div id="qgM" aria-live="polite"></div><form id="qgF" autocomplete="off"><input id="qgI" maxlength="400" placeholder="' + d.ph + '"><button id="qgS" type="submit" aria-label="OK">→</button></form></div>';
  document.body.appendChild(w);
  M = document.getElementById('qgM'); I = document.getElementById('qgI');
  document.getElementById('qgB').onclick = abre; document.getElementById('qgX').onclick = abre; document.getElementById('qgF').onsubmit = envia;
  document.addEventListener('keydown', function(e){ if (e.key === 'Escape' && aberto) abre(); });
}
window.QR4Gigi = { abre: function(){ monta(); if (!aberto) abre(); }, recarrega: function(){ var b = document.getElementById('qgB'), p = document.getElementById('qgP'); if (b) b.parentNode.remove(); M = null; hist = []; aberto = false; monta(); } };
if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', monta); else monta();
})();

;(function(){if(window.__pdMedir)return;var s=document.createElement('script');s.src='https://sd.sergioduh.com/medir/pd-medir.js';s.defer=true;(document.head||document.documentElement).appendChild(s)})();
