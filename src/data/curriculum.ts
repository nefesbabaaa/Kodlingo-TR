import type { CourseId, CourseMeta, LanguageMeta, LessonUnit, SectionMeta } from '../types/curriculum';
import { PYTHON_LESSONS } from './courses/python';
import { JAVASCRIPT_LESSONS } from './courses/javascript';
import { TYPESCRIPT_LESSONS } from './courses/typescript';
import { HTMLCSS_LESSONS } from './courses/htmlcss';
import { LUA_LESSONS } from './courses/lua';
import { LUAU_LESSONS } from './courses/luau';
import { CSHARP_LESSONS } from './courses/csharp';
import { GDSCRIPT_LESSONS } from './courses/gdscript';
import { CPP_LESSONS } from './courses/cpp';
import { expandCourseTo90 } from './courseExpansion';

export const SECTIONS: SectionMeta[] = [
  {
    id: 1,
    title: 'Kısım 1: Genel ve Web Dilleri',
    subtitle: 'Her dil için 90 derslik ayrı kurs: Python, JavaScript, TypeScript ve HTML/CSS.',
    courseIds: ['python', 'javascript', 'typescript', 'htmlcss'],
  },
  {
    id: 2,
    title: 'Kısım 2: Oyun ve Motor Dilleri',
    subtitle: 'Her oyun motoru dili için 90 derslik ayrı kurs: Lua, Luau, C#, GDScript ve C++.',
    courseIds: ['lua', 'luau', 'csharp', 'gdscript', 'cpp'],
  },
];

export const COURSES: CourseMeta[] = [
  {
    id: 'python',
    language: 'Python',
    title: 'Python Kursu',
    shortLabel: 'PY',
    section: 1,
    accentHex: '#38BDF8',
    platformNote: 'Genel amaçlı · Veri & Otomasyon',
    description: 'Değişkenlerden koşul ifadelerine, listelerden sözlük ve fonksiyonlara kadar temiz Python temeli.',
    topicsPreview: 'print · f-string · elif · list · for · def · dict',
  },
  {
    id: 'javascript',
    language: 'JavaScript',
    title: 'JavaScript Kursu',
    shortLabel: 'JS',
    section: 1,
    accentHex: '#FBBF24',
    platformNote: 'Web & Etkileşimli Uygulamalar',
    description: 'const/let, ok fonksiyonları, map/filter/reduce dizi yöntemleri, destructuring ve sınıflar.',
    topicsPreview: 'const · template · ternary · map · filter · class',
  },
  {
    id: 'typescript',
    language: 'TypeScript',
    title: 'TypeScript Kursu',
    shortLabel: 'TS',
    section: 1,
    accentHex: '#60A5FA',
    platformNote: 'Tip Güvenli Web Geliştirme',
    description: 'Statik tipler, diziler, union türleri, interface, readonly ve jenerik fonksiyonlarla hatasız kod.',
    topicsPreview: 'string · boolean · union · interface · generic',
  },
  {
    id: 'htmlcss',
    language: 'HTML/CSS',
    title: 'HTML/CSS Kursu',
    shortLabel: 'HTML',
    section: 1,
    accentHex: '#F97316',
    platformNote: 'Arayüz & Canlı Önizleme',
    description: 'Semantik HTML etiketleri, erişilebilir formlar, kutu modeli, Flexbox, CSS Grid ve değişkenler.',
    topicsPreview: 'article · form · padding · flex · grid · :root',
  },
  {
    id: 'lua',
    language: 'Lua',
    title: 'Lua Kursu',
    shortLabel: 'LUA',
    section: 2,
    accentHex: '#818CF8',
    platformNote: 'LÖVE2D · Defold · Neovim',
    description: 'Hafif ve hızlı klasik Lua: local değişkenler, .. birleştirme, # uzunluk, ipairs tablolar ve string kütüphanesi.',
    topicsPreview: 'print · local · if/then · for · #tablo · ipairs',
  },
  {
    id: 'luau',
    language: 'Luau',
    title: 'Luau Kursu',
    shortLabel: 'LUAU',
    section: 2,
    accentHex: '#A78BFA',
    platformNote: 'Roblox Studio Scripting',
    description: 'Yerel değişkenler, koşullar, hasar fonksiyonları, ipairs envanter döngüleri ve tür bildirimleri.',
    topicsPreview: 'local · if/then · function · ipairs · tip',
  },
  {
    id: 'csharp',
    language: 'C#',
    title: 'C# Kursu',
    shortLabel: 'C#',
    section: 2,
    accentHex: '#34D399',
    platformNote: 'Unity Oyun Geliştirme',
    description: 'Debug.Log, float fizik değerleri, skor koşulları, iyileştirme metotları, public alanlar ve döngüler.',
    topicsPreview: 'Debug.Log · float · bool · metot · for',
  },
  {
    id: 'gdscript',
    language: 'GDScript',
    title: 'GDScript Kursu',
    shortLabel: 'GD',
    section: 2,
    accentHex: '#22D3EE',
    platformNote: 'Godot Engine',
    description: '_ready() yaşam döngüsü, hız × delta hareketi, @export, tür ipuçları, döngüler ve sinyaller.',
    topicsPreview: '_ready · delta · @export · signal · range',
  },
  {
    id: 'cpp',
    language: 'C++',
    title: 'C++ Kursu',
    shortLabel: 'C++',
    section: 2,
    accentHex: '#FB7185',
    platformNote: 'Unreal Engine & Motor Çekirdeği',
    description: 'std::cout, int/float bellek tipleri, const sabitler, dalga for döngüsü, std::string ve struct.',
    topicsPreview: 'cout · int · const · for · string · struct',
  },
];

