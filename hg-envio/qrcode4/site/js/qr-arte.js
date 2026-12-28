/* =====================================================================
   PD · QR COM A IDENTIDADE DO CLIENTE  (window.QRArte)
   O cliente sobe o logo como tiver (PNG, JPG, SVG, PDF). O motor:
     1) lê o arquivo e separa o desenho do fundo;
     2) tira a cor da marca (escurecida até o celular ler) e um tom claro;
     3) gera os estilos que fazem sentido para aquele logo:
        silhueta  — o QR dentro do contorno do logo, o resto desenhado em pontos (só se o logo tem área cheia)
        reticula  — o logo inteiro por baixo, o código no miolo de cada módulo
        centro    — QR na cor da marca com o logo no meio
        selo      — QR na cor da marca com o logo numa faixa embaixo (bom para logo comprido)
     4) LÊ cada resultado em 3 tamanhos e só entrega o que leu sempre.
   Uso: const logo = await QRArte.carregar(file);  const lista = await QRArte.gerar(texto, logo);
        lista = [{ id, nome, canvas, le, png() }]
   Depende de: qrcode-generator (window.qrcode) e jsQR (window.jsQR) — carregados sob demanda se faltarem.
   ===================================================================== */
(function(){
'use strict';
const BASE = (document.currentScript && document.currentScript.src || '').replace(/[^/]*$/, '');
const carregaJs = (src, ok) => ok() ? Promise.resolve() : new Promise((res, rej) => { const s = document.createElement('script'); s.src = src; s.onload = res; s.onerror = () => rej(new Error('Não consegui carregar ' + src)); document.head.appendChild(s); });
const libs = () => Promise.all([
  carregaJs(BASE + 'vendor/qrcode-generator-1.4.4.js', () => window.qrcode),
  carregaJs(BASE + 'vendor/jsQR-1.4.0.js', () => window.jsQR)
]);
const tela = (w, h) => { const c = document.createElement('canvas'); c.width = Math.max(1, Math.round(w)); c.height = Math.max(1, Math.round(h || w)); return c; };
const lum = (r, g, b) => (0.299 * r + 0.587 * g + 0.114 * b) / 255;
const hex = ([r, g, b]) => '#' + [r, g, b].map(v => Math.max(0, Math.min(255, Math.round(v))).toString(16).padStart(2, '0')).join('');
const mistura = (a, b, t) => a.map((v, i) => v + (b[i] - v) * t);

// ------------------------------------------------------------------ 1) arquivo -> canvas
async function carregar(arq){
  const tipo = (arq.type || '').toLowerCase(), nome = (arq.name || '').toLowerCase();
  if (tipo === 'application/pdf' || nome.endsWith('.pdf')) return dePdf(arq);
  const url = URL.createObjectURL(arq);
  try {
    const im = await new Promise((ok, no) => { const i = new Image(); i.onload = () => ok(i); i.onerror = () => no(new Error('Não consegui ler essa imagem.')); i.src = url; });
    let w = im.naturalWidth || 1000, h = im.naturalHeight || 1000;
    const k = 1000 / Math.max(w, h); w *= k; h *= k;   // vetor sem tamanho e imagem grande: tudo em 1000 px no lado maior
    const c = tela(w, h); c.getContext('2d').drawImage(im, 0, 0, c.width, c.height); return c;
  } finally { URL.revokeObjectURL(url); }
}
async function carregarUrl(url){
  const im = await new Promise((ok, no) => { const i = new Image(); i.crossOrigin = 'anonymous'; i.onload = () => ok(i); i.onerror = () => no(new Error('Não consegui abrir o logo.')); i.src = url; });
  let w = im.naturalWidth || 1000, h = im.naturalHeight || 1000; const k = 1000 / Math.max(w, h); w *= k; h *= k;
  const c = tela(w, h); c.getContext('2d').drawImage(im, 0, 0, c.width, c.height); return c;
}
async function dePdf(arq){
  await carregaJs('https://cdnjs.cloudflare.com/ajax/libs/pdf.js/3.11.174/pdf.min.js', () => window.pdfjsLib);
  pdfjsLib.GlobalWorkerOptions.workerSrc = 'https://cdnjs.cloudflare.com/ajax/libs/pdf.js/3.11.174/pdf.worker.min.js';
  const doc = await pdfjsLib.getDocument({ data: new Uint8Array(await arq.arrayBuffer()) }).promise;
  const pg = await doc.getPage(1), v0 = pg.getViewport({ scale: 1 }), k = 1000 / Math.max(v0.width, v0.height), v = pg.getViewport({ scale: k });
  const c = tela(v.width, v.height); await pg.render({ canvasContext: c.getContext('2d'), viewport: v, background: 'rgba(0,0,0,0)' }).promise;
  return aparaCanvas(c);
}

// ------------------------------------------------------------------ 2) desenho, fundo e cores
function analisar(src){
  const W = src.width, H = src.height, d = src.getContext('2d').getImageData(0, 0, W, H).data;
  let transp = 0; for (let i = 3; i < d.length; i += 16) if (d[i] < 200) transp++;
  const temAlfa = transp > d.length / 16 * 0.05;
  // cor do fundo: média dos cantos (quando não há transparência)
  const cantos = [[0, 0], [W - 1, 0], [0, H - 1], [W - 1, H - 1]].map(([x, y]) => { const i = (y * W + x) * 4; return [d[i], d[i + 1], d[i + 2]]; });
  const fundo = [0, 1, 2].map(j => cantos.reduce((a, c) => a + c[j], 0) / 4);
  const tinta = new Uint8Array(W * H);
  for (let p = 0, i = 0; p < W * H; p++, i += 4) {
    if (temAlfa) tinta[p] = d[i + 3] > 110 ? 1 : 0;
    else { const dist = Math.abs(d[i] - fundo[0]) + Math.abs(d[i + 1] - fundo[1]) + Math.abs(d[i + 2] - fundo[2]); tinta[p] = dist > 70 ? 1 : 0; }
  }
  // caixa do desenho
  let x0 = W, y0 = H, x1 = -1, y1 = -1;
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) if (tinta[y * W + x]) { if (x < x0) x0 = x; if (x > x1) x1 = x; if (y < y0) y0 = y; if (y > y1) y1 = y; }
  if (x1 < 0) throw new Error('Não encontrei desenho nesse arquivo.');
  // cor da marca: a mais frequente entre as cores "de tinta" (quantizada), dando peso à saturação
  const hist = new Map();
  for (let y = y0; y <= y1; y += 2) for (let x = x0; x <= x1; x += 2) { const p = y * W + x; if (!tinta[p]) continue; const i = p * 4; const r = d[i], g = d[i + 1], b = d[i + 2];
    const k = (r >> 4) << 8 | (g >> 4) << 4 | (b >> 4); const s = Math.max(r, g, b) - Math.min(r, g, b);
    const e = hist.get(k) || { n: 0, r: 0, g: 0, b: 0, s: 0 }; e.n++; e.r += r; e.g += g; e.b += b; e.s += s; hist.set(k, e); }
  let melhor = null, nota = -1;
  for (const e of hist.values()) { const sat = e.s / e.n / 255; const v = e.n * (1 + 1.5 * sat); if (v > nota) { nota = v; melhor = e; } }
  let cor = melhor ? [melhor.r / melhor.n, melhor.g / melhor.n, melhor.b / melhor.n] : [11, 12, 11];
  const original = cor.slice();
  const l = lum(...cor) || 0.001; if (l > 0.8) cor = [11, 12, 11]; else if (l > 0.32) cor = cor.map(v => v * 0.32 / l);   // o leitor precisa de contraste: escurece mantendo o tom
  const clara = lum(...original) > 0.8 ? mistura(cor, [255, 255, 255], 0.78) : mistura(original, [255, 255, 255], lum(...original) > 0.75 ? 0.2 : 0.72);
  // recorte do desenho (fundo transparente), com folga pequena
  const bw = x1 - x0 + 1, bh = y1 - y0 + 1, rec = tela(bw, bh), rx = rec.getContext('2d'), out = rx.createImageData(bw, bh);
  const mk = new Uint8Array(bw * bh);
  for (let y = 0; y < bh; y++) for (let x = 0; x < bw; x++) { const p = (y + y0) * W + x + x0, q = y * bw + x; mk[q] = tinta[p]; const i = p * 4, o = q * 4; out.data[o] = d[i]; out.data[o + 1] = d[i + 1]; out.data[o + 2] = d[i + 2]; out.data[o + 3] = tinta[p] ? (temAlfa ? d[i + 3] : 255) : 0; }
  const claro = lum(...original) > 0.8;
  if (claro) { for (let i = 0; i < out.data.length; i += 4) { out.data[i] = cor[0]; out.data[i + 1] = cor[1]; out.data[i + 2] = cor[2]; } }
  rx.putImageData(out, 0, 0);
  return { img: rec, mask: mk, w: bw, h: bh, cor: hex(cor), corRgb: cor, clara: hex(clara), original: hex(original) };
}
function aparaCanvas(c){ return c; }

// máscara cheia (tapa os buracos internos: o "p" vira parte do círculo) em grade reduzida
function cheia(A, G){
  const k = G / Math.max(A.w, A.h), gw = Math.max(1, Math.round(A.w * k)), gh = Math.max(1, Math.round(A.h * k));
  const m = new Uint8Array(gw * gh);
  for (let y = 0; y < gh; y++) for (let x = 0; x < gw; x++) { let n = 0, t = 0; const sx = Math.floor(x / k), sy = Math.floor(y / k), ex = Math.min(A.w, Math.floor((x + 1) / k)), ey = Math.min(A.h, Math.floor((y + 1) / k));
    for (let yy = sy; yy < Math.max(ey, sy + 1); yy++) for (let xx = sx; xx < Math.max(ex, sx + 1); xx++) { t++; n += A.mask[yy * A.w + xx]; } m[y * gw + x] = n / Math.max(1, t) > 0.35 ? 1 : 0; }
  const fora = new Uint8Array(gw * gh), pilha = [];
  for (let x = 0; x < gw; x++) { pilha.push(x, (gh - 1) * gw + x); } for (let y = 0; y < gh; y++) { pilha.push(y * gw, y * gw + gw - 1); }
  while (pilha.length) { const p = pilha.pop(); if (fora[p] || m[p]) continue; fora[p] = 1; const x = p % gw, y = (p / gw) | 0; if (x > 0) pilha.push(p - 1); if (x < gw - 1) pilha.push(p + 1); if (y > 0) pilha.push(p - gw); if (y < gh - 1) pilha.push(p + gw); }
  const f = new Uint8Array(gw * gh); for (let p = 0; p < gw * gh; p++) f[p] = fora[p] ? 0 : 1;
  return { f, tinta: m, gw, gh, k };
}
function maiorQuadrado(f, gw, gh){
  const dp = new Uint16Array(gw * gh); let best = 0, bx = 0, by = 0;
  for (let y = 0; y < gh; y++) for (let x = 0; x < gw; x++) { const p = y * gw + x; if (!f[p]) continue; dp[p] = (x && y) ? 1 + Math.min(dp[p - 1], dp[p - gw], dp[p - gw - 1]) : 1; if (dp[p] > best) { best = dp[p]; bx = x - best + 1; by = y - best + 1; } }
  return { s: best, x: bx, y: by };
}

// ------------------------------------------------------------------ 3) a matriz do QR e os padrões fixos
const ALINHA = [[], [], [6, 18], [6, 22], [6, 26], [6, 30], [6, 34], [6, 22, 38], [6, 24, 42], [6, 26, 46], [6, 28, 50], [6, 30, 54], [6, 32, 58], [6, 34, 62], [6, 26, 46, 66], [6, 26, 48, 70]];
function matriz(texto){
  const q = qrcode(0, 'H'); q.addData(texto); q.make();
  const N = q.getModuleCount(), v = (N - 17) / 4, M = new Uint8Array(N * N), F = new Uint8Array(N * N);
  for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) M[y * N + x] = q.isDark(y, x) ? 1 : 0;
  const marca = (x, y) => { if (x >= 0 && y >= 0 && x < N && y < N) F[y * N + x] = 1; };
  for (let y = 0; y < 9; y++) for (let x = 0; x < 9; x++) { marca(x, y); marca(N - 1 - x, y); marca(x, N - 1 - y); }
  for (let i = 0; i < N; i++) { marca(i, 6); marca(6, i); }
  const pos = ALINHA[v] || [];
  for (const ay of pos) for (const ax of pos) { if ((ax < 9 && ay < 9) || (ax > N - 10 && ay < 9) || (ax < 9 && ay > N - 10)) continue; for (let dy = -2; dy <= 2; dy++) for (let dx = -2; dx <= 2; dx++) marca(ax + dx, ay + dy); }
  if (v >= 7) for (let i = 0; i < 6; i++) for (let j = 0; j < 3; j++) { marca(i, N - 11 + j); marca(N - 11 + j, i); }
  return { N, M, F, escuro: (x, y) => M[y * N + x] === 1, fixo: (x, y) => F[y * N + x] === 1, localizador: (x, y) => (x < 7 && y < 7) || (x > N - 8 && y < 7) || (x < 7 && y > N - 8) };
}
function localizadores(x, Q, C, ox, oy, cor){
  for (const [fx, fy] of [[0, 0], [Q.N - 7, 0], [0, Q.N - 7]]) { const X = ox + fx * C, Y = oy + fy * C;
    x.fillStyle = '#fff'; x.fillRect(X - C, Y - C, 9 * C, 9 * C);
    x.fillStyle = cor; x.beginPath(); x.roundRect(X, Y, 7 * C, 7 * C, C * 2); x.fill();
    x.fillStyle = '#fff'; x.beginPath(); x.roundRect(X + C, Y + C, 5 * C, 5 * C, C * 1.4); x.fill();
    x.fillStyle = cor; x.beginPath(); x.roundRect(X + 2 * C, Y + 2 * C, 3 * C, 3 * C, C); x.fill(); }
}
const modulo = (x, X, Y, C, cor) => { x.fillStyle = cor; x.beginPath(); x.roundRect(X - .25, Y - .25, C + .5, C + .5, C * .3); x.fill(); };
const ponto = (x, cx, cy, r, cor) => { x.fillStyle = cor; x.beginPath(); x.arc(cx, cy, r, 0, 7); x.fill(); };
const contem = (W, H, w, h) => { const k = Math.min(W / w, H / h); return [w * k, h * k]; };

