// Açık / koyu tema. Seçim yapılmadıysa telefonun ya da bilgisayarın ayarı izlenir. <head> içinde yüklenir ki sayfa yanıp sönmesin.
const Tema = (() => {
  const A = 'st_tema', mq = matchMedia('(prefers-color-scheme: dark)');
  const secim = () => { try { return localStorage.getItem(A); } catch (e) { return null; } };
  const simdi = () => secim() || (mq.matches ? 'koyu' : 'acik');
  function uygula() {
    const t = simdi(), m = document.querySelector('meta[name=theme-color]');
    document.documentElement.dataset.tema = t;
    if (m) m.content = t === 'koyu' ? '#0d1b1f' : '#f4f7f7';
    document.querySelectorAll('.tema').forEach(b => { b.textContent = t === 'koyu' ? '☀️' : '🌙'; b.title = t === 'koyu' ? 'Açık temaya geç' : 'Koyu temaya geç'; b.setAttribute('aria-label', b.title); });
  }
  mq.addEventListener('change', uygula);
  document.addEventListener('DOMContentLoaded', uygula);
  document.addEventListener('click', e => { if (e.target.closest('.tema')) { try { localStorage.setItem(A, simdi() === 'koyu' ? 'acik' : 'koyu'); } catch (h) {} uygula(); } });
  uygula();
  return { uygula };
})();