export const COURSE_MAP: Record<CourseId, CourseMeta> = COURSES.reduce(
  (acc, c) => {
    acc[c.id] = c;
    return acc;
  },
  {} as Record<CourseId, CourseMeta>,
);

export const LANGUAGE_META: Record<LanguageMeta['id'], LanguageMeta> = {
  Python: { id: 'Python', shortLabel: 'PY', accentHex: '#38BDF8', trackLabel: 'Genel & Web' },
  JavaScript: { id: 'JavaScript', shortLabel: 'JS', accentHex: '#FBBF24', trackLabel: 'Genel & Web' },
  TypeScript: { id: 'TypeScript', shortLabel: 'TS', accentHex: '#60A5FA', trackLabel: 'Genel & Web' },
  'HTML/CSS': { id: 'HTML/CSS', shortLabel: 'HTML', accentHex: '#F97316', trackLabel: 'Genel & Web' },
  Lua: { id: 'Lua', shortLabel: 'LUA', accentHex: '#818CF8', trackLabel: 'Oyun & Motor' },
  Luau: { id: 'Luau', shortLabel: 'LUAU', accentHex: '#A78BFA', trackLabel: 'Oyun & Motor' },
  'C#': { id: 'C#', shortLabel: 'C#', accentHex: '#34D399', trackLabel: 'Oyun & Motor' },
  GDScript: { id: 'GDScript', shortLabel: 'GD', accentHex: '#22D3EE', trackLabel: 'Oyun & Motor' },
  'C++': { id: 'C++', shortLabel: 'C++', accentHex: '#FB7185', trackLabel: 'Oyun & Motor' },
};

const RAW_LESSONS: Omit<LessonUnit, 'unitNumber'>[] = [
  ...expandCourseTo90('python', PYTHON_LESSONS),
  ...expandCourseTo90('javascript', JAVASCRIPT_LESSONS),
  ...expandCourseTo90('typescript', TYPESCRIPT_LESSONS),
  ...expandCourseTo90('htmlcss', HTMLCSS_LESSONS),
  ...expandCourseTo90('lua', LUA_LESSONS),
  ...expandCourseTo90('luau', LUAU_LESSONS),
  ...expandCourseTo90('csharp', CSHARP_LESSONS),
  ...expandCourseTo90('gdscript', GDSCRIPT_LESSONS),
  ...expandCourseTo90('cpp', CPP_LESSONS),
];

export const CURRICULUM_UNITS: LessonUnit[] = RAW_LESSONS.map((lesson, idx) => ({
  ...lesson,
  unitNumber: idx + 1,
}));

export function getLessonsForCourse(courseId: CourseId): LessonUnit[] {
  return CURRICULUM_UNITS.filter((u) => u.courseId === courseId);
}
