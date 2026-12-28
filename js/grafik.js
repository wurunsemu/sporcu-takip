// Tek serilik küçük grafikler (çizgi / çubuk). Her grafikte değer balonu ve veri tablosu vardır.
/** veri: [{t:'yyyy-MM-dd', v:sayı|null}] · bant: [alt, üst] ya da null · sifir: eksen 0'dan başlasın
 *  eksen: [alt, üst, adım] sabit eksen · esik: [değer] kesik çizgi · dar: küçük kart · tek günlük kayıt da çizilir */
function grafik(o) {
  const v = o.veri, var_ = v.filter(x => x.v !== null);
  const sonK = var_[var_.length - 1];
  const bas = `<div class="grafb"><h2>${esc(o.baslik)} <span class="sol" style="font-weight:400">${esc(o.birim)}</span></h2>${sonK ? `<div><b>${sayi(sonK.v, o.ondalik || 0)}</b> <span class="sol">${gunAy(sonK.t)}</span></div>` : ''}</div>`;
  if (var_.length < (o.en || 1)) return `<div class="k">${bas}<p class="bos">Bu dönemde kayıt yok.</p></div>`;
  const G = o.dar ? 300 : 560, Y = o.dar ? 150 : 170, sl = 44, sg = 10, ust = 12, alt = 24, gw = G - sl - sg, gh = Y - ust - alt;
  const hepsi = var_.map(x => x.v).concat(o.bant || [], o.esik || []);
  let mn = o.tur === 'cubuk' || o.sifir ? 0 : Math.min(...hepsi), mx = Math.max(...hepsi);
  if (mx === mn) { mx += 1; if (mn) mn -= 1; }
  const ham = (mx - mn) / 3, us = 10 ** Math.floor(Math.log10(ham)), adim = o.eksen ? o.eksen[2] : [1, 2, 2.5, 5, 10].map(k => k * us).find(k => k >= ham);
  mn = Math.floor(mn / adim) * adim; mx = Math.ceil(mx / adim) * adim;
  if (o.eksen) { mn = o.eksen[0]; mx = o.eksen[1]; }
  const w = gw / v.length, X = i => sl + w * (i + .5), YY = d => ust + gh - (d - mn) / (mx - mn) * gh;
  let s = '';
  for (let k = mn; k <= mx + adim / 1e6; k += adim) s += `<line x1="${sl}" x2="${G - sg}" y1="${YY(k)}" y2="${YY(k)}" class="iz-c"/><text x="${sl - 7}" y="${YY(k) + 4}" text-anchor="end">${sayi(k, adim < 1 ? 1 : 0)}</text>`;
  if (o.bant) { const y1 = YY(o.bant[1]), y2 = YY(o.bant[0]); s += `<rect x="${sl}" y="${y1}" width="${gw}" height="${Math.max(2, y2 - y1)}" class="bant"/>`; }
  (o.esik || []).forEach(e => { s += `<line x1="${sl}" x2="${G - sg}" y1="${YY(e)}" y2="${YY(e)}" class="esik"/>`; });
  const her = Math.ceil(v.length / (o.dar ? 4 : 7));
  v.forEach((x, i) => { if ((v.length - 1 - i) % her === 0) s += `<text x="${X(i)}" y="${Y - 6}" text-anchor="${i === v.length - 1 && w < 40 ? 'end' : 'middle'}">${gunAy(x.t)}</text>`; });
  if (o.tur === 'cubuk') {
    const b = Math.min(24, Math.max(2, w - 2));
    v.forEach((x, i) => { if (x.v) { const y = YY(x.v), h = YY(mn) - y, r = Math.min(4, h, b / 2); s += `<path class="cubuk" d="M${X(i) - b / 2},${YY(mn)}v${-(h - r)}q0,${-r} ${r},${-r}h${b - 2 * r}q${r},0 ${r},${r}v${h - r}z"/>`; } });
  } else {
    // Boş günler çizgiyi böler: 3 günden uzun boşluk düz çizgiyle kapatılmaz
    let d = '', once = null;
    v.forEach((x, i) => { if (x.v === null) return; d += (once === null || H.gunNo(x.t) - H.gunNo(v[once].t) > (o.bosluk || 3) ? 'M' : 'L') + X(i) + ',' + YY(x.v); once = i; });
    s += `<path class="cizgi" d="${d}"/>`;
    if (var_.length <= 20) v.forEach((x, i) => { if (x.v !== null) s += `<circle class="nokta" cx="${X(i)}" cy="${YY(x.v)}" r="4"/>`; });
  }
  v.forEach((x, i) => { s += `<rect class="hedef" x="${sl + w * i}" y="${ust}" width="${w}" height="${gh}" data-b="${gunAy(x.t)}: ${x.v === null ? 'kayıt yok' : sayi(x.v, o.ondalik || 0) + ' ' + esc(o.birim)}"/>`; });
  return `<div class="k graf">${bas}<svg viewBox="0 0 ${G} ${Y}" role="img" aria-label="${esc(o.baslik)} grafiği">${s}</svg>${o.not ? `<p class="sol">${esc(o.not)}</p>` : ''}
    <details class="yazma"><summary>Tablo</summary><div class="tk"><table><thead><tr><th>Gün</th><th>${esc(o.birim)}</th></tr></thead><tbody>${var_.slice().reverse().map(x => `<tr><td>${gunAy(x.t)}</td><td>${sayi(x.v, o.ondalik || 0)}</td></tr>`).join('')}</tbody></table></div></details></div>`;
}
document.addEventListener('pointerover', e => {
  const h = e.target.closest && e.target.closest('.hedef'), b = $('balon');
  if (!b) return;
  if (!h) { b.hidden = true; return; }
  const r = h.getBoundingClientRect();
  b.textContent = h.dataset.b; b.hidden = false;
  b.style.left = Math.min(innerWidth - b.offsetWidth - 8, Math.max(8, r.left + r.width / 2 - b.offsetWidth / 2)) + 'px';
  b.style.top = Math.max(8, r.top - b.offsetHeight - 4) + 'px';
});
