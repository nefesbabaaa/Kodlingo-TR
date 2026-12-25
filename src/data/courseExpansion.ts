import type { CourseId, Difficulty, LanguageId, LessonUnit, SectionId } from '../types/curriculum';

type LangSpec = {
  courseId: CourseId;
  language: LanguageId;
  section: SectionId;
  sectionTitle: string;
  ext: string;
  comment: string;
  domainItems: string[];
  varNames: string[];
  heroNames: string[];
  topics: {
    ch2: string;
    ch3: string;
    ch4: string;
    ch5: string;
    ch6: string;
    ch7: string;
    ch8: string;
    ch9: string;
  };
};

const SPECS: Record<CourseId, LangSpec> = {
  python: {
    courseId: 'python',
    language: 'Python',
    section: 1,
    sectionTitle: 'Kısım 1: Genel ve Web Dilleri',
    ext: 'py',
    comment: '#',
    domainItems: ['Rapor', 'Profil', 'Analiz', 'Kayıt', 'Görev', 'Not', 'Özet', 'Bildirim', 'Sipariş', 'Veri'],
    varNames: ['skor', 'puan', 'miktar', 'adet', 'seviye', 'deger', 'bakiye', 'toplam', 'sayac', 'sure'],
    heroNames: ['Deniz', 'Ece', 'Kerem', 'Zeynep', 'Arda', 'Selin', 'Kaan', 'Elif', 'Mert', 'Defne'],
    topics: {
      ch2: 'Çıktı ve Biçimlendirme',
      ch3: 'Değişkenler ve Metinler',
      ch4: 'Aritmetik ve Operatörler',
      ch5: 'Koşul ve Karar Mantığı',
      ch6: 'Döngüler ve range()',
      ch7: 'Listeler ve Sözlükler',
      ch8: 'Fonksiyonlar (def)',
      ch9: 'Mini Uygulama Senaryoları',
    },
  },
  javascript: {
    courseId: 'javascript',
    language: 'JavaScript',
    section: 1,
    sectionTitle: 'Kısım 1: Genel ve Web Dilleri',
    ext: 'js',
    comment: '//',
    domainItems: ['Sepet', 'Kullanıcı', 'Arayüz', 'Oturum', 'Bildirim', 'Filtre', 'Arama', 'Menü', 'Kart', 'Tema'],
    varNames: ['fiyat', 'adet', 'puan', 'seviye', 'yas', 'indirim', 'toplam', 'sayac', 'sure', 'miktar'],
    heroNames: ['Deniz', 'Ece', 'Kerem', 'Zeynep', 'Arda', 'Selin', 'Kaan', 'Elif', 'Mert', 'Defne'],
    topics: {
      ch2: 'Konsol Çıktıları',
      ch3: 'const, let ve Şablonlar',
      ch4: 'Sayısal Hesaplamalar',
      ch5: 'Koşul ve Ternary',
      ch6: 'Dizi Dönüşümleri',
      ch7: 'Nesne ve Destructuring',
      ch8: 'Ok Fonksiyonları',
      ch9: 'Web Uygulama Projeleri',
    },
  },
  typescript: {
    courseId: 'typescript',
    language: 'TypeScript',
    section: 1,
    sectionTitle: 'Kısım 1: Genel ve Web Dilleri',
    ext: 'ts',
    comment: '//',
    domainItems: ['Model', 'API', 'Şema', 'Sözleşme', 'Servis', 'Durum', 'Yanıt', 'Olay', 'Ayar', 'Modül'],
    varNames: ['puan', 'kod', 'surum', 'limit', 'seviye', 'tutar', 'sayac', 'sure', 'yas', 'oran'],
    heroNames: ['Deniz', 'Ece', 'Kerem', 'Zeynep', 'Arda', 'Selin', 'Kaan', 'Elif', 'Mert', 'Defne'],
    topics: {
      ch2: 'Tipli Çıktı Pratiği',
      ch3: 'string, number, boolean',
      ch4: 'Tip Güvenli Hesap',
      ch5: 'Karar ve Union Mantığı',
      ch6: 'Tipli Dizi İşlemleri',
      ch7: 'interface ve type Yapısı',
      ch8: 'Tipli Fonksiyonlar',
      ch9: 'Tip Güvenli Projeler',
    },
  },
  htmlcss: {
    courseId: 'htmlcss',
    language: 'HTML/CSS',
    section: 1,
    sectionTitle: 'Kısım 1: Genel ve Web Dilleri',
    ext: 'html',
    comment: '',
    domainItems: ['Kart', 'Başlık', 'Panel', 'Buton', 'Bildirim', 'Menü', 'Özet', 'Profil', 'Liste', 'Alan'],
    varNames: ['kutu', 'panel', 'kart', 'satir', 'baslik', 'buton', 'alan', 'izgara', 'oge', 'grup'],
    heroNames: ['Ana Sayfa', 'Kurslar', 'Profil', 'Hakkında', 'İletişim', 'Dersler', 'Projeler', 'Ayarlar', 'Destek', 'Özet'],
    topics: {
      ch2: 'Semantik Başlıklar',
      ch3: 'Paragraf ve Metinler',
      ch4: 'Buton ve Etkileşim',
      ch5: 'Kart ve Bölümler',
      ch6: 'Flexbox Düzenleri',
      ch7: 'Grid ve Hizalama',
      ch8: 'Renk ve Boşluk Sistemi',
      ch9: 'Mini Arayüz Bileşenleri',
    },
  },
  lua: {
    courseId: 'lua',
    language: 'Lua',
    section: 2,
    sectionTitle: 'Kısım 2: Oyun ve Motor Dilleri',
    ext: 'lua',
    comment: '--',
    domainItems: ['Sahne', 'Puan', 'Eşya', 'Bölüm', 'Görev', 'Envanter', 'Harita', 'Ses', 'Skor', 'Menü'],
    varNames: ['can', 'enerji', 'altin', 'puan', 'hiz', 'hasar', 'seviye', 'tur', 'sure', 'bonus'],
    heroNames: ['Kaya', 'Lale', 'Bora', 'Mavi', 'Poyraz', 'Ege', 'Tuna', 'Ada', 'Rüzgar', 'İpek'],
    topics: {
      ch2: 'print() ve Metinler',
      ch3: 'local Değişkenler',
      ch4: 'Aritmetik ve Enerji',
      ch5: 'if / then / else',
      ch6: 'Sayısal for Döngüleri',
      ch7: 'Tablolar ve # Uzunluk',
      ch8: 'Fonksiyonlar ve return',
      ch9: 'Lua Oyun Senaryoları',
    },
  },
  luau: {
    courseId: 'luau',
    language: 'Luau',
    section: 2,
    sectionTitle: 'Kısım 2: Oyun ve Motor Dilleri',
    ext: 'luau',
    comment: '--',
    domainItems: ['Part', 'Oyuncu', 'Lobi', 'Arena', 'Mağaza', 'Rozet', 'Pet', 'Sandık', 'Tur', 'Portal'],
    varNames: ['can', 'hiz', 'altin', 'elmas', 'hasar', 'seviye', 'puan', 'bonus', 'kalkan', 'enerji'],
    heroNames: ['Kaya', 'Lale', 'Bora', 'Mavi', 'Poyraz', 'Ege', 'Tuna', 'Ada', 'Rüzgar', 'İpek'],
    topics: {
      ch2: 'Roblox Output Pratiği',
      ch3: 'local ve Birleştirme',
      ch4: 'Hasar ve Ekonomi',
      ch5: 'Koşul Kontrolleri',
      ch6: 'Geri Sayım Döngüleri',
      ch7: 'Envanter Tabloları',
      ch8: 'Oyun Fonksiyonları',
      ch9: 'Roblox Mini Sistemler',
    },
  },
  csharp: {
    courseId: 'csharp',
    language: 'C#',
    section: 2,
    sectionTitle: 'Kısım 2: Oyun ve Motor Dilleri',
    ext: 'cs',
    comment: '//',
    domainItems: ['Sahne', 'Karakter', 'Düşman', 'Envanter', 'Silah', 'Kalkan', 'Puan', 'Bölüm', 'Işık', 'Kamera'],
    varNames: ['can', 'skor', 'hasar', 'kalkan', 'hiz', 'cephane', 'altin', 'seviye', 'dalga', 'bonus'],
    heroNames: ['Kaan', 'Alp', 'Batu', 'Derin', 'Sena', 'Umut', 'Yağmur', 'Ozan', 'Nehir', 'Emir'],
    topics: {
      ch2: 'Debug.Log Pratiği',
      ch3: 'string, int ve float',
      ch4: 'Hasar ve Skor Hesabı',
      ch5: 'if / else Mantığı',
      ch6: 'for Döngüleri',
      ch7: 'public Alan ve Durum',
      ch8: 'Değer Döndüren Metot',
      ch9: 'Unity Mini Sistemler',
    },
  },
  gdscript: {
    courseId: 'gdscript',
    language: 'GDScript',
    section: 2,
    sectionTitle: 'Kısım 2: Oyun ve Motor Dilleri',
    ext: 'gd',
    comment: '#',
    domainItems: ['Düğüm', 'Sahne', 'Sprite', 'Kamera', 'Animasyon', 'Ses', 'UI', 'Zamanlayıcı', 'Girdi', 'Seviye'],
    varNames: ['hiz', 'can', 'puan', 'enerji', 'zaman', 'hasar', 'seviye', 'bonus', 'kalkan', 'mesafe'],
    heroNames: ['Aylin', 'Can', 'Duru', 'Fırat', 'Gökçe', 'Halil', 'İrem', 'Mina', 'Nil', 'Sarp'],
    topics: {
      ch2: '_ready() Çıktıları',
      ch3: 'var ve Tür İpuçları',
      ch4: 'Hız ve Fizik Hesabı',
      ch5: 'Oyun Koşul Akışı',
      ch6: 'range() Döngüleri',
      ch7: '@export ve Sinyaller',
      ch8: 'Kalan Can Hesapları',
      ch9: 'Godot Mini Senaryolar',
    },
  },
  cpp: {
    courseId: 'cpp',
    language: 'C++',
    section: 2,
    sectionTitle: 'Kısım 2: Oyun ve Motor Dilleri',
    ext: 'cpp',
    comment: '//',
    domainItems: ['Motor', 'Render', 'Fizik', 'Bellek', 'Vektör', 'Matris', 'Gölgelendirici', 'Ağ', 'Ses', 'Kare'],
    varNames: ['fps', 'can', 'hiz', 'puan', 'dalga', 'boyut', 'hasar', 'kalkan', 'sure', 'limit'],
    heroNames: ['Kaya', 'Demir', 'Atlas', 'Baran', 'Cem', 'Derya', 'Eren', 'Kuzey', 'Mira', 'Toprak'],
    topics: {
      ch2: 'std::cout Pratiği',
      ch3: 'int, const ve string',
      ch4: 'Performans Hesapları',
      ch5: 'if / else Kontrolleri',
      ch6: 'for Döngüsü Pratiği',
      ch7: 'struct ve Alanlar',
      ch8: 'Sayısal İfadeler',
      ch9: 'Motor Mini Senaryoları',
    },
  },
};

