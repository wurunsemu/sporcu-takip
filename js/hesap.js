// Sporcu Takip — hesap çekirdeği. Saf fonksiyonlar; tarayıcıda ve testte aynı dosya çalışır.
(function (kok) {
  'use strict';

  const GUN_MS = 86400000;
  const say = v => {
    if (v === null || v === undefined || v === '') return null;
    const n = Number(String(v).replace(',', '.'));
    return Number.isFinite(n) ? n : null;
  };
  const yuvarla = (v, b = 0) => v === null || v === undefined || !Number.isFinite(v) ? null : Math.round(v * 10 ** b) / 10 ** b;
  const topla = a => a.reduce((x, y) => x + y, 0);
  const ort = a => a.length ? topla(a) / a.length : null;
  const ss = a => {
    if (a.length < 2) return null;
    const m = ort(a);
    return Math.sqrt(topla(a.map(x => (x - m) ** 2)) / (a.length - 1));
  };
  const gunNo = t => Math.round(Date.parse(String(t).slice(0, 10) + 'T00:00:00Z') / GUN_MS);
  const gunEkle = (t, n) => new Date((gunNo(t) + n) * GUN_MS).toISOString().slice(0, 10);
  // Yerel takvim günü (UTC'ye çevirmek gece yarısından sonra bir gün geriye kaydırır)
  const bugun = (d = new Date()) => [d.getFullYear(), String(d.getMonth() + 1).padStart(2, '0'), String(d.getDate()).padStart(2, '0')].join('-');
  const aralik = (son, n) => Array.from({ length: n }, (_, i) => gunEkle(son, i - n + 1));
  const yas = (dogum, tarih) => {
    if (!dogum) return null;
    const [y, a, g] = String(dogum).split('-').map(Number), [y2, a2, g2] = tarih.split('-').map(Number);
    if (!y) return null;
    return y2 - y - (a2 < a || (a2 === a && g2 < g) ? 1 : 0);
  };

  // ── Antrenman yükü ─────────────────────────────────────────
  function srpe(a) {
    const r = say(a.RPE), d = say(a.SureDk);
    return r === null || d === null ? null : r * d;
  }
  // Edwards TRIMP: bölge numarası × bölgede geçen dakika
  function trimp(a) {
    const z = [1, 2, 3, 4, 5].map(i => say(a['Z' + i]));
    return z.every(x => x === null) ? null : yuvarla(topla(z.map((x, i) => (x || 0) * (i + 1))), 0);
  }
  function gunlukYuk(antrenmanlar, tarihler) {
    const m = {};
    antrenmanlar.forEach(a => { const s = srpe(a); if (s !== null) m[a.Tarih] = (m[a.Tarih] || 0) + s; });
    return tarihler.map(t => m[t] || 0);
  }
  /**
   * 7 günlük yük, 28 günlük haftalık ortalama, oran, monotonluk.
   * Oran ancak ilk kayıttan bu yana 28 gün geçtiyse verilir: kısa geçmişte
   * payda eksik kalır ve oran yapay olarak yükselir.
   */
  function yukOzeti(antrenmanlar, tarih) {
    const puanli = antrenmanlar.filter(a => srpe(a) !== null && a.Tarih <= tarih);
    const g7 = gunlukYuk(puanli, aralik(tarih, 7));
    const g28 = gunlukYuk(puanli, aralik(tarih, 28));
    const onceki = gunlukYuk(puanli, aralik(gunEkle(tarih, -7), 7));
    const akut = topla(g7), kronik = topla(g28) / 4;
    const ilk = puanli.map(a => a.Tarih).sort()[0];
    const gecmis = ilk ? gunNo(tarih) - gunNo(ilk) + 1 : 0;
    const sapma = ss(g7);
    const monotonluk = akut > 0 && sapma > 0 ? ort(g7) / sapma : null;
    return {
      akut, kronik: yuvarla(kronik), gecmis,
      oncekiHafta: topla(onceki),
      oran: gecmis >= 28 && kronik > 0 ? yuvarla(akut / kronik, 2) : null,
      monotonluk: yuvarla(monotonluk, 2),
      zorlanma: monotonluk ? yuvarla(akut * monotonluk) : null,
      puansiz: antrenmanlar.filter(a => a.Tarih <= tarih && a.Tarih > gunEkle(tarih, -7) && say(a.RPE) === null).length
    };
  }

  // ── Kişisel taban çizgisi ──────────────────────────────────
  /**
   * Son 7 günün ortalamasını, ondan önceki 28 günün ortalamasıyla karşılaştırır.
   * İki pencere çakışmaz; yoksa son hafta kendi tabanını da çeker.
   * log=true: HRV gibi çarpık dağılan ölçümler için.
   */
  function tabanSapmasi(kayitlar, alan, tarih, log) {
    const d = kayitlar.map(k => ({ g: gunNo(k.Tarih), v: say(k[alan]) }))
      .filter(x => x.v !== null && x.v > 0).map(x => ({ g: x.g, v: log ? Math.log(x.v) : x.v }));
    const s = gunNo(tarih);
    const son = d.filter(x => x.g > s - 7 && x.g <= s).map(x => x.v);
    const taban = d.filter(x => x.g > s - 35 && x.g <= s - 7).map(x => x.v);
    const geri = v => v === null ? null : log ? Math.exp(v) : v;
    if (son.length < 3 || taban.length < 10) {
      return { hazir: false, son: yuvarla(geri(ort(son)), 1), taban: yuvarla(geri(ort(taban)), 1), nSon: son.length, nTaban: taban.length, z: null };
    }
    const sd = ss(taban), fark = ort(son) - ort(taban);
    return {
      hazir: true, son: yuvarla(geri(ort(son)), 1), taban: yuvarla(geri(ort(taban)), 1),
      yuzde: yuvarla((geri(ort(son)) / geri(ort(taban)) - 1) * 100, 1),
      z: sd > 0 ? yuvarla(fark / sd, 2) : 0, nSon: son.length, nTaban: taban.length
    };
  }

  function hooper(g) {
    const v = ['Uyku', 'Yorgunluk', 'Stres', 'KasAgrisi'].map(k => say(g[k]));
    return v.some(x => x === null) ? null : topla(v);
  }

  // ── Beslenme ───────────────────────────────────────────────
  function gunBeslenme(ogunler, tarih) {
    const o = ogunler.filter(x => x.Tarih === tarih);
    const t = k => topla(o.map(x => say(x[k]) || 0));
    return { n: o.length, kcal: yuvarla(t('Kcal')), protein: yuvarla(t('Protein'), 1), kh: yuvarla(t('KH'), 1), yag: yuvarla(t('Yag'), 1), ogunler: o };
  }
  // Kaydı yarım kalmış günler ortalamayı düşürür; en az 3 öğün girilen günler sayılır.
  function beslenmeOrtalamasi(ogunler, tarih, gun = 7) {
    const g = aralik(tarih, gun).map(t => Object.assign({ tarih: t }, gunBeslenme(ogunler, t)));
    const tam = g.filter(x => x.n >= 3);
    const o = k => yuvarla(ort(tam.map(x => x[k])), k === 'kcal' ? 0 : 1);
    return { gunler: g, tamGun: tam.length, kayitliGun: g.filter(x => x.n).length, kcal: o('kcal'), protein: o('protein'), kh: o('kh'), yag: o('yag') };
  }
  function ffm(vucut) {
    if (!vucut) return null;
    const d = say(vucut.FFM); if (d) return d;
    const k = say(vucut.Kilo), y = say(vucut.YagYuzde);
    return k && y ? yuvarla(k * (1 - y / 100), 1) : null;
  }
  // Cihaz kalorisi brüttür; dinlenmede zaten harcanacak pay düşülür.
  function netEgzersizKcal(antrenmanlar, tarih, bmr) {
    const a = antrenmanlar.filter(x => x.Tarih === tarih);
    if (!a.length) return { kcal: 0, eksik: 0 };
    let k = 0, eksik = 0;
    a.forEach(x => {
      const b = say(x.Kcal), d = say(x.SureDk) || 0;
      if (b === null) { eksik++; return; }
      k += Math.max(0, b - (bmr || 0) / 1440 * d);
    });
    return { kcal: yuvarla(k), eksik };
  }
  /**
   * Enerji kullanılabilirliği = (alınan − egzersiz) / yağsız kütle.
   * Yalnız öğünleri tam ve bütün antrenmanlarında kalori bulunan günler girer.
   */
  function enerjiKullanilabilirligi(ogunler, antrenmanlar, vucut, tarih, gun = 7) {
    const f = ffm(vucut);
    if (!f) return { deger: null, gun: 0, neden: 'Yağsız kütle yok (Tanita ölçümü gerekli)' };
    const bmr = say(vucut.BMR) || 500 + 22 * f;
    const d = [];
    aralik(tarih, gun).forEach(t => {
      const b = gunBeslenme(ogunler, t);
      if (b.n < 3) return;
      const e = netEgzersizKcal(antrenmanlar, t, bmr);
      if (e.eksik) return;
      d.push((b.kcal - e.kcal) / f);
    });
    if (d.length < 3) return { deger: null, gun: d.length, neden: 'En az 3 tam gün gerekli (öğünler + antrenman kalorisi)' };
    return { deger: yuvarla(ort(d), 1), gun: d.length };
  }
  // Ter kaybı: (önce − sonra + içilen) ; 1 kg ≈ 1 L
  function ter(a) {
    const o = say(a.OnceKilo), s = say(a.SonraKilo), i = say(a.IcilenMl), d = say(a.SureDk);
    if (!o || !s || !d) return null;
    const kayip = o - s + (i || 0) / 1000;
    return {
      kayipL: yuvarla(kayip, 2), saatlikL: yuvarla(kayip / (d / 60), 2),
      yuzde: yuvarla((o - s) / o * 100, 1),
      telafiMl: Math.max(0, Math.round((o - s) * 1.25 * 1000 / 50) * 50)
    };
  }

  // ── Nabız bölgeleri ────────────────────────────────────────
  // %50-60-70-80-90 HRmaks (Polar'ın varsayılan bölgeleri)
  function bolgeler(hrMaks) {
    return [0.5, 0.6, 0.7, 0.8, 0.9].map((x, i) => ({ no: i + 1, alt: Math.round(hrMaks * x), ust: i === 4 ? hrMaks : Math.round(hrMaks * (x + 0.1)) - 1 }));
  }
  // ornekler: [{t: saniye, hr}] — 30 sn'den uzun boşluklar (sensör koptu) sayılmaz
  function bolgeSureleri(ornekler, hrMaks) {
    const z = [0, 0, 0, 0, 0];
    for (let i = 1; i < ornekler.length; i++) {
      const dt = ornekler[i].t - ornekler[i - 1].t;
      if (dt <= 0 || dt > 30) continue;
      const y = ornekler[i].hr / hrMaks;
      if (y < 0.5) continue;
      z[Math.min(4, Math.floor(y * 10 + 1e-9) - 5)] += dt;
    }
    return z.map(s => yuvarla(s / 60, 1));
  }
  // Ölçülmüş HRmaks yoksa Tanaka: 208 − 0,7 × yaş
  function hrMaks(sporcu, tarih) {
    const o = say(sporcu.HRmaks);
    if (o) return { deger: o, tahmin: false };
    const y = yas(sporcu.DogumTarihi, tarih);
    return y === null ? { deger: null, tahmin: true } : { deger: Math.round(208 - 0.7 * y), tahmin: true };
  }

  // ── HRV, VO₂maks, en yüksek nabız ──────────────────────────
  const pazartesi = t => gunEkle(t, -((new Date(gunNo(t) * GUN_MS).getUTCDay() + 6) % 7));
  // Haftalık özet: HRV her gün gerekmez, haftada tek giriş de çalışır. HRV geometrik ortalamadır (çarpık dağılır).
  function haftalikOzet(v, tarih, hafta = 12) {
    const bu = pazartesi(tarih);
    return Array.from({ length: hafta }, (_, i) => {
      const t = gunEkle(bu, -7 * (hafta - 1 - i)), son = gunEkle(t, 6), ic = r => r.Tarih >= t && r.Tarih <= son && r.Tarih <= tarih;
      const g = v.gunluk.filter(ic), al = k => g.map(r => say(r[k])).filter(x => x !== null && x > 0), h = al('HRV');
      const tam = aralik(son, 7).filter(q => q <= tarih).map(q => gunBeslenme(v.ogun, q)).filter(q => q.n >= 3);
      const y = v.antrenman.filter(ic).map(srpe).filter(x => x !== null);
      return { t, hrv: h.length ? yuvarla(Math.exp(ort(h.map(Math.log))), 1) : null, n: h.length, nabiz: yuvarla(ort(al('DinlenikNabiz')), 1), uykuDk: yuvarla(ort(al('UykuDk')), 0),
        hooper: yuvarla(ort(al('Hooper')), 1), kcal: tam.length ? yuvarla(ort(tam.map(q => q.kcal)), 0) : null, kh: tam.length ? yuvarla(ort(tam.map(q => q.kh)), 0) : null, tamGun: tam.length, yuk: y.length ? topla(y) : null };
    });
  }
  // Son HRV'li hafta, önceki haftaların ortalaması ± 1 SS ile karşılaştırılır (ln üzerinden; tek kötü hafta aralığı bozmaz); en az 4 önceki hafta gerekir
  function hrvDurumu(haftalar) {
    const l = haftalar.filter(h => h.hrv !== null);
    if (!l.length) return { durum: 'yok', son: null, onceki: 0 };
    const son = l[l.length - 1], o = l.slice(0, -1).map(h => h.hrv);
    if (o.length < 4) return { durum: 'az', son, onceki: o.length };
    const ln = o.map(Math.log), m = ort(ln), sd = ss(ln), alt = yuvarla(Math.exp(m - sd), 0), ust = yuvarla(Math.exp(m + sd), 0);
    return { durum: son.hrv < alt ? 'dusuk' : son.hrv > ust ? 'yuksek' : 'aralikta', son, onceki: o.length, alt, ust };
  }
  // Saha testi tahminleri (ECG Logger ile aynı formüller). cins: 'E' / 'K'. Eksik ya da sınır dışı girişte null.
  const VO2 = {
    nabizOrani: (cins, hrMaksDeger, hrDin) => (cins === 'E' ? 15.3 : 14.5) * hrMaksDeger / hrDin,                    // Uth 2004 / 2005
    mekik: (hiz, yasi) => { const a = yasi >= 18 ? 18 : yasi; return 31.025 + 3.238 * hiz - 3.248 * a + 0.1536 * hiz * a; },   // Léger 1988
    mekikHizi: seviye => 8.5 + 0.5 * (Math.floor(seviye) - 1),
    basamak: (cins, nabiz) => cins === 'E' ? 111.33 - 0.42 * nabiz : 65.81 - 0.1847 * nabiz,                         // McArdle 1972
    yuruyus: (agirlik, yasi, cins, dk, nabiz) => 132.853 - 0.0769 * agirlik * 2.20462 - 0.3877 * yasi + (cins === 'E' ? 6.315 : 0) - 3.2649 * dk - 0.1565 * nabiz   // Kline 1987
  };
  // Kayıtlarda görülen en yüksek nabız (antrenman ve test)
  function enYuksekNabiz(antrenman, testler) {
    const l = antrenman.map(a => ({ t: a.Tarih, v: say(a.MaksNabiz), k: 'antrenman' })).concat((testler || []).filter(q => q.Test === TEST_NABIZ).map(q => ({ t: q.Tarih, v: say(q.Deger), k: 'test' }))).filter(q => q.v !== null);
    return l.length ? l.reduce((a, b) => b.v > a.v ? b : a) : null;
  }
  const TEST_NABIZ = 'En yüksek nabız', TEST_HRV = 'HRV RMSSD (5 dk ölçüm)', TEST_HRR = 'Nabız toparlanması (60 sn)';

  // ── Günün hedefi ───────────────────────────────────────────
  function yukSinifi(dk, rpe) {
    if (!dk) return 'dinlenme';
    if (dk >= 240) return 'cokYuksek';
    if (dk >= 90 && (rpe === null || rpe >= 5)) return 'yuksek';
    if (dk >= 60) return 'orta';
    return 'hafif';
  }
  /** Elle yazılmış hedef her zaman önceliklidir; yoksa rehberin g/kg bandı kullanılır. */
  function gunHedefi(sporcu, rehber, kilo, antrenmanlar) {
    const dk = topla(antrenmanlar.map(a => say(a.SureDk) || 0));
    const rp = antrenmanlar.map(a => say(a.RPE)).filter(x => x !== null);
    const sinif = yukSinifi(dk, rp.length ? Math.max(...rp) : null);
    const kh = rehber.kh[sinif];
    const faz = sporcu.Faz || 'sezon';
    const p = rehber.protein[faz] || rehber.protein.sezon;
    const b = ([a, u]) => kilo ? [Math.round(a * kilo), Math.round(u * kilo)] : null;
    return {
      sinif, dk, kcal: say(sporcu.HedefKcal),
      protein: say(sporcu.HedefProtein) ? [say(sporcu.HedefProtein), say(sporcu.HedefProtein)] : b(p),
      kh: say(sporcu.HedefKH) ? [say(sporcu.HedefKH), say(sporcu.HedefKH)] : b(kh),
      yag: say(sporcu.HedefYag), su: say(sporcu.HedefSu), khGkg: kh, proteinGkg: p
    };
  }

  // ── Uyarılar ───────────────────────────────────────────────
  // Her uyarı bir sayıya ve kurala dayanır. Tanı değildir; diyetisyenin bakacağı yeri gösterir.
  const RENK = { kirmizi: 3, sari: 2, bilgi: 1 };
  function uyarilar(s, v, rehber, tarih) {
    const u = [];
    const vir = m => String(m).replace(/(\d)\.(\d)/g, '$1,$2');   // Türkçe ondalık
    const ekle = (seviye, konu, baslik, kanit, oneri) => u.push({ seviye, konu, baslik: vir(baslik), kanit: konu === 'sağlık' ? kanit : vir(kanit), oneri });
    const ge = v.gunluk.filter(g => g.Tarih <= tarih).sort((a, b) => a.Tarih < b.Tarih ? -1 : 1);
    const son = ge.filter(g => g.Tarih > gunEkle(tarih, -2)).pop();
    const an = v.antrenman.filter(a => a.Tarih <= tarih);
    const vu = v.vucut.filter(x => x.Tarih <= tarih).sort((a, b) => a.Tarih < b.Tarih ? -1 : 1);
    const sonV = vu[vu.length - 1];
    const kilo = say(sonV && sonV.Kilo) || say(s.Kilo);
    const y = yas(s.DogumTarihi, tarih);

    // Kayıt kesintisi
    const tum = [...ge, ...an, ...v.ogun.filter(o => o.Tarih <= tarih)].map(x => x.Tarih).sort();
    const sonKayit = tum[tum.length - 1];
    if (!sonKayit) ekle('bilgi', 'kayıt', 'Henüz veri yok', 'Sporcu hiç kayıt göndermemiş', 'Giriş bilgilerini ilettiğinizi kontrol edin');
    else if (gunNo(tarih) - gunNo(sonKayit) >= 3) ekle('sari', 'kayıt', `${gunNo(tarih) - gunNo(sonKayit)} gündür kayıt yok`, 'Son kayıt ' + sonKayit, 'Kısa bir mesajla durumunu sorun');

    // Sabah kontrolü
    if (son) {
      const h = hooper(son);
      if (h !== null && h > 20) ekle('kirmizi', 'toparlanma', `Hooper ${h}/28`, 'Uyku, yorgunluk, stres ve kas ağrısı toplamı 20 üstünde', 'Bugünkü yükü antrenörle konuşun; uyku ve enerji alımını sorgulayın');
      else if (h !== null && h > 14) ekle('sari', 'toparlanma', `Hooper ${h}/28`, '15–20 aralığı', 'Eğilimi izleyin');
      if (say(son.IdrarRengi) >= 6) ekle('sari', 'sıvı', `İdrar rengi ${son.IdrarRengi}/8`, 'Koyu idrar', 'Antrenman öncesi sıvı planını gözden geçirin');
      if (son.Hastalik === 'evet') ekle('kirmizi', 'sağlık', 'Hastalık belirtisi bildirdi', son.Tarih + (son.Not ? ' · ' + son.Not : ''), 'Takım hekimine yönlendirin');
      if (say(son.AgriSiddet) >= 7) ekle('kirmizi', 'sağlık', `Ağrı ${son.AgriSiddet}/10${son.AgriBolge ? ' · ' + son.AgriBolge : ''}`, son.Tarih, 'Fizyoterapist / hekime yönlendirin');
      else if (say(son.AgriSiddet) >= 4) ekle('sari', 'sağlık', `Ağrı ${son.AgriSiddet}/10${son.AgriBolge ? ' · ' + son.AgriBolge : ''}`, son.Tarih, 'Seyrini izleyin');
    }

    // Kişisel tabana göre otonom göstergeler
    const hrv = tabanSapmasi(ge, 'HRV', tarih, true), rhr = tabanSapmasi(ge, 'DinlenikNabiz', tarih, false);
    const hrvKotu = hrv.hazir && hrv.z <= -1, rhrKotu = rhr.hazir && rhr.son - rhr.taban >= 5;
    if (hrvKotu && rhrKotu) ekle('kirmizi', 'toparlanma', 'HRV düştü, dinlenik nabız yükseldi', `HRV ${hrv.taban}→${hrv.son} ms · nabız ${rhr.taban}→${rhr.son}`, 'Yük, uyku, hastalık ve enerji alımını birlikte değerlendirin');
    else if (hrvKotu) ekle('sari', 'toparlanma', 'HRV kendi tabanının altında', `7 gün ort. ${hrv.son} ms, taban ${hrv.taban} ms`, 'Eğilimi izleyin; uyku ve yükle birlikte bakın');
    else if (!hrv.hazir) {
      const hd = hrvDurumu(haftalikOzet(v, tarih));
      if (hd.durum === 'dusuk' && gunNo(tarih) - gunNo(hd.son.t) < 14) ekle('bilgi', 'toparlanma', 'Haftalık HRV olağan aralığın altında', `${hd.son.hrv} ms (${hd.son.n} gün); olağan aralığı ${hd.alt}–${hd.ust} ms (önceki ${hd.onceki} hafta)`, 'Enerji ve karbonhidrat alımı, uyku, sıvı ve yükle birlikte bakın');
    }
    if (rhrKotu && !hrvKotu) ekle('sari', 'toparlanma', 'Dinlenik nabız yükseldi', `${rhr.taban}→${rhr.son} atım/dk`, 'Hastalık, sıvı ve yük açısından sorgulayın');
    const uyku = ge.filter(g => gunNo(g.Tarih) > gunNo(tarih) - 7).map(g => say(g.UykuDk)).filter(Boolean);
    if (uyku.length >= 3 && ort(uyku) < 420) ekle(ort(uyku) < 360 ? 'kirmizi' : 'sari', 'uyku', `Uyku ort. ${yuvarla(ort(uyku) / 60, 1)} saat`, `Son 7 günde ${uyku.length} gece`, 'Uyku düzenini ve geç antrenman saatlerini konuşun');

    // Yük
    const yk = yukOzeti(an, tarih);
    if (yk.oran !== null && yk.oran > 1.5) ekle('kirmizi', 'yük', `Yük sıçraması (oran ${yk.oran})`, `Bu hafta ${yk.akut}, 4 hafta ort. ${yk.kronik}`, 'Antrenörle paylaşın; tek başına sakatlık öngörmez');
    else if (yk.oran !== null && yk.oran > 1.3) ekle('sari', 'yük', `Yük artıyor (oran ${yk.oran})`, `Bu hafta ${yk.akut}, 4 hafta ort. ${yk.kronik}`, 'KH alımının yükle birlikte arttığını kontrol edin');
    if (yk.monotonluk !== null && yk.monotonluk > 2) ekle('sari', 'yük', `Monotonluk ${yk.monotonluk}`, 'Günler arası yük farkı az', 'Hafif/dinlenme günü olup olmadığını sorun');
    if (yk.puansiz >= 2) ekle('bilgi', 'kayıt', `${yk.puansiz} antrenmanda RPE yok`, 'Cihazdan geldi, sporcu puanlamadı', 'Yük olduğundan düşük görünür; puanlamasını isteyin');

    // Enerji ve makro
    const be = beslenmeOrtalamasi(v.ogun, tarih);
    const ea = enerjiKullanilabilirligi(v.ogun, an, sonV, tarih);
    if (ea.deger !== null && ea.deger < 30) ekle('kirmizi', 'enerji', `Enerji kullanılabilirliği ${ea.deger}`, `kcal/kg yağsız kütle/gün · ${ea.gun} tam gün · eşik 30`, 'Önce eksik öğün kaydını dışlayın; sürüyorsa REDs açısından hekimle değerlendirin');
    else if (ea.deger !== null && ea.deger < 40) ekle('sari', 'enerji', `Enerji kullanılabilirliği ${ea.deger}`, `kcal/kg yağsız kütle/gün · ${ea.gun} tam gün`, 'Yoğun günlerde enerjiyi artırmayı değerlendirin');
    if (be.tamGun >= 3 && kilo) {
      const p = be.protein / kilo, hedefP = say(s.HedefProtein) ? say(s.HedefProtein) / kilo : (rehber.protein[s.Faz] || rehber.protein.sezon)[0];
      if (p < hedefP * 0.9) ekle('sari', 'beslenme', `Protein ${yuvarla(p, 1)} g/kg`, `Hedefin alt sınırı ${yuvarla(hedefP, 1)} g/kg · ${be.tamGun} tam gün`, 'Öğün başına ~0,3 g/kg dağılımını kontrol edin');
      const kotu = be.gunler.filter(g => g.n >= 3).filter(g => {
        const h = gunHedefi(s, rehber, kilo, an.filter(a => a.Tarih === g.tarih));
        return h.kh && h.dk && g.kh < h.kh[0] * 0.85;
      }).length;
      if (kotu >= 2) ekle('sari', 'beslenme', `${kotu} antrenman gününde KH düşük`, 'Günün yüküne göre bandın alt sınırının %85 altında', 'Antrenman çevresi KH zamanlamasını planlayın');
    } else if (sonKayit && be.tamGun < 3) ekle('bilgi', 'kayıt', `Haftada ${be.tamGun} tam beslenme günü`, 'Tam gün = en az 3 öğün', 'Beslenme yorumu için en az 3 tam gün gerekir');

    // Vücut ağırlığı: sabah tartıları varsa onlar, yoksa Tanita
    const kg = ge.map(g => ({ g: gunNo(g.Tarih), v: say(g.SabahKilo) })).filter(x => x.v);
    const kgO = (a, b) => ort(kg.filter(x => x.g > gunNo(tarih) - a && x.g <= gunNo(tarih) - b).map(x => x.v));
    const w1 = kgO(7, 0), w0 = kgO(14, 7);
    if (w1 && w0) {
      const d = (w1 / w0 - 1) * 100;
      if (d <= -1) ekle(d <= -2 ? 'kirmizi' : 'sari', 'kilo', `Haftalık vücut ağırlığı kaybı %${yuvarla(-d, 1)}`, `${yuvarla(w0, 1)}→${yuvarla(w1, 1)} kg`, 'İstenmeyen kayıpsa enerji ve sıvıyı gözden geçirin');
    }
    // Ter kaybı
    const terli = an.filter(a => a.Tarih > gunEkle(tarih, -7)).map(ter).filter(Boolean).filter(t => t.yuzde >= 2);
    if (terli.length) ekle('sari', 'sıvı', `Antrenmanda %${Math.max(...terli.map(t => t.yuzde))} vücut ağırlığı kaybı`, `${terli.length} antrenmanda %2 ve üstü`, 'Kişisel sıvı planını güncelleyin');
    // Yağ yüzdesi yalnız yetişkinde ve bant varsa
    const bant = rehber.yagYuzde && rehber.yagYuzde[s.Cinsiyet], yag = say(sonV && sonV.YagYuzde);
    if (bant && yag && y !== null && y >= 18 && yag < bant[0]) ekle('sari', 'kilo', `Yağ oranı %${yag}`, `Rehber bandının (${bant.join('–')}) altında; BIA hatası olabilir`, 'Enerji kullanılabilirliği ve adet düzeniyle birlikte bakın');
    // Müsabaka
    const m = v.musabaka.filter(x => x.Tarih >= tarih).sort((a, b) => a.Tarih < b.Tarih ? -1 : 1)[0];
    if (m && gunNo(m.Tarih) - gunNo(tarih) <= 7) ekle('bilgi', 'müsabaka', `${m.Ad} · ${gunNo(m.Tarih) - gunNo(tarih)} gün kaldı`, m.Tarih, 'Maç günü beslenme planını gönderin');

    return u.sort((a, b) => RENK[b.seviye] - RENK[a.seviye]);
  }
  // Günlük kontrol listesi: sporcu ekranı ve panel aynı kuralları kullanır.
  // durum: 'tamam' ✓ · 'eksik' henüz girilmedi · 'yok' o gün gerekmeyebilir (antrenmansız gün)
  function gunlukKontrol(gunluk, ogunler, antrenmanlar, tarih, hedefSu) {
    const g = gunluk.find(x => x.Tarih === tarih) || {}, n = gunBeslenme(ogunler, tarih).n, an = antrenmanlar.filter(a => a.Tarih === tarih);
    const puansiz = an.filter(a => say(a.RPE) === null).length, su = say(g.Su_ml) || 0, hs = say(hedefSu), uy = say(g.UykuDk);
    const m = (k, ad, tamam, bilgi, yok) => ({ k, ad, durum: tamam ? 'tamam' : yok ? 'yok' : 'eksik', bilgi });
    const l = [
      m('sabah', 'Sabah kontrolü', !!say(g.Hooper), say(g.Hooper) ? 'Tamam' : 'Girilmedi'),
      m('saat', 'Saat verisi', !!uy, uy ? 'Tamam' : 'Girilmedi'),
      m('yemek', 'Öğünler', n >= 3, n ? n + ' öğün' + (n < 3 ? ', en az 3' : '') : 'Girilmedi'),
      m('ant', 'Antrenman', an.length && !puansiz, puansiz ? puansiz + ' puan bekliyor' : an.length ? an.length + ' kayıt' : 'Kayıt yok', !an.length),
      m('su', 'Su', hs ? su >= hs : su > 0, su || hs ? su.toLocaleString('tr-TR') + (hs ? ' / ' + hs.toLocaleString('tr-TR') : '') + ' ml' : 'Girilmedi')
    ];
    const say_ = l.filter(x => x.durum !== 'yok');
    return { liste: l, tamam: say_.filter(x => x.durum === 'tamam').length, toplam: say_.length };
  }
  const durum = u => u.some(x => x.seviye === 'kirmizi') ? 'kirmizi' : u.some(x => x.seviye === 'sari') ? 'sari' : u.some(x => x.konu === 'kayıt') ? 'gri' : 'yesil';

  const H = { say, yuvarla, ort, ss, gunNo, gunEkle, bugun, aralik, yas, srpe, trimp, gunlukYuk, yukOzeti, tabanSapmasi, hooper, gunBeslenme, beslenmeOrtalamasi, ffm, netEgzersizKcal, enerjiKullanilabilirligi, ter, bolgeler, bolgeSureleri, hrMaks, yukSinifi, gunHedefi, pazartesi, haftalikOzet, hrvDurumu, VO2, enYuksekNabiz, TEST_NABIZ, TEST_HRV, TEST_HRR, uyarilar, gunlukKontrol, durum };
  if (typeof module !== 'undefined' && module.exports) module.exports = H; else kok.Hesap = H;
})(typeof self !== 'undefined' ? self : this);
