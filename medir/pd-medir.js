/* Pontodot — medição dos sites próprios. UM arquivo para todos os sites.
 * 1) Contador da casa: sem cookie e sem guardar IP, conta toda visita (inclusive de quem não aceita cookies).
 * 2) Google Analytics e Pixel da Meta: só depois do aceite, com aviso discreto onde o site ainda não tinha. */
(function () {
  'use strict';
  if (window.__pdMedir || navigator.webdriver) return;
  window.__pdMedir = 1;

  var host = location.hostname.replace(/^www\./, '');
  var COLETA = 'https://sd.sergioduh.com/pd-medir.php';
  var PX = '1623018029577518';
  var PONTODOT = 'G-1WRZ2WEHTH', CATUM = 'G-8CRP0HXKVE';
  // aviso: este script mostra o aviso de cookies. espera: o site já tem o aviso dele (chave do aceite).
  var SITES = {
    'sergioduh.com':     {},                                     // GA4 e Pixel o próprio site carrega
    'pontodot.com.br':   { ga: PONTODOT, espera: 'pd_consent' },
    'pontodot.dev':      { ga: PONTODOT, espera: 'pd_consent' },
    'pontodot.app':      { ga: PONTODOT, px: PX, aviso: 1 },
    'pontodot.ai':       { ga: PONTODOT, aviso: 1 },
    'catum.world':       { ga: CATUM, px: PX, aviso: 1 },
    'catum.store':       { ga: CATUM, px: PX, aviso: 1 },
    'catum.work':        { ga: CATUM, px: PX, aviso: 1 },
    'qrcode4.fun':       { ga: 'G-JXECFRJLF8', aviso: 1 },
    'stratesign.com.br': { ga: 'G-7YMC35TLLT', aviso: 1 }
  };
  var S = SITES[host];
  if (!S) return;

  function ler(k) { try { return localStorage.getItem(k) || ''; } catch (e) { return ''; } }
  function gravar(k, v) { try { localStorage.setItem(k, v); } catch (e) {} }

  /* ---------- contador ---------- */
  var id = (window.crypto && crypto.randomUUID) ? crypto.randomUUID() :
    'xxxxxxxx-xxxx-4xxx-8xxx-xxxxxxxxxxxx'.replace(/x/g, function () { return (Math.random() * 16 | 0).toString(16); });
  var visivel = 0, desde = 0, mexeu = 0, acao = '', mandado = '';
  var q = new URLSearchParams(location.search), ref = '';
  try { var h = new URL(document.referrer).hostname.replace(/^www\./, ''); if (h !== host) ref = h; } catch (e) {}
  var origem = q.get('utm_source') || (q.get('fbclid') ? 'meta' : q.get('gclid') ? 'google-ads' : ref);
  var campanha = [q.get('utm_medium'), q.get('utm_campaign')].filter(Boolean).join(' / ');

  function segundos() { return Math.round((visivel + (desde ? Date.now() - desde : 0)) / 1000); }
  function enviar(primeiro) {
    var d = { i: id, s: host };
    if (primeiro) { d.p = location.pathname; d.r = origem || ''; d.c = campanha; }
    else { d.u = 1; d.t = segundos(); d.x = mexeu; d.a = acao; var marca = d.t + '|' + d.x + '|' + d.a; if (marca === mandado) return; mandado = marca; }
    var corpo = JSON.stringify(d);
    try {
      if (navigator.sendBeacon && navigator.sendBeacon(COLETA, corpo)) return;
      fetch(COLETA, { method: 'POST', body: corpo, mode: 'no-cors', keepalive: true });
    } catch (e) {}
  }
  var comecou = false;
  function comecar() {
    if (comecou || document.visibilityState !== 'visible') return;
    comecou = true; desde = Date.now(); enviar(true);
    setTimeout(function () { enviar(false); }, 6000);
    setTimeout(function () { enviar(false); }, 30000);
  }
  document.addEventListener('visibilitychange', function () {
    if (document.visibilityState === 'visible') { if (!comecou) comecar(); else if (!desde) desde = Date.now(); return; }
    if (desde) { visivel += Date.now() - desde; desde = 0; }
    if (comecou) enviar(false);
  });
  addEventListener('pagehide', function () { if (comecou) enviar(false); });
  ['pointerdown', 'keydown', 'touchstart', 'wheel'].forEach(function (ev) {
    addEventListener(ev, function () { mexeu = 1; }, { passive: true, once: true });
  });
  comecar();

  /* ---------- Google Analytics e Pixel (só com aceite) ---------- */
  var ligado = false;
  function ligar() {
    if (ligado) return; ligado = true;
    window.dataLayer = window.dataLayer || [];
    if (S.ga) {
      window.gtag = window.gtag || function () { window.dataLayer.push(arguments); };
      window.gtag('js', new Date());
      window.gtag('config', S.ga, { linker: { domains: ['pontodot.ai', 'pontodot.com.br', 'pontodot.dev', 'pontodot.app', 'catum.world', 'catum.store', 'catum.work'] } });
      var s = document.createElement('script'); s.async = true; s.src = 'https://www.googletagmanager.com/gtag/js?id=' + S.ga; document.head.appendChild(s);
    }
    if (S.px && !window.fbq) {
      !function (f, b, e, v, n, t, a) { if (f.fbq) return; n = f.fbq = function () { n.callMethod ? n.callMethod.apply(n, arguments) : n.queue.push(arguments); }; if (!f._fbq) f._fbq = n; n.push = n; n.loaded = !0; n.version = '2.0'; n.queue = []; t = b.createElement(e); t.async = !0; t.src = v; a = b.getElementsByTagName(e)[0]; a.parentNode.insertBefore(t, a); }(window, document, 'script', 'https://connect.facebook.net/en_US/fbevents.js');
      window.fbq('init', S.px); window.fbq('track', 'PageView');
    }
  }

  /* ---------- eventos: WhatsApp, formulário, Gigi ---------- */
  var NOMES = { lead: 'generate_lead', contact: 'contato_whatsapp', viewcontent: 'view_content' };
  function evento(nome) { if (ligado && S.ga && window.gtag) window.gtag('event', NOMES[nome] || nome); }
  addEventListener('click', function (e) {
    var a = e.target && e.target.closest && e.target.closest('a[href]');
    if (!a || !/wa\.me\/|api\.whatsapp\.com|^whatsapp:/i.test(a.getAttribute('href'))) return;
    acao = 'whatsapp'; enviar(false);
    if (S.ga) evento('contact');
    if (S.px && S.aviso && ligado && window.fbq) window.fbq('track', 'Contact');
  }, true);
  addEventListener('submit', function () {
    acao = acao || 'formulario'; enviar(false); if (S.ga) evento('formulario_enviado');
  }, true);
  function pegarMeta() {
    if (!S.ga) return;
    var antes = window.pdMeta;
    if (antes && antes.__pd) return;
    window.pdMeta = function (nome) { evento(String(nome).toLowerCase()); if (antes) return antes.apply(this, arguments); if (window.fbq) window.fbq('track', nome); };
    window.pdMeta.__pd = 1;
  }
  pegarMeta(); addEventListener('load', pegarMeta);

  /* ---------- aceite ---------- */
  var TXT = {
    pt: ['Usamos cookies de medição para entender as visitas.', 'Aceitar', 'Recusar'],
    en: ['We use measurement cookies to understand visits.', 'Accept', 'Decline'],
    es: ['Usamos cookies de medición para entender las visitas.', 'Aceptar', 'Rechazar'],
    fr: ['Nous utilisons des cookies de mesure pour comprendre les visites.', 'Accepter', 'Refuser'],
    ar: ['نستخدم ملفات تعريف الارتباط للقياس لفهم الزيارات.', 'قبول', 'رفض']
  };
  function aviso() {
    if (document.getElementById('pdMedirAviso')) return;
    var l = (document.documentElement.lang || navigator.language || 'pt').slice(0, 2), t = TXT[l] || TXT.en;
    var b = document.createElement('div'); b.id = 'pdMedirAviso'; b.setAttribute('role', 'region'); b.setAttribute('aria-label', t[0]);
    if (l === 'ar') b.dir = 'rtl';
    b.style.cssText = 'position:fixed;left:12px;bottom:calc(12px + env(safe-area-inset-bottom,0px));z-index:2147483000;box-sizing:border-box;max-width:min(330px,calc(100vw - 96px));background:#111;color:#f4f2ee;border:1px solid rgba(255,255,255,.14);border-radius:12px;padding:12px 14px;font:13px/1.45 system-ui,-apple-system,Segoe UI,Roboto,sans-serif;box-shadow:0 10px 30px rgba(0,0,0,.28)';
    var p = document.createElement('p'); p.textContent = t[0]; p.style.cssText = 'margin:0 0 9px;text-wrap:pretty'; b.appendChild(p);
    [['granted', t[1], 'background:#f4f2ee;color:#111;border:1px solid #f4f2ee'], ['denied', t[2], 'background:transparent;color:#f4f2ee;border:1px solid rgba(255,255,255,.3)']].forEach(function (o) {
      var bt = document.createElement('button'); bt.type = 'button'; bt.textContent = o[1];
      bt.style.cssText = o[2] + ';border-radius:8px;padding:6px 14px;margin-inline-end:8px;font:inherit;cursor:pointer';
      bt.onclick = function () { gravar('pd_consent', o[0]); b.remove(); if (o[0] === 'granted') ligar(); };
      b.appendChild(bt);
    });
    document.body.appendChild(b);
  }
  function aceito(k) { return ler(k).replace(/"/g, '') === 'granted'; }
  if (S.aviso) {
    if (aceito('pd_consent')) ligar();
    else if (!ler('pd_consent')) { if (document.body) setTimeout(aviso, 1200); else addEventListener('DOMContentLoaded', function () { setTimeout(aviso, 1200); }); }
  } else if (S.espera) {
    if (aceito(S.espera)) ligar();
    addEventListener('click', function (e) {
      var v = e.target && e.target.getAttribute && e.target.getAttribute('data-v');
      if (v === 'granted') ligar();
    }, true);
  }
})();
