<?php
/**
 * Template Name: Área do Cliente Datastore 2026
 */
?>
<?php $GLOBALS['dts_body_class'] = 'pg-cliente'; get_header(); ?>
<style type="text/css">
	.st0{fill:#FFFFFF;}
	.st1{fill:#335DA8;}
	.st2{fill:#B7A73E;}
	.st3{fill:#CE3F5A;}
	.st4{fill:#8C539B;}
	.st5{fill:#CBCB3A;}
	.st6{fill:#5FB352;}
	.st7{fill:#D2633C;}
</style><style>
:root{--page-color:#335DA8}

/* Hero — mesmo padrão visual do Fale Conosco (vídeo, gradiente, título) */
.cliente-hero{position:relative;min-height:38vh;display:flex;flex-direction:column;justify-content:flex-end;padding:0 60px 56px;padding-top:64px;overflow:hidden}
.cliente-hero .hero-video{position:absolute;inset:0;width:100%;height:100%;object-fit:cover;opacity:0.28;filter:grayscale(1)}
.cliente-hero .hero-grad{position:absolute;inset:0;background:linear-gradient(180deg,rgba(10,10,10,0.2) 0%,rgba(10,10,10,0.05) 30%,rgba(10,10,10,0.6) 68%,rgba(10,10,10,0.9) 100%)}
.cliente-hero .hero-body{position:relative;z-index:2;max-width:920px}
.cliente-hero .hero-h{font-weight:700;letter-spacing:-0.04em;color:var(--pure);line-height:1.05;font-size:clamp(28px,3.6vw,44px);margin-bottom:12px}
.cliente-hero .hero-sub{font-weight:400;font-size:clamp(13px,1.3vw,16px);line-height:1.6;color:rgba(184,184,184,0.88);max-width:520px}

/* Login (deslogado) */
.cliente-login-wrap{min-height:60vh;display:flex;align-items:center;justify-content:center;background:var(--charcoal);padding:80px 20px}
.login-erro{background:rgba(206,63,90,0.12);border:1px solid rgba(206,63,90,0.4);color:#ff9caa;font-weight:400;font-size:13px;border-radius:var(--r);padding:11px 14px;margin-bottom:14px;line-height:1.5}
.login-ok{background:rgba(95,179,82,0.12);border:1px solid rgba(95,179,82,0.4);color:#8fd67f;font-weight:400;font-size:13px;border-radius:var(--r);padding:11px 14px;margin-bottom:14px;line-height:1.5}
.login-pass-wrap{position:relative}
.login-pass-wrap .login-field{padding-right:44px}
.login-pass-toggle{position:absolute;right:10px;top:11px;background:none;border:none;color:var(--smoke);cursor:pointer;padding:6px;display:flex}
.login-pass-toggle:hover{color:var(--mist)}

/* Dashboard (logado) */
.cliente-dash{background:var(--black);padding:64px 60px 100px}
.cliente-dash-grid{max-width:1280px;margin:0 auto;display:grid;grid-template-columns:1fr 340px;gap:48px;align-items:start}
.cliente-welcome{font-weight:700;font-size:22px;letter-spacing:-0.02em;color:var(--pure);margin-bottom:32px}
.cliente-welcome span{color:var(--mist);font-weight:300}

.cliente-feed-title{font-weight:700;font-size:15px;color:var(--pure);letter-spacing:0.02em;margin-bottom:20px;display:flex;align-items:center;gap:8px}
.cliente-feed-grid{display:grid;grid-template-columns:1fr 1fr;gap:16px}
.cliente-feed-empty{background:var(--mid);border-radius:var(--r-md);padding:32px;color:var(--silver);font-weight:400;font-size:14px;line-height:1.6}

.cliente-sidebar-card{background:var(--mid);border-radius:var(--r-md);padding:24px;margin-bottom:20px}
.cliente-sidebar-title{font-weight:700;font-size:13px;color:var(--pure);letter-spacing:0.04em;text-transform:uppercase;margin-bottom:16px}
.cliente-prod-item{display:flex;align-items:center;gap:12px;padding:12px 0;border-bottom:1px solid rgba(255,255,255,0.06);text-decoration:none}
.cliente-prod-item:last-child{border-bottom:none}
.cliente-prod-thumb{width:44px;height:44px;border-radius:var(--r);object-fit:cover;flex-shrink:0;background:var(--smoke)}
.cliente-prod-info strong{display:block;font-weight:700;font-size:13px;color:var(--pure);line-height:1.3;margin-bottom:2px}
.cliente-prod-info span{font-weight:400;font-size:11px;color:var(--silver)}
.cliente-prod-empty{color:var(--silver);font-weight:400;font-size:13px;line-height:1.6}

@media(max-width:860px){
  .cliente-hero{padding:0 20px 40px;padding-top:56px;min-height:32vh}
  .cliente-dash{padding:40px 20px 60px}
  .cliente-dash-grid{grid-template-columns:1fr;gap:32px}
  .cliente-feed-grid{grid-template-columns:1fr}
}
</style>
<style>



:root{
  --black:#0A0A0A;--coal:#111;--charcoal:#1A1A1A;--mid:#242424;--smoke:#363636;--dim:#666;--silver:#888;--mist:#B8B8B8;--white:#EFEFED;--pure:#FFFFFF;
  --blue:#335DA8;--olive:#B7A73E;--rose:#CE3F5A;--purple:#8C539B;--lime:#CBCB3A;--green:#5FB352;--orange:#D2633C;
  --f:'Helvetica Neue','HN',Helvetica,Arial,sans-serif;--ease:cubic-bezier(0.16,1,0.3,1);--r:8px;--r-md:14px;--r-lg:20px;
}
*,*::before,*::after{box-sizing:border-box;margin:0;padding:0}
html{scroll-behavior:smooth}
body.pg-cliente{background:var(--black);color:var(--white);font-family:var(--f);font-weight:400;-webkit-font-smoothing:antialiased;overflow-x:hidden}
a{text-decoration:none;color:inherit}
button{font-family:var(--f);cursor:pointer;border:none;background:none}


/* ── NAV ── */
nav{position:fixed;top:0;left:0;right:0;z-index:200;height:64px;display:flex;align-items:center;justify-content:space-between;padding:0 48px;background:rgba(10,10,10,0.88);backdrop-filter:blur(18px);border-bottom:1px solid rgba(255,255,255,0.05);transition:background .3s}
nav.solid{background:rgba(10,10,10,0.97)}
.nav-logo{display:flex;align-items:center;height:40px}
.nav-logo svg{height:40px;width:auto}
.nav-links{display:flex;gap:32px;list-style:none}
.nav-links .nav-link{font-weight:400;font-size:14px;letter-spacing:0.02em;color:var(--white);transition:color .2s;position:relative;padding-bottom:4px}
.nav-links .nav-link:hover{color:var(--pure)}
.nav-links .nav-link.ativo{color:var(--pure)}
.nav-links .nav-link.ativo::after{content:'';position:absolute;bottom:-4px;left:0;right:0;height:2px;border-radius:1px;background:var(--blue)}
.nav-right{display:flex;align-items:center;gap:6px}
.btn-succ{display:inline-flex;align-items:center;gap:6px;font-weight:700;font-size:13px;letter-spacing:0.01em;color:#fff;background:#335DA8;padding:8px 14px;border-radius:var(--r);text-decoration:none;transition:all .2s}
.btn-ghost{font-weight:400;font-size:13px;letter-spacing:0.02em;color:var(--mist);border:1px solid rgba(255,255,255,0.15);padding:7px 13px;border-radius:var(--r);transition:all .2s;cursor:pointer;font-family:var(--f);background:none;text-decoration:none;display:inline-flex;align-items:center;gap:5px}
.btn-ghost:hover{border-color:rgba(255,255,255,0.4);color:var(--pure)}
.btn-solid{font-weight:700;font-size:13px;letter-spacing:0.01em;color:#fff;background:var(--green);padding:8px 16px;border-radius:var(--r);transition:background .2s,color .2s;cursor:pointer;font-family:var(--f);border:none;text-decoration:none;display:inline-flex;align-items:center}
.btn-solid:hover{background:#4a9942;color:#fff}
.btn-ghost.ativo{background:var(--pure);color:var(--black);border-color:var(--pure)}
.btn-ghost.ativo:hover{background:var(--pure);color:var(--black)}
.btn-solid:hover{background:var(--pure)}

/* ── MOBILE MENU ── */
.mob-bar{display:none;position:fixed;top:0;left:0;right:0;z-index:200;height:56px;background:rgba(10,10,10,0.95);backdrop-filter:blur(18px);border-bottom:1px solid rgba(255,255,255,0.06);align-items:center;justify-content:space-between;padding:0 18px}
.mob-logo-icon{height:34px;width:auto}
.mob-actions{display:flex;align-items:center;gap:8px}
.mob-icon-btn{width:36px;height:36px;display:flex;align-items:center;justify-content:center;border:1px solid rgba(255,255,255,0.12);border-radius:var(--r);background:none;cursor:pointer;color:var(--mist)}
.mob-hamburger{width:36px;height:36px;display:flex;align-items:center;justify-content:center;border:1px solid rgba(255,255,255,0.15);border-radius:var(--r);background:none;cursor:pointer}
.mob-hamburger span{display:block;width:16px;height:1.5px;background:var(--white);transition:all .3s}
.mob-hamburger span+span{margin-top:4px}
.mob-drawer{position:fixed;top:0;right:-100%;width:88%;max-width:340px;height:100vh;background:#fff;z-index:300;transition:right .38s cubic-bezier(0.16,1,0.3,1);overflow-y:auto;display:flex;flex-direction:column}
.mob-drawer.open{right:0}
.mob-overlay{position:fixed;inset:0;background:rgba(0,0,0,0);z-index:290;pointer-events:none;transition:background .38s}
.mob-overlay.open{background:rgba(0,0,0,0.45);pointer-events:auto}
.mob-drawer-head{padding:18px 20px;display:flex;align-items:center;justify-content:space-between;border-bottom:1px solid #EBEBEB}
.mob-close{width:34px;height:34px;display:flex;align-items:center;justify-content:center;border:1px solid #E0E0E0;border-radius:var(--r);background:none;cursor:pointer;color:#666}
.mob-cta-top{margin:16px;border-radius:var(--r-md);overflow:hidden}
.mob-cta-item{display:flex;align-items:center;gap:12px;padding:16px;text-decoration:none}
.mob-cta-item + .mob-cta-item{border-top:1px solid rgba(255,255,255,0.1)}
.mob-cta-icon{width:36px;height:36px;border-radius:var(--r);display:flex;align-items:center;justify-content:center;flex-shrink:0;background:rgba(255,255,255,0.15)}
.mob-cta-text strong{display:block;font-weight:700;font-size:14px;letter-spacing:-0.01em;color:#fff;line-height:1.2}
.mob-cta-text span{font-weight:400;font-size:12px;color:rgba(255,255,255,0.65);letter-spacing:0.01em}
.mob-nav-list{list-style:none;padding:8px 0}
.mob-nav-list li a{display:flex;align-items:center;gap:12px;padding:14px 20px;font-weight:500;font-size:15px;color:#0A0A0A;text-decoration:none;border-bottom:1px solid #F0F0F0;transition:background .2s}
.mob-nav-list li a:hover{background:#F8F8F8}
.mob-nav-list li a .mob-nav-icon{width:28px;height:28px;border-radius:6px;display:flex;align-items:center;justify-content:center;flex-shrink:0}
.mob-drawer-foot{margin-top:auto;padding:20px;border-top:1px solid #EBEBEB}
.mob-drawer-foot a{display:block;text-align:center;font-weight:700;font-size:14px;color:#fff;background:#0A0A0A;padding:14px;border-radius:var(--r);text-decoration:none;margin-bottom:8px}
.mob-drawer-contact{font-weight:400;font-size:13px;color:#999;text-align:center;line-height:1.6}

/* ── REVEAL ── */
.r{opacity:0;transform:translateY(22px);transition:opacity .7s var(--ease),transform .7s var(--ease)}
.r.in{opacity:1;transform:translateY(0)}
.d1{transition-delay:.1s}.d2{transition-delay:.2s}.d3{transition-delay:.3s}.d4{transition-delay:.4s}

/* ── FOOTER ── */
footer{background:var(--black);border-top:1px solid rgba(255,255,255,0.05);padding:60px 60px 36px}
.footer-grid{display:grid;grid-template-columns:2fr 1fr 1fr 1fr;gap:56px;margin-bottom:56px}
.footer-logo{display:flex;align-items:center;height:34px;margin-bottom:14px}
.footer-logo svg{height:34px;width:auto}
.footer-tag{font-weight:400;font-size:14px;line-height:1.65;color:var(--silver);max-width:240px}
.fcol-h{font-weight:400;font-size:12px;letter-spacing:0.06em;color:var(--smoke);margin-bottom:16px}
.fcol-links{list-style:none}
.fcol-links li{margin-bottom:8px}
.fcol-links a{font-weight:400;font-size:14px;color:var(--silver);transition:color .2s;text-decoration:none}
.fcol-links a:hover{color:var(--mist)}
.footer-bottom{display:flex;justify-content:space-between;align-items:center;border-top:1px solid rgba(255,255,255,0.05);padding-top:22px}
.footer-copy{font-weight:400;font-size:13px;color:var(--smoke)}
.footer-social{display:flex;gap:16px}
.footer-social a{font-weight:400;font-size:13px;color:var(--smoke);transition:color .2s;text-decoration:none}
.footer-social a:hover{color:var(--mist)}

/* ── RESPONSIVE ── */
@media(max-width:1024px){
  nav{padding:0 24px}
  .nav-links{gap:20px}
  .btn-ghost:not(.keep){display:none}
}
@media(max-width:860px){
  nav{display:none}
  .mob-bar{display:flex}
  body{padding-top:56px}
  footer{padding:40px 20px 28px}
  .footer-grid{grid-template-columns:1fr 1fr;gap:32px}
  .footer-bottom{flex-direction:column;gap:12px;text-align:center}
}


.hero{
  min-height:100vh;display:flex;align-items:center;justify-content:center;
  background:var(--charcoal);padding:120px 60px 80px;text-align:center;
}
.login-card{
  background:var(--black);border-radius:var(--r-lg);padding:56px 48px;
  max-width:560px;width:100%;border:1px solid rgba(255,255,255,0.06);
}
.dts-tabs{display:flex;gap:4px;padding:4px;background:var(--charcoal);border-radius:999px;margin-bottom:36px}
.dts-tab{flex:1;padding:10px 14px;border-radius:999px;font-family:var(--f);font-weight:700;font-size:13px;color:var(--silver);transition:background-color .25s,color .25s}
.dts-tab:hover{color:var(--pure)}
.dts-tab.is-on{background:var(--white);color:var(--black)}
.dts-panel[hidden]{display:none}
.login-title{font-weight:700;font-size:28px;letter-spacing:-0.04em;color:var(--pure);margin-bottom:8px;line-height:1.1}
.login-sub{font-weight:400;font-size:15px;color:var(--silver);margin-bottom:36px;line-height:1.6}
.login-field{width:100%;background:var(--charcoal);border:1px solid rgba(255,255,255,0.1);border-radius:var(--r);padding:13px 16px;font-family:var(--f);font-weight:400;font-size:15px;color:var(--white);outline:none;transition:border .2s;margin-bottom:12px}
.login-field:focus{border-color:rgba(255,255,255,0.35)}
.login-btn{width:100%;font-weight:700;font-size:15px;color:#fff !important;background:var(--green) !important;padding:14px;border-radius:var(--r);cursor:pointer;font-family:var(--f);border:none !important;transition:background .2s;margin-top:8px}
.login-btn:hover{background:#4f9c45 !important}

.login-wpp-small{display:inline-flex;align-items:center;justify-content:center;gap:6px;font-weight:400;font-size:12px;color:var(--smoke);text-decoration:none;transition:color .2s}
.login-wpp-small:hover{color:var(--mist)}
.login-divider{font-weight:400;font-size:13px;color:var(--smoke);text-align:center;margin:20px 0}
.login-actions{display:flex;gap:10px}
.login-act{flex:1;display:inline-flex;align-items:center;justify-content:center;gap:8px;font-family:var(--f);font-weight:700;font-size:14px;padding:13px 16px;border-radius:var(--r);text-decoration:none;transition:all .2s}
.login-act-loja{color:var(--white);border:1px solid rgba(255,255,255,0.25);background:transparent}
.login-act-loja:hover{border-color:rgba(255,255,255,0.5)}
.login-act-exec{color:#0A0A0A;background:#5FB352;border:1px solid #5FB352}
.login-act-exec:hover{background:#4f9c45}
@media(max-width:860px){
  .mob-bar{display:flex}
  nav{display:none}
  body{padding-top:56px}
  .hero{padding:80px 20px;padding-top:calc(64px + 80px);}
  .login-card{padding:36px 24px}
  .login-actions{flex-direction:column}
  footer{padding:40px 20px 28px}
  .footer-grid{grid-template-columns:1fr 1fr;gap:32px}
  .footer-bottom{flex-direction:column;gap:12px;text-align:center}
}

/* ── CARDS VERTICAIS 3:4 ── */
.card-grid {
  display: grid;
  grid-template-columns: repeat(3, 1fr);
  gap: 16px;
}
.card-v {
  background: #FFF;
  border-radius: var(--r-md);
  overflow: hidden;
  display: flex;
  flex-direction: column;
  text-decoration: none;
  transition: transform 0.28s var(--ease), box-shadow 0.28s var(--ease);
  aspect-ratio: 3/4;
}
.card-v:hover { transform: translateY(-3px); box-shadow: 0 12px 40px rgba(0,0,0,0.12); }
.card-v-img {
  width: 100%; aspect-ratio: 1/1;
  object-fit: cover; flex-shrink: 0;
}
.card-v-img-placeholder {
  width: 100%; aspect-ratio: 1/1;
  display: flex; align-items: center; justify-content: center;
  flex-shrink: 0;
}
.card-v-body {
  padding: 20px 20px 24px;
  display: flex; flex-direction: column;
  flex: 1;
}
.card-v-tag {
  font-weight:400; font-size: 10px;
  letter-spacing: 0.06em;
  margin-bottom: 8px;
}
.card-v-title {
  font-weight: 700; font-size: 14px;
  letter-spacing: -0.02em; line-height: 1.25;
  color: #0A0A0A; flex: 1;
  margin-bottom: 16px;
}
.card-v-cta {
  font-weight: 700; font-size: 11px;
  letter-spacing: 0.02em;
  display: inline-flex; align-items: center; gap: 5px;
}

/* ── CARROSSEL MOBILE ── */
.carousel-wrap {
  position: relative; overflow: hidden;
}
.carousel-track {
  display: flex; gap: 14px;
  transition: transform 0.45s cubic-bezier(0.16, 1, 0.3, 1);
  will-change: transform;
  cursor: grab;
}
.carousel-track:active { cursor: grabbing; }
.carousel-track .card-v {
  flex-shrink: 0;
  width: calc(80vw - 32px);
  max-width: 280px;
  aspect-ratio: 3/4;
}

/* dark cards (loja) */
.card-v.dark { background: var(--charcoal); }
.card-v.dark .card-v-title { color: var(--pure); }

@media(max-width:860px) {
  .card-grid {
    display: flex;
    overflow: visible;
    gap: 0;
  }
  .card-grid .card-v {
    flex-shrink: 0;
    width: calc(80vw - 32px);
    max-width: 280px;
  }
}


/* ── TEXTOS CORRIDOS — largura máxima ── */
.sec-p, p.hero-sub, p.marcus-text, p.bigdata-p, p.algo-p, p.cta-body,
p.sede-p, p.fases-sub, p.fund-intro, p.res-desc, p.dif-p, p.conceito-p {
  max-width: 620px;
}
.sec-p + .sec-p { margin-top: 14px; }
/* Textos dentro de grid 2col — deixar fluir com a coluna */
[style*="grid-template-columns:1fr 1fr"] p,
[style*="grid-template-columns:1fr 1fr"] .sec-p {
  max-width: 100%;
}

/* ── MOBILE RESPONSIVO COMPLETO ── */
@media(max-width:860px){

  /* Nav */
  nav { display: none !important; }
  .mob-bar { display: flex !important; }
  body { padding-top: 56px; }

  /* Grids 2col → 1col */
  .marcus, .sede-body, .bigdata, .equipe > div,
  .algo, .cta, .resultados, .fases-top, .fund-top,
  [style*="grid-template-columns:1fr 1fr"],
  [style*="grid-template-columns:2fr 1fr"],
  [style*="grid-template-columns:1fr 2fr"] {
    grid-template-columns: 1fr !important;
    gap: 32px !important;
  }
  /* Grids 3col → 1col */
  .numeros .num-row,
  [style*="grid-template-columns:repeat(3"] {
    grid-template-columns: 1fr 1fr !important;
  }
  /* Grids 4col → 2col */
  [style*="grid-template-columns:repeat(4"],
  .eco-grid { grid-template-columns: 1fr 1fr !important; }
  /* Grids 8col → 4col */
  [style*="grid-template-columns:repeat(8"] {
    grid-template-columns: repeat(4,1fr) !important;
  }

  /* Sections padding */
  section, .eco, .fund, .algo, .cta, .produtos, .resultados,
  [style*="padding:112px 60px"],
  [style*="padding:96px 60px"],
  [style*="padding:80px 60px"] {
    padding: 64px 20px !important;
  }
  footer { padding: 48px 20px 28px !important; }
  .footer-grid { grid-template-columns: 1fr 1fr !important; gap: 32px !important; }
  .footer-bottom { flex-direction: column !important; gap: 12px !important; text-align: center; }

  /* Clientes galeria */
  .rtabs, .rpanel { padding: 0 20px !important; }
  [style*="padding:0 60px;display:flex"] { padding: 0 20px !important; flex-direction: column !important; }

  /* Marcus foto — não cortar rosto */
  .marcus-pic, .marcus > div:first-child { height: 360px !important; }
  .marcus > div[style*="position:absolute"] img { object-position: right top !important; }

  /* Hero */
  .hero { padding: 0 20px 60px !important; min-height: 520px !important; }
  .hero-h { font-size: clamp(38px,11vw,56px) !important; }
  .hero-body { max-width: 100% !important; }
  .icone-bg-hero { display: none !important; }

  /* Cards carrossel */
  .card-grid {
    display: flex !important;
    overflow-x: auto !important;
    scroll-snap-type: x mandatory;
    -webkit-overflow-scrolling: touch;
    gap: 12px !important;
    padding: 0 20px 20px !important;
    cursor: grab;
    scrollbar-width: none;
  }
  .card-grid::-webkit-scrollbar { display: none; }
  .card-grid .card-v, .card-grid > a, .card-grid > div {
    flex-shrink: 0 !important;
    width: 72vw !important;
    max-width: 260px !important;
    scroll-snap-align: start;
  }

  /* Textos max-width mobile */
  .sec-p, p { max-width: 100% !important; }

  /* Sede */
  .sede { height: 480px !important; }
  .sede-body { grid-template-columns: 1fr !important; padding: 0 20px 40px !important; }

  /* Mapas */
  [style*="margin:0 60px"] { margin: 0 !important; border-radius: 0 !important; }
}

@media(min-width:861px) and (max-width:1180px){
  nav { padding: 0 24px !important; }
  .nav-links { gap: 20px !important; }
  .btn-ghost:not(.keep) { display: none !important; }
  [style*="grid-template-columns:repeat(4"] { grid-template-columns: repeat(2,1fr) !important; }
  .eco-grid { grid-template-columns: repeat(2,1fr) !important; }
  section[style*="padding:112px 60px"] { padding: 80px 40px !important; }
}

</style>
<main>

<section class="cliente-hero">
  <video class="hero-video" autoplay muted loop playsinline preload="none">
    <source src="https://www.datastore.com.br/novosite2026/contato.mp4" type="video/mp4">
  </video>
  <div class="hero-grad"></div>
  <div class="hero-body">
    <h1 class="hero-h">Área do cliente <span style="color:var(--page-color)">Datastore</span></h1>
    <p class="hero-sub">Seus relatórios, pesquisas e conteúdos exclusivos, em um só lugar.</p>
  </div>
</section>

<?php if ( ! is_user_logged_in() ) : ?>

  <div class="cliente-login-wrap">
    <?php $dts_abre_cadastro = isset( $_GET['cadastro'] ); ?>
    <div class="login-card" id="dts-login-block">
      <div class="dts-tabs" role="tablist">
        <button type="button" role="tab" class="dts-tab<?php echo $dts_abre_cadastro ? '' : ' is-on'; ?>" data-dts-tab="entrar" aria-selected="<?php echo $dts_abre_cadastro ? 'false' : 'true'; ?>">Já tenho conta</button>
        <button type="button" role="tab" class="dts-tab<?php echo $dts_abre_cadastro ? ' is-on' : ''; ?>" data-dts-tab="cadastro" aria-selected="<?php echo $dts_abre_cadastro ? 'true' : 'false'; ?>">Primeiro acesso</button>
      </div>

      <div class="dts-panel" data-dts-panel="entrar"<?php echo $dts_abre_cadastro ? ' hidden' : ''; ?>>
      <div class="login-title">Entre na sua conta</div>

      <?php if ( isset( $_GET['erro'] ) ) : ?>
        <div class="login-erro">E-mail ou senha incorretos. Tente novamente ou fale com nossa equipe.</div>
      <?php endif; ?>
      <?php if ( isset( $_GET['lost'] ) ) : ?>
        <div class="login-ok">Se esse e-mail estiver cadastrado, você vai receber um link pra redefinir sua senha em instantes.</div>
      <?php endif; ?>
      <?php if ( isset( $_GET['senha_redefinida'] ) ) : ?>
        <div class="login-ok">Senha redefinida com sucesso. Entre com a nova senha abaixo.</div>
      <?php endif; ?>

      <form method="post" action="<?php echo esc_url( admin_url( 'admin-ajax.php' ) ); ?>">
        <input type="hidden" name="action" value="dts_do_login">
        <?php wp_nonce_field( 'dts_login', 'dts_login_nonce' ); ?>
        <input type="hidden" name="dts_next" value="<?php echo esc_attr(dts_monitor_target()); ?>">
        <input class="login-field" type="email" name="dts_email" placeholder="Seu e-mail" required>
        <div class="login-pass-wrap">
          <input class="login-field" type="password" name="dts_password" id="dts-pass-input" placeholder="Senha" required>
          <button type="button" class="login-pass-toggle" id="dts-pass-toggle" aria-label="Mostrar senha">
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z"/><circle cx="12" cy="12" r="3"/></svg>
          </button>
        </div>
        <button class="login-btn" type="submit">Entrar</button>
        <div style="text-align:center;margin-top:12px;">
          <button type="button" id="dts-lost-toggle" style="background:none;border:none;font-family:var(--f);font-weight:400;font-size:12px;color:var(--mist);cursor:pointer;text-decoration:underline;padding:0;">(esqueci minha senha)</button>
        </div>
      </form>

      <form method="post" action="<?php echo esc_url( admin_url( 'admin-ajax.php' ) ); ?>" id="dts-lost-form" style="display:none;margin-top:14px;padding-top:14px;border-top:1px solid rgba(255,255,255,0.08);">
        <input type="hidden" name="action" value="dts_do_lostpassword">
        <?php wp_nonce_field( 'dts_lost', 'dts_lost_nonce' ); ?>
        <input type="hidden" name="dts_next" value="<?php echo esc_attr(dts_monitor_target()); ?>">
        <p style="font-weight:400;font-size:13px;color:var(--silver);margin-bottom:12px;">Digite seu e-mail cadastrado — enviamos um link pra você escolher uma nova senha.</p>
        <input class="login-field" type="email" name="dts_lost_email" placeholder="Seu e-mail" required>
        <button class="login-btn" type="submit">Enviar link de recuperação</button>
      </form>

      <div class="login-divider">ou</div>
      <div class="login-actions">
        <a href="<?php echo home_url('/loja/'); ?>" class="login-act login-act-loja">
          <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><circle cx="9" cy="21" r="1"/><circle cx="20" cy="21" r="1"/><path d="M1 1h4l2.68 13.39a2 2 0 0 0 2 1.61h9.72a2 2 0 0 0 2-1.61L23 6H6"/></svg>
          Loja
        </a>
        <a href="https://wa.me/5519983830418" class="login-act login-act-exec">Fale com executivo</a>
      </div>
      </div>

      <div class="dts-panel" data-dts-panel="cadastro"<?php echo $dts_abre_cadastro ? '' : ' hidden'; ?>>
        <?php dts_monitor_registration_form(); ?>
      </div>
    </div>
  </div>

  <script>
  document.addEventListener('DOMContentLoaded', function(){
    var toggle = document.getElementById('dts-pass-toggle');
    var input = document.getElementById('dts-pass-input');
    if (toggle && input) {
      toggle.addEventListener('click', function(){
        input.type = input.type === 'password' ? 'text' : 'password';
        toggle.setAttribute('aria-label', input.type === 'password' ? 'Mostrar senha' : 'Ocultar senha');
      });
    }
    // Abas Entrar / Primeiro acesso (#cadastro na URL abre direto o cadastro)
    function abrirAba(nome){
      document.querySelectorAll('.dts-tab').forEach(function(t){
        var on = t.getAttribute('data-dts-tab') === nome;
        t.classList.toggle('is-on', on); t.setAttribute('aria-selected', on ? 'true' : 'false');
      });
      document.querySelectorAll('.dts-panel').forEach(function(p){ p.hidden = p.getAttribute('data-dts-panel') !== nome; });
    }
    document.querySelectorAll('[data-dts-tab]').forEach(function(b){
      b.addEventListener('click', function(){ abrirAba(b.getAttribute('data-dts-tab')); });
    });
    if (/^#(cadastro|primeiro-acesso)$/.test(location.hash)) { abrirAba('cadastro'); }
    var lostToggle = document.getElementById('dts-lost-toggle');
    var lostForm = document.getElementById('dts-lost-form');
    if (lostToggle && lostForm) {
      lostToggle.addEventListener('click', function(){
        lostForm.style.display = lostForm.style.display === 'none' ? 'block' : 'none';
      });
    }
  });
  </script>

<?php else :
  $current_user = wp_get_current_user();

  // Feed exclusivo — posts da categoria "exclusivo-cliente" (criar em Posts → Categorias)
  $feed = new WP_Query( array(
    'category_name'       => 'exclusivo-cliente',
    'posts_per_page'      => 6,
    'post_status'         => 'publish',
    'ignore_sticky_posts'  => true,
  ) );

  $produtos = dts_get_purchased_products( $current_user->ID );
?>

  <div class="cliente-dash">
    <div class="cliente-dash-grid">

      <div>
        <div class="cliente-welcome">Olá, <?php echo esc_html( $current_user->display_name ); ?> <span>— bem-vindo de volta.</span></div>

        <div class="cliente-feed-title">News exclusivas</div>
        <?php if ( $feed->have_posts() ) : ?>
          <div class="cliente-feed-grid">
            <?php while ( $feed->have_posts() ) : $feed->the_post(); ?>
              <a href="<?php the_permalink(); ?>" class="card-v">
                <?php if ( has_post_thumbnail() ) : ?>
                  <?php the_post_thumbnail( 'large', array( 'class' => 'card-v-img' ) ); ?>
                <?php else : ?>
                  <div class="card-v-img-placeholder" style="background:linear-gradient(135deg,var(--mid),var(--smoke));"></div>
                <?php endif; ?>
                <div class="card-v-body">
                  <div class="card-v-tag" style="color:var(--page-color)"><?php echo esc_html( get_the_date() ); ?></div>
                  <div class="card-v-title"><?php the_title(); ?></div>
                  <span class="card-v-cta" style="color:var(--page-color)">Ler news →</span>
                </div>
              </a>
            <?php endwhile; wp_reset_postdata(); ?>
          </div>
        <?php else : ?>
          <div class="cliente-feed-empty">Em breve, news exclusivas aparecem aqui.</div>
        <?php endif; ?>
      </div>

      <aside>
        <?php dts_perfil_card( $current_user->ID ); ?>
        <div class="cliente-sidebar-card">
          <div class="cliente-sidebar-title">Seus conteúdos e acervo Monitor</div>
          <?php if ( ! empty( $produtos ) ) : ?>
            <?php foreach ( $produtos as $p ) : ?>
              <a href="<?php echo esc_url( $p['url'] ); ?>" class="cliente-prod-item">
                <?php if ( $p['image'] ) : ?>
                  <img src="<?php echo esc_url( $p['image'] ); ?>" class="cliente-prod-thumb" alt="">
                <?php else : ?>
                  <div class="cliente-prod-thumb"></div>
                <?php endif; ?>
                <div class="cliente-prod-info">
                  <strong><?php echo esc_html( $p['title'] ); ?></strong>
                  <span><?php echo esc_html( $p['date'] ); ?></span>
                </div>
              </a>
            <?php endforeach; ?>
          <?php else : ?>
            <div class="cliente-prod-empty">Você ainda não tem produtos adquiridos. Confira a <a href="<?php echo home_url('/loja/'); ?>" style="color:var(--page-color)">loja</a>.</div>
          <?php endif; ?>
        </div>

        <div class="cliente-sidebar-card">
          <div class="cliente-sidebar-title">Sua conta</div>
          <a href="<?php echo home_url('/meu-perfil/'); ?>" class="btn-solid" style="width:100%;justify-content:center;margin-bottom:8px;background:var(--page-color)">Editar meu perfil</a>
          <a href="<?php echo esc_url( wp_logout_url( home_url('/area-do-cliente/') ) ); ?>" class="btn-ghost" style="width:100%;justify-content:center;">Sair da conta</a>
        </div>
      </aside>

    </div>
  </div>

<?php endif; ?>

</main>



<style id="dts-mobile-final">
  .dts-per{display:block;font-weight:400;font-size:12px;line-height:1.45;margin-top:4px;opacity:.72;letter-spacing:0}
  .dts-per-i{font-weight:400;font-size:0.78em;line-height:1.4;opacity:.72;letter-spacing:0}
@media(max-width:860px){
  /* ---- 1. TEXTO DE CORPO: peso e contraste (principal queixa) ---- */
  p, li,
  .sec-p, .hero-sub, .cta-body, .cta-p, .algo-p, .mvv-p,
  .fase-desc, .fases-sub, .fund-desc, .res-desc, .prod-desc,
  .prom-text, .mnum-desc, .manifesto-p, .marcus-bio, .marcus-text,
  .bigdata-p, .tl-text, .oque-text, .eco-text, .equipe-p, .sede-p,
  .card-v-text, .dif-text, .mc-p, .algo-desc, .num-body, .num-desc {
    font-weight: 500 !important;
  }
  /* Fundo claro: cinzas apagados ficam escuros */
  .sec-p, .manifesto-p, .prod-desc, .prom-text, .mnum-desc,
  .tl-text, .oque-text, .equipe-p { color: #333 !important; }
  [style*="color:#888"], [style*="color:#999"], [style*="color:#777"],
  [style*="color:#666"], [style*="color:#555"], [style*="color:#444"],
  [style*="color: #888"], [style*="color: #999"], [style*="color: #666"] {
    color: #3a3a3a !important;
  }
  /* Fundo escuro: cinzas apagados ficam claros */
  .cta-body, .cta-p, .algo-p, .mvv-p, .fase-desc, .fases-sub,
  .fund-desc, .res-desc, .marcus-bio, .hero-sub, .bigdata-p {
    color: #DCDCDC !important;
  }
  [style*="color:var(--silver)"], [style*="color:var(--mist)"],
  [style*="color:rgba(255,255,255,0.6"], [style*="color:rgba(255,255,255,0.7"],
  [style*="color:rgba(255,255,255,.6"], [style*="color:rgba(255,255,255,.7"] {
    color: #DCDCDC !important;
  }
  /* ---- 2. TITULOS: segunda linha nao fica fina ---- */
  h1 span, h2 span, h3 span, h1 .t, h2 .t, h3 .t,
  .sec-h .t, .sec-h-w .t, .algo-h .t, .algo-title .t, .cta-h .t,
  .prod-nome .t, .prom-val .t, .sede-h .t, .mnum-val .t,
  [style*="font-weight:300"], [style*="font-weight: 300"] {
    font-weight: 400 !important;
  }
  /* ---- 3. ESPACO LATERAL SOBRANDO ---- */
  [style*="padding:112px 60px"], [style*="padding:96px 60px"],
  [style*="padding:80px 60px"],  [style*="padding:72px 60px"],
  [style*="padding:60px 60px"],  [style*="padding:0 60px"],
  [style*="padding: 112px 60px"],[style*="padding: 96px 60px"] {
    padding-left: 20px !important; padding-right: 20px !important;
  }
  [style*="margin:0 60px"], [style*="margin: 0 60px"] {
    margin-left: 20px !important; margin-right: 20px !important;
  }
  .oque, .fases, .fund, .algo, .cta, .produtos, .resultados,
  .eco, .midia, .timeline, .equipe, .numeros, .bigdata, .sede, .sec,
  .manifesto, .mvv, .conceito, .dif, .cases {
    padding-left: 20px !important; padding-right: 20px !important;
  }
  .dts-team-wrap { width: 100% !important; margin: 0 !important; }
}

/* ═══ TIPOGRAFIA v20 — corpo em fonte de sistema (à prova de erro) ═══
   CORPO DE TEXTO (tudo que herda de --f): pilha de sistema nativa — cada
   máquina usa a própria fonte (SF no Mac/iPhone, Segoe no Windows, Roboto
   no Android). Zero download, zero cache, zero clone pirata: não tem como falhar.
   TÍTULOS (h1-h6, incluindo os spans claros dentro deles): mantêm a
   Helvetica Neue da identidade — 'HN' embutida; no Safari, a de sistema Apple. */
:root{--f:-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,Helvetica,Arial,sans-serif;--fhead:'HN','Helvetica Neue',Helvetica,Arial,sans-serif}
@supports (font:-apple-system-body){:root{--fhead:'Helvetica Neue',Helvetica,Arial,sans-serif}}
body{font-family:var(--f)}
h1,h2,h3,h4,h5,h6{font-family:var(--fhead)}
</style>

<?php get_footer(); ?>
