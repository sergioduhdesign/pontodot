p='index.html'
s=open(p,encoding='utf8').read()
def rep(a,b,cnt=1):
    global s
    assert s.count(a)==cnt,(s.count(a),a[:80])
    s=s.replace(a,b)

rep("var $=function(s,r)","var T=window.PDT||function(x){return x};\nvar $=function(s,r)")
rep("var VIDEOS={pt:[","/* idiomas com filme próprio: crie 'en:[...]' (o mesmo nome dos seis arquivos em video/en/) e o filme da língua entra sozinho; sem a lista, toca o filme em português */\nvar VIDEOS={pt:[")
rep("$('#avise').href='https://pontodot.ai/invite/';","function linkConvite(){$('#avise').href='https://pontodot.ai/invite/'+(window.PD_LANG&&window.PD_LANG!=='pt'?window.PD_LANG+'/':'')}linkConvite();")
rep("$('.tel').href=ZAP+encodeURIComponent('Oi! Vim pelo site da Pontodot.');","$('.tel').href=ZAP+encodeURIComponent(T('Oi! Vim pelo site da Pontodot.'));")
rep("var LG=(navigator.language||'pt').slice(0,2).toLowerCase();if(!VIDEOS[LG])LG='pt';","var LG=window.PD_LANG||'pt';if(!VIDEOS[LG])LG='pt';")
# troca de idioma: o filme segue de onde estava
rep("vid.addEventListener('ended',function(){if(lista.length>1)carrega(idx+1)});",
"""vid.addEventListener('ended',function(){if(lista.length>1)carrega(idx+1)});
/* troca de idioma: mesmo filme, mesmo ponto, sem pausa (se não houver filme na língua, o atual segue) */
addEventListener('pd-lang',function(e){linkConvite();var nv=VIDEOS[e.detail]||VIDEOS.pt;if(nv===lista||!nv[idx])return;
  var t=vid.currentTime,tocando=!vid.paused;lista=nv;vid.src=lista[idx];
  vid.addEventListener('loadedmetadata',function f(){vid.removeEventListener('loadedmetadata',f);try{vid.currentTime=t}catch(x){}if(tocando||!fechado){var p=vid.play();if(p&&p.catch)p.catch(function(){})}});marca()});""")
rep("b.firstChild.textContent=on?'Ver menos':'Ver mais'})})();",
"b.firstChild.textContent=T(on?'Ver menos':'Ver mais')});addEventListener('pd-lang',function(){b.firstChild.textContent=T(b.getAttribute('aria-expanded')==='true'?'Ver menos':'Ver mais');setTimeout(med,60)})})();")

# ---- Gigi pergunta
rep("var pg=el('span','pg',step<4?(step+1)+' de 4':'pronto')","var pg=el('span','pg',step<4?T('{a} de 4').replace('{a}',step+1):T('pronto'))")
rep("<small>IA de atendimento · Pontodot</small></div>';var pg","<small>'+T('IA de atendimento · Pontodot')+'</small></div>';var pg")
rep("var b=el('div','bal',q.t);","var b=el('div','bal',T(q.t));")
rep("var bt=el('button',null,x[1]);bt.type='button';bt.addEventListener('click',function(){R[step]=x[0]","var bt=el('button',null,T(x[1]));bt.type='button';bt.addEventListener('click',function(){R[step]=x[0]")
rep("var v=el('button','voltar','Voltar');","var v=el('button','voltar',T('Voltar'));")
rep("pp.appendChild(el('span',null,'Se preferir conversar comigo em vez de ficar apertando botões, é só vir.'));var bb=el('button',null,'Falar com a Gigi');","pp.appendChild(el('span',null,T('Se preferir conversar comigo em vez de ficar apertando botões, é só vir.')));var bb=el('button',null,T('Falar com a Gigi'));")
rep("r.innerHTML='<span class=\"tag\">O caminho mais curto para '+L1[R[0]]+'</span><h3></h3><p></p><ul></ul>';","r.innerHTML='<span class=\"tag\"></span><h3></h3><p></p><ul></ul>';$('.tag',r).textContent=T('O caminho mais curto para {a}').replace('{a}',T(L1[R[0]]));")
rep("$('h3',r).textContent=s.n;$('p',r).textContent=s.d;s.l.forEach(function(x){$('ul',r).appendChild(el('li',null,x))});","$('h3',r).textContent=T(s.n);$('p',r).textContent=T(s.d);s.l.forEach(function(x){$('ul',r).appendChild(el('li',null,T(x)))});")
rep("var pt=R[3]==='ja'?'Tudo começa por um setup rápido, e dá para iniciar agora.':R[3]==='pesq'?'Sem pressa: eu te mando um resumo para você ler com calma.':'Tudo começa por um setup, que a gente combina no seu ritmo.';","var pt=T(R[3]==='ja'?'Tudo começa por um setup rápido, e dá para iniciar agora.':R[3]==='pesq'?'Sem pressa: eu te mando um resumo para você ler com calma.':'Tudo começa por um setup, que a gente combina no seu ritmo.');")
rep("a=el('a','btn vd','Continuar com a Gigi no WhatsApp');a.target='_blank';a.rel='noopener';\n    a.href=ZAP+encodeURIComponent('Oi, Gigi! Vim pelo site da Pontodot. Sou '+L1[R[0]]+', equipe de '+R[2]+' pessoa(s). Meu maior gargalo: '+QS[1].o.filter(function(x){return x[0]===R[1]})[0][1].toLowerCase()+'. Quero começar '+L4[R[3]]+'. Vocês indicaram: '+s.n+'.');",
"a=el('a','btn vd',T('Continuar com a Gigi no WhatsApp'));a.target='_blank';a.rel='noopener';\n    a.href=ZAP+encodeURIComponent(T('Oi, Gigi! Vim pelo site da Pontodot. Sou {a}, equipe de {b} pessoa(s). Meu maior gargalo: {c}. Quero começar {d}. Vocês indicaram: {e}.').replace('{a}',T(L1[R[0]])).replace('{b}',R[2]).replace('{c}',T(QS[1].o.filter(function(x){return x[0]===R[1]})[0][1]).toLowerCase()).replace('{d}',T(L4[R[3]])).replace('{e}',T(s.n)));")
rep("var v=el('button','voltar','Refazer as perguntas');","var v=el('button','voltar',T('Refazer as perguntas'));")

