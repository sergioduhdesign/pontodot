<?php
/**
 * Template Name: Pesquisas Datastore 2026
 */
$dts_slug = get_post_field( 'post_name', get_the_ID() );
?>
<?php $GLOBALS['dts_body_class'] = 'pg-pesquisas'; get_header(); ?>
<style type="text/css">
	.st0{fill:#FFFFFF;}
	.st1{fill:#335DA8;}
	.st2{fill:#B7A73E;}
	.st3{fill:#CE3F5A;}
	.st4{fill:#8C539B;}
	.st5{fill:#CBCB3A;}
	.st6{fill:#5FB352;}
	.st7{fill:#D2633C;}
</style>
<style>





:root {
  --black:#0A0A0A; --coal:#111; --charcoal:#1A1A1A; --mid:#242424;
  --smoke:#363636; --dim:#666; --silver:#888; --mist:#B8B8B8;
  --white:#EFEFED; --pure:#FFF;
  --blue:#335DA8; --olive:#B7A73E; --rose:#CE3F5A; --purple:#8C539B;
  --lime:#CBCB3A; --green:#5FB352; --orange:#D2633C;
  --f:'Helvetica Neue','HN',Helvetica,Arial,sans-serif;
  --ease:cubic-bezier(0.16,1,0.3,1);
  --r:8px; --r-md:14px; --r-lg:20px;
}
*,*::before,*::after{box-sizing:border-box;margin:0;padding:0}
html{scroll-behavior:smooth}
body.pg-pesquisas{background:var(--black);color:var(--white);font-family:var(--f);font-weight:400;-webkit-font-smoothing:antialiased;overflow-x:hidden}
img{display:block;max-width:100%}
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

.r{opacity:0;transform:translateY(22px);transition:opacity .7s var(--ease),transform .7s var(--ease)}
.r.in{opacity:1;transform:translateY(0)}
.d1{transition-delay:.1s}.d2{transition-delay:.2s}.d3{transition-delay:.3s}.d4{transition-delay:.4s}

footer{background:var(--black);border-top:1px solid rgba(255,255,255,0.05);padding:60px 60px 36px}
.footer-grid{display:grid;grid-template-columns:2fr 1fr 1fr 1fr;gap:56px;margin-bottom:56px}
.footer-logo{display:flex;align-items:center;height:36px;margin-bottom:16px}
.footer-logo svg{height:36px;width:auto}
.footer-tag{font-weight:400;font-size:14px;line-height:1.65;color:var(--silver);max-width:250px}
.fcol-h{font-weight:400;font-size:12px;letter-spacing:0.06em;color:var(--smoke);margin-bottom:18px}
.fcol-links{list-style:none}
.fcol-links li{margin-bottom:9px}
.fcol-links a{font-weight:400;font-size:14px;color:var(--silver);transition:color .2s}
.fcol-links a:hover{color:var(--mist)}
.footer-bottom{display:flex;justify-content:space-between;align-items:center;border-top:1px solid rgba(255,255,255,0.05);padding-top:24px}
.footer-copy{font-weight:400;font-size:13px;color:var(--smoke)}
.footer-social{display:flex;gap:16px}
.footer-social a{font-weight:700;font-size:12px;letter-spacing:0.01em;color:var(--smoke);transition:color .2s}
.footer-social a:hover{color:var(--mist)}

.btn-wpp{display:inline-flex;align-items:center;gap:8px;font-weight:700;font-size:14px;letter-spacing:0.01em;color:var(--black);background:#25D366;padding:13px 26px;border-radius:var(--r);transition:all .22s;font-family:var(--f)}
.btn-wpp:hover{background:#1fbd5a;transform:translateY(-1px)}
.btn-outline{display:inline-flex;align-items:center;gap:8px;font-weight:400;font-size:14px;letter-spacing:0.02em;color:var(--mist);border:1px solid rgba(255,255,255,0.18);padding:13px 24px;border-radius:var(--r);transition:all .22s;font-family:var(--f)}
.btn-outline:hover{border-color:rgba(255,255,255,0.45);color:var(--pure);transform:translateY(-1px)}
.btn-primary{font-family:var(--f);font-weight:700;font-size:14px;letter-spacing:0.01em;color:var(--black);background:var(--white);padding:14px 36px;border-radius:var(--r);transition:all .22s var(--ease);display:inline-block}
.btn-primary:hover{background:var(--pure);transform:translateY(-1px)}
.btn-link{font-weight:400;font-size:14px;letter-spacing:0.02em;color:var(--silver);border-bottom:1px solid rgba(255,255,255,0.2);padding-bottom:1px;transition:all .2s}
.btn-link:hover{color:var(--pure);border-color:var(--pure)}

@media(max-width:860px){
  nav{padding:0 20px}
  .nav-links{display:none}
  footer{padding:48px 20px 28px}
  .footer-grid{grid-template-columns:1fr 1fr;gap:32px}
  .footer-bottom{flex-direction:column;gap:14px;text-align:center}
}


/* HERO */
.hero{position:relative;min-height:92vh;display:flex;flex-direction:column;justify-content:flex-end;padding:0 60px 96px;overflow:hidden;padding-top:64px}
.hero-video{position:absolute;inset:0;width:100%;height:100%;object-fit:cover;opacity:0.28}
.hero-grad{position:absolute;inset:0;background:linear-gradient(180deg,rgba(10,10,10,0.2) 0%,rgba(10,10,10,0.05) 30%,rgba(10,10,10,0.6) 68%,rgba(10,10,10,0.9) 100%)}
.hero-body{position:relative;z-index:2;max-width:920px}
.kicker{display:flex;align-items:center;gap:12px;margin-bottom:22px}
.kicker-line{width:32px;height:1px;background:var(--blue);flex-shrink:0}
.kicker-text{font-weight:400;font-size:13px;letter-spacing:0.06em;color:var(--blue)}
.hero-img{width:min(620px,88%);margin-bottom:24px}
.hero-sub{font-weight:400;font-size:clamp(13px,1.3vw,16px);line-height:1.6;color:rgba(184,184,184,0.88);max-width:480px;margin-bottom:48px}
.hero-cta{display:flex;align-items:center;gap:24px}

/* O QUE É */
.oque{background:var(--white);color:#0A0A0A;padding:112px 60px}
.oque-grid{display:grid;grid-template-columns:1fr 1fr;gap:72px;align-items:center}
.sec-label{font-weight:400;font-size:13px;letter-spacing:0.06em;color:#999;margin-bottom:12px}
.sec-h{font-weight:700;font-size:clamp(30px,3.8vw,52px);line-height:0.96;letter-spacing:-0.05em;color:#0A0A0A;margin-bottom:24px}
.sec-h .t{font-weight:400;color:#555;letter-spacing:-0.03em}
.sec-p{font-weight:400;font-size:16px;line-height:1.72;color:#444}
.sec-p + .sec-p{margin-top:14px}
.oque-img{border-radius:var(--r-lg);overflow:hidden}
.oque-img img{width:100%;height:480px;object-fit:cover}

/* PROMESSAS */
.promessas{display:grid;grid-template-columns:repeat(3,1fr);gap:1px;background:#D8D8D8;margin-top:72px;border-radius:var(--r-md);overflow:hidden}
.prom{background:var(--white);padding:40px 32px}
.prom-bar{display:block;width:20px;height:2px;border-radius:1px;margin-bottom:14px}
.prom-val{font-weight:700;font-size:28px;letter-spacing:-0.04em;color:#0A0A0A;margin-bottom:8px}
.prom-val .t{font-weight:400}
.prom-text{font-weight:400;font-size:14px;line-height:1.65;color:#666}

/* FASES */
.fases{background:var(--charcoal);padding:112px 60px}
.fases-top{display:grid;grid-template-columns:1fr 1fr;gap:64px;align-items:end;margin-bottom:64px}
.fases-sub{font-weight:400;font-size:15px;line-height:1.7;color:var(--silver);padding-top:40px}
.fases-track{display:grid;grid-template-columns:repeat(5,1fr);gap:1px;background:rgba(255,255,255,0.05);border-radius:var(--r-md);overflow:hidden;border:1px solid rgba(255,255,255,0.05)}
.fase{background:var(--charcoal);padding:36px 28px;position:relative;cursor:pointer;transition:background .28s var(--ease)}
.fase:hover{background:var(--mid)}
.fase::after{content:'';position:absolute;top:0;left:0;right:0;height:2px;transform:scaleX(0);transform-origin:left;transition:transform .35s var(--ease)}
.fase:nth-child(1)::after{background:var(--blue)}
.fase:nth-child(2)::after{background:var(--rose)}
.fase:nth-child(3)::after{background:var(--olive)}
.fase:nth-child(4)::after{background:var(--green)}
.fase:nth-child(5)::after{background:var(--purple)}
.fase:hover::after{transform:scaleX(1)}
.fase-n{font-weight:400;font-size:12px;letter-spacing:0.06em;color:var(--smoke);margin-bottom:20px}
.fase-nome{font-weight:700;font-size:17px;letter-spacing:-0.02em;color:var(--pure);margin-bottom:10px;line-height:1.1}
.fase-desc{font-weight:400;font-size:14px;line-height:1.62;color:var(--silver)}

/* 8 FUNDAMENTOS */
.fund{background:var(--black);padding:112px 60px}
.fund-top{display:grid;grid-template-columns:1fr 1fr;gap:64px;align-items:end;margin-bottom:64px}
.fund-intro{font-weight:400;font-size:15px;line-height:1.72;color:var(--silver);padding-top:40px}
.fund-intro strong{color:var(--mist);font-weight:500}
.fund-grid{display:grid;grid-template-columns:repeat(4,1fr);gap:1px;background:rgba(255,255,255,0.05);border-radius:var(--r-md);overflow:hidden;border:1px solid rgba(255,255,255,0.05)}
.fund-card{background:var(--black);padding:36px 28px;position:relative;transition:background .28s var(--ease)}
.fund-card:hover{background:var(--coal)}
.fund-code{font-weight:700;font-size:44px;line-height:1;letter-spacing:-0.06em;color:rgba(255,255,255,0.18);margin-bottom:14px}
.fund-n{font-weight:400;font-size:12px;letter-spacing:0.06em;color:var(--silver);margin-bottom:6px}
.fund-nome{font-weight:700;font-size:15px;letter-spacing:-0.02em;color:var(--pure);margin-bottom:8px;line-height:1.2}
.fund-desc{font-weight:400;font-size:13px;line-height:1.62;color:var(--silver)}
.fund-bar{position:absolute;bottom:0;left:0;right:0;height:2px;transform:scaleX(0);transform-origin:left;transition:transform .35s var(--ease)}
.fund-card:nth-child(1) .fund-bar{background:var(--blue)}
.fund-card:nth-child(2) .fund-bar{background:var(--rose)}
.fund-card:nth-child(3) .fund-bar{background:var(--olive)}
.fund-card:nth-child(4) .fund-bar{background:var(--green)}
.fund-card:nth-child(5) .fund-bar{background:var(--purple)}
.fund-card:nth-child(6) .fund-bar{background:var(--orange)}
.fund-card:nth-child(7) .fund-bar{background:var(--lime)}
.fund-card:nth-child(8) .fund-bar{background:var(--blue)}
.fund-card:hover .fund-bar{transform:scaleX(1)}

/* ALGORITMO */
.algo{background:var(--blue);padding:96px 60px;display:grid;grid-template-columns:1fr 1fr;gap:72px;align-items:center}
.algo-tag{display:inline-flex;align-items:center;gap:7px;font-weight:400;font-size:12px;letter-spacing:0.06em;color:rgba(255,255,255,0.6);border:1px solid rgba(255,255,255,0.2);padding:5px 14px;border-radius:100px;margin-bottom:24px;width:fit-content}
.algo-h{font-weight:700;font-size:clamp(28px,3.8vw,52px);line-height:0.95;letter-spacing:-0.05em;color:var(--pure);margin-bottom:20px}
.algo-h .t{font-weight:400;opacity:.85}
.algo-p{font-weight:400;font-size:15px;line-height:1.72;color:rgba(255,255,255,0.72);margin-bottom:36px}
.algo-creds{display:flex;gap:28px;flex-wrap:wrap}
.algo-cred{border-left:2px solid rgba(255,255,255,0.2);padding-left:12px}
.algo-cred-v{font-weight:700;font-size:14px;color:var(--pure);margin-bottom:2px}
.algo-cred-l{font-weight:400;font-size:12px;color:rgba(255,255,255,0.55)}
.algo-img{border-radius:var(--r-lg);overflow:hidden}
.algo-img img{width:100%;height:420px;object-fit:cover;object-position:center 15%;filter:brightness(.85) contrast(1.05)}

/* PRODUTOS */
.produtos{background:var(--white);color:#0A0A0A;padding:112px 60px}
.prod-grid{display:grid;grid-template-columns:repeat(3,1fr);gap:2px;background:#DCDCDC;border-radius:var(--r-md);overflow:hidden;margin-top:56px}
.prod-card{background:var(--white);padding:40px 32px;cursor:pointer;transition:background .22s;position:relative}
.prod-card:hover{background:#F5F5F3}
.prod-tag{display:inline-flex;align-items:center;font-weight:500;font-size:12px;letter-spacing:0.04em;color:var(--pure);padding:4px 12px;border-radius:100px;margin-bottom:18px;width:fit-content}
.prod-img{width:100%;height:160px;object-fit:cover;border-radius:var(--r-md);margin-bottom:18px}
.prod-nome{font-weight:700;font-size:19px;letter-spacing:-0.03em;color:#0A0A0A;margin-bottom:8px;line-height:1.1}
.prod-nome .t{font-weight:400}
.prod-desc{font-weight:400;font-size:14px;line-height:1.65;color:#555;margin-bottom:20px}
.prod-link{font-weight:700;font-size:13px;letter-spacing:0.02em;color:#0A0A0A;display:flex;align-items:center;gap:6px}

/* RESULTADOS */
.resultados{background:var(--charcoal);padding:112px 60px;display:grid;grid-template-columns:1fr 1fr;gap:72px;align-items:center}
.res-list{margin-top:44px;display:flex;flex-direction:column;gap:0}
.res-item{display:grid;grid-template-columns:40px 1fr;gap:18px;align-items:start;padding:24px 0;border-bottom:1px solid rgba(255,255,255,0.06)}
.res-item:first-child{border-top:1px solid rgba(255,255,255,0.06)}
.res-icon{width:40px;height:40px;border-radius:var(--r-md);display:flex;align-items:center;justify-content:center;flex-shrink:0}
.res-nome{font-weight:700;font-size:15px;letter-spacing:-0.01em;color:var(--pure);margin-bottom:4px;line-height:1.2}
.res-desc{font-weight:400;font-size:14px;line-height:1.62;color:var(--silver)}
.res-img{border-radius:var(--r-lg);overflow:hidden;position:relative}
.res-img img{width:100%;height:540px;object-fit:cover;filter:brightness(.75) contrast(1.08)}

/* CTA */
.cta{background:var(--black);padding:112px 60px;display:grid;grid-template-columns:1fr 1fr;gap:72px;align-items:center}
.cta-h{font-weight:700;font-size:clamp(30px,4vw,56px);line-height:0.95;letter-spacing:-0.05em;color:var(--pure)}
.cta-h .t{font-weight:400;color:var(--mist)}
.cta-body{font-weight:400;font-size:16px;line-height:1.7;color:var(--silver);margin-bottom:40px}
.cta-actions{display:flex;gap:10px;flex-wrap:wrap;align-items:center}

@media(max-width:860px){
  .hero{padding:80px 20px 60px;min-height:70vh}
  .oque{padding:72px 20px}
  .oque-grid{grid-template-columns:1fr}
  .promessas{grid-template-columns:1fr}
  .fases{padding:72px 20px}
  .fases-top{grid-template-columns:1fr;gap:24px}
  .fases-track{grid-template-columns:1fr}
  .fund{padding:72px 20px}
  .fund-top{grid-template-columns:1fr;gap:24px}
  .fund-grid{grid-template-columns:1fr 1fr}
  .algo{grid-template-columns:1fr;gap:44px;padding:72px 20px}
  .produtos{padding:72px 20px}
  .prod-grid{grid-template-columns:1fr}
  .resultados{grid-template-columns:1fr;gap:44px;padding:72px 20px}
  .cta{grid-template-columns:1fr;gap:40px;padding:72px 20px}
}

/* Nav item ativo — barrinha abaixo */
.nav-links a.ativo {
  color: var(--pure) !important;
  position: relative;
}
.nav-links a.ativo::after {
  content: '';
  position: absolute;
  bottom: -4px;
  left: 0;
  right: 0;
  height: 2px;
  border-radius: 1px;
  background: var(--blue);
}
/* Cores específicas por seção */
.pg-pesquisas .nav-links a.ativo::after { background: var(--blue); }
.pg-dados     .nav-links a.ativo::after { background: var(--yellow); }
.pg-eventos   .nav-links a.ativo::after { background: var(--yellow); }
.pg-sobre     .nav-links a.ativo::after { background: var(--green); }
.pg-sucessometria .nav-links a.ativo::after { background: var(--blue); }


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
  /* Imagens wide com altura fixa grande cortavam demais no mobile — reduz proporção */
  .oque-img img, .algo-img img, .res-img img { height:auto !important; aspect-ratio:16/10 !important; }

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
<!-- HERO -->
<section class="hero">
  <video class="hero-video" autoplay muted loop playsinline preload="auto">
    <source src="https://www.datastore.com.br/novosite2026/pesquisa.mp4" type="video/mp4">
  </video>
  <div class="hero-grad"></div>
  <div aria-hidden="true" style="position:absolute;inset:0;background:#0A0A0A;opacity:0.10;mix-blend-mode:multiply;z-index:0;pointer-events:none"></div>
  <div aria-hidden="true" style="position:absolute;inset:0;background:#335DA8;opacity:0.45;mix-blend-mode:color;z-index:0;pointer-events:none"></div>
  <div class="icone-bg-hero" aria-hidden="true" style="position:absolute;inset:0;overflow:hidden;z-index:1;"><svg viewBox="0 0 1080 1080" xmlns="http://www.w3.org/2000/svg" style="position:absolute;right:-8%;top:50%;transform:translateY(-50%);width:70%;height:auto;opacity:0.12;pointer-events:none;z-index:1"><path d="m737.64,584.51h-41.43l-.39-100.84h41.82c28.14,0,53.94-15.63,66.44-41.04,12.9-25.4,10.55-55.11-6.25-77.78l-198.94-271.24c-14.07-19.15-36.35-30.49-60.19-30.49s-46.51,11.73-60.19,30.88l-198.15,272.02c-16.42,23.06-18.76,52.76-5.86,77.78,12.9,25.01,38.3,40.65,66.83,40.65h41.04l.39,100.84h-41.04c-28.14,0-53.94,15.63-66.44,41.04-12.9,25.4-10.16,55.11,6.25,77.78l198.54,271.63c14.07,19.15,36.74,30.49,60.58,30.49h0c23.84,0,46.51-11.33,60.19-30.88l196.98-271.63c9.77-12.9,14.85-28.53,14.85-44.56-.39-41.04-33.61-74.65-75.04-74.65Zm-266.16,43.38l-.39-186.82c0-24.23-16.42-43.77-38.3-45.73h-64.1l169.23-233.72,170.4,232.94h-56.28c-25.4,0-46.12,20.71-46.12,46.51l.39,186.43c0,25.4,20.71,46.12,46.12,46.12h56.28l-168.45,233.72-170.4-232.94h48.46l9.77-.39c24.23-.39,43.38-21.11,43.38-46.12Zm68.79,364.26h0Z" fill="#335da8"/></svg></div>
  <div class="hero-body">
    <div class="kicker r">
      <span class="kicker-line"></span>
      <span class="kicker-text">Pesquisas de demanda imobiliária</span>
    </div>
    <img src="https://www.datastore.com.br/novosite2026/titulo-pesquisa.png" alt="Pesquisas — datastore" class="hero-img r d1">
    <p class="hero-sub r d2">
      A pesquisa que elimina o achismo do seu lançamento. Direto com o público-alvo, em todas as fases do empreendimento.
    </p>
    <div class="hero-cta r d3">
      <a href="#fale" class="btn-primary">Solicitar pesquisa</a>
      <a href="#o-que-e" class="btn-link">Como funciona</a>
    </div>
  </div>
</section>

<!-- O QUE É -->
<section class="oque" id="o-que-e">
  <div class="oque-grid">
    <div class="r">
      <div class="sec-label">O que é a pesquisa Datastore</div>
      <h2 class="sec-h">
        Mais do que dados.<br>
        <span class="t">Uma decisão<br>fundamentada.</span>
      </h2>
      <p class="sec-p">
        A Datastore realiza pesquisas de demanda imobiliária diretamente com o público-alvo de um empreendimento — teste de conceito, metragens e tipologias, preços e localização — apresentando ajustes de produto, definição de preços para o lançamento, faseamento estratégico e identificação de canais de mídia.
      </p>
      <p class="sec-p">
        Atende todas as áreas do negócio imobiliário: empreendedor, engenharia, projetos, comercial, marketing e força de vendas.
      </p>
    </div>
    <div class="oque-img r d2">
      <img src="https://www.datastore.com.br/novosite2026/capas-produtos-pesquisa.png" alt="Pesquisa de demanda Datastore">
    </div>
  </div>
  <div class="promessas">
    <div class="prom r">
      <span class="prom-bar" style="background:var(--blue)"></span>
      <div class="prom-val"><span class="t">+</span>VGV</div>
      <p class="prom-text">Aumento do VGV potencial via mix otimizado de produtos e descarte do que não agrega valor.</p>
    </div>
    <div class="prom r d1">
      <span class="prom-bar" style="background:var(--rose)"></span>
      <div class="prom-val"><span class="t">+</span>velocidade</div>
      <p class="prom-text">Preditor de <strong>velocidade de vendas</strong> do empreendimento e o que fazer para aumentá-la sem perder rentabilidade.</p>
    </div>
    <div class="prom r d2">
      <span class="prom-bar" style="background:var(--green)"></span>
      <div class="prom-val"><span class="t">+</span>rentabilidade</div>
      <p class="prom-text">Mídias e perfil completo dos compradores potenciais para alinhar toda a estratégia de marketing e vendas.</p>
    </div>
  </div>
</section>

<!-- FASES -->
<section class="fases">
  <div class="fases-top">
    <div class="r">
      <div class="sec-label" style="color:var(--silver)">Todas as fases do empreendimento</div>
      <h2 class="sec-h" style="color:var(--pure)">
        A pesquisa certa<br>
        <span class="t">para cada momento.</span>
      </h2>
    </div>
    <p class="fases-sub r d2">Do terreno em opção ao estoque parado — a pesquisa Datastore pode ser aplicada em qualquer fase e sempre com resultados concretos.</p>
  </div>
  <div class="fases-track">
    <div class="fase r">
      <div class="fase-n">fase 01</div>
      <div class="fase-nome">Sondagem</div>
      <div class="fase-desc">Na fase de opção de compra ou permuta do terreno. A pesquisa aponta os números para a melhor negociação com permutantes — e em alguns casos indica o descarte da área.</div>
    </div>
    <div class="fase r d1">
      <div class="fase-n">fase 02</div>
      <div class="fase-nome">Definição</div>
      <div class="fase-desc">Terreno contratado. A pesquisa aponta os melhores produtos: metragens, tipologias, cômodos, garagens, itens de lazer e tecnologia para maximizar a atratividade.</div>
    </div>
    <div class="fase r d2">
      <div class="fase-n">fase 03</div>
      <div class="fase-nome">Lançamento</div>
      <div class="fase-desc">A fase mais crítica. Melhor estratégia de preços, faseamento das vendas para ganhar velocidade e VGV — com perdas mínimas de rentabilidade.</div>
    </div>
    <div class="fase r d3">
      <div class="fase-n">fase 04</div>
      <div class="fase-nome">Estoque</div>
      <div class="fase-desc">Empreendimento lançado abaixo do esperado? Identificamos ajustes de posicionamento que mudam completamente a curva de vendas.</div>
    </div>
    <div class="fase r d4">
      <div class="fase-n">fase 05</div>
      <div class="fase-nome">Landbank</div>
      <div class="fase-desc">Ranking de todos os seus terrenos por prioridade de melhores resultados — para uma sequência estratégica e eficiente de lançamentos.</div>
    </div>
  </div>
</section>

<!-- 8 FUNDAMENTOS -->
<section class="fund">
  <div class="fund-top">
    <div class="r">
      <div class="sec-label" style="color:var(--silver)">Metodologia exclusiva</div>
      <h2 class="sec-h" style="color:var(--pure)">
        Os 8 fundamentos<br>
        <span class="t">de sucesso dos negócios<br>imobiliários.</span>
      </h2>
    </div>
    <p class="fund-intro r d2">Desenvolvido por <strong>Marcus Araujo</strong> ao longo de décadas de pesquisas reais, o <strong>algoritmo autoral</strong> Datastore mede 8 variáveis que determinam o sucesso ou o fracasso de um empreendimento antes do lançamento.</p>
  </div>
  <div class="fund-grid">
    <div class="fund-card r"><div class="fund-code">f1</div><div class="fund-n">24 meses</div><div class="fund-nome">Tamanho do mercado</div><div class="fund-desc">Intenção de compra nos próximos 24 meses. Mede o tamanho real da demanda no período.</div><span class="fund-bar"></span></div>
    <div class="fund-card r d1"><div class="fund-code">f2</div><div class="fund-n">12 meses</div><div class="fund-nome">Velocidade de vendas</div><div class="fund-desc">Intenção de compra nos próximos 12 meses. Preditor direto de velocidade de absorção.</div><span class="fund-bar"></span></div>
    <div class="fund-card r d2"><div class="fund-code">f3</div><div class="fund-n">6 meses</div><div class="fund-nome">Impacto no lançamento</div><div class="fund-desc">Intenção de compra nos próximos 6 meses. Define o impacto imediato do lançamento.</div><span class="fund-bar"></span></div>
    <div class="fund-card r d3"><div class="fund-code">f4</div><div class="fund-n">Categoria</div><div class="fund-nome">Funil de categoria</div><div class="fund-desc">Intenção de categoria de produto e conversão do público ao longo do funil.</div><span class="fund-bar"></span></div>
    <div class="fund-card r"><div class="fund-code">f5</div><div class="fund-n">Qualitativo</div><div class="fund-nome">Aprovação de conceito</div><div class="fund-desc">Teste de conceito com aprovação qualitativa. Captura os motivadores reais de compra.</div><span class="fund-bar"></span></div>
    <div class="fund-card r d1"><div class="fund-code">f6</div><div class="fund-n">Produto</div><div class="fund-nome">Preferência de metragem</div><div class="fund-desc">Metros quadrados, quartos, suítes, vagas — com elasticidade real de cada variável.</div><span class="fund-bar"></span></div>
    <div class="fund-card r d2"><div class="fund-code">f7</div><div class="fund-n">Localização</div><div class="fund-nome">Aprovação de localização</div><div class="fund-desc">O que o comprador valoriza e o que rejeita no endereço do empreendimento.</div><span class="fund-bar"></span></div>
    <div class="fund-card r d3"><div class="fund-code">f8</div><div class="fund-n">Preço</div><div class="fund-nome">Elasticidade de preços</div><div class="fund-desc">Onde está o teto de preço e como maximizar VGV sem perder velocidade de vendas.</div><span class="fund-bar"></span></div>
  </div>
</section>

<!-- ALGORITMO / MARCUS -->
<section class="algo">
  <div class="r">
    <div class="algo-tag">✦ Algoritmo Autoral Datastore</div>
    <h2 class="algo-h">
      Preditor de velocidade<br>
      <span class="t">de vendas.</span>
    </h2>
    <p class="algo-p">Baseado em +12.000 lançamentos reais acompanhados pelas pesquisas Datastore, o <strong>algoritmo autoral</strong> criado por Marcus Araujo transforma os 8 fundamentos em uma previsão objetiva da <strong>velocidade de vendas</strong> do seu empreendimento — antes do lançamento.</p>
    <div class="algo-creds">
      <div class="algo-cred"><div class="algo-cred-v">Marcus Araujo</div><div class="algo-cred-l">Estatístico e Fundador</div></div>
      <div class="algo-cred"><div class="algo-cred-v">CONRE-SP 7691</div><div class="algo-cred-l">Conselho Regional de Estatística</div></div>
      <div class="algo-cred"><div class="algo-cred-v">Unicamp</div><div class="algo-cred-l">Graduação em Estatística</div></div>
    </div>
  </div>
  <div class="algo-img r d2">
    <img src="https://www.datastore.com.br/novosite2026/capas-produtos-congresso.png" alt="Congresso Datastore — SIMM Brasil">
  </div>
</section>

<!-- PRODUTOS -->
<section class="produtos">
  <div class="r">
    <div class="sec-label">Produtos de pesquisa</div>
    <h2 class="sec-h">A solução certa<br><span class="t">para cada necessidade.</span></h2>
  </div>
  <div class="prod-grid">
    <a href="<?php echo home_url('/dados/'); ?>#monitor" class="prod-card r" style="text-decoration:none;display:block;">
      <div class="prod-nome" style="font-size:22px;">Datastore <span class="t">monitor</span></div>
      <p class="prod-desc" style="margin:14px 0 20px;">A demanda imobiliária brasileira a cada trimestre — gratuitamente. Cadastre-se e acompanhe todos os movimentos do mercado.</p>
      <div class="prod-tag" style="background:var(--blue);display:inline-block;">gratuito</div>
    </a>
    <a href="https://api.whatsapp.com/send/?phone=5519983830418&text=Ol%C3%A1%2C+gostaria+de+solicitar+uma+pesquisa+de+demanda%21&app_absent=0" class="prod-card r d1" style="text-decoration:none;display:block;">
      <div class="prod-nome" style="font-size:22px;">Pesquisa de demanda <span class="t">produto</span></div>
      <p class="prod-desc" style="margin:14px 0 20px;">Terreno opcionado: os melhores produtos. Produtos definidos: melhor estratégia, melhores preços de largada.</p>
      <div class="prod-tag" style="background:var(--rose);display:inline-block;">principal</div>
    </a>
    <a href="https://api.whatsapp.com/send/?phone=5519983830418&text=Ol%C3%A1%2C+gostaria+de+saber+mais+sobre+a+pesquisa+de+landbank%21&app_absent=0" class="prod-card r d2" style="text-decoration:none;display:block;">
      <div class="prod-nome" style="font-size:22px;">Pesquisa de <span class="t">landbank</span></div>
      <p class="prod-desc" style="margin:14px 0 20px;">Todos os terrenos em ordem estratégica do melhor para o pior negócio. Sequência eficiente de lançamentos.</p>
      <div class="prod-tag" style="background:var(--olive);display:inline-block;">estratégico</div>
    </a>
    <a href="https://api.whatsapp.com/send/?phone=5519983830418&text=Ol%C3%A1%2C+gostaria+de+saber+mais+sobre+an%C3%A1lise+de+concorrentes%21&app_absent=0" class="prod-card r" style="text-decoration:none;display:block;">
      <div class="prod-nome" style="font-size:22px;">Análise de <span class="t">concorrentes</span></div>
      <p class="prod-desc" style="margin:14px 0 20px;">Estoque e performance da concorrência na área e categoria onde você vai lançar.</p>
      <div class="prod-tag" style="background:var(--purple);display:inline-block;">competitivo</div>
    </a>
    <a href="https://api.whatsapp.com/send/?phone=5519983830418&text=Ol%C3%A1%2C+gostaria+de+saber+mais+sobre+o+ultra+vocacional%21&app_absent=0" class="prod-card r d1" style="text-decoration:none;display:block;">
      <div class="prod-nome" style="font-size:22px;"><span class="t">ultra</span> vocacional</div>
      <p class="prod-desc" style="margin:14px 0 20px;">Triagem rápida para investir tempo apenas nos terrenos que valem a pena.</p>
      <div class="prod-tag" style="background:var(--orange);display:inline-block;">rápido</div>
    </a>
    <a href="https://api.whatsapp.com/send/?phone=5519983830418&text=Ol%C3%A1%2C+gostaria+de+saber+mais+sobre+o+mapa+de+oportunidades%21&app_absent=0" class="prod-card r d2" style="text-decoration:none;display:block;">
      <div class="prod-nome" style="font-size:22px;">Mapa de <span class="t">oportunidades</span></div>
      <p class="prod-desc" style="margin:14px 0 20px;">As melhores cidades e bairros para prospecção otimizada de novos terrenos.</p>
      <div class="prod-tag" style="background:var(--green);display:inline-block;">prospecção</div>
    </a>
  </div>
</section>

<!-- RESULTADOS -->
<section class="resultados">
  <div class="r">
    <div class="sec-label" style="color:var(--silver)">O que você recebe</div>
    <h2 class="sec-h" style="color:var(--pure)">
      Tudo que<br>
      <span class="t">o empreendimento<br>precisa.</span>
    </h2>
    <div class="res-list">
      <div class="res-item">
        <div class="res-icon" style="background:rgba(51,93,168,0.12)"><svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="#335DA8" stroke-width="2"><path d="M22 12h-4l-3 9L9 3l-3 9H2"/></svg></div>
        <div><div class="res-nome">Mix de produtos otimizado</div><div class="res-desc">Tipos, metragens, tipologias, cômodos, garagens e itens de lazer mais demandados pelo seu público.</div></div>
      </div>
      <div class="res-item">
        <div class="res-icon" style="background:rgba(206,63,90,0.12)"><svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="#CE3F5A" stroke-width="2"><circle cx="12" cy="12" r="10"/><polyline points="12,6 12,12 16,14"/></svg></div>
        <div><div class="res-nome">Preditor de <strong>velocidade de vendas</strong></div><div class="res-desc">Previsão objetiva da velocidade de absorção e o que fazer para aumentá-la sem comprometer a rentabilidade.</div></div>
      </div>
      <div class="res-item">
        <div class="res-icon" style="background:rgba(183,167,62,0.12)"><svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="#B7A73E" stroke-width="2"><line x1="12" y1="1" x2="12" y2="23"/><path d="M17 5H9.5a3.5 3.5 0 000 7h5a3.5 3.5 0 010 7H6"/></svg></div>
        <div><div class="res-nome">Estratégia de preços e faseamento</div><div class="res-desc">Tabela de preços de largada otimizada e faseamento das vendas ao longo do lançamento.</div></div>
      </div>
      <div class="res-item">
        <div class="res-icon" style="background:rgba(95,179,82,0.12)"><svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="#5FB352" stroke-width="2"><path d="M17 21v-2a4 4 0 00-4-4H5a4 4 0 00-4 4v2"/><circle cx="9" cy="7" r="4"/></svg></div>
        <div><div class="res-nome">Perfil completo do comprador</div><div class="res-desc">Dados socioeconômicos, canais de mídia, motivadores de compra e mote de campanha mais eficiente.</div></div>
      </div>
      <div class="res-item">
        <div class="res-icon" style="background:rgba(140,83,155,0.12)"><svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="#8C539B" stroke-width="2"><polygon points="12,2 2,7 12,12 22,7"/><polyline points="2,17 12,22 22,17"/></svg></div>
        <div><div class="res-nome">Visão para 6, 12 e 24 meses</div><div class="res-desc">Projeção temporal do mercado com visibilidade de curto, médio e longo prazo para o seu produto.</div></div>
      </div>
    </div>
  </div>
  <div class="res-img r d2">
    <img src="https://www.datastore.com.br/novosite2026/fundo-lideres.png" alt="Marcus Araujo apresentando dados — Datastore">
  </div>
</section>

<!-- CTA -->

<?php dts_blog_roll( 'pesquisas', -1, 'News da Datastore' ); ?>

<section class="cta" id="fale">
  <div class="r">
    <h2 class="cta-h">
      Qual é a fase<br>do seu<br>
      <span class="t">empreendimento?</span>
    </h2>
  </div>
  <div class="r d2">
    <p class="cta-body">Fale com um executivo da Datastore. Em poucos minutos entendemos o seu momento e indicamos a pesquisa certa — sem compromisso.</p>
    <div class="cta-actions">
      <a href="https://wa.me/5519983830418" class="btn-wpp">
        <svg width="15" height="15" viewBox="0 0 24 24" fill="currentColor"><path d="M17.472 14.382c-.297-.149-1.758-.867-2.03-.967-.273-.099-.471-.148-.67.15-.197.297-.767.966-.94 1.164-.173.199-.347.223-.644.075-.297-.15-1.255-.463-2.39-1.475-.883-.788-1.48-1.761-1.653-2.059-.173-.297-.018-.458.13-.606.134-.133.298-.347.446-.52.149-.174.198-.298.298-.497.099-.198.05-.371-.025-.52-.075-.149-.669-1.612-.916-2.207-.242-.579-.487-.5-.669-.51a5.48 5.48 0 00-.57-.01c-.198 0-.52.074-.792.372-.272.297-1.04 1.016-1.04 2.479s1.065 2.875 1.213 3.074c.149.198 2.096 3.2 5.077 4.487.709.306 1.262.489 1.694.625.712.227 1.36.195 1.871.118.571-.085 1.758-.719 2.006-1.413.248-.694.248-1.289.173-1.413-.074-.124-.272-.198-.57-.347z"/></svg>
        WhatsApp
      </a>
      <a href="tel:+551935157399" class="btn-outline">(19) 3515-7399</a>
    </div>
  </div>
</section>



<!-- GRÁFICO PRODUTOS DE PESQUISA (web element) -->
<section style="background:var(--white);color:#0A0A0A;padding:112px 60px;" id="produtos">
  <div class="r" style="max-width:800px;margin:0 auto 64px;text-align:center;">
    <div style="font-weight:400;font-size:13px;letter-spacing:0.06em;color:#999;margin-bottom:16px;">Portfólio de soluções</div>
    <h2 style="font-weight:700;font-size:clamp(28px,3.8vw,52px);line-height:0.95;letter-spacing:-0.05em;color:#0A0A0A;">
      Produtos de pesquisa.<br><span style="font-weight:300;color:#666;">Cada fase, uma solução.</span>
    </h2>
  </div>

  <!-- Diagrama central com os produtos -->
  <div style="max-width:960px;margin:0 auto;position:relative;">
    <!-- Ícone central da pesquisa -->
    <div style="display:flex;justify-content:center;margin-bottom:48px;">
      <div style="position:relative;width:120px;height:240px;">
        <!-- Ícone pesquisa grande -->
        <div style="width:120px;height:240px;display:flex;align-items:center;justify-content:center;opacity:0.15;position:absolute;inset:0;">
          <svg viewBox="0 0 1080 1080" width="120" height="240"><path d="m737.64,584.51h-41.43l-.39-100.84h41.82c28.14,0,53.94-15.63,66.44-41.04,12.9-25.4,10.55-55.11-6.25-77.78l-198.94-271.24c-14.07-19.15-36.35-30.49-60.19-30.49s-46.51,11.73-60.19,30.88l-198.15,272.02c-16.42,23.06-18.76,52.76-5.86,77.78,12.9,25.01,38.3,40.65,66.83,40.65h41.04l.39,100.84h-41.04c-28.14,0-53.94,15.63-66.44,41.04-12.9,25.4-10.16,55.11,6.25,77.78l198.54,271.63c14.07,19.15,36.74,30.49,60.58,30.49h0c23.84,0,46.51-11.33,60.19-30.88l196.98-271.63c9.77-12.9,14.85-28.53,14.85-44.56-.39-41.04-33.61-74.65-75.04-74.65Z" fill="#335DA8"/></svg>
        </div>
      </div>
    </div>

    <!-- 6 produtos em grade 3x2 -->
    <div style="display:grid;grid-template-columns:repeat(3,1fr);gap:2px;background:#DCDCDC;border-radius:var(--r-lg);overflow:hidden;">

      <a href="<?php echo esc_url( home_url('/dados/') ); ?>#monitor" class="r prod-item" style="background:#FFF;padding:36px 28px;transition:background .22s;cursor:pointer;text-decoration:none;display:block;color:inherit;" onmouseover="this.style.background='#F7F7F5'" onmouseout="this.style.background='#FFF'">
        <div style="display:inline-block;background:#335DA8;padding:4px 10px;border-radius:100px;font-weight:700;font-size:9px;letter-spacing:0.06em;color:#fff;margin-bottom:16px;">Monitor</div>
        <div style="font-weight:700;font-size:19px;letter-spacing:-0.03em;color:#0A0A0A;margin-bottom:8px;line-height:1.1;">Datastore<br>Monitor</div>
        <div style="font-weight:400;font-size:14px;line-height:1.65;color:#555;margin-bottom:16px;">Gratuito. A demanda imobiliária brasileira a cada trimestre — seu guia do futuro imediato do mercado.</div>
        <div style="font-weight:700;font-size:13px;color:#335DA8;">Acesso gratuito →</div>
      </a>

      <a href="https://wa.me/5519983830418?text=Ol%C3%A1%21%20Quero%20solicitar%20uma%20An%C3%A1lise%20de%20Concorrentes%20para%20o%20meu%20pr%C3%B3ximo%20lan%C3%A7amento." target="_blank" rel="noopener" class="r d1 prod-item" style="background:#FFF;padding:36px 28px;transition:background .22s;cursor:pointer;text-decoration:none;display:block;color:inherit;" onmouseover="this.style.background='#F7F7F5'" onmouseout="this.style.background='#FFF'">
        <div style="display:inline-block;background:#CE3F5A;padding:4px 10px;border-radius:100px;font-weight:700;font-size:9px;letter-spacing:0.06em;color:#fff;margin-bottom:16px;">Análise</div>
        <div style="font-weight:700;font-size:19px;letter-spacing:-0.03em;color:#0A0A0A;margin-bottom:8px;line-height:1.1;">Análise de<br>Concorrentes</div>
        <div style="font-weight:400;font-size:14px;line-height:1.65;color:#555;margin-bottom:16px;">Estoque completo e performance da concorrência na área e categoria onde você vai lançar.</div>
        <div style="font-weight:700;font-size:13px;color:#CE3F5A;">Solicitar →</div>
      </a>

      <a href="https://wa.me/5519983830418?text=Ol%C3%A1%21%20Quero%20solicitar%20uma%20Pesquisa%20de%20Landbank%20para%20priorizar%20meus%20terrenos." target="_blank" rel="noopener" class="r d2 prod-item" style="background:#FFF;padding:36px 28px;transition:background .22s;cursor:pointer;text-decoration:none;display:block;color:inherit;" onmouseover="this.style.background='#F7F7F5'" onmouseout="this.style.background='#FFF'">
        <div style="display:inline-block;background:#B7A73E;padding:4px 10px;border-radius:100px;font-weight:700;font-size:9px;letter-spacing:0.06em;color:#fff;margin-bottom:16px;">Landbank</div>
        <div style="font-weight:700;font-size:19px;letter-spacing:-0.03em;color:#0A0A0A;margin-bottom:8px;line-height:1.1;">Pesquisa de<br>Landbank</div>
        <div style="font-weight:400;font-size:14px;line-height:1.65;color:#555;margin-bottom:16px;">Seus terrenos ordenados por prioridade de melhores resultados. Lançamentos estratégicos.</div>
        <div style="font-weight:700;font-size:13px;color:#B7A73E;">Solicitar →</div>
      </a>

      <a href="https://wa.me/5519983830418?text=Ol%C3%A1%21%20Tenho%20um%20terreno%20opcionado%20e%20quero%20solicitar%20uma%20Pesquisa%20de%20Demanda%20Produto." target="_blank" rel="noopener" class="r d1 prod-item" style="background:#FFF;padding:36px 28px;transition:background .22s;cursor:pointer;text-decoration:none;display:block;color:inherit;" onmouseover="this.style.background='#F7F7F5'" onmouseout="this.style.background='#FFF'">
        <div style="display:inline-block;background:#5FB352;padding:4px 10px;border-radius:100px;font-weight:700;font-size:9px;letter-spacing:0.06em;color:#fff;margin-bottom:16px;">Demanda</div>
        <div style="font-weight:700;font-size:19px;letter-spacing:-0.03em;color:#0A0A0A;margin-bottom:8px;line-height:1.1;">Pesquisa de<br>Demanda Produto</div>
        <div style="font-weight:400;font-size:14px;line-height:1.65;color:#555;margin-bottom:16px;">Terreno opcionado? Tenha os melhores produtos, estratégia e preços de lançamento.</div>
        <div style="font-weight:700;font-size:13px;color:#5FB352;">Solicitar →</div>
      </a>

      <a href="https://wa.me/5519983830418?text=Ol%C3%A1%21%20Quero%20solicitar%20o%20Ultra%20Vocacional%20para%20avaliar%20os%20terrenos%20que%20chegam%20para%20an%C3%A1lise." target="_blank" rel="noopener" class="r d2 prod-item" style="background:#FFF;padding:36px 28px;transition:background .22s;cursor:pointer;text-decoration:none;display:block;color:inherit;" onmouseover="this.style.background='#F7F7F5'" onmouseout="this.style.background='#FFF'">
        <div style="display:inline-block;background:#8C539B;padding:4px 10px;border-radius:100px;font-weight:700;font-size:9px;letter-spacing:0.06em;color:#fff;margin-bottom:16px;">Ultra</div>
        <div style="font-weight:700;font-size:19px;letter-spacing:-0.03em;color:#0A0A0A;margin-bottom:8px;line-height:1.1;">Ultra<br>Vocacional</div>
        <div style="font-weight:400;font-size:14px;line-height:1.65;color:#555;margin-bottom:16px;">Muitos terrenos novos chegam para análise. Invista tempo apenas nos que realmente valem.</div>
        <div style="font-weight:700;font-size:13px;color:#8C539B;">Solicitar →</div>
      </a>

      <a href="https://wa.me/5519983830418?text=Ol%C3%A1%21%20Quero%20solicitar%20o%20Mapa%20de%20Oportunidades%20para%20prospectar%20novos%20terrenos." target="_blank" rel="noopener" class="r d3 prod-item" style="background:#FFF;padding:36px 28px;transition:background .22s;cursor:pointer;text-decoration:none;display:block;color:inherit;" onmouseover="this.style.background='#F7F7F5'" onmouseout="this.style.background='#FFF'">
        <div style="display:inline-block;background:#D2633C;padding:4px 10px;border-radius:100px;font-weight:700;font-size:9px;letter-spacing:0.06em;color:#fff;margin-bottom:16px;">Mapa</div>
        <div style="font-weight:700;font-size:19px;letter-spacing:-0.03em;color:#0A0A0A;margin-bottom:8px;line-height:1.1;">Mapa de<br>Oportunidades</div>
        <div style="font-weight:400;font-size:14px;line-height:1.65;color:#555;margin-bottom:16px;">As melhores cidades e bairros para prospecção otimizada de novos terrenos.</div>
        <div style="font-weight:700;font-size:13px;color:#D2633C;">Solicitar →</div>
      </a>

    </div>
  </div>
</section>

<!-- DVV removido — reservado para nova versão futura -->
<script>
// Mobile drawer
const _mobOpen = document.getElementById('mob-open');
const _mobClose = document.getElementById('mob-close');
const _mobDrawer = document.getElementById('mob-drawer');
const _mobOverlay = document.getElementById('mob-overlay');
function _openD(){
  if(!_mobDrawer) return;
  _mobDrawer.style.right='0';
  _mobOverlay.style.background='rgba(0,0,0,0.5)';
  _mobOverlay.style.pointerEvents='auto';
  document.body.style.overflow='hidden';
}
function _closeD(){
  if(!_mobDrawer) return;
  _mobDrawer.style.right='-100%';
  _mobOverlay.style.background='rgba(0,0,0,0)';
  _mobOverlay.style.pointerEvents='none';
  document.body.style.overflow='';
}
_mobOpen?.addEventListener('click',_openD);
_mobClose?.addEventListener('click',_closeD);
_mobOverlay?.addEventListener('click',_closeD);

// Mostrar mob-bar só em mobile
function _checkMob(){
  const bar = document.querySelector('.mob-bar');
  if(bar) bar.style.display = window.innerWidth<=860?'flex':'none';
}
_checkMob();
window.addEventListener('resize',_checkMob);

</script>

<!-- video_pesq_marker -->

<!-- Roll de vídeo "Como funciona" removido — volta quando o vídeo existir -->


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
