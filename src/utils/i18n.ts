export type LocaleId =
  | 'tr'
  | 'en'
  | 'es'
  | 'de'
  | 'fr'
  | 'pt'
  | 'it'
  | 'ru'
  | 'ja'
  | 'ko'
  | 'zh'
  | 'ar';

export interface LocaleMeta {
  id: LocaleId;
  nativeName: string;
  englishName: string;
  flagCode: string; // lowercase ISO code matching /flags/<code>.svg
  intlLocale: string;
  dir: 'ltr' | 'rtl';
}

export const LOCALE_STORAGE_KEY = 'kodlingo_locale_v1';

export const SUPPORTED_LOCALES: LocaleMeta[] = [
  { id: 'tr', nativeName: 'Türkçe', englishName: 'Turkish', flagCode: 'tr', intlLocale: 'tr-TR', dir: 'ltr' },
  { id: 'en', nativeName: 'English', englishName: 'English', flagCode: 'gb', intlLocale: 'en-US', dir: 'ltr' },
  { id: 'es', nativeName: 'Español', englishName: 'Spanish', flagCode: 'es', intlLocale: 'es-ES', dir: 'ltr' },
  { id: 'de', nativeName: 'Deutsch', englishName: 'German', flagCode: 'de', intlLocale: 'de-DE', dir: 'ltr' },
  { id: 'fr', nativeName: 'Français', englishName: 'French', flagCode: 'fr', intlLocale: 'fr-FR', dir: 'ltr' },
  { id: 'pt', nativeName: 'Português', englishName: 'Portuguese', flagCode: 'br', intlLocale: 'pt-BR', dir: 'ltr' },
  { id: 'it', nativeName: 'Italiano', englishName: 'Italian', flagCode: 'it', intlLocale: 'it-IT', dir: 'ltr' },
  { id: 'ru', nativeName: 'Русский', englishName: 'Russian', flagCode: 'ru', intlLocale: 'ru-RU', dir: 'ltr' },
  { id: 'ja', nativeName: '日本語', englishName: 'Japanese', flagCode: 'jp', intlLocale: 'ja-JP', dir: 'ltr' },
  { id: 'ko', nativeName: '한국어', englishName: 'Korean', flagCode: 'kr', intlLocale: 'ko-KR', dir: 'ltr' },
  { id: 'zh', nativeName: '中文', englishName: 'Chinese', flagCode: 'cn', intlLocale: 'zh-CN', dir: 'ltr' },
  { id: 'ar', nativeName: 'العربية', englishName: 'Arabic', flagCode: 'sa', intlLocale: 'ar-SA-u-nu-latn', dir: 'rtl' },
];

export const LOCALE_MAP: Record<LocaleId, LocaleMeta> = SUPPORTED_LOCALES.reduce(
  (acc, item) => {
    acc[item.id] = item;
    return acc;
  },
  {} as Record<LocaleId, LocaleMeta>,
);

export function isLocaleId(value: unknown): value is LocaleId {
  return typeof value === 'string' && SUPPORTED_LOCALES.some((l) => l.id === value);
}

const COUNTRY_TO_LOCALE: Record<string, LocaleId> = {
  TR: 'tr', AZ: 'tr',
  US: 'en', GB: 'en', CA: 'en', AU: 'en', NZ: 'en', IE: 'en', IN: 'en', SG: 'en', ZA: 'en', NG: 'en',
  ES: 'es', MX: 'es', AR: 'es', CO: 'es', CL: 'es', PE: 'es', UY: 'es', EC: 'es', VE: 'es',
  DE: 'de', AT: 'de', CH: 'de',
  FR: 'fr', BE: 'fr', LU: 'fr',
  BR: 'pt', PT: 'pt',
  IT: 'it',
  RU: 'ru', KZ: 'ru', BY: 'ru',
  JP: 'ja',
  KR: 'ko',
  CN: 'zh', TW: 'zh', HK: 'zh',
  SA: 'ar', AE: 'ar', EG: 'ar', MA: 'ar', QA: 'ar', KW: 'ar', JO: 'ar', IQ: 'ar', DZ: 'ar', TN: 'ar',
};

export function suggestLocaleForCountry(countryCode: string): LocaleId | null {
  return COUNTRY_TO_LOCALE[countryCode.toUpperCase()] ?? null;
}

export function loadLocale(): LocaleId {
  if (typeof window === 'undefined') return 'tr';
  try {
    const raw = window.localStorage.getItem(LOCALE_STORAGE_KEY);
    if (isLocaleId(raw)) return raw;
  } catch {
    // Ignore storage errors
  }
  return 'tr';
}

export function saveLocale(locale: LocaleId): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(LOCALE_STORAGE_KEY, locale);
  } catch {
    // Ignore storage errors
  }
}

export function applyLocaleToDocument(locale: LocaleId): void {
  if (typeof document === 'undefined') return;
  const meta = LOCALE_MAP[locale];
  document.documentElement.lang = locale;
  document.documentElement.dir = meta.dir;
}

export function formatLocalizedNumber(value: number, locale: LocaleId): string {
  try {
    return new Intl.NumberFormat(LOCALE_MAP[locale].intlLocale).format(value);
  } catch {
    return String(value);
  }
}

export interface TranslationStrings {
  nav: {
    courses: string;
    part1: string;
    part2: string;
    leagues: string;
    skins: string;
    city: string;
    workshop: string;
    friends: string;
    progress: string;
    install: string;
    signIn: string;
    account: string;
    startFirst: string;
    continueBtn: string;
    backToCourse: string;
    developer: string;
    localeBtnTitle: string;
  };
  hero: {
    title: string;
    subtitle: string;
    startLesson: string;
    continueLesson: string;
    leagues: string;
    randomLesson: string;
  };
  kpi: {
    totalXp: string;
    streak: string;
    days: string;
    completedLessons: string;
    rank: string;
    peak: string;
    xpLeft: string;
  };
  daily: {
    title: string;
    goalLabel: string;
    rewardReady: string;
    claim: string;
    claimed: string;
  };
  hub: {
    filterAll: string;
    filterPart1: string;
    filterPart2: string;
    searchPlaceholder: string;
    noSearchResults: string;
    lessonsUnit: string;
    enterCourse: string;
    continueCourse: string;
    reviewCourse: string;
  };
  studio: {
    courseSuffix: string;
    completed: string;
    prev: string;
    next: string;
    shortDesc: string;
    task: string;
    expectedOutput: string;
    showHint: string;
    hideHint: string;
    showSolution: string;
    criteria: string;
    myNotes: string;
    notesPlaceholder: string;
    saved: string;
    cheatSheet: string;
    open: string;
    hide: string;
    copy: string;
    copied: string;
    resetCode: string;
    noEnergyNote: string;
    checkCode: string;
    consoleOutput: string;
    livePreview: string;
    runPrompt: string;
    noOutput: string;
    nextLesson: string;
    courseDone: string;
    shortcutHint: string;
  };
  progress: {
    title: string;
    allCourses: string;
    totalXp: string;
    completedLessons: string;
    currentStreak: string;
    bestStreak: string;
    weeklyTitle: string;
    weeklySubtitle: string;
    rankTitle: string;
    achievementsTitle: string;
    achievementsSubtitle: string;
    claimAll: string;
    filterAll: string;
    filterUnlocked: string;
    filterLocked: string;
    sectionTitle: string;
    courseTitle: string;
    goToCourse: string;
    manageDataTitle: string;
    manageDataSubtitle: string;
    exportBackup: string;
    importBackup: string;
    resetBtn: string;
    confirmReset: string;
    cancel: string;
    unlockedCountLabel: string;
  };
  footer: {
    summary: string;
    account: string;
    signIn: string;
    desktopShortcut: string;
    cloudSync: string;
    localStorage: string;
    languageRegion: string;
  };
  localeModal: {
    title: string;
    subtitle: string;
    languageSection: string;
    countrySection: string;
    searchCountry: string;
    allRegions: string;
    suggestedHint: string;
    applySuggested: string;
    activeLabel: string;
    done: string;
  };
  toast: {
    unlocked: string;
    rewardReady: string;
    claimBtn: string;
  };
}

