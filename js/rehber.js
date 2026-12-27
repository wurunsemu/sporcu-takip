// Branş rehberi. Yeni branş eklemek: BRANSLAR'a bir satır; ayrıntılı rehber için OZEL'e bir blok.
// Her sayının kaynağı 'kaynaklar' listesindedir. seviye: 'branş' = o branşın literatürü, 'genel' = genel spor beslenmesi çerçevesi.
(function (kok) {
  'use strict';

  const K = {
    acsm: 'Thomas DT, Erdman KA, Burke LM. Nutrition and Athletic Performance (AND/DC/ACSM ortak görüşü), 2016. KH basamakları ikincil tablodan teyit edildi (Nutr Rev 2018, PMC6019055)',
    menon: 'Menon S, Singh KP. Nutritional advice for badminton players: A brief study. IJPESH 2024;11(3):191-194',
    uksca: 'Physical and physiological profiles in badminton athletes (derleme). UKSCA, Professional Strength & Conditioning, sayı 40, 2016',
    rusdiar: 'Rusdiar ve ark. The Impact of Nutrition on Performance and Health of Badminton Athletes. JPPIPA 2024;10(Özel sayı)',
    karyono: 'Karyono TH ve ark. Performance Enhancement Strategies for Badminton Athletes: A Systematic Review. Retos 2024;57:379-389',
    reds: 'Mountjoy M ve ark. 2023 IOC consensus statement on REDs. Br J Sports Med 2023;57:1073-1097'
  };

  // ── Genel çerçeve ──────────────────────────────────────────
  const GENEL = {
    seviye: 'genel',
    ozet: 'Bu branş için ayrı literatür girilmedi; genel spor beslenmesi çerçevesi kullanılıyor.',
    kh: { dinlenme: [3, 5], hafif: [3, 5], orta: [5, 7], yuksek: [6, 10], cokYuksek: [8, 12] },
    protein: { hazirlik: [1.4, 2.0], sezon: [1.2, 2.0], gecis: [1.2, 1.6] },
    yagEnerji: [20, 35], yagYuzde: null,
    izle: ['Günün yüküne göre KH', 'Enerji kullanılabilirliği', 'Uyku ve sabah kontrolü'],
    testler: [['Dikey sıçrama (CMJ)', 'cm']],
    macGunu: [
      ['3–4 saat önce', 'Alışık olunan, KH ağırlıklı, düşük yağ ve posalı ana öğün'],
      ['1 saat önce', 'Küçük, kolay sindirilen KH + su'],
      ['Sırasında', '60 dakikayı aşan yoğun eforda KH-elektrolit içeceği'],
      ['Sonrasında', 'KH + ~0,3 g/kg protein; kaybedilen vücut ağırlığının %125\'i kadar sıvı']
    ],
    takviye: [], referans: [], kaynaklar: [K.acsm, K.reds]
  };
  const KATEGORI = {
    raket: { ad: 'Raket / aralıklı', izle: ['Aynı gün çok maç: maç arası KH ve sıvı', 'Ter kaybı', 'Sıçrama ve çeviklik testleri'], testler: [['Dikey sıçrama (CMJ)', 'cm'], ['505 çeviklik', 'sn'], ['Yo-Yo IR1', 'm']] },
    dayaniklilik: { ad: 'Dayanıklılık', izle: ['Yüksek hacimde enerji kullanılabilirliği', 'Demir durumu (ferritin)', 'HRV ve dinlenik nabız', 'Uzun seansta KH alımı'], testler: [['Eşik nabzı', 'atım/dk'], ['VO₂maks', 'ml/kg/dk'], ['5 km süresi', 'sn']] },
    siklet: { ad: 'Dövüş / siklet', izle: ['Haftalık vücut ağırlığı değişimi', 'Hızlı vücut ağırlığı kaybı ve sıvı kısıtlaması', 'Resmî tartıdan sonra toparlanma', 'Yağsız kütlenin korunması'], testler: [['Dikey sıçrama (CMJ)', 'cm'], ['Kavrama kuvveti', 'kg'], ['Şınav (1 dk)', 'tekrar']] },
    kuvvet: { ad: 'Kuvvet / güç', izle: ['Protein dağılımı', 'Yağsız kütle değişimi', 'Kalite antrenmanı öncesi KH'], testler: [['Squat 1TM', 'kg'], ['Dikey sıçrama (CMJ)', 'cm'], ['30 m sprint', 'sn']] },
    estetik: { ad: 'Estetik', izle: ['Enerji kullanılabilirliği (REDs riski yüksek grup)', 'Adet düzeni', 'Kemik sağlığı: kalsiyum, D vitamini', 'Vücut ağırlığı konuşmalarında dikkatli dil'], testler: [['Dikey sıçrama (CMJ)', 'cm'], ['Otur-uzan', 'cm']] },
    takim: { ad: 'Takım sporu', izle: ['Maç günü −1 / maç günü KH', 'Haftalık yük dalgalanması', 'Maç sonrası toparlanma'], testler: [['Yo-Yo IR1', 'm'], ['30 m sprint', 'sn'], ['Dikey sıçrama (CMJ)', 'cm']] },
    beceri: { ad: 'Hassasiyet / beceri', izle: ['Uzun yarışma gününde kan şekeri dengesi ve sıvı', 'Kafein zamanlaması ve el titremesi', 'Uyku'], testler: [['Branş puanı', 'puan']],
      kh: { dinlenme: [3, 5], hafif: [3, 5], orta: [3, 5], yuksek: [5, 7], cokYuksek: [5, 7] } }
  };
  const BRANSLAR = {
    'Badminton': 'raket', 'Tenis': 'raket', 'Masa Tenisi': 'raket', 'Eskrim': 'raket', 'Squash': 'raket',
    'Atletizm (mesafe)': 'dayaniklilik', 'Bisiklet': 'dayaniklilik', 'Yüzme': 'dayaniklilik', 'Kürek': 'dayaniklilik', 'Kano': 'dayaniklilik', 'Triatlon': 'dayaniklilik', 'Kayaklı Koşu': 'dayaniklilik',
    'Güreş': 'siklet', 'Judo': 'siklet', 'Tekvando': 'siklet', 'Boks': 'siklet', 'Karate': 'siklet', 'Kick Boks': 'siklet', 'Wushu': 'siklet',
    'Halter': 'kuvvet', 'Atletizm (sprint / atlama)': 'kuvvet', 'Atletizm (atma)': 'kuvvet',
    'Artistik Cimnastik': 'estetik', 'Ritmik Cimnastik': 'estetik', 'Artistik Buz Pateni': 'estetik', 'Artistik Yüzme': 'estetik',
    'Futbol': 'takim', 'Voleybol': 'takim', 'Basketbol': 'takim', 'Hentbol': 'takim',
    'Okçuluk': 'beceri', 'Atıcılık': 'beceri', 'Diğer': null
  };

  // ── Branşa özel rehberler ──────────────────────────────────
  const OZEL = {
    'Badminton': {
      seviye: 'branş',
      ozet: 'Kısa ve çok yoğun ralliler, uzun toplam süre. Enerjinin yaklaşık %70\'i aerobik, %30\'u anaerobik sistemden gelir; maç nabzı maksimuma yaklaşır.',
      kh: { dinlenme: [3, 5], hafif: [5, 6], orta: [5, 7], yuksek: [6, 8], cokYuksek: [8, 10] },
      khNot: 'Makalenin sezon içi bandı 5–8 g/kg. Bunun yüke göre bölünmesi uygulamanın yorumudur; dinlenme günü ve 4 saati aşan turnuva günü genel çerçeveden alınır.',
      protein: { hazirlik: [1.6, 2.0], sezon: [1.6, 2.0], gecis: [1.2, 1.6] },
      yagEnerji: [20, 35],
      yagYuzde: { E: [10, 13], K: [18, 19] },
      yagNot: 'Derlemenin yetişkin elit önerisi. Çalışmalar arası fark çok büyük (kadınlarda %9–23) ve yöntemler BIA değil; hedef değil, bakış açısıdır. 18 yaş altında kullanılmaz.',
      izle: ['Aynı gün birden çok maç: aralarda KH-elektrolit', 'Ter kaybı (salon sıcaklığı)', 'Kadın sporcuda demir durumu', 'D vitamini (kapalı salon)', 'Protein: 3 ana + 2 ara öğün, öğünde ~0,3 g/kg'],
      macGunu: [
        ['Önceki akşam', 'Düşük–orta glisemik indeksli KH, alışık olunan yemekler'],
        ['3–4 saat önce', 'KH ağırlıklı ana öğün, düşük yağ; sıvıyı tamamla'],
        ['60 dk önce', 'Denenmişse kafein 3–4 mg/kg (yetişkin). İlk kez maçta denenmez'],
        ['Maç arasında', 'KH-elektrolit içeceği ya da jel; uzun arada küçük KH + protein öğünü'],
        ['Maç sonrası', '0,3 g/kg protein + KH; 2–4 saatte ter kaybının %125\'i kadar sıvı'],
        ['Yatmadan', '25–40 g yavaş sindirilen protein (ör. süt, yoğurt)']
      ],
      takviye: [
        ['Kafein', '3–4 mg/kg, 60 dk önce', 'Önce antrenmanda dene; uykuyu bozuyorsa azalt'],
        ['Kreatin', '0,3 g/kg/gün 3–5 gün, sonra 0,03 g/kg/gün', 'Vücut ağırlığı artışı yapabilir'],
        ['Beta-alanin', '6,4 g/gün, 4 hafta', 'Yavaş salımlı form karıncalanmayı azaltır']
      ],
      testler: [['Dikey sıçrama (CMJ)', 'cm'], ['VO₂maks', 'ml/kg/dk'], ['4 köşe çeviklik (16 tekrar)', 'sn'], ['Yana çeviklik (10 tekrar)', 'sn'], ['Badminton 505', 'sn'], ['Smaç hızı', 'km/sa']],
      referans: [
        ['VO₂maks, ulusal büyükler', 'E 63,0 ± 3,4 · K 55,2 ± 2,8 ml/kg/dk'],
        ['Maçta en yüksek nabız, ulusal büyükler', 'E 187 ± 9 · K 198 ± 9 atım/dk'],
        ['Maçta ortalama nabız, elit', 'E 166 ± 6 · K 170 ± 10 atım/dk'],
        ['CMJ, elit erkek (Malezya)', '46,3 ± 5,4 cm'],
        ['4 köşe çeviklik, elit erkek (Malezya)', '32,4 ± 1,1 sn'],
        ['Mikro besin', 'Demir E 8 · K 18 mg · Magnezyum E 400–420 · K 310–320 mg/gün']
      ],
      kaynaklar: [K.menon, K.uksca, K.rusdiar, K.karyono, K.acsm, K.reds]
    }
  };
  const TAKVIYE_UYARI = 'Milli sporcuda takviye önermeden önce WADA yasaklı listesini ve ürünün parti analizini (ör. Informed Sport) kontrol edin. 18 yaş altında takviye önerilmez.';

  function getir(brans) {
    const kat = KATEGORI[BRANSLAR[brans]] || {};
    return Object.assign({}, GENEL, kat, OZEL[brans] || {}, { brans, kategori: kat.ad || 'Genel', takviyeUyari: TAKVIYE_UYARI });
  }
  const R = { getir, branslar: Object.keys(BRANSLAR), fazlar: { hazirlik: 'Hazırlık', sezon: 'Sezon', gecis: 'Geçiş / dinlenme' } };
  if (typeof module !== 'undefined' && module.exports) module.exports = R; else kok.Rehber = R;
})(typeof self !== 'undefined' ? self : this);
