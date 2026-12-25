import type { LanguageId } from '../types/curriculum';

export interface CheatSheetSnippet {
  title: string;
  code: string;
  note: string;
}

export const LANGUAGE_CHEAT_SHEETS: Record<LanguageId, CheatSheetSnippet[]> = {
  Python: [
    { title: 'Yazdırma & f-string', code: 'isim = "Ali"\nprint(f"Merhaba {isim}")', note: 'Değişkenleri metin içine gömer.' },
    { title: 'Koşul', code: 'if puan >= 50:\n    print("Geçti")\nelse:\n    print("Tekrar")', note: '4 boşluk girinti zorunludur.' },
    { title: 'Döngü', code: 'for i in range(5):\n    print(i)', note: '0’dan 4’e kadar döner.' },
    { title: 'Fonksiyon', code: 'def topla(a, b):\n    return a + b', note: 'Sonucu geri döndürür.' },
    { title: 'Sözlük (dict)', code: 'oyuncu = {"ad": "Ece", "can": 100}\nprint(oyuncu["can"])', note: 'Anahtar-değer saklar.' },
  ],
  JavaScript: [
    { title: 'Değişken & Şablon', code: 'const ad = "KodLingo";\nconsole.log(`Merhaba ${ad}`);', note: 'Değişmeyen değer için const kullan.' },
    { title: 'Ok Fonksiyonu', code: 'const kare = (x) => x * x;', note: 'Kısa fonksiyon tanımı.' },
    { title: 'Dizi map / filter', code: 'const cift = [1,2,3,4].filter(n => n % 2 === 0);', note: 'Yeni dizi üretir.' },
    { title: 'Nesne Açma', code: 'const { ad, skor } = oyuncu;', note: 'Destructuring ile hızlı okuma.' },
    { title: 'Sınıf', code: 'class Kahraman {\n  constructor(ad) { this.ad = ad; }\n}', note: 'Nesne şablonu.' },
  ],
  TypeScript: [
    { title: 'Tip Bildirimi', code: 'const seviye: number = 3;\nconst aktif: boolean = true;', note: 'Derleme zamanı tip kontrolü.' },
    { title: 'Union Tipi', code: 'type Durum = "bekliyor" | "tamam";', note: 'İzin verilen sabit değerler.' },
    { title: 'Interface', code: 'interface Kullanici {\n  readonly id: number;\n  ad: string;\n}', note: 'Nesne sözleşmesi tanımlar.' },
    { title: 'Dizi Tipi', code: 'const puanlar: number[] = [10, 20];', note: 'Yalnızca sayı tutan dizi.' },
    { title: 'Jenerik', code: 'function ilk<T>(dizi: T[]): T {\n  return dizi[0];\n}', note: 'Her tiple güvenli çalışır.' },
  ],
  'HTML/CSS': [
    { title: 'Semantik İskelet', code: '<article>\n  <h2>Başlık</h2>\n  <p>İçerik</p>\n</article>', note: 'Anlamlı sayfa yapısı.' },
    { title: 'Flexbox Ortalama', code: '.kutu {\n  display: flex;\n  align-items: center;\n  gap: 12px;\n}', note: 'Esnek hizalama.' },
    { title: 'CSS Grid', code: '.izgara {\n  display: grid;\n  grid-template-columns: repeat(3, 1fr);\n  gap: 16px;\n}', note: '3 eşit sütun.' },
    { title: 'CSS Değişkeni', code: ':root { --ana: #22c55e; }\n.btn { color: var(--ana); }', note: 'Tek yerden renk yönetimi.' },
    { title: 'Erişilebilir Form', code: '<label for="ad">Ad</label>\n<input id="ad" type="text" />', note: 'Ekran okuyucu uyumlu.' },
  ],
  Lua: [
    { title: 'Yerel & Birleştirme', code: 'local ad = "Lua"\nprint("Selam " .. ad)', note: '.. ile metin birleştirilir.' },
    { title: 'Koşul', code: 'if can > 0 then\n  print("Hayatta")\nend', note: 'Blok end ile kapanır.' },
    { title: 'Tablo & Uzunluk', code: 'local liste = {"kılıç", "kalkan"}\nprint(#liste)', note: 'Lua dizileri 1’den başlar.' },
    { title: 'ipairs Döngüsü', code: 'for i, v in ipairs(liste) do\n  print(i, v)\nend', note: 'Sıralı gezinti.' },
    { title: 'Fonksiyon', code: 'local function hasar(a, b)\n  return a - b\nend', note: 'Yerel fonksiyon hızlıdır.' },
  ],
  Luau: [
    { title: 'Tipli Değişken', code: 'local can: number = 100\nlocal isim: string = "Oyuncu"', note: 'Roblox Studio tip güvenliği.' },
    { title: 'Tipli Fonksiyon', code: 'local function ekle(a: number, b: number): number\n  return a + b\nend', note: 'Parametre ve dönüş tipi.' },
    { title: 'Tablo İterasyonu', code: 'for _, esya in ipairs(envanter) do\n  print(esya)\nend', note: 'Kullanılmayan indeks için _.' },
    { title: 'Koşullu İfade', code: 'local durum = if can > 50 then "İyi" else "Düşük"', note: 'Tek satır Luau if/else.' },
    { title: 'Bileşik Atama', code: 'puan += 10', note: 'Klasik Lua’dan farklı olarak += var.' },
  ],
  'C#': [
    { title: 'Konsol (Unity)', code: 'Debug.Log("Oyun başladı");', note: 'Unity konsoluna yazar.' },
    { title: 'Tipler', code: 'int skor = 0;\nfloat hiz = 5.5f;\nbool aktif = true;', note: 'float sonunda f bulunur.' },
    { title: 'Metot', code: 'void Iyiles(int miktar) {\n  can += miktar;\n}', note: 'Dönüşsüz metot için void.' },
    { title: 'Koşul', code: 'if (skor >= 100) {\n  Debug.Log("Kazandın!");\n}', note: 'Parantez ve süslü parantez şart.' },
    { title: 'For Döngüsü', code: 'for (int i = 0; i < 5; i++) {\n  Debug.Log(i);\n}', note: '5 kez tekrarlar.' },
  ],
  GDScript: [
    { title: 'Yaşam Döngüsü', code: 'func _ready():\n    print("Sahne hazır")', note: 'Düğüm sahneye girince çalışır.' },
    { title: 'Dışa Açık Değişken', code: '@export var hiz: float = 200.0', note: 'Godot denetleyicisinde görünür.' },
    { title: 'Delta Hareketi', code: 'position.x += hiz * delta', note: 'Kare hızından bağımsız hareket.' },
    { title: 'Sinyal', code: 'signal skor_degisti(yeni_skor)\nskor_degisti.emit(10)', note: 'Düğümler arası gevşek iletişim.' },
    { title: 'Döngü', code: 'for i in range(4):\n    print(i)', note: '0, 1, 2, 3 üretir.' },
  ],
  'C++': [
    { title: 'Konsol Çıktısı', code: 'std::cout << "Merhaba" << std::endl;', note: 'Standart çıktı akışı.' },
    { title: 'Sabit & Tip', code: 'const int MAX_CAN = 100;\nfloat hiz = 3.5f;', note: 'const değer değiştirilemez.' },
    { title: 'Struct', code: 'struct Oyuncu {\n  std::string ad;\n  int skor;\n};', note: 'Hafif veri yapısı (; unutma).' },
    { title: 'For Döngüsü', code: 'for (int i = 0; i < 5; ++i) {\n  std::cout << i << " ";\n}', note: 'Dalga veya dizi tarama.' },
    { title: 'Koşul', code: 'if (can <= 0) {\n  std::cout << "Oyun bitti";\n}', note: 'Klasik blok yapısı.' },
  ],
};
