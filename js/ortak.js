// İki ekranın ortak yardımcıları
const $ = id => document.getElementById(id);
const esc = v => String(v === null || v === undefined ? '' : v).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const sayi = (v, b = 0) => v === null || v === undefined || v === '' || !Number.isFinite(Number(v)) ? '–' : Number(v).toLocaleString('tr-TR', { maximumFractionDigits: b });
const gunAy = t => { const [, a, g] = String(t).split('-').map(Number); return g + ' ' + ['Oca', 'Şub', 'Mar', 'Nis', 'May', 'Haz', 'Tem', 'Ağu', 'Eyl', 'Eki', 'Kas', 'Ara'][a - 1]; };
const saatDk = dk => dk ? Math.floor(dk / 60) + ' sa ' + Math.round(dk % 60) + ' dk' : '–';
const YEREL = ['localhost', '127.0.0.1'].includes(location.hostname);
const API = YEREL ? '/api' : AYAR.API;   // yerel deneme gerçek veriye hiç bağlanmaz
async function istek(govde) {
  if (!API) throw new Error('Uygulama henüz sunucuya bağlanmadı (js/ayar.js)');
  let r;
  try { r = await fetch(API, { method: 'POST', headers: { 'Content-Type': 'text/plain;charset=utf-8' }, body: JSON.stringify(govde) }); }
  catch (e) { throw new Error('Bağlantı kurulamadı. Girdiğiniz bilgiler ekranda duruyor, tekrar deneyin.'); }
  if (!r.ok) throw new Error('Sunucu yanıt vermedi (' + r.status + ')');
  const j = await r.json().catch(() => { throw new Error('Sunucu yanıtı okunamadı'); });
  if (!j.ok) { const h = new Error(String(j.hata || 'İşlem yapılamadı').replace(/\b(Sabah|Once|Sonra)?Kilo\b/g, (_, o) => ({ Sabah: 'Sabah vücut ağırlığı', Once: 'Önceki vücut ağırlığı', Sonra: 'Sonraki vücut ağırlığı' }[o] || 'Vücut ağırlığı'))); h.oturum = j.oturum; throw h; }
  return j;
}
let bildirimZ;
function bildir(m, hata) {
  const b = $('bildirim');
  b.textContent = m; b.className = 'bildirim ac' + (hata ? ' hata' : '');
  clearTimeout(bildirimZ); bildirimZ = setTimeout(() => { b.className = 'bildirim'; }, hata ? 6000 : 3000);
}
// Düğmeyi iş bitene kadar kilitler: çift dokunuşta iki kayıt oluşmasın
async function calis(dugme, is) {
  if (dugme) { if (dugme.disabled) return; dugme.disabled = true; dugme.setAttribute('aria-busy', 'true'); }
  try { return await is(); }
  catch (e) { bildir(e.message, true); if (e.oturum) cikis(); }
  finally { if (dugme) { dugme.disabled = false; dugme.removeAttribute('aria-busy'); } }
}
