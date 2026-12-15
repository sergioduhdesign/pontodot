/* GEO2030 · acabamento (carrega depois do script principal) */
(function(){
"use strict";
var NS="http://www.w3.org/2000/svg", isMobile=function(){return innerWidth<760;};
var pillsG=null, pills=[];

/* ============ 1. FAIXAS NOS ANÉIS: nome + porcentagem, na cor da linha ============ */
function nAcoes(c){var m=/^(\d+)\s+aç/i.exec(String(c.ver||"").replace(/<[^>]+>/g,""));return m?+m[1]:0;}
function pillText(c){var n=nAcoes(c);return n?(n+(n===1?" ação":" ações")):Math.round(c.pct*100)+"%";}
function buildPills(){
  var svg=document.getElementById("clockSvg"); if(!svg||pillsG) return;
  pillsG=document.createElementNS(NS,"g"); pillsG.id="pills";
  svg.insertBefore(pillsG,document.getElementById("liftG"));
  RINGS.forEach(function(r,i){
    var c=byRing[i]; if(!c||!(c.pct>0)) return;
    var g=document.createElementNS(NS,"g"); g.setAttribute("class","pill"); g.setAttribute("tabindex","0"); g.setAttribute("role","link");
    g.setAttribute("aria-label",c.name+(c.pct>0?", "+pillText(c):"")); g.dataset.i=i;
    var rc=document.createElementNS(NS,"rect"); rc.setAttribute("fill",r.color); rc.setAttribute("rx","3.5"); rc.setAttribute("height","17");
    var tx=document.createElementNS(NS,"text"); tx.setAttribute("fill",c.on||"#fff");
    var t1=document.createElementNS(NS,"tspan"); t1.textContent=c.name;
    var t2=document.createElementNS(NS,"tspan"); t2.setAttribute("class","pc"); t2.setAttribute("dx","8"); t2.textContent=pillText(c);
    tx.appendChild(t1); tx.appendChild(t2); g.appendChild(rc); g.appendChild(tx); pillsG.appendChild(g);
    g.addEventListener("pointerenter",function(e){if(e.pointerType==="mouse")wantHover(i);});
    g.addEventListener("pointerleave",function(e){if(e.pointerType==="mouse")wantLeave();});
    g.addEventListener("focus",function(){hover(i);});
    g.addEventListener("blur",function(){if(opened===null)unhover();});
    g.addEventListener("click",function(){location.hash="#/compromissos/"+c.slug;});
    g.addEventListener("keydown",function(e){if(e.key==="Enter"||e.key===" "){e.preventDefault();location.hash="#/compromissos/"+c.slug;}});
    pills[i]={g:g,rc:rc,tx:tx,r:r,c:c};
  });
}
var placeRaf=0;
function placePills(){
  if(!pillsG||isMobile()) return;
  var k=G.k,cx=G.cx,cy=G.cy,placed=[],R0=330*0.1*k;
  RINGS.forEach(function(r,i){
    var p=pills[i]; if(!p) return;
    var bb=p.tx.getBBox(), w=Math.ceil(bb.width)+22, h=17;
    p.rc.setAttribute("width",w); p.rc.setAttribute("x",-w/2); p.rc.setAttribute("y",-h/2);
    p.tx.setAttribute("x",-w/2+11); p.tx.setAttribute("y",0.5);
    var path=document.getElementById("ring"+i), L=r.L, a=p.c.pct*L, base=r.hours[p.c.n%12]||0, step=L*0.012, best=null, first=null;
    /* sempre sobre o trecho colorido da própria linha: começa no início dele e só avança por ele */
    for(var o=0;o<=a-step&&!best;o+=step){
      var s=(base+o+w/2/k*0.0)%L, pt=path.getPointAtLength(((base+o)%L+L)%L);
      var x=cx+pt.x*k, y=cy+pt.y*k, box={x:x-w/2-3,y:y-h/2-2,w:w+6,h:h+4}, ok=true;
      if(!first) first={x:x,y:y,box:box};
      for(var j=0;ok&&j<placed.length;j++){var q=placed[j];if(box.x<q.x+q.w&&box.x+box.w>q.x&&box.y<q.y+q.h&&box.y+box.h>q.y)ok=false;}
      if(ok) best={x:x,y:y,box:box};
    }
    if(!best){ if(!first){var pt0=path.getPointAtLength(base);first={x:cx+pt0.x*k,y:cy+pt0.y*k,box:{x:0,y:0,w:0,h:0}};} best=first; }
    placed.push(best.box); p.g.setAttribute("transform","translate("+best.x.toFixed(1)+" "+best.y.toFixed(1)+")");
  });
}
function schedulePills(){cancelAnimationFrame(placeRaf);placeRaf=requestAnimationFrame(placePills);}

/* ============ 2. ZOOM: trava as outras faixas até a ativa pousar de volta ============ */
var settleT=0, lastPt={x:-1,y:-1};
document.addEventListener("pointermove",function(e){lastPt.x=e.clientX;lastPt.y=e.clientY;},{passive:true});
function tMid(){var v=parseFloat(getComputedStyle(document.documentElement).getPropertyValue("--t-mid"));return (isFinite(v)?v:1150)+90;}
var hitEls=[];
function tagHits(){document.querySelectorAll("#clock .hit").forEach(function(e,i){e.dataset.i=i;hitEls[i]=e;});}

window.wantHover=function(i){
  clearTimeout(leaveTimer); clearTimeout(hoverTimer);
  if(opened!==null||hovered===i) return;
  if(hovered>=0) return;           /* há uma faixa ativa ou voltando: nenhuma outra responde */
  hover(i);
};
window.wantLeave=function(){clearTimeout(leaveTimer);leaveTimer=setTimeout(function(){unhover();},260);};

function labelHtml(c,open){
  var parts=open?[c.status,c.ver&&c.ver.toLowerCase()]:[c.status,c.ver?c.ver.toLowerCase():"",c.pulse?"atualizado em "+c.pulse.toLowerCase():"",isMobile()?"toque para abrir":""];
  parts=parts.filter(Boolean);
  return c.name+(parts.length?'<span class="st">'+parts.join(" · ")+"</span>":"");
}
window.hover=function(i){
  if(opened!==null) return;
  clearTimeout(settleT);
  var c=byRing[i],r=RINGS[i];
  clock.querySelectorAll(".on").forEach(function(x){x.classList.remove("on");});
  var a=document.getElementById("ring"+i); if(a)a.classList.add("on"); var pg=document.getElementById("prog"+i); if(pg)pg.classList.add("on");
  hovered=i;
  lift.setAttribute("d",r.d);lift.setAttribute("stroke",r.color);label.style.setProperty("--lc",r.color);
  var hit=document.getElementById("liftHit");
  lift.classList.remove("up");hit.classList.remove("up");lift.style.transition=hit.style.transition="none";applyLift();
  lift.classList.add("show");liftedAt=performance.now();
  requestAnimationFrame(function(){requestAnimationFrame(function(){
    if(hovered!==i) return;
    lift.style.transition=hit.style.transition="";lift.classList.add("up");applyLift();
  });});
  body.classList.add("dim","lock");
  label.innerHTML=labelHtml(c,false);label.classList.add("show");placeLabel();
};
window.unhover=function(){
  if(opened!==null||hovered<0) return;
  var i=hovered, hit=document.getElementById("liftHit");
  body.classList.remove("dim");                       /* o fundo volta enquanto a faixa desce */
  label.classList.remove("show");
  lift.classList.remove("up");hit.classList.remove("up");
  applyLift();                                        /* mesmo movimento, no sentido contrário */
  clearTimeout(settleT);
  settleT=setTimeout(function(){
    if(hovered!==i||opened!==null) return;
    hovered=-1;lift.classList.remove("show");
    clock.querySelectorAll(".on").forEach(function(x){x.classList.remove("on");});
    body.classList.remove("lock");
    retargetPointer();
  },tMid());
};
/* depois que a faixa pousa, se o mouse já está sobre outra, ela passa a valer */
function retargetPointer(){
  if(lastPt.x<0||isMobile()) return;
  var el=document.elementFromPoint(lastPt.x,lastPt.y); if(!el) return;
  var h=el.closest&&el.closest(".pill");
  if(h&&h.dataset.i!==undefined) wantHover(+h.dataset.i);
}

/* ============ 3. CONTEÚDO: fotos distribuídas, galeria, tudo condicional ============ */
var ic={p:'<svg viewBox="0 0 16 16"><path d="M10 3L5 8l5 5"/></svg>',n:'<svg viewBox="0 0 16 16"><path d="M6 3l5 5-5 5"/></svg>'};
var lbList=[],lbI=0,lb=null;
function figHtml(f,list,idx,cls){
  return '<figure class="'+(cls||"")+'" data-l="'+list+'" data-i="'+idx+'"><img src="'+geoEsc(f.src)+'" alt="'+geoEsc(f.cap||"")+'" loading="lazy" decoding="async">'+(f.cap?"<figcaption>"+geoRich(f.cap)+"</figcaption>":"")+"</figure>";
}
function galHtml(g){
  return '<h3>Galeria</h3><div class="gal"><div class="tr">'+g.map(function(f,i){return figHtml(f,"g",i);}).join("")+'</div><div class="ct"><span class="no">1 / '+g.length+'</span><div class="bt"><button type="button" class="gp" aria-label="Anterior">'+ic.p+'</button><button type="button" class="gn" aria-label="Próxima">'+ic.n+"</button></div></div></div>";
}
window.renderCommit=function(c){
  var i=ordered.findIndex(function(x){return x.slug===c.slug;}),prev=ordered[(i+11)%12],next=ordered[(i+1)%12];
  var ms=MISSIONS.filter(function(m){return (c.mis||[]).indexOf(m.id)>=0;});
  var foot=document.getElementById("foot"); foot.hidden=false;
  foot.innerHTML='<div>Estado<span>'+(c.status||"—")+'</span></div><div>Ações<span>'+(nAcoes(c)||"—")+'</span></div><div>Atualização<span>'+((c.pulse||"—").replace(" de "," "))+"</span></div>";
  var col=document.getElementById("commitCol"); col.scrollTop=0;
  var blocks=[];
  if(c.resp) blocks.push("<h3>O que a Geoville assumiu</h3><p>"+c.resp+(c.deadline?" <b>"+c.deadline+(/[.!?]$/.test(c.deadline)?"":".")+"</b>":"")+"</p>");
  if(c.now) blocks.push("<h3>O que está sendo feito agora</h3><p>"+c.now+"</p>");
  if(c.tl&&c.tl.length) blocks.push('<h3>Iniciativas</h3><ul class="tl">'+c.tl.map(function(t){return '<li class="'+(t.soft?"soft":"")+'">'+(t.d?"<time>"+t.d+"</time>":"")+t.t+"</li>";}).join("")+"</ul>");
  if(c.ev&&c.ev.length) blocks.push('<h3>Registros e acervo</h3><div class="ev">'+c.ev.map(function(e){return "<div><b>"+e.b+"</b>"+e.t+(e.l?"<small>"+e.l+"</small>":"")+"</div>";}).join("")+"</div>");
  if(c.who&&c.who.length) blocks.push("<h3>Quem participa</h3><p>"+c.who.join(" · ")+"</p>");
  if(ms.length) blocks.push('<h3>Missões abertas</h3><div class="mis">'+ms.map(function(m){return '<article><div><h4>'+m.t+'</h4><p>'+m.p+'</p></div><a class="btn" href="#/missoes/'+m.id+'">'+(m.st==="Aberta"?"Quero participar":m.st)+'</a><div class="meta"><span>'+m.who+"</span><span>"+m.fmt+"</span><span>"+m.when+"</span><span>"+m.vagas+"</span></div></article>";}).join("")+"</div>");
  /* fotos: distribuídas de forma uniforme ao longo dos blocos de texto */
  var F=c.fotos||[], B=blocks.length, slots={};
  F.forEach(function(f,j){var p=B?Math.min(B-1,Math.max(0,Math.round((j+1)*Math.min(B,5)/(F.length+1))-1)):-1;(slots[p]=slots[p]||[]).push(j);});
  var out=[];
  if(!(c.pct>0)){
    /* compromisso ainda sem ações registradas: só o convite para ajudar */
    if(c.why) out.push('<p class="why">'+c.why+"</p>");
    out.push('<form class="login ajuda" data-c="'+c.name.replace(/"/g,"&quot;")+'" data-s="'+c.slug+'" onsubmit="return geoParticipa(event)" novalidate><h3>Eu gostaria de ajudar neste compromisso</h3>'
      +'<p>Este compromisso ainda não tem ações registradas. Se você quer ajudar a dar o primeiro passo, deixe seu contato e conte como.</p>'
      +'<label class="field"><span>Nome</span><input name="nome" required autocomplete="name"></label>'
      +'<label class="field"><span>E-mail</span><input name="email" type="email" required autocomplete="email"></label>'
      +'<label class="field"><span>WhatsApp com DDD</span><input name="telefone" type="tel" required autocomplete="tel" inputmode="tel"></label>'
      +'<label class="field"><span>Cidade</span><input name="cidade" autocomplete="address-level2"></label>'
      +'<label class="field"><span>Como você gostaria de ajudar</span><textarea name="inspira" rows="4" maxlength="600"></textarea></label>'
      +'<label class="chk"><input type="checkbox" name="ok" required> Concordo em enviar meus dados à Geoville para contato sobre o GEO 2030.</label>'
      +'<button class="btn" type="submit">Enviar para a Geoville</button><p class="lead-status" role="status"></p></form>');
    col.innerHTML=out.join(""); col._f=[]; col._g=[]; return;
  }
  if(c.why) out.push('<p class="why">'+c.why+"</p>");
  if(c.terr) out.push('<p class="terr-l" style="font-size:10.5px;letter-spacing:.24em;text-transform:uppercase;opacity:.85;margin:-14px 0 28px">'+c.terr+"</p>");
  if(!B&&F.length) slots[-1]=F.map(function(_,j){return j;});
  var put=function(arr){if(!arr)return;out.push('<div class="figs'+(arr.length===1?" one":"")+'">'+arr.map(function(j){return figHtml(F[j],"f",j);}).join("")+"</div>");};
  put(slots[-1]);
  blocks.forEach(function(b,bi){out.push(b);put(slots[bi]);});
  if(c.gal&&c.gal.length) out.push(galHtml(c.gal));
  if(c.next) out.push('<h3>Próximo passo</h3><p class="next">'+c.next+"</p>");
  out.push('<p style="margin-top:26px"><button class="btn" onclick="share(\''+c.name.replace(/'/g,"\\'")+' · GEO2030\')">Compartilhar este compromisso</button></p>');
  if(c.method) out.push('<h3>Metodologia e limites</h3><div class="method">'+c.method+"</div>");
  out.push('<div class="pn"><a href="#/compromissos/'+prev.slug+'">Anterior<small>'+prev.name+'</small></a><a href="#/compromissos/'+next.slug+'">Próximo<small>'+next.name+"</small></a></div>");
  col.innerHTML=out.join("");
  col._f=F; col._g=c.gal||[];
  var tr=col.querySelector(".gal .tr");
  if(tr){
    var no=col.querySelector(".gal .no"),gp=col.querySelector(".gp"),gn=col.querySelector(".gn");
    var step=function(d){var f=tr.querySelector("figure");var w=f?f.getBoundingClientRect().width+12:300;tr.scrollBy({left:d*w});};
    var upd=function(){var f=tr.querySelector("figure"),w=f?f.getBoundingClientRect().width+12:300;var n=Math.round(tr.scrollLeft/w);no.textContent=(n+1)+" / "+col._g.length;gp.disabled=tr.scrollLeft<4;gn.disabled=tr.scrollLeft+tr.clientWidth>=tr.scrollWidth-4;};
    gp.onclick=function(){step(-1);};gn.onclick=function(){step(1);};tr.addEventListener("scroll",function(){requestAnimationFrame(upd);},{passive:true});upd();
  }
};
/* ============ 3b. LISTA LATERAL: do centro para fora ============ */
var navL=null;
function lit(i,on){
  var a=document.getElementById("ring"+i),p=document.getElementById("prog"+i);
  if(a){a.classList.toggle("lit",!!on);a.classList.toggle("cheio",!!on&&!p);}
  if(p&&G&&G.sw)p.style.strokeWidth=on?G.sw*2.1:G.sw;
}
function buildNav(){
  navL=document.getElementById("navL"); if(!navL) return;
  var h="";
  for(var i=RINGS.length-1;i>=0;i--){
    var c=byRing[i]; if(!c) continue; var k=nAcoes(c);
    h+='<a class="nb'+(c.pct>0?"":" vazio")+'" href="#/compromissos/'+c.slug+'" data-i="'+i+'" data-s="'+c.slug+'" style="--c:'+RINGS[i].color+";--k:"+(c.on||"#fff")+'">'+c.name+(k?"<small>"+k+(k===1?" ação":" ações")+"</small>":"")+"</a>";
  }
  h+='<a class="nbk" href="#/"><svg viewBox="0 0 16 16" aria-hidden="true"><path d="M10 3L5 8l5 5"/></svg>Voltar</a>';
  navL.innerHTML=h;
  navL.querySelectorAll(".nb").forEach(function(b){
    var i=+b.dataset.i;
    b.addEventListener("pointerenter",function(){if(opened===null)lit(i,true);});
    b.addEventListener("pointerleave",function(){lit(i,false);});
    b.addEventListener("focus",function(){if(opened===null)lit(i,true);});
    b.addEventListener("blur",function(){lit(i,false);});
    b.addEventListener("click",function(){lit(i,false);});
  });
}
function placeNav(){
  if(!navL) return;
  if(isMobile()){navL.style.top="";return;}
  var l=document.querySelector("#hero .lead"); if(!l) return;
  var r=l.getBoundingClientRect();
  navL.style.top=Math.round(r.bottom+26)+"px";
}
function syncNav(slug){
  if(!navL) return; var s=slug===undefined?opened:slug;
  var at=null;
  navL.querySelectorAll(".nb").forEach(function(b){var on=b.dataset.s===s;b.classList.toggle("act",on);if(on)at=b;});
}
/* com um aberto, o próximo entra em fade: o atual some, o novo acende e aparece */
var swapT=0;
function swapTo(slug){
  var c=bySlug[slug],r=RINGS[c.ring],hit=document.getElementById("liftHit");
  body.classList.add("swap"); syncNav(slug); clearTimeout(swapT);
  swapT=setTimeout(function(){
    clock.querySelectorAll(".on").forEach(function(x){x.classList.remove("on");});
    var a=document.getElementById("ring"+c.ring); if(a)a.classList.add("on"); var pg=document.getElementById("prog"+c.ring); if(pg)pg.classList.add("on");
    hovered=c.ring; opened=slug;
    lift.style.transition=hit.style.transition="none";
    lift.setAttribute("d",r.d); lift.setAttribute("stroke",r.color); label.style.setProperty("--lc",r.color);
    lift.classList.add("show","up");
    body.style.setProperty("--accent",c.hex); body.style.setProperty("--on",c.on);
    body.dataset.view="open"; body.classList.remove("dim"); body.classList.add("open-in");
    applyLift(); placeLabel(); renderCommit(c);
    label.innerHTML=labelHtml(c,true); label.classList.add("show");
    scrollTo(0,0); document.title=c.name+" · GEO2030";
    requestAnimationFrame(function(){requestAnimationFrame(function(){lift.style.transition=hit.style.transition="";body.classList.remove("swap");});});
  },400);
}
var _open=window.open;
window.open=function(slug){
  if(opened!==null&&opened!==slug&&bySlug[slug]){swapTo(slug);return;}
  _open(slug);var c=bySlug[slug];if(c&&opened===slug){label.innerHTML=labelHtml(c,true);}
  syncNav();
};
addEventListener("hashchange",function(){setTimeout(function(){if(!body.classList.contains("swap"))syncNav();},40);});
document.addEventListener("click",function(e){
  var f=e.target.closest&&e.target.closest("#commitCol figure[data-l]"); if(!f) return;
  var col=document.getElementById("commitCol"),list=f.dataset.l==="g"?col._g:col._f;
  lightbox(list,+f.dataset.i);
});

/* ============ 4. LIGHTBOX ============ */
function lightbox(list,i){
  if(!list||!list.length) return;
  if(!lb){
    lb=document.createElement("div");lb.id="lb";lb.setAttribute("role","dialog");lb.setAttribute("aria-modal","true");
    lb.innerHTML='<div class="top"><span class="no"></span><button type="button" class="x">Fechar</button></div><button class="nv p" type="button" aria-label="Anterior">'+ic.p+'</button><img alt=""><div class="cap"></div><button class="nv n" type="button" aria-label="Próxima">'+ic.n+"</button>";
    document.body.appendChild(lb);
    lb.querySelector(".x").onclick=closeLb;lb.querySelector(".p").onclick=function(e){e.stopPropagation();go(-1);};lb.querySelector(".n").onclick=function(e){e.stopPropagation();go(1);};
    lb.addEventListener("click",function(e){if(e.target===lb)closeLb();});
    var x0=null;lb.addEventListener("touchstart",function(e){x0=e.touches[0].clientX;},{passive:true});
    lb.addEventListener("touchend",function(e){if(x0==null)return;var dx=e.changedTouches[0].clientX-x0;x0=null;if(Math.abs(dx)>50)go(dx<0?1:-1);});
  }
  lbList=list;lbI=i;lb.classList.toggle("solo",list.length<2);show();
  lb.classList.add("on");requestAnimationFrame(function(){lb.classList.add("in");});
}
function show(){
  var f=lbList[lbI],im=lb.querySelector("img");im.src=f.big||f.src;im.alt=f.cap||"";
  lb.querySelector(".cap").innerHTML=f.cap?geoRich(f.cap):"";lb.querySelector(".no").textContent=lbList.length>1?(lbI+1)+" / "+lbList.length:"";
  var nx=lbList[(lbI+1)%lbList.length];if(nx&&nx.big){var pre=new Image();pre.src=nx.big;}
}
function go(d){lbI=(lbI+d+lbList.length)%lbList.length;show();}
function closeLb(){if(!lb)return;lb.classList.remove("in");setTimeout(function(){lb.classList.remove("on");},350);}
document.addEventListener("keydown",function(e){
  if(!lb||!lb.classList.contains("on"))return;
  if(e.key==="Escape"){e.stopPropagation();closeLb();}else if(e.key==="ArrowRight")go(1);else if(e.key==="ArrowLeft")go(-1);
},true);

/* ============ início ============ */
function init(){
  tagHits();buildNav();syncNav();
  var run=function(){placeNav();};
  run();
  if(document.fonts&&document.fonts.ready)document.fonts.ready.then(run);
  addEventListener("resize",function(){requestAnimationFrame(placeNav);});
  label.addEventListener("pointerenter",function(){clearTimeout(leaveTimer);});
  label.addEventListener("pointerleave",function(e){if(e.pointerType==="mouse"&&hovered>=0&&opened===null)wantLeave();});
  /* link direto para um compromisso: o script principal já abriu com o desenho antigo, refaz com o novo */
  if(opened!==null&&bySlug[opened]){var c=bySlug[opened];renderCommit(c);label.innerHTML=labelHtml(c,true);}
}
if(typeof byRing!=="undefined")init();
})();