# ---- Gigi flutuante
rep("var b=el('button',null,Q[k]);b.type='button';b.addEventListener('click',function(){ask(Q[k])});","var b=el('button',null,T(Q[k]));b.type='button';b.addEventListener('click',function(){ask(T(Q[k]),Q[k])});")
rep("var a=el('a','zgo','Continuar com a Gigi no WhatsApp');a.href=ZAP+encodeURIComponent('Oi, Gigi! Vim pelo site da Pontodot.');","var a=el('a','zgo',T('Continuar com a Gigi no WhatsApp'));a.href=ZAP+encodeURIComponent(T('Oi, Gigi! Vim pelo site da Pontodot.'));")
rep("function fala(r){if(ty)ty.remove();msg(r[0],false);hist.push({de:'ia',t:r[0]});","function fala(r){if(ty)ty.remove();msg(T(r[0]),false);hist.push({de:'ia',t:r[0]});")
rep("var q=nudged===1?'Ainda por aqui? Me conta o que você quer destravar que eu te mostro o caminho.':'Se preferir, eu continuo com você no WhatsApp da Pontodot.';","var q=T(nudged===1?'Ainda por aqui? Me conta o que você quer destravar que eu te mostro o caminho.':'Se preferir, eu continuo com você no WhatsApp da Pontodot.');")
rep("function ask(t){if(busy||!t.trim())return;busy=true;clearTimeout(idleT);clearOpts();msg(t,true);","function ask(t,pt){if(busy||!t.trim())return;busy=true;clearTimeout(idleT);clearOpts();msg(t,true);")
rep("hist.push({de:'eu',t:t});var lc=local(t);","hist.push({de:'eu',t:t});var lc=local(pt||t);")
rep("return ['Essa eu prefiro não chutar. Me chama no WhatsApp que eu confirmo com a equipe e te respondo:',['servicos','atend'],1]}","return ['Essa eu prefiro não chutar. Me chama no WhatsApp que eu confirmo com a equipe e te respondo:',['servicos','atend'],1]}")
rep('<small>online</small></div><button type="button" class="zap-x" id="zx" aria-label="Minimizar conversa">','<small>online</small></div><button type="button" class="zap-x" id="zx" aria-label="Minimizar conversa">')
rep("var FL=el('div','gz')","/* textos fixos do balão, refeitos a cada troca de idioma */\nfunction textos(){$('.zap-h small',box).textContent=T('online');$('#zx',box).setAttribute('aria-label',T('Minimizar conversa'));zi.placeholder=T('Digite uma mensagem');zi.setAttribute('aria-label',T('Mensagem para a Gigi'));$('.zap-f button',box).setAttribute('aria-label',T('Enviar'));FB.setAttribute('aria-label',T('Conversar com a Gigi'))}\nvar FL=el('div','gz')")
rep("document.body.appendChild(FL);\nvar first=true,tbT;","document.body.appendChild(FL);textos();\nvar first=true,tbT;")
rep("first=false;busy=true;msg('Oi! Eu sou a Gigi, IA de atendimento da Pontodot.',false);","first=false;busy=true;msg(T('Oi! Eu sou a Gigi, IA de atendimento da Pontodot.'),false);")
rep("var q='Site, campanhas, atendimento e marca, tudo com IA no core. Me conta o que você quer destravar, ou escolha um caminho:';msg(q,false)","var q=T('Site, campanhas, atendimento e marca, tudo com IA no core. Me conta o que você quer destravar, ou escolha um caminho:');msg(q,false)")
rep("function pulsa(){nudge(NG[Math.min(ni++,NG.length-1)])}","function pulsa(){nudge(T(NG[Math.min(ni++,NG.length-1)]))}")
# ao trocar idioma: refaz perguntas e balão
rep("setTimeout(pulsa,6000);setTimeout(pulsa,32000);","""setTimeout(pulsa,6000);setTimeout(pulsa,32000);
addEventListener('pd-lang',function(){ver();textos();TB.hidden=true;clearTimeout(idleT);if(zb.children.length){zb.innerHTML='';hist=[];first=true;nudged=0;busy=false;if(!P.hidden)abre()}});""")
open(p,'w',encoding='utf8').write(s)
print('ok')
