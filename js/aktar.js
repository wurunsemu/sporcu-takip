// Antrenman dosyası okuyucu: TCX (Polar Flow, Huawei ve çoğu saat) ve Polar Flow CSV.
// Dosya telefondan çıkmaz; yalnız özet (süre, nabız, bölgeler) gönderilir. DOM kullanmaz, testte de çalışır.
(function (kok) {
  'use strict';
  const H = typeof module !== 'undefined' && module.exports ? require('./hesap.js') : kok.Hesap;

  const ikili = n => String(n).padStart(2, '0');
  function yerel(ms) {
    const d = new Date(ms);
    return { Tarih: H.bugun(d), Saat: ikili(d.getHours()) + ':' + ikili(d.getMinutes()) };
  }
  // Aynı dosya ikinci kez yüklenirse yeni kayıt açılmasın
  const ref = (bas, dk) => 'dosya:' + bas + ':' + dk;

  function ozet(ornek, hrMaks) {
    const hr = ornek.filter(o => o.hr >= 30 && o.hr <= 240);
    if (!hr.length) return {};
    const o = { OrtNabiz: Math.round(H.ort(hr.map(x => x.hr))), MaksNabiz: hr.reduce((m, x) => Math.max(m, x.hr), 0) };
    if (hrMaks) H.bolgeSureleri(hr, hrMaks).forEach((v, i) => { o['Z' + (i + 1)] = v; });
    return o;
  }

  function tcx(metin, hrMaks) {
    const etiket = (s, ad) => { const m = s.match(new RegExp('<(?:\\w+:)?' + ad + '\\b[^>]*>([^<]*)<')); return m ? m[1].trim() : null; };
    const aktiviteler = metin.match(/<(?:\w+:)?Activity\b[\s\S]*?<\/(?:\w+:)?Activity>/g) || [];
    if (!aktiviteler.length) throw new Error('Dosyada antrenman bulunamadı');
    return aktiviteler.map(a => {
      let sn = 0, kcal = 0, bas = null;
      const ornek = [];
      (a.match(/<(?:\w+:)?Lap\b[\s\S]*?<\/(?:\w+:)?Lap>/g) || []).forEach(l => {
        const ust = l.split(/<(?:\w+:)?Track\b/)[0];          // nokta içindeki aynı adlı etiketlerle karışmasın
        sn += Number(etiket(ust, 'TotalTimeSeconds')) || 0;
        kcal += Number(etiket(ust, 'Calories')) || 0;
        const st = l.match(/StartTime="([^"]+)"/);
        if (st && bas === null) bas = Date.parse(st[1]);
        (l.match(/<(?:\w+:)?Trackpoint\b[\s\S]*?<\/(?:\w+:)?Trackpoint>/g) || []).forEach(p => {
          const t = Date.parse(etiket(p, 'Time')), h = p.match(/HeartRateBpm\b[^>]*>\s*<(?:\w+:)?Value>(\d+)/);
          if (Number.isFinite(t) && h) ornek.push({ t: t / 1000, hr: Number(h[1]) });
        });
      });
      if (bas === null || !Number.isFinite(bas)) bas = Date.parse(etiket(a, 'Id'));
      if (!Number.isFinite(bas)) throw new Error('Başlangıç zamanı okunamadı');
      if (!sn && ornek.length > 1) sn = ornek[ornek.length - 1].t - ornek[0].t;
      const dk = Math.round(sn / 60);
      if (dk < 1) throw new Error('Süre okunamadı');
      const k = Object.assign({}, yerel(bas), { SureDk: dk, Kaynak: 'dosya', DisRef: ref(new Date(bas).toISOString().slice(0, 16), dk) }, ozet(ornek, hrMaks));
      if (kcal) k.Kcal = kcal;
      return k;
    });
  }

  // Polar Flow CSV: 1-2. satır özet, 3. satır örnek başlıkları (Sample rate, Time, HR (bpm), …)
  function polarCsv(metin, hrMaks) {
    const s = metin.replace(/^\uFEFF/, '').split(/\r?\n/).map(x => x.split(','));
    const b = s[0].map(x => x.trim()), d = s[1] || [], al = ad => { const i = b.indexOf(ad); return i < 0 ? '' : String(d[i] || '').trim(); };
    const tm = al('Date').match(/^(\d{1,2})[-./](\d{1,2})[-./](\d{4})$/), iso = al('Date').match(/^(\d{4})-(\d{2})-(\d{2})$/);
    const Tarih = iso ? iso[0] : tm ? `${tm[3]}-${ikili(tm[2])}-${ikili(tm[1])}` : null;
    const sn = x => { const p = String(x).split(':').map(Number); return p.length === 3 && p.every(Number.isFinite) ? p[0] * 3600 + p[1] * 60 + p[2] : null; };
    const dk = Math.round((sn(al('Duration')) || 0) / 60);
    if (!Tarih || dk < 1) throw new Error('Polar CSV biçimi tanınmadı');
    const b2 = (s[2] || []).map(x => x.trim()), it = b2.indexOf('Time'), ih = b2.indexOf('HR (bpm)');
    const ornek = it < 0 || ih < 0 ? [] : s.slice(3).map(r => ({ t: sn(r[it]), hr: Number(r[ih]) })).filter(x => x.t !== null && x.hr);
    const Saat = al('Start time').slice(0, 5).padStart(5, '0');
    const k = Object.assign({ Tarih, Saat, SureDk: dk, Kaynak: 'dosya', DisRef: ref(Tarih + 'T' + Saat, dk) }, ozet(ornek, hrMaks));
    if (!k.OrtNabiz && Number(al('Average heart rate (bpm)'))) k.OrtNabiz = Number(al('Average heart rate (bpm)'));
    if (Number(al('Calories'))) k.Kcal = Number(al('Calories'));
    return [k];
  }

  function oku(metin, hrMaks) {
    if (/<(?:\w+:)?TrainingCenterDatabase/.test(metin)) return tcx(metin, hrMaks);
    if (/^\uFEFF?Name,Sport,Date/.test(metin)) return polarCsv(metin, hrMaks);
    throw new Error('Desteklenen dosyalar: TCX ve Polar Flow CSV');
  }
  const A = { oku };
  if (typeof module !== 'undefined' && module.exports) module.exports = A; else kok.Aktar = A;
})(typeof self !== 'undefined' ? self : this);