// ------------------------------------------------------------------ estilos
function silhueta(Q, A, C){
  const G = 200, m = cheia(A, G), sq = maiorQuadrado(m.f, m.gw, m.gh);
  if (sq.s < 0.34 * Math.max(m.gw, m.gh)) return null;          // logo fino demais para conter o QR
  const gap = 1, mod = sq.s / (Q.N + 2 * gap);                    // tamanho do módulo na grade da máscara
  const cols = Math.ceil(m.gw / mod), rows = Math.ceil(m.gh / mod);
  const qx = Math.round(sq.x / mod) + gap, qy = Math.round(sq.y / mod) + gap;
  const pad = 2, c = tela((cols + 2 * pad) * C, (rows + 2 * pad) * C), x = c.getContext('2d');
  x.fillStyle = '#fff'; x.fillRect(0, 0, c.width, c.height);
  const amo = tela(m.gw, m.gh), ax = amo.getContext('2d'); ax.drawImage(A.img, 0, 0, m.gw, m.gh); const ad = ax.getImageData(0, 0, m.gw, m.gh).data;
  const corEm = (gx, gy) => { const X = Math.min(m.gw - 1, Math.max(0, Math.floor((gx + .5) * mod))), Y = Math.min(m.gh - 1, Math.max(0, Math.floor((gy + .5) * mod))), i = (Y * m.gw + X) * 4; if (ad[i + 3] < 100) return A.cor; const r = ad[i], g = ad[i + 1], b = ad[i + 2]; return lum(r, g, b) > 0.78 ? A.cor : hex([r, g, b]); };
  let seed = 11; const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  const em = (gx, gy, arr) => { const X = Math.min(m.gw - 1, Math.max(0, Math.floor((gx + .5) * mod))), Y = Math.min(m.gh - 1, Math.max(0, Math.floor((gy + .5) * mod))); return arr[Y * m.gw + X]; };
  for (let gy = 0; gy < rows; gy++) for (let gx = 0; gx < cols; gx++) {
    const nq = gx >= qx - gap && gx < qx + Q.N + gap && gy >= qy - gap && gy < qy + Q.N + gap; if (nq) continue;
    const cx = (gx + pad + .5) * C, cy = (gy + pad + .5) * C;
    if (em(gx, gy, m.tinta)) { if (rnd() < .62) ponto(x, cx, cy, C * .46, corEm(gx, gy)); }
    else if (em(gx, gy, m.f)) { if (rnd() < .55) ponto(x, cx, cy, C * .42, A.clara); }
  }
  const ox = (qx + pad) * C, oy = (qy + pad) * C;
  for (let y = 0; y < Q.N; y++) for (let k = 0; k < Q.N; k++) if (!Q.localizador(k, y) && Q.escuro(k, y)) modulo(x, ox + k * C, oy + y * C, C, A.cor);
  localizadores(x, Q, C, ox, oy, A.cor);
  c._qr = Q.N * C; return c;
}
function reticula(Q, A, C){
  const Z = 4, T = Q.N + 2 * Z, c = tela(T * C), x = c.getContext('2d'); x.fillStyle = '#fff'; x.fillRect(0, 0, c.width, c.height);
  const area = Q.N * C, o = tela(area), ox = o.getContext('2d'); ox.fillStyle = '#fff'; ox.fillRect(0, 0, area, area);
  const [lw, lh] = contem(area * .92, area * .92, A.w, A.h); ox.drawImage(A.img, (area - lw) / 2, (area - lh) / 2, lw, lh);
  const d = ox.getImageData(0, 0, area, area), a = d.data; for (let i = 0; i < a.length; i += 4) for (let j = 0; j < 3; j++) a[i + j] = 40 + a[i + j] * (196 / 255); ox.putImageData(d, 0, 0);
  x.drawImage(o, Z * C, Z * C);
  const t = C * .4, m = (C - t) / 2;
  for (let y = 0; y < Q.N; y++) for (let k = 0; k < Q.N; k++) { const X = (k + Z) * C, Y = (y + Z) * C, dk = Q.escuro(k, y);
    if (Q.fixo(k, y)) { x.fillStyle = dk ? A.cor : '#fff'; x.fillRect(X, Y, C, C); continue; }
    x.fillStyle = dk ? A.cor : '#fff'; x.fillRect(X + m, Y + m, t, t); }
  localizadores(x, Q, C, Z * C, Z * C, A.cor);
  c._qr = Q.N * C; return c;
}
function centro(Q, A, C){
  const Z = 4, T = Q.N + 2 * Z, c = tela(T * C), x = c.getContext('2d'); x.fillStyle = '#fff'; x.fillRect(0, 0, c.width, c.height);
  const lado = Q.N * .30, [lw, lh] = contem(lado, lado * .62, A.w, A.h);   // em módulos
  const bw = Math.ceil(lw) + 2, bh = Math.ceil(lh) + 2, bx = Math.floor((Q.N - bw) / 2), by = Math.floor((Q.N - bh) / 2);
  for (let y = 0; y < Q.N; y++) for (let k = 0; k < Q.N; k++) { if (Q.localizador(k, y) || !Q.escuro(k, y)) continue; if (k >= bx && k < bx + bw && y >= by && y < by + bh) continue;
    modulo(x, (k + Z) * C, (y + Z) * C, C, A.cor); }
  x.drawImage(A.img, (Z + bx + (bw - lw) / 2) * C, (Z + by + (bh - lh) / 2) * C, lw * C, lh * C);
  localizadores(x, Q, C, Z * C, Z * C, A.cor);
  c._qr = Q.N * C; return c;
}
function selo(Q, A, C){
  const Z = 3, T = Q.N + 2 * Z, faixa = Math.round(T * .3), c = tela((T + 2) * C, (T + faixa + 2) * C), x = c.getContext('2d');
  x.fillStyle = '#fff'; x.fillRect(0, 0, c.width, c.height);
  x.strokeStyle = A.cor; x.lineWidth = C * .7; x.beginPath(); x.roundRect(C * .6, C * .6, c.width - C * 1.2, c.height - C * 1.2, C * 2.4); x.stroke();
  const ox = (Z + 1) * C, oy = (Z + 1) * C;
  for (let y = 0; y < Q.N; y++) for (let k = 0; k < Q.N; k++) { if (Q.localizador(k, y) || !Q.escuro(k, y)) continue; modulo(x, ox + k * C, oy + y * C, C, A.cor); }
  localizadores(x, Q, C, ox, oy, A.cor);
  const fy = (T + 1) * C, [lw, lh] = contem((T - 4) * C, (faixa - 2.4) * C, A.w, A.h);
  x.drawImage(A.img, (c.width - lw) / 2, fy + (faixa * C - lh) / 2 - C * .4, lw, lh);
  c._qr = Q.N * C; return c;
}
// clássico: preto no branco, quadrado puro (lê em qualquer câmera, até a mais velha); invertido: branco no preto
function classico(Q, A, C, inverte){
  const Z = 4, T = Q.N + 2 * Z, c = tela(T * C), x = c.getContext('2d'), fundo = inverte ? '#0B0C0B' : '#FFFFFF', tinta = inverte ? '#FFFFFF' : '#0B0C0B';
  x.fillStyle = fundo; x.fillRect(0, 0, c.width, c.height); x.fillStyle = tinta;
  for (let y = 0; y < Q.N; y++) for (let k = 0; k < Q.N; k++) if (Q.escuro(k, y)) x.fillRect((k + Z) * C, (y + Z) * C, C, C);
  c._qr = Q.N * C; c._inv = !!inverte; c._Q = Q; c._Z = Z; c._C = C; return c;
}