function difficultyFor(lessonNumber: number): Difficulty {
  if (lessonNumber <= 30) return 'Başlangıç';
  if (lessonNumber <= 65) return 'Orta';
  return 'İleri';
}

function xpFor(lessonNumber: number): number {
  if (lessonNumber <= 30) return 35;
  if (lessonNumber <= 60) return 45;
  return 60;
}

function slug(s: string): string {
  return s
    .toLowerCase()
    .replace(/ç/g, 'c')
    .replace(/ğ/g, 'g')
    .replace(/ı/g, 'i')
    .replace(/ö/g, 'o')
    .replace(/ş/g, 's')
    .replace(/ü/g, 'u')
    .replace(/[^a-z0-9]+/g, '_');
}

function buildHtmlLesson(
  spec: LangSpec,
  lessonNumber: number,
  chapter: string,
  chapterIdx: number,
  idx: number,
): Omit<LessonUnit, 'unitNumber'> {
  const item = spec.domainItems[idx];
  const hero = spec.heroNames[idx];
  const cls = spec.varNames[idx];
  const px = 12 + idx * 2;
  const radius = 6 + idx;
  const colors = ['#10b981', '#38bdf8', '#f59e0b', '#a78bfa', '#fb7185', '#22d3ee', '#34d399', '#60a5fa', '#f97316', '#818cf8'];
  const col = colors[idx % colors.length];
  const baseStyle = `<style>\n  body { background: #0f172a; color: #f8fafc; font-family: sans-serif; padding: 16px; }\n`;

  let title = '';
  let lessonText = '';
  let task = '';
  let hint = '';
  let starterCode = '';
  let solutionCode = '';
  let expectedOutput = '';
  let checks: LessonUnit['checks'] = [];

  if (chapterIdx === 2) {
    title = `${item} Başlığı Oluştur`;
    lessonText = `Semantik başlıklar (<h2>) bölüm isimlerini açıkça belirtir ve ekran okuyuculara doğru yapı sunar.`;
    task = `<h2>${hero}</h2> başlığını içeren HTML kodunu tamamla.`;
    hint = `<h2>${hero}</h2> etiketini ekle.`;
    starterCode = `${baseStyle}</style>\n<!-- ${hero} için h2 başlığı ekle -->\n`;
    solutionCode = `${baseStyle}</style>\n<h2>${hero}</h2>\n`;
    expectedOutput = `${hero} başlığı koyu zeminde görünür.`;
    checks = [{ id: `h2-${lessonNumber}`, label: `<h2>${hero}</h2> eklendi`, pattern: `<h2[^>]*>\\s*${hero}\\s*</h2>`, flags: 'i', errorMessage: `<h2>${hero}</h2> yazmalısın.` }];
  } else if (chapterIdx === 3) {
    title = `${item} Açıklama Metni`;
    lessonText = `<p> etiketi okunaklı paragraflar oluşturmak için kullanılır. Renk ve satır yüksekliği CSS ile iyileştirilir.`;
    task = `<p>${item} modülü hazır.</p> paragrafını ekle.`;
    hint = `<p>${item} modülü hazır.</p>`;
    starterCode = `${baseStyle}  p { color: #cbd5e1; }\n</style>\n<!-- Paragrafı ekle -->\n`;
    solutionCode = `${baseStyle}  p { color: #cbd5e1; }\n</style>\n<p>${item} modülü hazır.</p>\n`;
    expectedOutput = `"${item} modülü hazır." metni görünür.`;
    checks = [{ id: `p-${lessonNumber}`, label: `${item} paragrafı eklendi`, pattern: `<p[^>]*>[^<]*${item}[^<]*</p>`, flags: 'i', errorMessage: `<p>${item} modülü hazır.</p> ekle.` }];
  } else if (chapterIdx === 4) {
    title = `${item} Aksiyon Butonu`;
    lessonText = `Etkileşimli eylemler her zaman yerel <button> etiketiyle yazılmalıdır.`;
    task = `"${hero} Aç" metinli bir <button class="${cls}"> oluştur.`;
    hint = `<button class="${cls}">${hero} Aç</button>`;
    starterCode = `${baseStyle}  .${cls} { background: ${col}; color: #0b0e13; border: none; padding: 8px 14px; border-radius: ${radius}px; font-weight: 700; }\n</style>\n<!-- Butonu ekle -->\n`;
    solutionCode = `${baseStyle}  .${cls} { background: ${col}; color: #0b0e13; border: none; padding: 8px 14px; border-radius: ${radius}px; font-weight: 700; }\n</style>\n<button class="${cls}">${hero} Aç</button>\n`;
    expectedOutput = `Renkli "${hero} Aç" butonu görünür.`;
    checks = [{ id: `btn-${lessonNumber}`, label: `${hero} Aç butonu eklendi`, pattern: `<button[^>]*class=["']${cls}["'][^>]*>\\s*${hero} Aç\\s*</button>`, flags: 'i', errorMessage: `<button class="${cls}">${hero} Aç</button> yaz.` }];
  } else if (chapterIdx === 5) {
    title = `${item} Bilgi Kartı`;
    lessonText = `<section> veya <article> ile içerik kartları anlamsal olarak gruplanır.`;
    task = `<section class="${cls}"> içinde <h3>${item}</h3> ve <p>${hero}</p> oluştur.`;
    hint = `<section class="${cls}"><h3>${item}</h3><p>${hero}</p></section>`;
    starterCode = `${baseStyle}  .${cls} { background: #1e293b; border: 1px solid #334155; padding: ${px}px; border-radius: ${radius}px; }\n</style>\n<section class="${cls}">\n  <!-- h3 ve p ekle -->\n</section>\n`;
    solutionCode = `${baseStyle}  .${cls} { background: #1e293b; border: 1px solid #334155; padding: ${px}px; border-radius: ${radius}px; }\n</style>\n<section class="${cls}">\n  <h3>${item}</h3>\n  <p>${hero}</p>\n</section>\n`;
    expectedOutput = `${item} başlıklı bilgi kartı görünür.`;
    checks = [
      { id: `sc-${lessonNumber}`, label: `<h3>${item}</h3> mevcut`, pattern: `<h3[^>]*>\\s*${item}\\s*</h3>`, flags: 'i', errorMessage: `<h3>${item}</h3> başlığını ekle.` },
      { id: `sp-${lessonNumber}`, label: `<p>${hero}</p> mevcut`, pattern: `<p[^>]*>\\s*${hero}\\s*</p>`, flags: 'i', errorMessage: `<p>${hero}</p> paragrafını ekle.` },
    ];
  } else if (chapterIdx === 6) {
    title = `${item} Flexbox Satırı`;
    lessonText = `display: flex ve gap öğeleri tek satırda dengeli aralıklarla hizalar.`;
    task = `.${cls} sınıfına display: flex; ve gap: ${px}px; ekle.`;
    hint = `display: flex;\ngap: ${px}px;`;
    starterCode = `${baseStyle}  .${cls} {\n    /* flex ve gap ekle */\n  }\n  .item { flex: 1; background: #1e293b; padding: 10px; border-radius: 6px; text-align: center; }\n</style>\n<div class="${cls}"><div class="item">${item}</div><div class="item">${hero}</div></div>\n`;
    solutionCode = `${baseStyle}  .${cls} {\n    display: flex;\n    gap: ${px}px;\n  }\n  .item { flex: 1; background: #1e293b; padding: 10px; border-radius: 6px; text-align: center; }\n</style>\n<div class="${cls}"><div class="item">${item}</div><div class="item">${hero}</div></div>\n`;
    expectedOutput = `${item} ve ${hero} kutuları yan yana hizalanır.`;
    checks = [
      { id: `fl-${lessonNumber}`, label: 'display: flex tanımlı', pattern: 'display\\s*:\\s*flex', flags: 'i', errorMessage: 'display: flex; ekle.' },
      { id: `gp-${lessonNumber}`, label: `gap: ${px}px tanımlı`, pattern: `gap\\s*:\\s*${px}px`, flags: 'i', errorMessage: `gap: ${px}px; ekle.` },
    ];
  } else if (chapterIdx === 7) {
    title = `${item} Grid Düzeni`;
    lessonText = `display: grid ve grid-template-columns: 1fr 1fr iki eşit sütunlu temiz yerleşim sağlar.`;
    task = `.${cls} sınıfına display: grid; ve grid-template-columns: 1fr 1fr; ekle.`;
    hint = `display: grid;\ngrid-template-columns: 1fr 1fr;`;
    starterCode = `${baseStyle}  .${cls} {\n    gap: 10px;\n    /* grid kurallarını ekle */\n  }\n  .hucre { background: #1e293b; padding: 12px; border-radius: 8px; text-align: center; }\n</style>\n<div class="${cls}"><div class="hucre">${item}</div><div class="hucre">${hero}</div></div>\n`;
    solutionCode = `${baseStyle}  .${cls} {\n    display: grid;\n    grid-template-columns: 1fr 1fr;\n    gap: 10px;\n  }\n  .hucre { background: #1e293b; padding: 12px; border-radius: 8px; text-align: center; }\n</style>\n<div class="${cls}"><div class="hucre">${item}</div><div class="hucre">${hero}</div></div>\n`;
    expectedOutput = `İki eşit sütunlu ${item} ızgarası görünür.`;
    checks = [
      { id: `gr-${lessonNumber}`, label: 'display: grid tanımlı', pattern: 'display\\s*:\\s*grid', flags: 'i', errorMessage: 'display: grid; ekle.' },
      { id: `gc-${lessonNumber}`, label: '2 eşit sütun (1fr 1fr)', pattern: 'grid-template-columns\\s*:\\s*1fr\\s+1fr', flags: 'i', errorMessage: 'grid-template-columns: 1fr 1fr; ekle.' },
    ];
  } else if (chapterIdx === 8) {
    title = `${item} Renk ve Boşluk`;
    lessonText = `padding iç boşluğu, border-radius ise köşe yumuşaklığını belirler.`;
    task = `.${cls} sınıfına padding: ${px}px; ve border-radius: ${radius}px; uygula.`;
    hint = `padding: ${px}px;\nborder-radius: ${radius}px;`;
    starterCode = `${baseStyle}  .${cls} {\n    background: #1e293b;\n    color: ${col};\n    /* padding ve border-radius ekle */\n  }\n</style>\n<div class="${cls}">${item} - ${hero}</div>\n`;
    solutionCode = `${baseStyle}  .${cls} {\n    background: #1e293b;\n    color: ${col};\n    padding: ${px}px;\n    border-radius: ${radius}px;\n  }\n</style>\n<div class="${cls}">${item} - ${hero}</div>\n`;
    expectedOutput = `Yuvarlatılmış köşeli renkli ${item} kutusu.`;
    checks = [
      { id: `pd-${lessonNumber}`, label: `padding: ${px}px eklendi`, pattern: `padding\\s*:\\s*${px}px`, flags: 'i', errorMessage: `padding: ${px}px; ekle.` },
      { id: `br-${lessonNumber}`, label: `border-radius: ${radius}px eklendi`, pattern: `border-radius\\s*:\\s*${radius}px`, flags: 'i', errorMessage: `border-radius: ${radius}px; ekle.` },
    ];
  } else {
    title = `${item} Mini Bileşen`;
    lessonText = `Başlık, açıklama ve aksiyon butonunu tek bir <article> içinde birleştirerek gerçek arayüz bileşeni üretiriz.`;
    task = `<article class="${cls}"> içine <h2>${item}</h2>, <p>${hero} hazır.</p> ve <button>Aç</button> ekle.`;
    hint = `<h2>${item}</h2>\n<p>${hero} hazır.</p>\n<button>Aç</button>`;
    starterCode = `${baseStyle}  .${cls} { background: #1e293b; border: 1px solid #334155; border-radius: 10px; padding: 16px; }\n  button { background: ${col}; color: #052e16; border: none; border-radius: 6px; padding: 6px 12px; font-weight: 700; margin-top: 8px; }\n</style>\n<article class="${cls}">\n  <!-- Bileşeni tamamla -->\n</article>\n`;
    solutionCode = `${baseStyle}  .${cls} { background: #1e293b; border: 1px solid #334155; border-radius: 10px; padding: 16px; }\n  button { background: ${col}; color: #052e16; border: none; border-radius: 6px; padding: 6px 12px; font-weight: 700; margin-top: 8px; }\n</style>\n<article class="${cls}">\n  <h2>${item}</h2>\n  <p>${hero} hazır.</p>\n  <button>Aç</button>\n</article>\n`;
    expectedOutput = `${item} mini arayüz kartı.`;
    checks = [
      { id: `mh-${lessonNumber}`, label: `<h2>${item}</h2> eklendi`, pattern: `<h2[^>]*>\\s*${item}\\s*</h2>`, flags: 'i', errorMessage: `<h2>${item}</h2> ekle.` },
      { id: `mb-${lessonNumber}`, label: '<button>Aç</button> eklendi', pattern: `<button[^>]*>\\s*Aç\\s*</button>`, flags: 'i', errorMessage: '<button>Aç</button> ekle.' },
    ];
  }

  return {
    id: `${spec.courseId}-${lessonNumber}`,
    courseId: spec.courseId,
    lessonNumber,
    section: spec.section,
    sectionTitle: spec.sectionTitle,
    language: spec.language,
    fileName: `${slug(item)}_${lessonNumber}.${spec.ext}`,
    chapter,
    title,
    topic: Object.values(spec.topics)[chapterIdx - 2],
    difficulty: difficultyFor(lessonNumber),
    xp: xpFor(lessonNumber),
    lesson: lessonText,
    task,
    hint,
    starterCode,
    solutionCode,
    expectedOutput,
    checks,
    isHtmlPreview: true,
  };
}

