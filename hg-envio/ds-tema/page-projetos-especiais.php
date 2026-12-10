<?php
/**
 * Template Name: Projetos Especiais Datastore 2026
 */
$dts_slug = get_post_field( 'post_name', get_the_ID() );
?>
<?php $GLOBALS['dts_body_class'] = 'pg-projetos-especiais'; get_header(); ?>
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
body.pg-projetos-especiais{background:var(--black);color:var(--white);font-family:var(--f);font-weight:400;-webkit-font-smoothing:antialiased;overflow-x:hidden}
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
.nav-links .nav-link.ativo::after{content:'';position:absolute;bottom:-4px;left:0;right:0;height:2px;border-radius:1px;background:var(--orange)}
.nav-right{display:flex;align-items:center;gap:6px}
.btn-succ{display:inline-flex;align-items:center;gap:6px;font-weight:700;font-size:13px;letter-spacing:0.01em;color:#fff;background:#D2633C;padding:8px 14px;border-radius:var(--r);text-decoration:none;transition:all .2s}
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
.sec-label-w{font-weight:400;font-size:13px;letter-spacing:0.06em;color:var(--silver);margin-bottom:12px}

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

.pg-projetos .nav-links a.ativo{color:var(--pure)!important}.pg-projetos .nav-links a.ativo::after{background:var(--orange)}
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
<section class="hero">
  <video class="hero-video" autoplay muted loop playsinline preload="none">
    <source src="https://www.datastore.com.br/novosite2026/projetos-especiais.mp4" type="video/mp4">
  </video>
  <div class="hero-grad"></div>
  <div aria-hidden="true" style="position:absolute;inset:0;background:#0A0A0A;opacity:0.10;mix-blend-mode:multiply;z-index:0;pointer-events:none"></div>
  <div aria-hidden="true" style="position:absolute;inset:0;background:#D2633C;opacity:0.45;mix-blend-mode:color;z-index:0;pointer-events:none"></div>
  <div class="icone-bg-hero" aria-hidden="true" style="position:absolute;inset:0;overflow:hidden;z-index:1;"><svg viewBox="0 0 1080 1080" xmlns="http://www.w3.org/2000/svg" style="position:absolute;right:-8%;top:50%;transform:translateY(-50%);width:70%;height:auto;opacity:0.12;pointer-events:none;z-index:1"><path d="m573.48,146.77h0m0,0l-.78,322.05,172.75-1.17-247.79,454.93.78-327.52h-164.93l239.97-448.29m0-85.2c-3.13,0-6.64,0-9.77.39-15.24,1.56-29.31,7.43-41.04,16.02-6.64,5.08-12.9,10.94-17.98,17.98-2.74,3.91-5.08,7.82-7.43,12.12l-238.8,446.72c-14.07,26.19-13.29,58.23,1.95,84.03,15.63,25.8,43.38,41.43,73.09,41.43h79.34l-.39,241.93c0,39.08,26.19,73.09,64.1,82.86,7.04,1.95,14.07,2.74,21.11,2.74,30.88,0,59.8-16.42,75.04-44.56l247.4-454.93c14.46-26.58,13.68-58.63-1.56-84.42-15.24-25.8-43.38-41.43-73.09-41.43h-.39l-86.77.39.39-234.11v-1.95c0-44.95-34.78-81.68-79.34-84.81-1.95-.39-3.91-.39-5.86-.39h0Zm0,170.4h0Z" fill="#d2633c"/></svg></div>
  <div class="hero-body">
    <div class="kicker r"><span class="kicker-line" style="background:var(--orange)"></span><span class="kicker-text" style="color:var(--orange)">Projetos Especiais</span></div>
    <img src="https://www.datastore.com.br/novosite2026/titulo-projetos.png" alt="Projetos Especiais — datastore" class="hero-img r d1">
    <p class="hero-sub r d2">Iniciativas de alto impacto que só a Datastore tem estrutura para criar. Do <strong>SIMM Brasil</strong> ao Monitor da Demanda — projetos que movem o mercado imobiliário e deixam legado no setor.</p>
    <div class="hero-cta r d3">
      <a href="#projetos" class="btn-primary">Ver todos os projetos</a>
      <a href="https://wa.me/5519983830418" class="btn-link">Propor parceria</a>
    </div>
  </div>
</section>

<section style="background:var(--white);color:#0A0A0A;padding:112px 60px;">
  <div style="max-width:820px;">
    <div class="r">
      <div class="sec-label">Iniciativas de alto impacto</div>
      <h2 class="sec-h" style="margin-bottom:28px;">Projetos que<br><span class="t">nenhuma outra<br>empresa cria.</span></h2>
      <p class="sec-p" style="margin-bottom:16px;">Os Projetos Especiais da Datastore são iniciativas estratégicas para o mercado imobiliário — criadas, desenvolvidas e realizadas pela própria Datastore.</p>
      <p class="sec-p">Cada projeto nasce de uma necessidade real do mercado — identificada com anos de pesquisa — e se transforma em uma plataforma de impacto para o setor.</p>
    </div>
  </div>
</section>

<!-- CURADORIA MARCUS ARAUJO -->
<section style="background:var(--black);padding:112px 60px;">
  <div class="r" style="max-width:900px;margin:0 auto 80px;text-align:center;">
    <h2 style="font-weight:700;font-size:clamp(34px,5vw,64px);line-height:1;letter-spacing:-0.05em;color:var(--pure);margin-bottom:28px;">Quer lançar um empreendimento que vai muito além dos tijolos e do concreto?</h2>
    <p style="font-weight:400;font-size:15px;line-height:1.8;color:var(--silver);">Marcus Araujo é curador de dois projetos incríveis com personalidades surpreendentes que além de agregar valor e um potencial aumento do seu VGV e velocidade de vendas, trará muito mais qualidade de vida e felicidade para os lares que você edifica. A felicidade nos imóveis não pode acabar juntamente com o momento da compra, também é missão de quem escolhe o setor imobiliário, projetar empreendimentos com propostas voltadas para que as famílias brasileiras sejam contentes com a escolha de moradia que fizeram, e vivam ali momentos únicos.</p>
  </div>
  <div style="display:grid;grid-template-columns:1fr 1fr;gap:56px;max-width:1100px;margin:0 auto;">
    <div class="r d1" style="text-align:center;">
      <div style="height:130px;display:flex;align-items:center;justify-content:center;margin-bottom:32px;">
        <img src="https://datastore.com.br/wp-content/uploads/2025/05/projeto-mentes.png" alt="Mentes Saudáveis & Lares Felizes" style="max-height:130px;max-width:100%;object-fit:contain;">
      </div>
      <p style="font-weight:400;font-size:16px;line-height:1.75;color:var(--silver);margin-bottom:28px;">Desenvolvido por Augusto Cury com curadoria de Marcus Araujo, especialmente para o setor imobiliário brasileiro.</p>
      <a href="https://api.whatsapp.com/send/?phone=5519983830418&text=Ol%C3%A1%2C+gostaria+de+mais+info%21&app_absent=0" style="display:inline-flex;align-items:center;gap:8px;font-weight:700;font-size:14px;color:#0A0A0A;background:var(--olive);padding:13px 24px;border-radius:var(--r);text-decoration:none;">Solicite Executivo →</a>
    </div>
    <div class="r d2" style="text-align:center;">
      <div style="height:130px;display:flex;align-items:center;justify-content:center;margin-bottom:32px;">
        <img src="https://datastore.com.br/wp-content/uploads/2025/05/biosphere.png" alt="Biosphere Essence by C. Reymond" style="max-height:130px;max-width:100%;object-fit:contain;">
      </div>
      <p style="font-weight:400;font-size:16px;line-height:1.75;color:var(--silver);margin-bottom:28px;">Com a assinatura e o lifestyle do ator, empresário e produtor Cauã Reymond num conceito de moradia desenvolvido com a curadoria de Marcus Araujo.</p>
      <a href="https://api.whatsapp.com/send/?phone=5519983830418&text=Ol%C3%A1%2C+gostaria+de+mais+info%21&app_absent=0" style="display:inline-flex;align-items:center;gap:8px;font-weight:700;font-size:14px;color:#0A0A0A;background:var(--olive);padding:13px 24px;border-radius:var(--r);text-decoration:none;">Solicite Executivo →</a>
    </div>
    <!-- NOVO: Faro Imobiliário — Rodrigo Faro -->
    <div class="r d3" style="text-align:center;">
      <div style="height:130px;display:flex;align-items:center;justify-content:center;margin-bottom:32px;">
        <img src="https://datastore.com.br/staging/wp-content/uploads/2026/08/faro_imob_branco.png" alt="Faro Imobiliário" style="max-height:130px;max-width:100%;object-fit:contain;">
      </div>
      <h3 style="font-weight:700;font-size:18px;color:var(--pure);margin-bottom:8px;">Faro Imobiliário</h3>
      <div style="font-weight:400;font-size:13px;color:#888;margin-bottom:16px;letter-spacing:0.02em;">Rodrigo Faro · Curadoria de Marcus Araujo</div>
      <p style="font-weight:400;font-size:16px;line-height:1.75;color:var(--silver);margin-bottom:28px;">Um projeto que conecta a força de comunicação de Rodrigo Faro à inteligência e à curadoria imobiliária de Marcus Araujo, criando conceitos e experiências capazes de aproximar empreendimentos das pessoas.</p>
      <a href="https://api.whatsapp.com/send/?phone=5519983830418&text=Ol%C3%A1%2C+gostaria+de+mais+info%21&app_absent=0" style="display:inline-flex;align-items:center;gap:8px;font-weight:700;font-size:14px;color:#0A0A0A;background:var(--olive);padding:13px 24px;border-radius:var(--r);text-decoration:none;">Solicite Executivo →</a>
    </div>
    <!-- NOVO: A Arte de Morar — Romero Britto — AGUARDANDO CONFIRMAÇÃO DO MARCUS -->
    <div class="r d4" style="text-align:center;">
      <div style="height:130px;display:flex;align-items:center;justify-content:center;margin-bottom:32px;">
        <img src="https://datastore.com.br/staging/wp-content/uploads/2026/08/romero_britto_branco.png" alt="A Arte de Morar — Romero Britto" style="max-height:130px;max-width:100%;object-fit:contain;">
      </div>
      <h3 style="font-weight:700;font-size:18px;color:var(--pure);margin-bottom:8px;">A Arte de Morar</h3>
      <div style="font-weight:400;font-size:13px;color:#888;margin-bottom:16px;letter-spacing:0.02em;">Romero Britto · Curadoria de Marcus Araujo</div>
      <p style="font-weight:400;font-size:16px;line-height:1.75;color:var(--silver);margin-bottom:28px;">Um projeto que aproxima arte e mercado imobiliário, levando o universo criativo e a assinatura de Romero Britto a empreendimentos desenvolvidos sob a curadoria de Marcus Araujo.</p>
      <a href="https://api.whatsapp.com/send/?phone=5519983830418&text=Ol%C3%A1%2C+gostaria+de+mais+info%21&app_absent=0" style="display:inline-flex;align-items:center;gap:8px;font-weight:700;font-size:14px;color:#0A0A0A;background:var(--olive);padding:13px 24px;border-radius:var(--r);text-decoration:none;">Solicite Executivo →</a>
    </div>
  </div>
</section>

<section style="background:var(--black);padding:80px 60px;display:grid;grid-template-columns:1fr 1fr;gap:72px;align-items:center;">
  <div class="r"><h2 style="font-weight:700;font-size:clamp(26px,3.5vw,48px);line-height:0.96;letter-spacing:-0.05em;color:var(--pure);">Tem uma ideia<br>para o mercado?<br><span style="font-weight:300;color:var(--mist)">Vamos criar juntos.</span></h2></div>
  <div class="r d2"><p style="font-weight:400;font-size:16px;line-height:1.72;color:var(--silver);margin-bottom:36px;">A Datastore está aberta a co-criar projetos que gerem valor real para o mercado imobiliário. Fale com a gente.</p><div style="display:flex;gap:10px;flex-wrap:wrap;"><a href="https://wa.me/5519983830418" class="btn-wpp"><svg width="15" height="15" viewBox="0 0 24 24" fill="currentColor"><path d="M17.472 14.382c-.297-.149-1.758-.867-2.03-.967-.273-.099-.471-.148-.67.15-.197.297-.767.966-.94 1.164-.173.199-.347.223-.644.075-.297-.15-1.255-.463-2.39-1.475-.883-.788-1.48-1.761-1.653-2.059-.173-.297-.018-.458.13-.606.134-.133.298-.347.446-.52.149-.174.198-.298.298-.497.099-.198.05-.371-.025-.52-.075-.149-.669-1.612-.916-2.207-.242-.579-.487-.5-.669-.51a5.48 5.48 0 00-.57-.01c-.198 0-.52.074-.792.372-.272.297-1.04 1.016-1.04 2.479s1.065 2.875 1.213 3.074c.149.198 2.096 3.2 5.077 4.487.709.306 1.262.489 1.694.625.712.227 1.36.195 1.871.118.571-.085 1.758-.719 2.006-1.413.248-.694.248-1.289.173-1.413-.074-.124-.272-.198-.57-.347z"/></svg>WhatsApp</a><a href="tel:+551935157399" class="btn-outline">(19) 3515-7399</a></div></div>
</section>

<?php dts_blog_roll( 'projetos', -1, 'News sobre Projetos Especiais' ); ?>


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