// ------------------------------------------------------------------ 4) conferência de leitura
function le(c, texto){
  const INV = c._inv ? 'invertFirst' : 'dontInvert';
  for (const w of [Math.min(c.width, 1400), 640, 300]) {
    const k = w / c.width, t = tela(w, c.height * k), x = t.getContext('2d'); x.imageSmoothingQuality = 'high'; x.drawImage(c, 0, 0, t.width, t.height);
    const d = x.getImageData(0, 0, t.width, t.height), r = jsQR(d.data, t.width, t.height, { inversionAttempts: INV });
    if (!r || r.data !== texto) return false;
  }
  return true;
}

// folga de impressão por estilo (quanto mais arte, maior o QR precisa ser)
const ESTILOS = [
  ['classico', 'Clássico preto', 1.0, (Q, A, C) => classico(Q, A, C, false)],
  ['invertido', 'Preto invertido', 1.15, (Q, A, C) => classico(Q, A, C, true)],
  ['silhueta', 'Contorno do logo', 1.5, silhueta],
  ['reticula', 'Logo por baixo', 1.5, reticula],
  ['centro', 'Logo no meio', 1.3, centro],
  ['selo', 'Selo com logo', 1.3, selo]
];
// largura mínima da PEÇA inteira (cm) para ler a uma distância (m): lado do QR >= distância / 10, com a folga do estilo
const minimo = (c, fator, distM) => Math.ceil(distM * 10 * fator * (c.width / (c._qr || c.width)) * 2) / 2;
async function gerar(texto, logo, opcoes){
  await libs();
  const A = logo ? analisar(logo) : null, Q = matriz(texto), C = (opcoes && opcoes.modulo) || 24, so = opcoes && opcoes.so;
  const out = [];
  for (const [id, nome, fator, fn] of ESTILOS) {
    if (so && so !== id) continue;
    if (!A && !['classico', 'invertido'].includes(id)) continue;
    let c = null; try { c = fn(Q, A, C); } catch(e){ c = null; } if (!c) continue;
    out.push({ id, nome, canvas: c, le: (opcoes && opcoes.ler === false) ? null : le(c, texto), fator, folder: minimo(c, fator, 0.3), cartaz: minimo(c, fator, 1), placa: minimo(c, fator, 3),
      png: () => new Promise(ok => c.toBlob(ok, 'image/png')),
      jpg: () => c.toDataURL('image/jpeg', 0.95),
      svg: () => {
        const W = c.width, H = c.height;
        if (c._Q) { const Q = c._Q, Z = c._Z, K = c._C, inv = c._inv; let d = '';
          for (let y = 0; y < Q.N; y++) for (let k = 0; k < Q.N; k++) if (Q.escuro(k, y)) d += 'M' + (k + Z) + ' ' + (y + Z) + 'h1v1h-1z';
          const T = Q.N + 2 * Z;
          return '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ' + T + ' ' + T + '" width="' + W + '" height="' + H + '" shape-rendering="crispEdges"><rect width="' + T + '" height="' + T + '" fill="' + (inv ? '#0B0C0B' : '#FFFFFF') + '"/><path d="' + d + '" fill="' + (inv ? '#FFFFFF' : '#0B0C0B') + '"/></svg>'; }
        return '<svg xmlns="http://www.w3.org/2000/svg" xmlns:xlink="http://www.w3.org/1999/xlink" viewBox="0 0 ' + W + ' ' + H + '" width="' + W + '" height="' + H + '"><image width="' + W + '" height="' + H + '" xlink:href="' + c.toDataURL('image/png') + '"/></svg>'; } });
  }
  return { cor: A ? A.cor : '#0B0C0B', clara: A ? A.clara : '#E8E6DF', estilos: out };
}
// um estilo só, em alta (para baixar e imprimir)
async function desenhar(texto, logo, id, modulo){
  // o mesmo estilo pode falhar na leitura num tamanho e passar noutro: tenta do pedido para baixo
  const tam = [modulo || 40, 32, 24, 16, 10].filter((v, i, a) => v <= (modulo || 40) && a.indexOf(v) === i); let ult = null;
  for (const m of tam) { const r = await gerar(texto, logo, { so: id, modulo: m }); const e = r.estilos[0]; if (e) { ult = e; if (e.le) return e; } }
  return ult; }
window.QRArte = { carregar, carregarUrl, analisar, gerar, desenhar, le, ESTILOS };
})();

;(function(){if(window.__pdMedir)return;var s=document.createElement('script');s.src='https://sd.sergioduh.com/medir/pd-medir.js';s.defer=true;(document.head||document.documentElement).appendChild(s)})();
