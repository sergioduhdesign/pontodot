/* Miniatura: troca o endereço de uma imagem pelo mesmo desenho no tamanho em que ela aparece (mini.php).
   Vídeo, PDF, data:, blob: e imagem de fora passam intactos. Se a miniatura falhar, o próprio mini.php devolve a original. */
window.pdMini = function (u, w) {
  if (!u || !/^https?:$/.test(location.protocol) || /^(localhost|127\.)/.test(location.hostname)) return u || '';
  var s = String(u);
  if (/^(data|blob):/.test(s) || !/\.(png|jpe?g|webp)(\?|$)/i.test(s)) return s;
  var nosso = s.indexOf('https://ibkflplbraltewsjjsqm.supabase.co/storage/v1/object/public/') === 0;
  var local = s.replace(/^https:\/\/(sd\.sergioduh\.com|pontodot\.ai)(?=\/)/, '').replace(/^(?!https?:|\/)/, '/');
  if (!nosso && !/^\/(avatares|avatars|assets|uploads)\//.test(local)) return s;
  return '/mini.php?w=' + (w || 96) + '&u=' + encodeURIComponent(nosso ? s : local);
};