function buildCodeLesson(
  spec: LangSpec,
  lessonNumber: number,
  chapter: string,
  chapterIdx: number,
  idx: number,
): Omit<LessonUnit, 'unitNumber'> {
  const item = spec.domainItems[idx];
  const hero = spec.heroNames[idx];
  const v = spec.varNames[idx];
  const c = spec.comment;
  const numA = 10 + idx * 5;
  const numB = 2 + (idx % 4);
  const sum = numA + numB * 5;
  const prod = numA * numB;
  const diff = numA + 20 - idx * 2;
  const threshold = 50 + idx * 3;
  const highVal = threshold + 15;
  const loopMax = 3 + (idx % 3); // 3, 4, or 5
  const msg = `${item}: ${hero}`;
  const lang = spec.language;

  let title = '';
  let lessonText = '';
  let task = '';
  let hint = '';
  let starterCode = '';
  let solutionCode = '';
  let expectedOutput = '';
  let checks: LessonUnit['checks'] = [];

  const printLine = (expr: string): string => {
    if (lang === 'Python' || lang === 'Lua' || lang === 'Luau' || lang === 'GDScript') return `print(${expr})`;
    if (lang === 'JavaScript' || lang === 'TypeScript') return `console.log(${expr});`;
    if (lang === 'C#') return `Debug.Log(${expr});`;
    return `std::cout << ${expr} << std::endl;`;
  };

  const wrapProgram = (body: string): string => {
    if (lang === 'C++') return `#include <iostream>\n\nint main() {\n${body}\n    return 0;\n}\n`;
    if (lang === 'GDScript') return `extends Node\n\nfunc _ready():\n${body}\n`;
    return `${body}\n`;
  };

  const indent = lang === 'C++' || lang === 'GDScript' ? '    ' : '';

  if (chapterIdx === 2) {
    // Console Output practice
    title = `${item} Mesajı Yazdır`;
    lessonText = `${lang} dilinde konsola metin yazdırmak, kodun akışını ve sonuçlarını doğrulamanın en hızlı yoludur.`;
    task = `Konsola tam olarak "${msg}" yazdıran satırı tamamla.`;
    hint = printLine(`"${msg}"`);
    starterCode = wrapProgram(`${indent}${c} "${msg}" yazdır\n${indent}${printLine('""')}`);
    solutionCode = wrapProgram(`${indent}${printLine(`"${msg}"`)}`);
    expectedOutput = msg;
    checks = [
      { id: `${spec.courseId}-${lessonNumber}-o`, label: `Çıktı "${msg}"`, outputIncludes: msg, errorMessage: `Beklenen çıktı "${msg}".` },
    ];
  } else if (chapterIdx === 3) {
    // Variables & Constants
    title = `${item} Değişkeni (${v})`;
    lessonText = `${lang} içinde değerleri anlamlı değişken adlarıyla saklamak kodu okunabilir ve sürdürülebilir kılar.`;
    task = `${v} değişkenine ${numA} değerini ata ve konsola yazdır.`;
    hint = `${v} = ${numA} -> ${printLine(v)}`;
    if (lang === 'Python') {
      starterCode = `${v} = 0\nprint(${v})\n`;
      solutionCode = `${v} = ${numA}\nprint(${v})\n`;
    } else if (lang === 'JavaScript') {
      starterCode = `const ${v} = 0;\nconsole.log(${v});\n`;
      solutionCode = `const ${v} = ${numA};\nconsole.log(${v});\n`;
    } else if (lang === 'TypeScript') {
      starterCode = `const ${v}: number = 0;\nconsole.log(${v});\n`;
      solutionCode = `const ${v}: number = ${numA};\nconsole.log(${v});\n`;
    } else if (lang === 'Lua' || lang === 'Luau') {
      starterCode = `local ${v} = 0\nprint(${v})\n`;
      solutionCode = `local ${v} = ${numA}\nprint(${v})\n`;
    } else if (lang === 'C#') {
      starterCode = `int ${v} = 0;\nDebug.Log(${v});\n`;
      solutionCode = `int ${v} = ${numA};\nDebug.Log(${v});\n`;
    } else if (lang === 'GDScript') {
      starterCode = `extends Node\nvar ${v} = 0\n\nfunc _ready():\n    print(${v})\n`;
      solutionCode = `extends Node\nvar ${v} = ${numA}\n\nfunc _ready():\n    print(${v})\n`;
    } else {
      starterCode = `#include <iostream>\n\nint main() {\n    int ${v} = 0;\n    std::cout << ${v} << std::endl;\n    return 0;\n}\n`;
      solutionCode = `#include <iostream>\n\nint main() {\n    int ${v} = ${numA};\n    std::cout << ${v} << std::endl;\n    return 0;\n}\n`;
    }
    expectedOutput = String(numA);
    checks = [
      { id: `${spec.courseId}-${lessonNumber}-v`, label: `${v} değeri ${numA} olarak ayarlandı`, pattern: `\\b${v}\\b[^=]*=\\s*${numA}`, errorMessage: `${v} değerini ${numA} yap.` },
      { id: `${spec.courseId}-${lessonNumber}-o`, label: `Çıktı "${numA}"`, outputIncludes: String(numA), errorMessage: `Beklenen çıktı "${numA}".` },
    ];
  } else if (chapterIdx === 4) {
    // Arithmetic & Operators
    const opType = idx % 3;
    const rhs = opType === 0 ? `${numA} * ${numB}` : opType === 1 ? `${numA} + ${numB * 5}` : `${numA + 20} - ${idx * 2}`;
    const expected = opType === 0 ? prod : opType === 1 ? sum : diff;
    const opLabel = opType === 0 ? 'Çarpma' : opType === 1 ? 'Toplama' : 'Çıkarma';
    title = `${item} ${opLabel} Hesabı`;
    lessonText = `Oyun mekaniği ve iş kuralları sayısal hesaplamalara dayanır. İfadeyi ${v} değişkenine atayıp sonucu kontrol et.`;
    task = `${v} değerini (${rhs}) işlemiyle hesaplayıp konsola ${expected} yazdır.`;
    hint = `${v} = ${rhs}`;
    if (lang === 'Python') {
      starterCode = `${v} = 0\nprint(${v})\n`;
      solutionCode = `${v} = ${rhs}\nprint(${v})\n`;
    } else if (lang === 'JavaScript') {
      starterCode = `const ${v} = 0;\nconsole.log(${v});\n`;
      solutionCode = `const ${v} = ${rhs};\nconsole.log(${v});\n`;
    } else if (lang === 'TypeScript') {
      starterCode = `const ${v}: number = 0;\nconsole.log(${v});\n`;
      solutionCode = `const ${v}: number = ${rhs};\nconsole.log(${v});\n`;
    } else if (lang === 'Lua' || lang === 'Luau') {
      starterCode = `local ${v} = 0\nprint(${v})\n`;
      solutionCode = `local ${v} = ${rhs}\nprint(${v})\n`;
    } else if (lang === 'C#') {
      starterCode = `int ${v} = 0;\nDebug.Log(${v});\n`;
      solutionCode = `int ${v} = ${rhs};\nDebug.Log(${v});\n`;
    } else if (lang === 'GDScript') {
      starterCode = `extends Node\n\nfunc _ready():\n    var ${v} = 0\n    print(${v})\n`;
      solutionCode = `extends Node\n\nfunc _ready():\n    var ${v} = ${rhs}\n    print(${v})\n`;
    } else {
      starterCode = `#include <iostream>\n\nint main() {\n    int ${v} = 0;\n    std::cout << ${v} << std::endl;\n    return 0;\n}\n`;
      solutionCode = `#include <iostream>\n\nint main() {\n    int ${v} = ${rhs};\n    std::cout << ${v} << std::endl;\n    return 0;\n}\n`;
    }
    expectedOutput = String(expected);
    checks = [
      { id: `${spec.courseId}-${lessonNumber}-o`, label: `Çıktı "${expected}"`, outputIncludes: String(expected), errorMessage: `${rhs} sonucu ${expected} olmalıdır.` },
    ];
  } else if (chapterIdx === 5) {
    // Conditionals
    title = `${item} Eşik Kontrolü`;
    lessonText = `if / else karar yapıları belirlenen eşik değeri (${threshold}) aşıldığında farklı davranış çalıştırır.`;
    task = `${v} >= ${threshold} ise "${item} Tamam" yazdıran koşulu oluştur.`;
    hint = `if ${v} >= ${threshold} -> "${item} Tamam"`;
    if (lang === 'Python') {
      starterCode = `${v} = ${highVal}\n# Koşulu ekle\n`;
      solutionCode = `${v} = ${highVal}\nif ${v} >= ${threshold}:\n    print("${item} Tamam")\nelse:\n    print("Yetersiz")\n`;
    } else if (lang === 'JavaScript') {
      starterCode = `const ${v} = ${highVal};\n// Koşulu ekle\n`;
      solutionCode = `const ${v} = ${highVal};\nif (${v} >= ${threshold}) {\n  console.log("${item} Tamam");\n} else {\n  console.log("Yetersiz");\n}\n`;
    } else if (lang === 'TypeScript') {
      starterCode = `const ${v}: number = ${highVal};\n// Koşulu ekle\n`;
      solutionCode = `const ${v}: number = ${highVal};\nif (${v} >= ${threshold}) {\n  console.log("${item} Tamam");\n} else {\n  console.log("Yetersiz");\n}\n`;
    } else if (lang === 'Lua' || lang === 'Luau') {
      starterCode = `local ${v} = ${highVal}\n-- Koşulu ekle\n`;
      solutionCode = `local ${v} = ${highVal}\nif ${v} >= ${threshold} then\n    print("${item} Tamam")\nelse\n    print("Yetersiz")\nend\n`;
    } else if (lang === 'C#') {
      starterCode = `int ${v} = ${highVal};\n// Koşulu ekle\n`;
      solutionCode = `int ${v} = ${highVal};\nif (${v} >= ${threshold})\n{\n    Debug.Log("${item} Tamam");\n}\nelse\n{\n    Debug.Log("Yetersiz");\n}\n`;
    } else if (lang === 'GDScript') {
      starterCode = `var ${v} = ${highVal}\n\nfunc _ready():\n    pass\n`;
      solutionCode = `var ${v} = ${highVal}\n\nfunc _ready():\n    if ${v} >= ${threshold}:\n        print("${item} Tamam")\n    else:\n        print("Yetersiz")\n`;
    } else {
      starterCode = `#include <iostream>\n\nint main() {\n    int ${v} = ${highVal};\n    // Koşulu ekle\n    return 0;\n}\n`;
      solutionCode = `#include <iostream>\n\nint main() {\n    int ${v} = ${highVal};\n    if (${v} >= ${threshold}) {\n        std::cout << "${item} Tamam" << std::endl;\n    } else {\n        std::cout << "Yetersiz" << std::endl;\n    }\n    return 0;\n}\n`;
    }
    expectedOutput = `${item} Tamam`;
    checks = [
      { id: `${spec.courseId}-${lessonNumber}-i`, label: `${v} >= ${threshold} koşulu yazıldı`, pattern: `if\\s*\\(?\\s*${v}\\s*>=\\s*${threshold}`, errorMessage: `if ${v} >= ${threshold} koşulunu yaz.` },
      { id: `${spec.courseId}-${lessonNumber}-o`, label: `Çıktı "${item} Tamam"`, outputIncludes: `${item} Tamam`, errorMessage: `Beklenen çıktı "${item} Tamam".` },
    ];
  } else if (chapterIdx === 6) {
    // Loops
    title = `${item} Döngüsü (1..${loopMax})`;
    lessonText = `Tekrarlanan işlemleri döngüyle yazmak hem daha kısadır hem de hata ihtimalini düşürür.`;
    task = `1’den ${loopMax}’e kadar sayıları alt alta yazdıran for döngüsü kur.`;
    hint = `1..${loopMax} aralığında dönen for döngüsü içinde sayacı yazdır.`;
    if (lang === 'Python') {
      starterCode = `# 1..${loopMax} yazdır\n`;
      solutionCode = `for i in range(1, ${loopMax + 1}):\n    print(i)\n`;
    } else if (lang === 'JavaScript' || lang === 'TypeScript') {
      starterCode = `// 1..${loopMax} yazdır\n`;
      solutionCode = `for (let i = 1; i <= ${loopMax}; i++) {\n  console.log(i);\n}\n`;
    } else if (lang === 'Lua' || lang === 'Luau') {
      starterCode = `-- 1..${loopMax} yazdır\n`;
      solutionCode = `for i = 1, ${loopMax} do\n    print(i)\nend\n`;
    } else if (lang === 'C#') {
      starterCode = `// 1..${loopMax} yazdır\n`;
      solutionCode = `for (int i = 1; i <= ${loopMax}; i++)\n{\n    Debug.Log("" + i);\n}\n`;
    } else if (lang === 'GDScript') {
      starterCode = `func _ready():\n    pass\n`;
      solutionCode = `func _ready():\n    for i in range(1, ${loopMax + 1}):\n        print(i)\n`;
    } else {
      starterCode = `#include <iostream>\n\nint main() {\n    // 1..${loopMax} yazdır\n    return 0;\n}\n`;
      solutionCode = `#include <iostream>\n\nint main() {\n    for (int i = 1; i <= ${loopMax}; i++) {\n        std::cout << i << std::endl;\n    }\n    return 0;\n}\n`;
    }
    expectedOutput = Array.from({ length: loopMax }, (_, k) => String(k + 1)).join('\n');
    checks = [
      { id: `${spec.courseId}-${lessonNumber}-f`, label: 'for döngüsü kullanıldı', pattern: '\\bfor\\b', errorMessage: 'Bir for döngüsü oluştur.' },
      { id: `${spec.courseId}-${lessonNumber}-o`, label: `Çıktı ${loopMax} değerini içeriyor`, outputIncludes: String(loopMax), errorMessage: `1..${loopMax} sayıları yazdırılmalıdır.` },
    ];
  } else if (chapterIdx === 7) {
    // Data structures / records / collections
    title = `${item} Veri Yapısı`;
    lessonText = `İlişkili bilgileri tek bir yapı veya koleksiyonda toplamak ${lang} projelerini düzenli tutar.`;
    task = `${item} kaydından "${hero}" bilgisini çıkarıp konsola yazdır.`;
    hint = `İlgili anahtar/alan adını kullanarak "${hero}" değerini yazdır.`;
    if (lang === 'Python') {
      starterCode = `kayit = {"ad": "${hero}", "tur": "${item}"}\n# "ad" alanını yazdır\n`;
      solutionCode = `kayit = {"ad": "${hero}", "tur": "${item}"}\nprint(kayit["ad"])\n`;
    } else if (lang === 'JavaScript') {
      starterCode = `const kayit = { ad: "${hero}", tur: "${item}" };\n// kayit.ad yazdır\n`;
      solutionCode = `const kayit = { ad: "${hero}", tur: "${item}" };\nconsole.log(kayit.ad);\n`;
    } else if (lang === 'TypeScript') {
      starterCode = `interface Kayit { ad: string; tur: string; }\nconst kayit: Kayit = { ad: "${hero}", tur: "${item}" };\n`;
      solutionCode = `interface Kayit { ad: string; tur: string; }\nconst kayit: Kayit = { ad: "${hero}", tur: "${item}" };\nconsole.log(kayit.ad);\n`;
    } else if (lang === 'Lua' || lang === 'Luau') {
      starterCode = `local kayit = { ad = "${hero}", tur = "${item}" }\n-- kayit.ad yazdır\n`;
      solutionCode = `local kayit = { ad = "${hero}", tur = "${item}" }\nprint(kayit.ad)\n`;
    } else if (lang === 'C#') {
      starterCode = `string ad = "${hero}";\n// ad değerini Debug.Log ile yazdır\n`;
      solutionCode = `string ad = "${hero}";\nDebug.Log(ad);\n`;
    } else if (lang === 'GDScript') {
      starterCode = `@export var ad = "${hero}"\n\nfunc _ready():\n    pass\n`;
      solutionCode = `@export var ad = "${hero}"\n\nfunc _ready():\n    print(ad)\n`;
    } else {
      starterCode = `#include <iostream>\n#include <string>\n\nint main() {\n    std::string ad = "${hero}";\n    return 0;\n}\n`;
      solutionCode = `#include <iostream>\n#include <string>\n\nint main() {\n    std::string ad = "${hero}";\n    std::cout << ad << std::endl;\n    return 0;\n}\n`;
    }
    expectedOutput = hero;
    checks = [
      { id: `${spec.courseId}-${lessonNumber}-o`, label: `Çıktı "${hero}"`, outputIncludes: hero, errorMessage: `Beklenen çıktı "${hero}".` },
    ];
  } else if (chapterIdx === 8) {
    // Functions / Calculations
    const factor = 2 + (idx % 3);
    const val = numA * factor;
    title = `${item} Çarpan Fonksiyonu`;
    lessonText = `Hesaplama kurallarını fonksiyon veya metot içine almak kod tekrarını önler ve test etmeyi kolaylaştırır.`;
    task = `${numA} değerini ${factor} ile çarpıp sonucu (${val}) konsola yazdır.`;
    hint = `${numA} * ${factor} sonucunu hesapla ve yazdır.`;
    if (lang === 'Python') {
      starterCode = `def hesapla(x):\n    return x\n\nprint(hesapla(${numA}))\n`;
      solutionCode = `def hesapla(x):\n    return x * ${factor}\n\nprint(hesapla(${numA}))\n`;
    } else if (lang === 'JavaScript') {
      starterCode = `const hesapla = (x) => x;\nconsole.log(hesapla(${numA}));\n`;
      solutionCode = `const hesapla = (x) => x * ${factor};\nconsole.log(hesapla(${numA}));\n`;
    } else if (lang === 'TypeScript') {
      starterCode = `function hesapla(x: number): number {\n  return x;\n}\nconsole.log(hesapla(${numA}));\n`;
      solutionCode = `function hesapla(x: number): number {\n  return x * ${factor};\n}\nconsole.log(hesapla(${numA}));\n`;
    } else if (lang === 'Lua' || lang === 'Luau') {
      starterCode = `local function hesapla(x)\n    return x\nend\n\nprint(hesapla(${numA}))\n`;
      solutionCode = `local function hesapla(x)\n    return x * ${factor}\nend\n\nprint(hesapla(${numA}))\n`;
    } else if (lang === 'C#') {
      starterCode = `public int Hesapla(int x)\n{\n    return x;\n}\nDebug.Log(Hesapla(${numA}));\n`;
      solutionCode = `public int Hesapla(int x)\n{\n    return x * ${factor};\n}\nDebug.Log(Hesapla(${numA}));\n`;
    } else if (lang === 'GDScript') {
      starterCode = `var taban = ${numA}\n\nfunc _ready():\n    var sonuc = taban\n    print(sonuc)\n`;
      solutionCode = `var taban = ${numA}\n\nfunc _ready():\n    var sonuc = taban * ${factor}\n    print(sonuc)\n`;
    } else {
      starterCode = `#include <iostream>\n\nint main() {\n    int taban = ${numA};\n    int sonuc = taban;\n    std::cout << sonuc << std::endl;\n    return 0;\n}\n`;
      solutionCode = `#include <iostream>\n\nint main() {\n    int taban = ${numA};\n    int sonuc = taban * ${factor};\n    std::cout << sonuc << std::endl;\n    return 0;\n}\n`;
    }
    expectedOutput = String(val);
    checks = [
      { id: `${spec.courseId}-${lessonNumber}-m`, label: `* ${factor} işlemi kullanıldı`, pattern: `\\*\\s*${factor}`, errorMessage: `Değeri ${factor} ile çarp.` },
      { id: `${spec.courseId}-${lessonNumber}-o`, label: `Çıktı "${val}"`, outputIncludes: String(val), errorMessage: `${numA} * ${factor} = ${val} olmalıdır.` },
    ];
  } else {
    // Chapter 9: Mini Applied Scenarios
    const statusText = `${item} Hazır - ${hero}`;
    title = `${item} Mini Projesi`;
    lessonText = `Son bölümde ${lang} bilgilerini birleştirerek gerçek bir senaryo çıktısı üretiyorsun.`;
    task = `${v} değişkenini tanımlayıp "${statusText}" durum mesajını konsola yazdır.`;
    hint = printLine(`"${statusText}"`);
    if (lang === 'Python') {
      starterCode = `${v} = "${hero}"\n# "${statusText}" yazdır\n`;
      solutionCode = `${v} = "${hero}"\nprint("${statusText}")\n`;
    } else if (lang === 'JavaScript') {
      starterCode = `const ${v} = "${hero}";\n// "${statusText}" yazdır\n`;
      solutionCode = `const ${v} = "${hero}";\nconsole.log("${statusText}");\n`;
    } else if (lang === 'TypeScript') {
      starterCode = `const ${v}: string = "${hero}";\n// "${statusText}" yazdır\n`;
      solutionCode = `const ${v}: string = "${hero}";\nconsole.log("${statusText}");\n`;
    } else if (lang === 'Lua' || lang === 'Luau') {
      starterCode = `local ${v} = "${hero}"\n-- "${statusText}" yazdır\n`;
      solutionCode = `local ${v} = "${hero}"\nprint("${statusText}")\n`;
    } else if (lang === 'C#') {
      starterCode = `string ${v} = "${hero}";\n// "${statusText}" yazdır\n`;
      solutionCode = `string ${v} = "${hero}";\nDebug.Log("${statusText}");\n`;
    } else if (lang === 'GDScript') {
      starterCode = `var ${v} = "${hero}"\n\nfunc _ready():\n    pass\n`;
      solutionCode = `var ${v} = "${hero}"\n\nfunc _ready():\n    print("${statusText}")\n`;
    } else {
      starterCode = `#include <iostream>\n#include <string>\n\nint main() {\n    std::string ${v} = "${hero}";\n    // "${statusText}" yazdır\n    return 0;\n}\n`;
      solutionCode = `#include <iostream>\n#include <string>\n\nint main() {\n    std::string ${v} = "${hero}";\n    std::cout << "${statusText}" << std::endl;\n    return 0;\n}\n`;
    }
    expectedOutput = statusText;
    checks = [
      { id: `${spec.courseId}-${lessonNumber}-o`, label: `Çıktı "${statusText}"`, outputIncludes: statusText, errorMessage: `Beklenen çıktı "${statusText}".` },
    ];
  }

  return {
    id: `${spec.courseId}-${lessonNumber}`,
    courseId: spec.courseId,
    lessonNumber,
    section: spec.section,
    sectionTitle: spec.sectionTitle,
    language: spec.language,
    fileName: `${slug(item)}_${lessonNumber}.${spec.ext}`,
    chapter,
    title,
    topic: Object.values(spec.topics)[chapterIdx - 2],
    difficulty: difficultyFor(lessonNumber),
    xp: xpFor(lessonNumber),
    lesson: lessonText,
    task,
    hint,
    starterCode,
    solutionCode,
    expectedOutput,
    checks,
  };
}

