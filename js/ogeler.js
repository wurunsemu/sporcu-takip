// Besin öğesi listesi ve beslenme analizi. Tarayıcıda, yükleyicide ve testte aynı dosya çalışır.
// Yalnız öğe adları ve hesap burada; besin değerleri özel E-Tablodan gelir.
(function (kok) {
  'use strict';
  // [BeBiS sırası, ad, birim, grup]. Kayıtlar bu sırayla saklanır: liste değişirse Besin-Yukle yeniden çalıştırılmalı.
  const OGELER = [
    [5, 'Diyet lifi', 'g', 'Karbonhidrat ve yağ'], [49, 'Sakkaroz', 'g', 'Karbonhidrat ve yağ'], [101, 'Doymuş yağ asitleri', 'g', 'Karbonhidrat ve yağ'], [110, 'Tekli doymamış yağ asitleri', 'g', 'Karbonhidrat ve yağ'],
    [126, 'Çoklu doymamış yağ asitleri', 'g', 'Karbonhidrat ve yağ'], [113, 'Linoleik asit', 'g', 'Karbonhidrat ve yağ'], [114, 'Alfa-linolenik asit', 'g', 'Karbonhidrat ve yağ'], [187, 'Omega 3 (toplam)', 'g', 'Karbonhidrat ve yağ'], [131, 'Kolesterol', 'mg', 'Karbonhidrat ve yağ'],
    [9, 'A vitamini', 'µg', 'Vitaminler'], [12, 'D vitamini', 'µg', 'Vitaminler'], [13, 'E vitamini', 'mg', 'Vitaminler'], [15, 'K vitamini', 'µg', 'Vitaminler'], [16, 'Tiamin (B1)', 'mg', 'Vitaminler'], [17, 'Riboflavin (B2)', 'mg', 'Vitaminler'],
    [19, 'Niasin eşdeğeri (B3)', 'mg', 'Vitaminler'], [20, 'Pantotenik asit (B5)', 'mg', 'Vitaminler'], [21, 'B6 vitamini', 'mg', 'Vitaminler'], [22, 'Biotin', 'µg', 'Vitaminler'], [24, 'Folat', 'µg', 'Vitaminler'], [26, 'B12 vitamini', 'µg', 'Vitaminler'], [27, 'C vitamini', 'mg', 'Vitaminler'],
    [28, 'Sodyum', 'mg', 'Mineraller'], [29, 'Potasyum', 'mg', 'Mineraller'], [30, 'Kalsiyum', 'mg', 'Mineraller'], [31, 'Magnezyum', 'mg', 'Mineraller'], [32, 'Fosfor', 'mg', 'Mineraller'], [35, 'Demir', 'mg', 'Mineraller'], [36, 'Çinko', 'mg', 'Mineraller'], [37, 'Bakır', 'mg', 'Mineraller'], [38, 'Manganez', 'mg', 'Mineraller'], [40, 'İyot', 'µg', 'Mineraller']
  ].map(([i, ad, birim, grup]) => ({ i, ad, birim, grup }));
  const NIASIN = OGELER.findIndex(o => o.i === 19), SODYUM = OGELER.findIndex(o => o.i === 28);

  // Saklama biçimi: "3.2;;0.14" — boş = değer bilinmiyor (sıfır DEĞİL)
  const yaz = d => d.map(v => v === null || v === undefined || !Number.isFinite(v) || v < 0 ? '' : String(Number(Number(v).toPrecision(3)))).join(';');
  const coz = m => { const p = String(m || '').split(';'); return OGELER.map((_, i) => p[i] === undefined || p[i] === '' ? null : Number(p[i])); };

  // Referans kimliği cinsiyet + başlangıç yaşıdır (K18, E14 …)
  function referansSec(referanslar, cinsiyet, yas) {
    if (yas === null || yas === undefined || !cinsiyet) return null;
    return referanslar.filter(r => r.id[0] === cinsiyet && Number(r.id.slice(1)) <= yas).sort((a, b) => Number(b.id.slice(1)) - Number(a.id.slice(1)))[0] || null;
  }

  /**
   * Seçilen günlerin beslenme analizi.
   * ogunler: panel kayıtları · mikro: {kod: "…"} · esleme: {besin adı: kod}
   * Değeri bilinmeyen besin sıfır sayılmaz; "kapsam", o öğe için değeri bilinen besinlerin enerjideki payıdır.
   */
  function analiz({ ogunler, gunler, mikro, esleme = {}, eksikGunler = false }) {
    const say = v => Number(v) || 0, cozuk = {};
    const deger = kod => cozuk[kod] || (cozuk[kod] = coz(mikro[kod]));
    const hepsi = gunler.map(t => ({ t, o: ogunler.filter(x => x.Tarih === t) })).filter(g => g.o.length);
    const alinan = hepsi.filter(g => eksikGunler || g.o.length >= 3), n = alinan.length;
    const top = OGELER.map(() => 0), kap = OGELER.map(() => 0), kaynak = OGELER.map(() => ({})), eslesmeyen = {};
    const mak = { kcal: 0, protein: 0, kh: 0, yag: 0 }, eKaynak = {};
    let besinKcal = 0;
    const gunluk = alinan.map(g => {
      const m = { t: g.t, n: g.o.length, kcal: 0, protein: 0, kh: 0, yag: 0, oge: OGELER.map(() => null) };
      g.o.forEach(o => {
        m.kcal += say(o.Kcal); m.protein += say(o.Protein); m.kh += say(o.KH); m.yag += say(o.Yag);
        (o.Besinler || []).forEach(b => {
          const kod = mikro[b.kod] !== undefined ? b.kod : esleme[b.ad], d = kod && mikro[kod] !== undefined ? deger(kod) : null, kc = say(b.kcal);
          besinKcal += kc; eKaynak[b.ad] = (eKaynak[b.ad] || 0) + kc;
          if (!d) { const e = eslesmeyen[b.ad] = eslesmeyen[b.ad] || { ad: b.ad, kez: 0, kcal: 0 }; e.kez++; e.kcal += kc; return; }
          d.forEach((v, i) => {
            if (v === null) return;
            const x = v * say(b.g) / 100;
            m.oge[i] = (m.oge[i] || 0) + x; top[i] += x; kap[i] += kc; kaynak[i][b.ad] = (kaynak[i][b.ad] || 0) + x;
          });
        });
      });
      ['kcal', 'protein', 'kh', 'yag'].forEach(k => { mak[k] += m[k]; });
      return m;
    });
    const or = v => n ? v / n : null, sirala = k => Object.entries(k).filter(x => x[1] > 0).sort((a, b) => b[1] - a[1]).slice(0, 3);
    const eslesmeyenler = Object.values(eslesmeyen).sort((a, b) => b.kcal - a.kcal);
    const e = { kcal: or(mak.kcal), protein: or(mak.protein), kh: or(mak.kh), yag: or(mak.yag) }, yuzde = (g, k) => e.kcal ? g * k / e.kcal * 100 : null;
    return {
      gun: n, kayitliGun: hepsi.length, gunluk, ort: e, enerjiPay: { protein: yuzde(e.protein, 4), kh: yuzde(e.kh, 4), yag: yuzde(e.yag, 9) }, enerjiKaynak: sirala(eKaynak), eslesmeyenler,
      kapsam: besinKcal ? 1 - eslesmeyenler.reduce((t, x) => t + x.kcal, 0) / besinKcal : 0,
      ogeler: OGELER.map((o, i) => ({ ...o, sira: i, ort: n && kap[i] > 0 ? top[i] / n : null, kapsam: besinKcal ? kap[i] / besinKcal : 0, kaynaklar: sirala(kaynak[i]).map(([ad, v]) => [ad, v / top[i]]) }))
    };
  }
  /**
   * Referansla karşılaştırma. Kapsam %80'in altındaysa gerçek alım bilinenden yüksektir: "yetersiz" denmez.
   * Sınırlar: %67 altı düşük, %133 üstü yüksek. Niasin referansı 1000 kcal içindir.
   */
  function karsila(oge, referans, kcal) {
    const ham = referans ? referans.degerler[oge.sira] : null, ref = ham && oge.sira === NIASIN ? ham * (kcal || 0) / 1000 : ham;
    const yuzde = ref && oge.ort !== null ? oge.ort / ref * 100 : null, eksik = oge.kapsam < .8;
    let durum = '';
    if (oge.ort === null) durum = 'veri';
    else if (yuzde === null) durum = '';
    else if (oge.sira === SODYUM) durum = 'bilgi';          // terle kayıp kişiye göre değişir
    else if (yuzde < 67) durum = eksik ? 'veri' : 'dusuk';
    else durum = yuzde > 133 ? 'yuksek' : 'yeterli';
    return { ref: ref || null, yuzde, eksik, durum };
  }
  const O = { OGELER, yaz, coz, referansSec, analiz, karsila };
  if (typeof module !== 'undefined' && module.exports) module.exports = O; else kok.Ogeler = O;
})(typeof self !== 'undefined' ? self : this);