export const TRANSLATIONS: Record<LocaleId, TranslationStrings> = {
  tr: {
    nav: {
      courses: 'Kurslar', part1: 'Kısım 1', part2: 'Kısım 2', leagues: 'Ligler',
      skins: 'Skinler', city: 'KodŞehir', workshop: 'Atölye', friends: 'Arkadaşlar', progress: 'İlerleme', install: 'Kur',
      signIn: 'Giriş', account: 'Hesabım', startFirst: 'İlk Kursa Başla',
      continueBtn: 'Devam Et', backToCourse: 'Kursa Dön', developer: 'Geliştirici',
      localeBtnTitle: 'Dil ve ülke seç',
    },
    hero: {
      title: 'Oyun ve yazılım dillerini kod yazarak öğren.',
      subtitle: '9 ayrı kursta toplam 810 uygulamalı ders var. Can veya enerji sınırı olmadan editörde yaz, çıktını anında gör ve haftalık liglerde yüksel.',
      startLesson: 'İlk Derse Başla', continueLesson: 'Devam Et', leagues: 'Ligler', randomLesson: 'Rastgele Ders',
    },
    kpi: {
      totalXp: 'Toplam XP', streak: 'Günlük seri', days: 'gün',
      completedLessons: 'Tamamlanan ders', rank: 'Rank', peak: 'Zirve', xpLeft: 'XP kaldı',
    },
    daily: {
      title: 'Günlük Görevler', goalLabel: 'Günlük hedef:', rewardReady: 'başarım ödülü hazır',
      claim: 'Ödülü Al', claimed: 'Alındı',
    },
    hub: {
      filterAll: 'Tümü', filterPart1: 'Kısım 1', filterPart2: 'Kısım 2',
      searchPlaceholder: 'Ders veya konu ara (ör. for, class, Flexbox)',
      noSearchResults: 'Eşleşen ders bulunamadı.', lessonsUnit: 'ders',
      enterCourse: 'Kursa Gir', continueCourse: 'Devam Et', reviewCourse: 'Tekrar Et',
    },
    studio: {
      courseSuffix: 'Kursu', completed: 'Tamamlandı', prev: 'Önceki', next: 'Sonraki',
      shortDesc: 'Kısa Açıklama', task: 'Görev', expectedOutput: 'Beklenen Örnek Çıktı',
      showHint: 'İpucu Göster', hideHint: 'İpucunu Gizle', showSolution: 'Çözümü Göster',
      criteria: 'Kontrol Kriterleri', myNotes: 'Ders Notlarım',
      notesPlaceholder: 'Bu derste aklında tutmak istediğin notları buraya yaz (otomatik kaydedilir).',
      saved: 'Kayıtlı', cheatSheet: 'Sözdizimi Özeti', open: 'Aç', hide: 'Gizle',
      copy: 'Kopyala', copied: 'Kopyalandı', resetCode: 'Kodu Sıfırla',
      noEnergyNote: 'Can veya enerji sınırı yok · Sınırsız deneme hakkı',
      checkCode: 'Kodu Kontrol Et', consoleOutput: 'Konsol Çıktısı', livePreview: 'Canlı Önizleme',
      runPrompt: 'Çıktıyı görmek için “Kodu Kontrol Et” butonuna bas.',
      noOutput: '(Çıktı üretilmedi)', nextLesson: 'Sonraki Derse Geç',
      courseDone: 'Kurs Tamamlandı — Kursa Dön', shortcutHint: 'Ctrl+Enter ile kontrol et',
    },
    progress: {
      title: 'İlerleme Özeti', allCourses: 'Tüm Kurslar', totalXp: 'Toplam XP',
      completedLessons: 'Tamamlanan Ders', currentStreak: 'Güncel Seri', bestStreak: 'En Uzun Seri',
      weeklyTitle: 'Son 7 Gün Çalışma Özeti', weeklySubtitle: 'Bu cihazda tamamlanan günlük ders ve kazanılan XP dağılımı.',
      rankTitle: 'Rank Sistemi', achievementsTitle: 'Başarımlar',
      achievementsSubtitle: 'Gerçek ders, seri, XP, kurs, not ve lig ilerlemenle açılan rozetler ve bonus XP ödülleri.',
      claimAll: 'Tüm Ödülleri Topla', filterAll: 'Hepsi', filterUnlocked: 'Açılanlar',
      filterLocked: 'Kilitliler', sectionTitle: 'Kısım Bazlı İlerleme', courseTitle: 'Kurslara Göre Durum',
      goToCourse: 'Kursa git', manageDataTitle: 'Yerel Verileri Yönet',
      manageDataSubtitle: 'Tüm XP, dersler, kod taslakları, skin ve ders notlarını JSON olarak yedekleyip geri yükleyebilirsin.',
      exportBackup: 'Yedek İndir', importBackup: 'Yedek Yükle', resetBtn: 'İlerlemeyi Sıfırla',
      confirmReset: 'Eminim, Sıfırla', cancel: 'Vazgeç', unlockedCountLabel: 'açıldı',
    },
    footer: {
      summary: 'KodLingo · 9 kurs, 810 etkileşimli ders', account: 'Hesabım', signIn: 'Giriş Yap',
      desktopShortcut: 'Masaüstü Kısayolu', cloudSync: 'Bulut hesabında eşitleniyor.',
      localStorage: 'Yerel tarayıcı hafızası.', languageRegion: 'Dil / Ülke',
    },
    localeModal: {
      title: 'Ülke ve Dil Ayarları',
      subtitle: 'Uygulama dilini ve bayraklı forma / bölge ülkeni seç.',
      languageSection: 'Arayüz Dili (12 Dil)',
      countrySection: 'Ülken (195+ Ülke)',
      searchCountry: 'Ülke veya kod ara (ör. Türkiye, DE, JP)',
      allRegions: 'Tümü',
      suggestedHint: 'Seçtiğin ülke için önerilen dil:',
      applySuggested: 'Dili Uygula',
      activeLabel: 'Aktif',
      done: 'Tamam',
    },
    toast: { unlocked: 'Başarım Açıldı!', rewardReady: 'XP ödül hazır', claimBtn: 'Ödülü Al' },
  },

  en: {
    nav: {
      courses: 'Courses', part1: 'Part 1', part2: 'Part 2', leagues: 'Leagues',
      skins: 'Skins', city: 'CodeCity', workshop: 'Game Lab', friends: 'Friends', progress: 'Progress', install: 'Install',
      signIn: 'Sign In', account: 'Account', startFirst: 'Start First Course',
      continueBtn: 'Continue', backToCourse: 'Back to Course', developer: 'Developer',
      localeBtnTitle: 'Select language and country',
    },
    hero: {
      title: 'Learn game and software languages by writing real code.',
      subtitle: '9 dedicated courses with 810 hands-on lessons. No hearts or energy limits — code in the editor, check your output instantly, and climb weekly leagues.',
      startLesson: 'Start First Lesson', continueLesson: 'Continue', leagues: 'Leagues', randomLesson: 'Random Lesson',
    },
    kpi: {
      totalXp: 'Total XP', streak: 'Daily streak', days: 'days',
      completedLessons: 'Completed lessons', rank: 'Rank', peak: 'Max', xpLeft: 'XP left',
    },
    daily: {
      title: 'Daily Quests', goalLabel: 'Daily goal:', rewardReady: 'achievement reward(s) ready',
      claim: 'Claim', claimed: 'Claimed',
    },
    hub: {
      filterAll: 'All', filterPart1: 'Part 1', filterPart2: 'Part 2',
      searchPlaceholder: 'Search lessons or topics (e.g. for, class, Flexbox)',
      noSearchResults: 'No matching lessons found.', lessonsUnit: 'lessons',
      enterCourse: 'Open Course', continueCourse: 'Continue', reviewCourse: 'Review',
    },
    studio: {
      courseSuffix: 'Course', completed: 'Completed', prev: 'Prev', next: 'Next',
      shortDesc: 'Overview', task: 'Task', expectedOutput: 'Expected Output',
      showHint: 'Show Hint', hideHint: 'Hide Hint', showSolution: 'Show Solution',
      criteria: 'Check Criteria', myNotes: 'Lesson Notes',
      notesPlaceholder: 'Write personal notes for this lesson (auto-saved).',
      saved: 'Saved', cheatSheet: 'Syntax Cheat Sheet', open: 'Open', hide: 'Hide',
      copy: 'Copy', copied: 'Copied', resetCode: 'Reset Code',
      noEnergyNote: 'No hearts or energy limits · Unlimited retries',
      checkCode: 'Check Code', consoleOutput: 'Console Output', livePreview: 'Live Preview',
      runPrompt: 'Press “Check Code” to see your output.',
      noOutput: '(No output produced)', nextLesson: 'Next Lesson',
      courseDone: 'Course Complete — Back to Course', shortcutHint: 'Press Ctrl+Enter to check',
    },
    progress: {
      title: 'Progress Summary', allCourses: 'All Courses', totalXp: 'Total XP',
      completedLessons: 'Completed Lessons', currentStreak: 'Current Streak', bestStreak: 'Best Streak',
      weeklyTitle: 'Last 7 Days Activity', weeklySubtitle: 'Daily completed lessons and XP earned on this device.',
      rankTitle: 'Rank System', achievementsTitle: 'Achievements',
      achievementsSubtitle: 'Badges and bonus XP rewards unlocked by your real lessons, streaks, XP, notes, and leagues.',
      claimAll: 'Claim All Rewards', filterAll: 'All', filterUnlocked: 'Unlocked',
      filterLocked: 'Locked', sectionTitle: 'Progress by Section', courseTitle: 'Course Breakdown',
      goToCourse: 'Open course', manageDataTitle: 'Manage Local Data',
      manageDataSubtitle: 'Export or restore all XP, lessons, code drafts, skin, and notes as JSON.',
      exportBackup: 'Export Backup', importBackup: 'Import Backup', resetBtn: 'Reset Progress',
      confirmReset: 'Confirm Reset', cancel: 'Cancel', unlockedCountLabel: 'unlocked',
    },
    footer: {
      summary: 'KodLingo · 9 courses, 810 interactive lessons', account: 'Account', signIn: 'Sign In',
      desktopShortcut: 'Desktop App', cloudSync: 'Synced to cloud account.',
      localStorage: 'Local browser storage.', languageRegion: 'Language / Country',
    },
    localeModal: {
      title: 'Country & Language',
      subtitle: 'Choose your app language and country jersey / region.',
      languageSection: 'Interface Language (12 Languages)',
      countrySection: 'Your Country (195+ Countries)',
      searchCountry: 'Search country or code (e.g. Turkey, DE, JP)',
      allRegions: 'All',
      suggestedHint: 'Suggested language for this country:',
      applySuggested: 'Switch Language',
      activeLabel: 'Active',
      done: 'Done',
    },
    toast: { unlocked: 'Achievement Unlocked!', rewardReady: 'XP reward ready', claimBtn: 'Claim' },
  },

  es: {
    nav: {
      courses: 'Cursos', part1: 'Parte 1', part2: 'Parte 2', leagues: 'Ligas',
      skins: 'Skins', city: 'CódigoCiudad', workshop: 'Taller', friends: 'Amigos', progress: 'Progreso', install: 'Instalar',
      signIn: 'Entrar', account: 'Cuenta', startFirst: 'Empezar',
      continueBtn: 'Continuar', backToCourse: 'Volver al curso', developer: 'Desarrollador',
      localeBtnTitle: 'Seleccionar idioma y país',
    },
    hero: {
      title: 'Aprende lenguajes de juegos y software escribiendo código real.',
      subtitle: '9 cursos dedicados con 810 lecciones prácticas. Sin vidas ni energía: escribe en el editor, verifica tu salida y sube de liga.',
      startLesson: 'Primera lección', continueLesson: 'Continuar', leagues: 'Ligas', randomLesson: 'Lección aleatoria',
    },
    kpi: {
      totalXp: 'XP total', streak: 'Racha diaria', days: 'días',
      completedLessons: 'Lecciones completadas', rank: 'Rango', peak: 'Máximo', xpLeft: 'XP restantes',
    },
    daily: {
      title: 'Misiones diarias', goalLabel: 'Meta diaria:', rewardReady: 'recompensa(s) lista(s)',
      claim: 'Reclamar', claimed: 'Reclamado',
    },
    hub: {
      filterAll: 'Todos', filterPart1: 'Parte 1', filterPart2: 'Parte 2',
      searchPlaceholder: 'Buscar lecciones o temas (ej. for, class, Flexbox)',
      noSearchResults: 'No se encontraron lecciones.', lessonsUnit: 'lecciones',
      enterCourse: 'Abrir curso', continueCourse: 'Continuar', reviewCourse: 'Repasar',
    },
    studio: {
      courseSuffix: 'Curso', completed: 'Completado', prev: 'Anterior', next: 'Siguiente',
      shortDesc: 'Resumen', task: 'Tarea', expectedOutput: 'Salida esperada',
      showHint: 'Ver pista', hideHint: 'Ocultar pista', showSolution: 'Ver solución',
      criteria: 'Criterios', myNotes: 'Mis notas',
      notesPlaceholder: 'Escribe notas personales para esta lección (autoguardado).',
      saved: 'Guardado', cheatSheet: 'Guía rápida', open: 'Abrir', hide: 'Ocultar',
      copy: 'Copiar', copied: 'Copiado', resetCode: 'Reiniciar código',
      noEnergyNote: 'Sin límites de energía · Intentos ilimitados',
      checkCode: 'Verificar código', consoleOutput: 'Consola', livePreview: 'Vista previa',
      runPrompt: 'Pulsa “Verificar código” para ver la salida.',
      noOutput: '(Sin salida)', nextLesson: 'Siguiente lección',
      courseDone: 'Curso completado', shortcutHint: 'Ctrl+Enter para verificar',
    },
    progress: {
      title: 'Resumen de progreso', allCourses: 'Todos los cursos', totalXp: 'XP total',
      completedLessons: 'Lecciones', currentStreak: 'Racha actual', bestStreak: 'Mejor racha',
      weeklyTitle: 'Actividad (7 días)', weeklySubtitle: 'Lecciones y XP ganados en este dispositivo.',
      rankTitle: 'Sistema de rangos', achievementsTitle: 'Logros',
      achievementsSubtitle: 'Insignias y XP extra desbloqueados con tu progreso real.',
      claimAll: 'Reclamar todo', filterAll: 'Todos', filterUnlocked: 'Desbloqueados',
      filterLocked: 'Bloqueados', sectionTitle: 'Por sección', courseTitle: 'Por curso',
      goToCourse: 'Ir al curso', manageDataTitle: 'Gestionar datos locales',
      manageDataSubtitle: 'Exporta o restaura tu progreso, notas y skin en JSON.',
      exportBackup: 'Exportar JSON', importBackup: 'Importar JSON', resetBtn: 'Reiniciar',
      confirmReset: 'Confirmar', cancel: 'Cancelar', unlockedCountLabel: 'desbloqueados',
    },
    footer: {
      summary: 'KodLingo · 9 cursos, 810 lecciones interactivas', account: 'Cuenta', signIn: 'Entrar',
      desktopShortcut: 'App de escritorio', cloudSync: 'Sincronizado en la nube.',
      localStorage: 'Almacenamiento local.', languageRegion: 'Idioma / País',
    },
    localeModal: {
      title: 'País e idioma',
      subtitle: 'Elige el idioma de la interfaz y la bandera de tu país.',
      languageSection: 'Idioma de la interfaz (12)',
      countrySection: 'Tu país (195+)',
      searchCountry: 'Buscar país o código (ej. ES, MX, TR)',
      allRegions: 'Todos',
      suggestedHint: 'Idioma sugerido:',
      applySuggested: 'Aplicar idioma',
      activeLabel: 'Activo',
      done: 'Listo',
    },
    toast: { unlocked: '¡Logro desbloqueado!', rewardReady: 'XP lista', claimBtn: 'Reclamar' },
  },

  de: {
    nav: {
      courses: 'Kurse', part1: 'Teil 1', part2: 'Teil 2', leagues: 'Ligen',
      skins: 'Skins', city: 'CodeStadt', workshop: 'Werkstatt', friends: 'Freunde', progress: 'Fortschritt', install: 'App',
      signIn: 'Login', account: 'Konto', startFirst: 'Starten',
      continueBtn: 'Weiter', backToCourse: 'Zum Kurs', developer: 'Entwickler',
      localeBtnTitle: 'Sprache und Land wählen',
    },
    hero: {
      title: 'Lerne Spiele- und Programmiersprachen durch echtes Coden.',
      subtitle: '9 Kurse mit 810 interaktiven Lektionen. Keine Herzen oder Energielimits — schreibe Code, prüfe die Ausgabe sofort und steige in Ligen auf.',
      startLesson: 'Erste Lektion', continueLesson: 'Weiter', leagues: 'Ligen', randomLesson: 'Zufällige Lektion',
    },
    kpi: {
      totalXp: 'Gesamt-XP', streak: 'Serie', days: 'Tage',
      completedLessons: 'Abgeschlossen', rank: 'Rang', peak: 'Max', xpLeft: 'XP übrig',
    },
    daily: {
      title: 'Tägliche Aufgaben', goalLabel: 'Tagesziel:', rewardReady: 'Belohnung(en) bereit',
      claim: 'Abholen', claimed: 'Abgeholt',
    },
    hub: {
      filterAll: 'Alle', filterPart1: 'Teil 1', filterPart2: 'Teil 2',
      searchPlaceholder: 'Lektionen suchen (z. B. for, class, Flexbox)',
      noSearchResults: 'Keine passenden Lektionen.', lessonsUnit: 'Lektionen',
      enterCourse: 'Öffnen', continueCourse: 'Weiter', reviewCourse: 'Wiederholen',
    },
    studio: {
      courseSuffix: 'Kurs', completed: 'Fertig', prev: 'Zurück', next: 'Weiter',
      shortDesc: 'Überblick', task: 'Aufgabe', expectedOutput: 'Erwartete Ausgabe',
      showHint: 'Tipp zeigen', hideHint: 'Tipp verbergen', showSolution: 'Lösung zeigen',
      criteria: 'Kriterien', myNotes: 'Notizen',
      notesPlaceholder: 'Persönliche Notizen für diese Lektion (automatisch gespeichert).',
      saved: 'Gespeichert', cheatSheet: 'Kurzreferenz', open: 'Öffnen', hide: 'Schließen',
      copy: 'Kopieren', copied: 'Kopiert', resetCode: 'Zurücksetzen',
      noEnergyNote: 'Keine Energielimits · Unbegrenzte Versuche',
      checkCode: 'Code prüfen', consoleOutput: 'Konsole', livePreview: 'Vorschau',
      runPrompt: 'Klicke „Code prüfen“, um die Ausgabe zu sehen.',
      noOutput: '(Keine Ausgabe)', nextLesson: 'Nächste Lektion',
      courseDone: 'Kurs abgeschlossen', shortcutHint: 'Strg+Enter zum Prüfen',
    },
    progress: {
      title: 'Fortschritt', allCourses: 'Alle Kurse', totalXp: 'Gesamt-XP',
      completedLessons: 'Lektionen', currentStreak: 'Aktuelle Serie', bestStreak: 'Beste Serie',
      weeklyTitle: 'Letzte 7 Tage', weeklySubtitle: 'Abgeschlossene Lektionen und XP auf diesem Gerät.',
      rankTitle: 'Rangsystem', achievementsTitle: 'Erfolge',
      achievementsSubtitle: 'Abzeichen und Bonus-XP durch deinen echten Fortschritt.',
      claimAll: 'Alle abholen', filterAll: 'Alle', filterUnlocked: 'Erreicht',
      filterLocked: 'Gesperrt', sectionTitle: 'Nach Bereich', courseTitle: 'Nach Kurs',
      goToCourse: 'Zum Kurs', manageDataTitle: 'Lokale Daten',
      manageDataSubtitle: 'Sichere oder lade deinen Fortschritt als JSON.',
      exportBackup: 'Backup laden', importBackup: 'Importieren', resetBtn: 'Zurücksetzen',
      confirmReset: 'Bestätigen', cancel: 'Abbrechen', unlockedCountLabel: 'erreicht',
    },
    footer: {
      summary: 'KodLingo · 9 Kurse, 810 interaktive Lektionen', account: 'Konto', signIn: 'Login',
      desktopShortcut: 'Desktop-App', cloudSync: 'Mit Cloud synchronisiert.',
      localStorage: 'Lokaler Speicher.', languageRegion: 'Sprache / Land',
    },
    localeModal: {
      title: 'Land & Sprache',
      subtitle: 'Wähle deine App-Sprache und dein Länder-Trikot.',
      languageSection: 'Oberflächensprache (12)',
      countrySection: 'Dein Land (195+)',
      searchCountry: 'Land oder Code suchen (z. B. DE, TR, JP)',
      allRegions: 'Alle',
      suggestedHint: 'Empfohlene Sprache:',
      applySuggested: 'Übernehmen',
      activeLabel: 'Aktiv',
      done: 'Fertig',
    },
    toast: { unlocked: 'Erfolg freigeschaltet!', rewardReady: 'XP bereit', claimBtn: 'Abholen' },
  },

  fr: {
    nav: {
      courses: 'Cours', part1: 'Partie 1', part2: 'Partie 2', leagues: 'Ligues',
      skins: 'Skins', city: 'CodeVille', workshop: 'Atelier', friends: 'Amis', progress: 'Progrès', install: 'Installer',
      signIn: 'Connexion', account: 'Compte', startFirst: 'Commencer',
      continueBtn: 'Continuer', backToCourse: 'Retour', developer: 'Développeur',
      localeBtnTitle: 'Choisir la langue et le pays',
    },
    hero: {
      title: 'Apprenez les langages de jeu et logiciels en écrivant du code.',
      subtitle: '9 cours et 810 leçons pratiques. Sans vies ni énergie : codez, vérifiez vos sorties instantanément et montez dans les ligues.',
      startLesson: 'Première leçon', continueLesson: 'Continuer', leagues: 'Ligues', randomLesson: 'Leçon aléatoire',
    },
    kpi: {
      totalXp: 'XP total', streak: 'Série', days: 'jours',
      completedLessons: 'Leçons terminées', rank: 'Rang', peak: 'Max', xpLeft: 'XP restants',
    },
    daily: {
      title: 'Quêtes du jour', goalLabel: 'Objectif :', rewardReady: 'récompense(s) prête(s)',
      claim: 'Réclamer', claimed: 'Obtenu',
    },
    hub: {
      filterAll: 'Tous', filterPart1: 'Partie 1', filterPart2: 'Partie 2',
      searchPlaceholder: 'Rechercher une leçon (ex. for, class, Flexbox)',
      noSearchResults: 'Aucune leçon trouvée.', lessonsUnit: 'leçons',
      enterCourse: 'Ouvrir', continueCourse: 'Continuer', reviewCourse: 'Revoir',
    },
    studio: {
      courseSuffix: 'Cours', completed: 'Terminé', prev: 'Préc.', next: 'Suiv.',
      shortDesc: 'Résumé', task: 'Mission', expectedOutput: 'Sortie attendue',
      showHint: 'Indice', hideHint: 'Masquer', showSolution: 'Solution',
      criteria: 'Critères', myNotes: 'Notes',
      notesPlaceholder: 'Écrivez vos notes personnelles (sauvegarde auto).',
      saved: 'Enregistré', cheatSheet: 'Aide-mémoire', open: 'Ouvrir', hide: 'Fermer',
      copy: 'Copier', copied: 'Copié', resetCode: 'Réinitialiser',
      noEnergyNote: 'Sans limite d’énergie · Essais illimités',
      checkCode: 'Vérifier', consoleOutput: 'Console', livePreview: 'Aperçu',
      runPrompt: 'Cliquez sur « Vérifier » pour voir la sortie.',
      noOutput: '(Aucune sortie)', nextLesson: 'Leçon suivante',
      courseDone: 'Cours terminé', shortcutHint: 'Ctrl+Entrée pour vérifier',
    },
    progress: {
      title: 'Progression', allCourses: 'Tous les cours', totalXp: 'XP total',
      completedLessons: 'Leçons', currentStreak: 'Série actuelle', bestStreak: 'Meilleure série',
      weeklyTitle: 'Activité (7 jours)', weeklySubtitle: 'Leçons et XP gagnés sur cet appareil.',
      rankTitle: 'Système de rangs', achievementsTitle: 'Succès',
      achievementsSubtitle: 'Badges et bonus XP débloqués par votre progression réelle.',
      claimAll: 'Tout réclamer', filterAll: 'Tous', filterUnlocked: 'Débloqués',
      filterLocked: 'Verrouillés', sectionTitle: 'Par section', courseTitle: 'Par cours',
      goToCourse: 'Ouvrir', manageDataTitle: 'Données locales',
      manageDataSubtitle: 'Exportez ou restaurez votre sauvegarde en JSON.',
      exportBackup: 'Exporter', importBackup: 'Importer', resetBtn: 'Réinitialiser',
      confirmReset: 'Confirmer', cancel: 'Annuler', unlockedCountLabel: 'débloqués',
    },
    footer: {
      summary: 'KodLingo · 9 cours, 810 leçons interactives', account: 'Compte', signIn: 'Connexion',
      desktopShortcut: 'App bureau', cloudSync: 'Synchronisé dans le cloud.',
      localStorage: 'Stockage local.', languageRegion: 'Langue / Pays',
    },
    localeModal: {
      title: 'Pays et langue',
      subtitle: 'Choisissez la langue de l’interface et votre pays.',
      languageSection: 'Langue (12)',
      countrySection: 'Votre pays (195+)',
      searchCountry: 'Chercher un pays (ex. FR, TR, JP)',
      allRegions: 'Tous',
      suggestedHint: 'Langue suggérée :',
      applySuggested: 'Appliquer',
      activeLabel: 'Actif',
      done: 'Terminé',
    },
    toast: { unlocked: 'Succès débloqué !', rewardReady: 'XP prête', claimBtn: 'Réclamer' },
  },

  pt: {
    nav: {
      courses: 'Cursos', part1: 'Parte 1', part2: 'Parte 2', leagues: 'Ligas',
      skins: 'Skins', city: 'CódigoCidade', workshop: 'Oficina', friends: 'Amigos', progress: 'Progresso', install: 'Instalar',
      signIn: 'Entrar', account: 'Conta', startFirst: 'Começar',
      continueBtn: 'Continuar', backToCourse: 'Voltar', developer: 'Dev',
      localeBtnTitle: 'Escolher idioma e país',
    },
    hero: {
      title: 'Aprenda linguagens de jogos e software escrevendo código real.',
      subtitle: '9 cursos com 810 aulas práticas. Sem vidas ou energia — escreva no editor, veja a saída na hora e suba nas ligas.',
      startLesson: 'Primeira aula', continueLesson: 'Continuar', leagues: 'Ligas', randomLesson: 'Aula aleatória',
    },
    kpi: {
      totalXp: 'XP total', streak: 'Sequência', days: 'dias',
      completedLessons: 'Aulas concluídas', rank: 'Rank', peak: 'Máx', xpLeft: 'XP restantes',
    },
    daily: {
      title: 'Missões diárias', goalLabel: 'Meta diária:', rewardReady: 'recompensa(s) pronta(s)',
      claim: 'Resgatar', claimed: 'Resgatado',
    },
    hub: {
      filterAll: 'Todos', filterPart1: 'Parte 1', filterPart2: 'Parte 2',
      searchPlaceholder: 'Buscar aulas (ex. for, class, Flexbox)',
      noSearchResults: 'Nenhuma aula encontrada.', lessonsUnit: 'aulas',
      enterCourse: 'Abrir curso', continueCourse: 'Continuar', reviewCourse: 'Revisar',
    },
    studio: {
      courseSuffix: 'Curso', completed: 'Concluído', prev: 'Ant.', next: 'Próx.',
      shortDesc: 'Resumo', task: 'Tarefa', expectedOutput: 'Saída esperada',
      showHint: 'Dica', hideHint: 'Ocultar', showSolution: 'Solução',
      criteria: 'Critérios', myNotes: 'Notas',
      notesPlaceholder: 'Escreva suas anotações pessoais (salvas automaticamente).',
      saved: 'Salvo', cheatSheet: 'Cola de sintaxe', open: 'Abrir', hide: 'Fechar',
      copy: 'Copiar', copied: 'Copiado', resetCode: 'Resetar',
      noEnergyNote: 'Sem limites de energia · Tentativas ilimitadas',
      checkCode: 'Verificar', consoleOutput: 'Console', livePreview: 'Prévia',
      runPrompt: 'Clique em “Verificar” para ver a saída.',
      noOutput: '(Sem saída)', nextLesson: 'Próxima aula',
      courseDone: 'Curso concluído', shortcutHint: 'Ctrl+Enter para verificar',
    },
    progress: {
      title: 'Resumo de Progresso', allCourses: 'Todos os cursos', totalXp: 'XP total',
      completedLessons: 'Aulas', currentStreak: 'Sequência atual', bestStreak: 'Melhor sequência',
      weeklyTitle: 'Últimos 7 dias', weeklySubtitle: 'Aulas e XP ganhos neste dispositivo.',
      rankTitle: 'Sistema de Ranks', achievementsTitle: 'Conquistas',
      achievementsSubtitle: 'Medalhas e XP bônus pelo seu progresso real.',
      claimAll: 'Resgatar tudo', filterAll: 'Todas', filterUnlocked: 'Conquistadas',
      filterLocked: 'Bloqueadas', sectionTitle: 'Por seção', courseTitle: 'Por curso',
      goToCourse: 'Ir ao curso', manageDataTitle: 'Dados locais',
      manageDataSubtitle: 'Exporte ou importe seu progresso em JSON.',
      exportBackup: 'Exportar', importBackup: 'Importar', resetBtn: 'Resetar',
      confirmReset: 'Confirmar', cancel: 'Cancelar', unlockedCountLabel: 'abertas',
    },
    footer: {
      summary: 'KodLingo · 9 cursos, 810 aulas interativas', account: 'Conta', signIn: 'Entrar',
      desktopShortcut: 'App desktop', cloudSync: 'Sincronizado na nuvem.',
      localStorage: 'Armazenamento local.', languageRegion: 'Idioma / País',
    },
    localeModal: {
      title: 'País e Idioma',
      subtitle: 'Escolha o idioma da interface e o país da sua camisa.',
      languageSection: 'Idioma (12)',
      countrySection: 'Seu país (195+)',
      searchCountry: 'Buscar país ou código (ex. BR, PT, TR)',
      allRegions: 'Todos',
      suggestedHint: 'Idioma sugerido:',
      applySuggested: 'Aplicar',
      activeLabel: 'Ativo',
      done: 'Pronto',
    },
    toast: { unlocked: 'Conquista desbloqueada!', rewardReady: 'XP pronta', claimBtn: 'Resgatar' },
  },

  it: {
    nav: {
      courses: 'Corsi', part1: 'Parte 1', part2: 'Parte 2', leagues: 'Leghe',
      skins: 'Skin', city: 'CodeCittà', workshop: 'Officina', friends: 'Amici', progress: 'Progressi', install: 'Installa',
      signIn: 'Accedi', account: 'Account', startFirst: 'Inizia',
      continueBtn: 'Continua', backToCourse: 'Torna', developer: 'Dev',
      localeBtnTitle: 'Scegli lingua e paese',
    },
    hero: {
      title: 'Impara i linguaggi di gioco e software scrivendo codice reale.',
      subtitle: '9 corsi e 810 lezioni pratiche. Nessun limite di energia: scrivi codice, controlla l’output e scala le leghe.',
      startLesson: 'Prima lezione', continueLesson: 'Continua', leagues: 'Leghe', randomLesson: 'Lezione casuale',
    },
    kpi: {
      totalXp: 'XP totali', streak: 'Serie', days: 'giorni',
      completedLessons: 'Lezioni completate', rank: 'Grado', peak: 'Max', xpLeft: 'XP rimasti',
    },
    daily: {
      title: 'Missioni giornaliere', goalLabel: 'Obiettivo:', rewardReady: 'premio/i pronto/i',
      claim: 'Riscatta', claimed: 'Riscattato',
    },
    hub: {
      filterAll: 'Tutti', filterPart1: 'Parte 1', filterPart2: 'Parte 2',
      searchPlaceholder: 'Cerca lezioni (es. for, class, Flexbox)',
      noSearchResults: 'Nessuna lezione trovata.', lessonsUnit: 'lezioni',
      enterCourse: 'Apri', continueCourse: 'Continua', reviewCourse: 'Ripassa',
    },
    studio: {
      courseSuffix: 'Corso', completed: 'Completata', prev: 'Prec.', next: 'Succ.',
      shortDesc: 'Panoramica', task: 'Compito', expectedOutput: 'Output atteso',
      showHint: 'Suggerimento', hideHint: 'Nascondi', showSolution: 'Soluzione',
      criteria: 'Criteri', myNotes: 'Note',
      notesPlaceholder: 'Scrivi note personali (salvataggio automatico).',
      saved: 'Salvato', cheatSheet: 'Riferimento rapido', open: 'Apri', hide: 'Chiudi',
      copy: 'Copia', copied: 'Copiato', resetCode: 'Reimposta',
      noEnergyNote: 'Nessun limite di energia · Tentativi illimitati',
      checkCode: 'Verifica', consoleOutput: 'Console', livePreview: 'Anteprima',
      runPrompt: 'Premi “Verifica” per vedere l’output.',
      noOutput: '(Nessun output)', nextLesson: 'Prossima lezione',
      courseDone: 'Corso completato', shortcutHint: 'Ctrl+Invio per verificare',
    },
    progress: {
      title: 'Riepilogo Progressi', allCourses: 'Tutti i corsi', totalXp: 'XP totali',
      completedLessons: 'Lezioni', currentStreak: 'Serie attuale', bestStreak: 'Miglior serie',
      weeklyTitle: 'Ultimi 7 giorni', weeklySubtitle: 'Lezioni e XP ottenuti su questo dispositivo.',
      rankTitle: 'Sistema Gradi', achievementsTitle: 'Obiettivi',
      achievementsSubtitle: 'Badge e bonus XP sbloccati dai tuoi progressi reali.',
      claimAll: 'Riscatta tutto', filterAll: 'Tutti', filterUnlocked: 'Sbloccati',
      filterLocked: 'Bloccati', sectionTitle: 'Per sezione', courseTitle: 'Per corso',
      goToCourse: 'Vai al corso', manageDataTitle: 'Dati locali',
      manageDataSubtitle: 'Esporta o importa il backup in JSON.',
      exportBackup: 'Esporta', importBackup: 'Importa', resetBtn: 'Azzera',
      confirmReset: 'Conferma', cancel: 'Annulla', unlockedCountLabel: 'sbloccati',
    },
    footer: {
      summary: 'KodLingo · 9 corsi, 810 lezioni interattive', account: 'Account', signIn: 'Accedi',
      desktopShortcut: 'App desktop', cloudSync: 'Sincronizzato nel cloud.',
      localStorage: 'Archivio locale.', languageRegion: 'Lingua / Paese',
    },
    localeModal: {
      title: 'Paese e Lingua',
      subtitle: 'Scegli la lingua dell’interfaccia e la tua bandiera.',
      languageSection: 'Lingua (12)',
      countrySection: 'Il tuo paese (195+)',
      searchCountry: 'Cerca paese o codice (es. IT, TR, JP)',
      allRegions: 'Tutti',
      suggestedHint: 'Lingua consigliata:',
      applySuggested: 'Applica',
      activeLabel: 'Attivo',
      done: 'Fatto',
    },
    toast: { unlocked: 'Obiettivo sbloccato!', rewardReady: 'XP pronta', claimBtn: 'Riscatta' },
  },

  ru: {
    nav: {
      courses: 'Курсы', part1: 'Часть 1', part2: 'Часть 2', leagues: 'Лиги',
      skins: 'Скины', city: 'КодГород', workshop: 'Мастерская', friends: 'Друзья', progress: 'Прогресс', install: 'Установить',
      signIn: 'Войти', account: 'Аккаунт', startFirst: 'Начать',
      continueBtn: 'Продолжить', backToCourse: 'К курсу', developer: 'Dev',
      localeBtnTitle: 'Выбрать язык и страну',
    },
    hero: {
      title: 'Изучайте языки игр и разработки, просто пиша код.',
      subtitle: '9 курсов и 810 практических уроков. Без жизней и энергии — пишите в редакторе, проверяйте вывод и поднимайтесь в лигах.',
      startLesson: 'Первый урок', continueLesson: 'Продолжить', leagues: 'Лиги', randomLesson: 'Случайный урок',
    },
    kpi: {
      totalXp: 'Всего XP', streak: 'Серия', days: 'дн.',
      completedLessons: 'Пройдено уроков', rank: 'Ранг', peak: 'Макс', xpLeft: 'XP осталось',
    },
    daily: {
      title: 'Ежедневные задания', goalLabel: 'Цель:', rewardReady: 'наград(ы) готово',
      claim: 'Забрать', claimed: 'Получено',
    },
    hub: {
      filterAll: 'Все', filterPart1: 'Часть 1', filterPart2: 'Часть 2',
      searchPlaceholder: 'Поиск уроков (напр. for, class, Flexbox)',
      noSearchResults: 'Уроки не найдены.', lessonsUnit: 'уроков',
      enterCourse: 'Открыть', continueCourse: 'Продолжить', reviewCourse: 'Повторить',
    },
    studio: {
      courseSuffix: 'Курс', completed: 'Пройдено', prev: 'Назад', next: 'Далее',
      shortDesc: 'Описание', task: 'Задача', expectedOutput: 'Ожидаемый вывод',
      showHint: 'Подсказка', hideHint: 'Скрыть', showSolution: 'Решение',
      criteria: 'Критерии', myNotes: 'Заметки',
      notesPlaceholder: 'Личные заметки к уроку (сохраняются автоматически).',
      saved: 'Сохранено', cheatSheet: 'Шпаргалка', open: 'Открыть', hide: 'Скрыть',
      copy: 'Копировать', copied: 'Скопировано', resetCode: 'Сбросить',
      noEnergyNote: 'Без ограничений энергии · Бесконечные попытки',
      checkCode: 'Проверить', consoleOutput: 'Консоль', livePreview: 'Превью',
      runPrompt: 'Нажмите «Проверить», чтобы увидеть вывод.',
      noOutput: '(Нет вывода)', nextLesson: 'Следующий урок',
      courseDone: 'Курс завершён', shortcutHint: 'Ctrl+Enter для проверки',
    },
    progress: {
      title: 'Прогресс', allCourses: 'Все курсы', totalXp: 'Всего XP',
      completedLessons: 'Уроки', currentStreak: 'Текущая серия', bestStreak: 'Лучшая серия',
      weeklyTitle: 'Последние 7 дней', weeklySubtitle: 'Уроки и XP на этом устройстве.',
      rankTitle: 'Система рангов', achievementsTitle: 'Достижения',
      achievementsSubtitle: 'Награды и бонусный XP за реальный прогресс.',
      claimAll: 'Забрать всё', filterAll: 'Все', filterUnlocked: 'Открытые',
      filterLocked: 'Закрытые', sectionTitle: 'По разделам', courseTitle: 'По курсам',
      goToCourse: 'Открыть', manageDataTitle: 'Локальные данные',
      manageDataSubtitle: 'Экспорт или импорт резервной копии в JSON.',
      exportBackup: 'Экспорт', importBackup: 'Импорт', resetBtn: 'Сбросить',
      confirmReset: 'Подтвердить', cancel: 'Отмена', unlockedCountLabel: 'открыто',
    },
    footer: {
      summary: 'KodLingo · 9 курсов, 810 интерактивных уроков', account: 'Аккаунт', signIn: 'Войти',
      desktopShortcut: 'Приложение', cloudSync: 'Синхронизация в облаке.',
      localStorage: 'Локальная память.', languageRegion: 'Язык / Страна',
    },
    localeModal: {
      title: 'Страна и язык',
      subtitle: 'Выберите язык интерфейса и флаг вашей страны.',
      languageSection: 'Язык интерфейса (12)',
      countrySection: 'Ваша страна (195+)',
      searchCountry: 'Поиск страны или кода (RU, TR, JP)',
      allRegions: 'Все',
      suggestedHint: 'Рекомендуемый язык:',
      applySuggested: 'Применить',
      activeLabel: 'Активен',
      done: 'Готово',
    },
    toast: { unlocked: 'Достижение открыто!', rewardReady: 'XP готово', claimBtn: 'Забрать' },
  },

  ja: {
    nav: {
      courses: 'コース', part1: 'パート1', part2: 'パート2', leagues: 'リーグ',
      skins: 'スキン', city: 'コード街', workshop: 'ラボ', friends: 'フレンド', progress: '進捗', install: '導入',
      signIn: 'ログイン', account: 'アカウント', startFirst: '始める',
      continueBtn: '続ける', backToCourse: 'コースへ', developer: '開発者',
      localeBtnTitle: '言語と国を選択',
    },
    hero: {
      title: '実際にコードを書いてゲーム・開発言語を学ぼう。',
      subtitle: '9コース・全810レッスンの実践型学習。ライフやエネルギー制限なし。エディタで書いて即チェックし、リーグを駆け上がろう。',
      startLesson: '最初のレッスン', continueLesson: '続ける', leagues: 'リーグ', randomLesson: 'ランダムレッスン',
    },
    kpi: {
      totalXp: '合計XP', streak: '連続日数', days: '日',
      completedLessons: '完了レッスン', rank: 'ランク', peak: '最高', xpLeft: 'XP 残り',
    },
    daily: {
      title: 'デイリークエスト', goalLabel: '今日の目標:', rewardReady: '件の報酬あり',
      claim: '受取', claimed: '受取済',
    },
    hub: {
      filterAll: 'すべて', filterPart1: 'パート1', filterPart2: 'パート2',
      searchPlaceholder: 'レッスン・トピックを検索 (例: for, class)',
      noSearchResults: '一致するレッスンが見つかりません。', lessonsUnit: 'レッスン',
      enterCourse: '開く', continueCourse: '続ける', reviewCourse: '復習',
    },
    studio: {
      courseSuffix: 'コース', completed: '完了', prev: '前へ', next: '次へ',
      shortDesc: '解説', task: '課題', expectedOutput: '出力例',
      showHint: 'ヒント', hideHint: '閉じる', showSolution: '解答を表示',
      criteria: '判定条件', myNotes: 'メモ',
      notesPlaceholder: 'このレッスンのメモ（自動保存）。',
      saved: '保存済', cheatSheet: '構文チートシート', open: '開く', hide: '閉じる',
      copy: 'コピー', copied: 'コピー済', resetCode: 'リセット',
      noEnergyNote: 'エネルギー制限なし・何度でも挑戦可能',
      checkCode: 'コード確認', consoleOutput: 'コンソール', livePreview: 'プレビュー',
      runPrompt: '「コード確認」を押して結果を表示します。',
      noOutput: '(出力なし)', nextLesson: '次のレッスンへ',
      courseDone: 'コース完了', shortcutHint: 'Ctrl+Enter で確認',
    },
    progress: {
      title: '進捗サマリー', allCourses: '全コース', totalXp: '合計XP',
      completedLessons: '完了数', currentStreak: '現在の連続', bestStreak: '最長連続',
      weeklyTitle: '直近7日間の学習', weeklySubtitle: 'この端末でのレッスン数と獲得XP。',
      rankTitle: 'ランクシステム', achievementsTitle: '実績',
      achievementsSubtitle: '学習成果に応じて解除されるバッジとボーナスXP。',
      claimAll: 'すべて受取', filterAll: 'すべて', filterUnlocked: '解除済',
      filterLocked: '未解除', sectionTitle: 'パート別', courseTitle: 'コース別',
      goToCourse: 'コースへ', manageDataTitle: 'ローカルデータ',
      manageDataSubtitle: '進捗やメモをJSONで保存・復元できます。',
      exportBackup: '書き出し', importBackup: '読み込み', resetBtn: 'リセット',
      confirmReset: '確定', cancel: 'キャンセル', unlockedCountLabel: '解除済',
    },
    footer: {
      summary: 'KodLingo · 9コース・810実践レッスン', account: 'アカウント', signIn: 'ログイン',
      desktopShortcut: 'デスクトップ版', cloudSync: 'クラウド同期中',
      localStorage: 'ローカル保存', languageRegion: '言語 / 国',
    },
    localeModal: {
      title: '国と言語の設定',
      subtitle: '表示言語とユニフォームの国旗を選択してください。',
      languageSection: '表示言語 (12言語)',
      countrySection: '国を選択 (195+)',
      searchCountry: '国名またはコードで検索 (例: JP, TR, US)',
      allRegions: 'すべて',
      suggestedHint: 'おすすめの言語:',
      applySuggested: '適用',
      activeLabel: '選択中',
      done: '完了',
    },
    toast: { unlocked: '実績解除！', rewardReady: 'XP報酬あり', claimBtn: '受け取る' },
  },

  ko: {
    nav: {
      courses: '코스', part1: '파트 1', part2: '파트 2', leagues: '리그',
      skins: '스킨', city: '코드시티', workshop: '실습실', friends: '친구', progress: '진행률', install: '설치',
      signIn: '로그인', account: '계정', startFirst: '시작하기',
      continueBtn: '계속하기', backToCourse: '코스로', developer: '개발자',
      localeBtnTitle: '언어 및 국가 선택',
    },
    hero: {
      title: '직접 코드를 작성하며 게임과 개발 언어를 배우세요.',
      subtitle: '9개 코스, 총 810개의 실습 레슨. 하트나 에너지 제한 없이 바로 작성하고 확인하며 주간 리그에 도전하세요.',
      startLesson: '첫 레슨 시작', continueLesson: '계속하기', leagues: '리그', randomLesson: '랜덤 레슨',
    },
    kpi: {
      totalXp: '총 XP', streak: '연속 학습', days: '일',
      completedLessons: '완료 레슨', rank: '랭크', peak: '최고', xpLeft: 'XP 남음',
    },
    daily: {
      title: '일일 퀘스트', goalLabel: '오늘 목표:', rewardReady: '개 보상 대기',
      claim: '받기', claimed: '완료',
    },
    hub: {
      filterAll: '전체', filterPart1: '파트 1', filterPart2: '파트 2',
      searchPlaceholder: '레슨 검색 (예: for, class, Flexbox)',
      noSearchResults: '일치하는 레슨이 없습니다.', lessonsUnit: '레슨',
      enterCourse: '입장', continueCourse: '계속', reviewCourse: '복습',
    },
    studio: {
      courseSuffix: '코스', completed: '완료', prev: '이전', next: '다음',
      shortDesc: '설명', task: '과제', expectedOutput: '예상 출력',
      showHint: '힌트', hideHint: '숨기기', showSolution: '정답 보기',
      criteria: '검사 기준', myNotes: '메모',
      notesPlaceholder: '이 레슨의 개인 메모를 입력하세요 (자동 저장).',
      saved: '저장됨', cheatSheet: '문법 요약', open: '열기', hide: '닫기',
      copy: '복사', copied: '복사됨', resetCode: '초기화',
      noEnergyNote: '에너지 제한 없음 · 무제한 도전',
      checkCode: '코드 확인', consoleOutput: '콘솔', livePreview: '미리보기',
      runPrompt: '출력을 보려면 "코드 확인"을 누르세요.',
      noOutput: '(출력 없음)', nextLesson: '다음 레슨',
      courseDone: '코스 완료', shortcutHint: 'Ctrl+Enter로 확인',
    },
    progress: {
      title: '진행 요약', allCourses: '전체 코스', totalXp: '총 XP',
      completedLessons: '완료 수', currentStreak: '현재 연속', bestStreak: '최장 연속',
      weeklyTitle: '최근 7일 학습', weeklySubtitle: '이 기기에서 완료한 레슨과 XP 기록.',
      rankTitle: '랭크 시스템', achievementsTitle: '업적',
      achievementsSubtitle: '실제 학습으로 해제되는 배지와 보너스 XP.',
      claimAll: '모두 받기', filterAll: '전체', filterUnlocked: '달성',
      filterLocked: '잠김', sectionTitle: '파트별', courseTitle: '코스별',
      goToCourse: '이동', manageDataTitle: '로컬 데이터',
      manageDataSubtitle: '진행률과 메모를 JSON으로 백업/복원합니다.',
      exportBackup: '내보내기', importBackup: '가져오기', resetBtn: '초기화',
      confirmReset: '확인', cancel: '취소', unlockedCountLabel: '달성',
    },
    footer: {
      summary: 'KodLingo · 9개 코스, 810개 실습 레슨', account: '계정', signIn: '로그인',
      desktopShortcut: '데스크톱 앱', cloudSync: '클라우드 동기화 중',
      localStorage: '로컬 저장소', languageRegion: '언어 / 국가',
    },
    localeModal: {
      title: '국가 및 언어',
      subtitle: '인터페이스 언어와 국가 유니폼을 선택하세요.',
      languageSection: '언어 (12개)',
      countrySection: '국가 (195+)',
      searchCountry: '국가 또는 코드 검색 (KR, TR, US)',
      allRegions: '전체',
      suggestedHint: '추천 언어:',
      applySuggested: '적용',
      activeLabel: '사용 중',
      done: '완료',
    },
    toast: { unlocked: '업적 달성!', rewardReady: 'XP 보상 가능', claimBtn: '받기' },
  },

  zh: {
    nav: {
      courses: '课程', part1: '第一部分', part2: '第二部分', leagues: '联赛',
      skins: '皮肤', city: '代码城', workshop: '工坊', friends: '好友', progress: '进度', install: '安装',
      signIn: '登录', account: '账户', startFirst: '开始学习',
      continueBtn: '继续', backToCourse: '返回课程', developer: '开发者',
      localeBtnTitle: '选择语言和国家',
    },
    hero: {
      title: '通过编写真实代码学习游戏与软件开发语言。',
      subtitle: '9门专属课程、共810节实战练习。没有体力或生命限制，实时运行检查并冲刺每周联赛。',
      startLesson: '开始第一节', continueLesson: '继续学习', leagues: '联赛', randomLesson: '随机课程',
    },
    kpi: {
      totalXp: '总 XP', streak: '连续天数', days: '天',
      completedLessons: '已完成课程', rank: '段位', peak: '最高', xpLeft: 'XP 升级',
    },
    daily: {
      title: '每日任务', goalLabel: '今日目标:', rewardReady: '项奖励可领',
      claim: '领取', claimed: '已领',
    },
    hub: {
      filterAll: '全部', filterPart1: '第一部分', filterPart2: '第二部分',
      searchPlaceholder: '搜索课程或主题（如 for, class）',
      noSearchResults: '未找到匹配课程。', lessonsUnit: '节',
      enterCourse: '进入', continueCourse: '继续', reviewCourse: '复习',
    },
    studio: {
      courseSuffix: '课程', completed: '已完成', prev: '上一节', next: '下一节',
      shortDesc: '简介', task: '任务', expectedOutput: '预期输出',
      showHint: '提示', hideHint: '隐藏', showSolution: '查看答案',
      criteria: '检查项', myNotes: '学习笔记',
      notesPlaceholder: '记录本节要点（自动保存）。',
      saved: '已保存', cheatSheet: '语法速查', open: '展开', hide: '收起',
      copy: '复制', copied: '已复制', resetCode: '重置',
      noEnergyNote: '无体力限制 · 无限次尝试',
      checkCode: '检查代码', consoleOutput: '控制台', livePreview: '实时预览',
      runPrompt: '点击“检查代码”查看输出。',
      noOutput: '(无输出)', nextLesson: '下一节',
      courseDone: '课程完成', shortcutHint: 'Ctrl+Enter 检查',
    },
    progress: {
      title: '进度总览', allCourses: '全部课程', totalXp: '总 XP',
      completedLessons: '已完成', currentStreak: '当前连续', bestStreak: '最长连续',
      weeklyTitle: '近7天学习记录', weeklySubtitle: '本设备每日完成课程与获得 XP。',
      rankTitle: '段位系统', achievementsTitle: '成就',
      achievementsSubtitle: '通过真实学习进度解锁的徽章与奖励 XP。',
      claimAll: '全部领取', filterAll: '全部', filterUnlocked: '已解锁',
      filterLocked: '未解锁', sectionTitle: '分部进度', courseTitle: '课程明细',
      goToCourse: '前往', manageDataTitle: '本地数据',
      manageDataSubtitle: '以 JSON 格式导出或恢复你的进度与笔记。',
      exportBackup: '导出备份', importBackup: '导入备份', resetBtn: '重置',
      confirmReset: '确认重置', cancel: '取消', unlockedCountLabel: '已解锁',
    },
    footer: {
      summary: 'KodLingo · 9门课程，810节互动课', account: '账户', signIn: '登录',
      desktopShortcut: '桌面应用', cloudSync: '已同步至云端。',
      localStorage: '本地存储。', languageRegion: '语言 / 国家',
    },
    localeModal: {
      title: '国家与语言',
      subtitle: '选择界面语言和你的国家队球衣。',
      languageSection: '界面语言 (12)',
      countrySection: '选择国家 (195+)',
      searchCountry: '搜索国家或代码（如 CN, TR, US）',
      allRegions: '全部',
      suggestedHint: '推荐语言:',
      applySuggested: '切换',
      activeLabel: '当前',
      done: '完成',
    },
    toast: { unlocked: '成就已解锁！', rewardReady: 'XP 可领取', claimBtn: '领取' },
  },

  ar: {
    nav: {
      courses: 'الدورات', part1: 'القسم 1', part2: 'القسم 2', leagues: 'الدوريات',
      skins: 'المظاهر', city: 'مدينة الكود', workshop: 'المختبر', friends: 'الأصدقاء', progress: 'التقدم', install: 'تثبيت',
      signIn: 'دخول', account: 'حسابي', startFirst: 'ابدأ الآن',
      continueBtn: 'متابعة', backToCourse: 'عودة', developer: 'مطور',
      localeBtnTitle: 'اختر اللغة والدولة',
    },
    hero: {
      title: 'تعلّم لغات الألعاب والبرمجة بكتابة كود حقيقي.',
      subtitle: '9 دورات متخصصة و810 دروس تطبيقية. بلا قلوب أو طاقة — اكتب في المحرر وتحقق فوراً وتقدّم في الدوريات الأسبوعية.',
      startLesson: 'الدرس الأول', continueLesson: 'متابعة', leagues: 'الدوريات', randomLesson: 'درس عشوائي',
    },
    kpi: {
      totalXp: 'مجموع XP', streak: 'السلسلة اليومية', days: 'أيام',
      completedLessons: 'الدروس المكتملة', rank: 'الرتبة', peak: 'الأعلى', xpLeft: 'XP متبقي',
    },
    daily: {
      title: 'المهام اليومية', goalLabel: 'الهدف اليومي:', rewardReady: 'مكافآت جاهزة',
      claim: 'استلام', claimed: 'تم',
    },
    hub: {
      filterAll: 'الكل', filterPart1: 'القسم 1', filterPart2: 'القسم 2',
      searchPlaceholder: 'ابحث عن درس (مثال: for, class, Flexbox)',
      noSearchResults: 'لم يتم العثور على دروس.', lessonsUnit: 'درساً',
      enterCourse: 'دخول', continueCourse: 'متابعة', reviewCourse: 'مراجعة',
    },
    studio: {
      courseSuffix: 'دورة', completed: 'مكتمل', prev: 'السابق', next: 'التالي',
      shortDesc: 'ملخص', task: 'المهمة', expectedOutput: 'الناتج المتوقع',
      showHint: 'تلميح', hideHint: 'إخفاء', showSolution: 'إظهار الحل',
      criteria: 'معايير التحقق', myNotes: 'ملاحظاتي',
      notesPlaceholder: 'اكتب ملاحظاتك الخاصة لهذا الدرس (حفظ تلقائي).',
      saved: 'محفوظ', cheatSheet: 'ملخص القواعد', open: 'فتح', hide: 'إخفاء',
      copy: 'نسخ', copied: 'تم النسخ', resetCode: 'إعادة تعيين',
      noEnergyNote: 'لا حدود للطاقة · محاولات غير محدودة',
      checkCode: 'تحقق من الكود', consoleOutput: 'وحدة التحكم', livePreview: 'معاينة حية',
      runPrompt: 'اضغط «تحقق من الكود» لرؤية الناتج.',
      noOutput: '(لا يوجد ناتج)', nextLesson: 'الدرس التالي',
      courseDone: 'اكتملت الدورة', shortcutHint: 'Ctrl+Enter للتحقق',
    },
    progress: {
      title: 'ملخص التقدم', allCourses: 'جميع الدورات', totalXp: 'مجموع XP',
      completedLessons: 'الدروس', currentStreak: 'السلسلة الحالية', bestStreak: 'أفضل سلسلة',
      weeklyTitle: 'نشاط آخر 7 أيام', weeklySubtitle: 'الدروس والنقاط المكتسبة على هذا الجهاز.',
      rankTitle: 'نظام الرتب', achievementsTitle: 'الإنجازات',
      achievementsSubtitle: 'شارات ومكافآت XP مفتوحة بتقدمك الحقيقي.',
      claimAll: 'استلام الكل', filterAll: 'الكل', filterUnlocked: 'المفتوحة',
      filterLocked: 'المقفلة', sectionTitle: 'حسب القسم', courseTitle: 'حسب الدورة',
      goToCourse: 'فتح', manageDataTitle: 'إدارة البيانات المحلية',
      manageDataSubtitle: 'تصدير أو استعادة التقدم والملاحظات بصيغة JSON.',
      exportBackup: 'تصدير', importBackup: 'استيراد', resetBtn: 'إعادة ضبط',
      confirmReset: 'تأكيد', cancel: 'إلغاء', unlockedCountLabel: 'مفتوح',
    },
    footer: {
      summary: 'KodLingo · 9 دورات، 810 دروس تفاعلية', account: 'حسابي', signIn: 'دخول',
      desktopShortcut: 'تطبيق سطح المكتب', cloudSync: 'متزامن سحابياً.',
      localStorage: 'تخزين محلي.', languageRegion: 'اللغة / الدولة',
    },
    localeModal: {
      title: 'الدولة واللغة',
      subtitle: 'اختر لغة الواجهة وعلم دولتك.',
      languageSection: 'لغة الواجهة (12)',
      countrySection: 'دولتك (195+)',
      searchCountry: 'ابحث عن دولة أو رمز (SA, TR, US)',
      allRegions: 'الكل',
      suggestedHint: 'اللغة المقترحة:',
      applySuggested: 'تطبيق',
      activeLabel: 'نشط',
      done: 'تم',
    },
    toast: { unlocked: 'تم فتح إنجاز!', rewardReady: 'XP جاهز', claimBtn: 'استلام' },
  },
};