export function expandCourseTo90(
  courseId: CourseId,
  baseLessons: Omit<LessonUnit, 'unitNumber'>[],
): Omit<LessonUnit, 'unitNumber'>[] {
  const spec = SPECS[courseId];
  const chapterTitles = [
    `Bölüm 2: ${spec.topics.ch2}`,
    `Bölüm 3: ${spec.topics.ch3}`,
    `Bölüm 4: ${spec.topics.ch4}`,
    `Bölüm 5: ${spec.topics.ch5}`,
    `Bölüm 6: ${spec.topics.ch6}`,
    `Bölüm 7: ${spec.topics.ch7}`,
    `Bölüm 8: ${spec.topics.ch8}`,
    `Bölüm 9: ${spec.topics.ch9}`,
  ];

  const normalizedBase = baseLessons.slice(0, 10).map((lesson) => ({
    ...lesson,
    chapter: 'Bölüm 1: Temeller',
  }));

  const extras: Omit<LessonUnit, 'unitNumber'>[] = [];
  for (let cOffset = 0; cOffset < 8; cOffset++) {
    const chapterIdx = cOffset + 2; // 2..9
    const chapter = chapterTitles[cOffset];
    for (let idx = 0; idx < 10; idx++) {
      const lessonNumber = 10 + cOffset * 10 + idx + 1; // 11..90
      if (courseId === 'htmlcss') {
        extras.push(buildHtmlLesson(spec, lessonNumber, chapter, chapterIdx, idx));
      } else {
        extras.push(buildCodeLesson(spec, lessonNumber, chapter, chapterIdx, idx));
      }
    }
  }

  return [...normalizedBase, ...extras];
}
