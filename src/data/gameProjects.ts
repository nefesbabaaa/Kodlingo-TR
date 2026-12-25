export interface GameProjectCheckpoint {
  id: string;
  label: string;
  pattern: string;
  flags?: string;
  errorMessage: string;
}

export interface EngineEquivalent {
  engine: 'Godot (GDScript)' | 'Unity (C#)' | 'Roblox (Luau)';
  code: string;
}

export interface GameProject {
  id: string;
  order: number;
  title: string;
  shortTitle: string;
  concept: string;
  difficulty: 'Başlangıç' | 'Orta' | 'İleri';
  xp: number;
  controlsHint: string;
  summary: string;
  /** Real step-by-step teaching points explaining the math & logic */
  concepts: { title: string; detail: string }[];
  /** What the learner should edit in the code */
  challenge: string;
  hint: string;
  starterCode: string;
  solutionCode: string;
  checkpoints: GameProjectCheckpoint[];
  /** Shows learners how the exact same mechanic maps to real game engines */
  engineEquivalents: EngineEquivalent[];
  /** Canvas dimensions for standalone HTML export */
  canvasWidth: number;
  canvasHeight: number;
}

export const GAME_PROJECTS: GameProject[] = [
  {
    id: 'movement-physics',
    order: 1,
    title: '01. Oyuncu Hareketi ve Delta Zamanı',
    shortTitle: 'Hareket & Fizik',
    concept: 'Oyun Döngüsü · Girdi Kontrolü',
    difficulty: 'Başlangıç',
    xp: 120,
    controlsHint: 'Hareket: W A S D veya Ok Tuşları',
    summary:
      'Her gerçek 2D ve 3D oyun aynı temel döngüyle çalışır: girdiyi oku, hızı kare süresiyle (dt) çarpıp konumu güncelle ve yeni kareyi çiz.',
    concepts: [
      {
        title: 'Neden hız * dt kullanırız?',
        detail:
          '60 Hz ekranda kare süresi ~0.016 sn, 144 Hz ekranda ~0.007 sn olur. Hızı dt ile çarptığında karakterin her bilgisayarda aynı gerçek hızda (piksel/sn) gider.',
      },
      {
        title: 'Ekran Sınırlarını Korumak',
        detail:
          'Math.max ve Math.min ile oyuncunun x/y koordinatını tuval sınırları içinde tutarak karakterin ekrandan kaybolmasını engelleriz.',
      },
      {
        title: 'Hedef Nokta (Kontrol)',
        detail:
          'Parlayan yeşil hedefe ulaştığında yeni bir hedef oluşur; böylece yazdığın hareket hızını ve sınırları gerçek zamanlı test edersin.',
      },
    ],
    challenge:
      'oyuncu.hiz değerini en az 260 yap ve çapraz hareket/yön güncellemesinde hızı mutlaka dt ile çarpıp sınırları Math.min/Math.max ile koru.',
    hint: 'oyuncu.hiz = 280;\noyuncu.x += yonX * oyuncu.hiz * dt;\noyuncu.y += yonY * oyuncu.hiz * dt;\noyuncu.x = Math.max(oyuncu.r, Math.min(W - oyuncu.r, oyuncu.x));',
    starterCode: `const oyuncu = { x: W / 2, y: H / 2, r: 16, hiz: 120 };
let hedef = { x: 110, y: 110, r: 14 };
let skor = 0;

function yeniHedef() {
  hedef.x = 40 + Math.random() * (W - 80);
  hedef.y = 40 + Math.random() * (H - 80);
}

function update(dt) {
  let yonX = 0;
  let yonY = 0;
  if (tus('ArrowLeft') || tus('KeyA')) yonX -= 1;
  if (tus('ArrowRight') || tus('KeyD')) yonX += 1;
  if (tus('ArrowUp') || tus('KeyW')) yonY -= 1;
  if (tus('ArrowDown') || tus('KeyS')) yonY += 1;

  // Görev: hızı en az 260 yap ve çarpraz gidişi normalize etmeyi dene
  oyuncu.x += yonX * oyuncu.hiz * dt;
  oyuncu.y += yonY * oyuncu.hiz * dt;

  // Ekran sınırları
  oyuncu.x = Math.max(oyuncu.r, Math.min(W - oyuncu.r, oyuncu.x));
  oyuncu.y = Math.max(oyuncu.r, Math.min(H - oyuncu.r, oyuncu.y));

  // Hedefe mesafe (Pisagor)
  const mesafe = Math.hypot(oyuncu.x - hedef.x, oyuncu.y - hedef.y);
  if (mesafe < oyuncu.r + hedef.r) {
    skor += 1;
    yeniHedef();
  }
}

function draw() {
  ctx.fillStyle = '#071521';
  ctx.fillRect(0, 0, W, H);

  // Arka plan ızgarası
  ctx.strokeStyle = 'rgba(148, 163, 184, 0.08)';
  for (let x = 0; x < W; x += 32) {
    ctx.beginPath(); ctx.moveTo(x, 0); ctx.lineTo(x, H); ctx.stroke();
  }
  for (let y = 0; y < H; y += 32) {
    ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(W, y); ctx.stroke();
  }

  // Hedef
  ctx.fillStyle = '#10B981';
  ctx.beginPath();
  ctx.arc(hedef.x, hedef.y, hedef.r, 0, Math.PI * 2);
  ctx.fill();

  // Oyuncu
  ctx.fillStyle = '#38BDF8';
  ctx.beginPath();
  ctx.arc(oyuncu.x, oyuncu.y, oyuncu.r, 0, Math.PI * 2);
  ctx.fill();

  // Bilgi HUD
  ctx.fillStyle = '#E2E8F0';
  ctx.font = 'bold 14px monospace';
  ctx.fillText('Skor: ' + skor, 16, 26);
  ctx.fillStyle = '#94A3B8';
  ctx.font = '12px monospace';
  ctx.fillText('x:' + Math.round(oyuncu.x) + ' y:' + Math.round(oyuncu.y) + ' hiz:' + oyuncu.hiz, 16, 46);
}`,
    solutionCode: `const oyuncu = { x: W / 2, y: H / 2, r: 16, hiz: 280 };
let hedef = { x: 110, y: 110, r: 14 };
let skor = 0;

function yeniHedef() {
  hedef.x = 40 + Math.random() * (W - 80);
  hedef.y = 40 + Math.random() * (H - 80);
}

function update(dt) {
  let yonX = 0;
  let yonY = 0;
  if (tus('ArrowLeft') || tus('KeyA')) yonX -= 1;
  if (tus('ArrowRight') || tus('KeyD')) yonX += 1;
  if (tus('ArrowUp') || tus('KeyW')) yonY -= 1;
  if (tus('ArrowDown') || tus('KeyS')) yonY += 1;

  // Çapraz hareketin daha hızlı olmaması için vektörü normalize et
  const uzunluk = Math.hypot(yonX, yonY);
  if (uzunluk > 0) {
    yonX /= uzunluk;
    yonY /= uzunluk;
  }

  oyuncu.x += yonX * oyuncu.hiz * dt;
  oyuncu.y += yonY * oyuncu.hiz * dt;

  // Ekran sınırları
  oyuncu.x = Math.max(oyuncu.r, Math.min(W - oyuncu.r, oyuncu.x));
  oyuncu.y = Math.max(oyuncu.r, Math.min(H - oyuncu.r, oyuncu.y));

  // Hedefe mesafe (Pisagor)
  const mesafe = Math.hypot(oyuncu.x - hedef.x, oyuncu.y - hedef.y);
  if (mesafe < oyuncu.r + hedef.r) {
    skor += 1;
    yeniHedef();
  }
}

function draw() {
  ctx.fillStyle = '#071521';
  ctx.fillRect(0, 0, W, H);

  ctx.strokeStyle = 'rgba(148, 163, 184, 0.08)';
  for (let x = 0; x < W; x += 32) {
    ctx.beginPath(); ctx.moveTo(x, 0); ctx.lineTo(x, H); ctx.stroke();
  }
  for (let y = 0; y < H; y += 32) {
    ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(W, y); ctx.stroke();
  }

  ctx.fillStyle = '#10B981';
  ctx.beginPath();
  ctx.arc(hedef.x, hedef.y, hedef.r, 0, Math.PI * 2);
  ctx.fill();

  ctx.fillStyle = '#38BDF8';
  ctx.beginPath();
  ctx.arc(oyuncu.x, oyuncu.y, oyuncu.r, 0, Math.PI * 2);
  ctx.fill();

  ctx.fillStyle = '#E2E8F0';
  ctx.font = 'bold 14px monospace';
  ctx.fillText('Skor: ' + skor, 16, 26);
  ctx.fillStyle = '#94A3B8';
  ctx.font = '12px monospace';
  ctx.fillText('x:' + Math.round(oyuncu.x) + ' y:' + Math.round(oyuncu.y) + ' hiz:' + oyuncu.hiz, 16, 46);
}`,
    checkpoints: [
      {
        id: 'mp-speed',
        label: 'Hız 260 veya üstüne çıkarıldı',
        pattern: 'hiz\\s*:\\s*(2[6-9]\\d|[3-9]\\d{2}|\\d{4,})',
        errorMessage: 'oyuncu içindeki hiz değerini en az 260 yap.',
      },
      {
        id: 'mp-dt',
        label: 'Hareket delta zamanı (dt) ile çarpıldı',
        pattern: 'oyuncu\\.hiz\\s*\\*\\s*dt',
        errorMessage: 'Konumu güncellerken oyuncu.hiz * dt kullan.',
      },
      {
        id: 'mp-norm',
        label: 'Çapraz hareket Math.hypot ile normalize edildi',
        pattern: 'yonX\\s*/=\\s*uzunluk|yonY\\s*/=\\s*uzunluk',
        errorMessage: 'Çapraz hızı dengelemek için yonX/yonY değerlerini uzunluk ile böl (veya Çözümü Gör).',
      },
    ],
    engineEquivalents: [
      {
        engine: 'Godot (GDScript)',
        code: `var dir := Input.get_vector("left", "right", "up", "down")\nposition += dir * speed * delta`,
      },
      {
        engine: 'Unity (C#)',
        code: `Vector2 dir = new Vector2(Input.GetAxisRaw("Horizontal"), Input.GetAxisRaw("Vertical")).normalized;\ntransform.Translate(dir * speed * Time.deltaTime);`,
      },
      {
        engine: 'Roblox (Luau)',
        code: `local move = inputVector.Unit * speed * dt\npart.Position += move`,
      },
    ],
    canvasWidth: 560,
    canvasHeight: 360,
  },
  {
    id: 'platformer-jump',
    order: 2,
    title: '02. Platformer: Yerçekimi ve Zıplama',
    shortTitle: 'Platformer Fizik',
    concept: 'Yerçekimi · Zemin Kontrolü · Platform Çarpışması',
    difficulty: 'Başlangıç',
    xp: 150,
    controlsHint: 'Yürü: A/D veya ←/→ · Zıpla: Space / W / ↑',
    summary:
      'Bir karakterin havaya zıplayıp gerçekçi şekilde düşmesi için yalnızca iki değişkene ihtiyacın vardır: dikey hız (vy) ve her karede vy değerini artıran yerçekimi.',
    concepts: [
      {
        title: 'İvme (Yerçekimi)',
        detail:
          'vy += yercekimi * dt satırı karakteri aşağı çeker. Zıpladığında vy negatif (-460) olur, yavaşça 0’a yaklaşır ve pozitife dönüp aşağı düşer.',
      },
      {
        title: 'Yerde mi Kontrolü',
        detail:
          'Havada sonsuz zıplamayı önlemek için yalnızca oyuncu.yerde === true iken Space tuşuyla zıplama izni veririz.',
      },
      {
        title: 'Tek Yönlü Platform İnişi',
        detail:
          'Karakter aşağı düşerken (vy >= 0) ayak hizası platform üst kenarını geçiyorsa karakteri platformun tam üstüne sabitleriz.',
      },
    ],
    challenge:
      'yercekimi sabitini kullan (en az 800), Space/W tuşlarıyla zıplarken oyuncu.vy = -ziplamaGucu ataması yap ve en yüksek platformdaki yıldıza ulaş!',
    hint: 'if ((tus("Space") || tus("KeyW") || tus("ArrowUp")) && oyuncu.yerde) {\n  oyuncu.vy = -ziplamaGucu;\n  oyuncu.yerde = false;\n}',
    starterCode: `const yercekimi = 950;
const ziplamaGucu = 470;
const oyuncu = { x: 60, y: 260, w: 28, h: 34, vy: 0, hiz: 230, yerde: false };
const platformlar = [
  { x: 0, y: 320, w: W, h: 40 },
  { x: 140, y: 245, w: 120, h: 16 },
  { x: 310, y: 185, w: 130, h: 16 },
  { x: 120, y: 120, w: 130, h: 16 },
];
let yildiz = { x: 185, y: 92, alindi: false };
let skor = 0;

function update(dt) {
  if (tus('ArrowLeft') || tus('KeyA')) oyuncu.x -= oyuncu.hiz * dt;
  if (tus('ArrowRight') || tus('KeyD')) oyuncu.x += oyuncu.hiz * dt;
  oyuncu.x = Math.max(0, Math.min(W - oyuncu.w, oyuncu.x));

  // Görev: Zıplama koşulunu ekle (yerde === true iken Space/W/ArrowUp)
  // if (...) { oyuncu.vy = -ziplamaGucu; oyuncu.yerde = false; }

  const oncekiAlt = oyuncu.y + oyuncu.h;
  oyuncu.vy += yercekimi * dt;
  oyuncu.y += oyuncu.vy * dt;
  oyuncu.yerde = false;

  for (const p of platformlar) {
    const xCakisiyor = oyuncu.x + oyuncu.w > p.x && oyuncu.x < p.x + p.w;
    if (xCakisiyor && oyuncu.vy >= 0 && oncekiAlt <= p.y + 8 && oyuncu.y + oyuncu.h >= p.y) {
      oyuncu.y = p.y - oyuncu.h;
      oyuncu.vy = 0;
      oyuncu.yerde = true;
    }
  }

  // Yıldız toplama
  const dx = oyuncu.x + oyuncu.w / 2 - yildiz.x;
  const dy = oyuncu.y + oyuncu.h / 2 - yildiz.y;
  if (!yildiz.alindi && Math.hypot(dx, dy) < 26) {
    yildiz.alindi = true;
    skor += 1;
  }
}

function draw() {
  ctx.fillStyle = '#071521';
  ctx.fillRect(0, 0, W, H);

  // Platformlar
  ctx.fillStyle = '#1E293B';
  for (const p of platformlar) {
    ctx.fillRect(p.x, p.y, p.w, p.h);
    ctx.fillStyle = '#334155';
    ctx.fillRect(p.x, p.y, p.w, 4);
    ctx.fillStyle = '#1E293B';
  }

  // Yıldız
  if (!yildiz.alindi) {
    ctx.fillStyle = '#FBBF24';
    ctx.beginPath();
    ctx.arc(yildiz.x, yildiz.y, 12, 0, Math.PI * 2);
    ctx.fill();
  }

  // Oyuncu
  ctx.fillStyle = oyuncu.yerde ? '#10B981' : '#38BDF8';
  ctx.fillRect(oyuncu.x, oyuncu.y, oyuncu.w, oyuncu.h);

  ctx.fillStyle = '#E2E8F0';
  ctx.font = 'bold 14px monospace';
  ctx.fillText(yildiz.alindi ? 'Tebrikler! Yıldız alındı!' : 'Skor: ' + skor, 16, 26);
  ctx.fillStyle = '#94A3B8';
  ctx.font = '12px monospace';
  ctx.fillText('vy:' + Math.round(oyuncu.vy) + ' yerde:' + oyuncu.yerde, 16, 46);
}`,
    solutionCode: `const yercekimi = 950;
const ziplamaGucu = 470;
const oyuncu = { x: 60, y: 260, w: 28, h: 34, vy: 0, hiz: 230, yerde: false };
const platformlar = [
  { x: 0, y: 320, w: W, h: 40 },
  { x: 140, y: 245, w: 120, h: 16 },
  { x: 310, y: 185, w: 130, h: 16 },
  { x: 120, y: 120, w: 130, h: 16 },
];
let yildiz = { x: 185, y: 92, alindi: false };
let skor = 0;

function update(dt) {
  if (tus('ArrowLeft') || tus('KeyA')) oyuncu.x -= oyuncu.hiz * dt;
  if (tus('ArrowRight') || tus('KeyD')) oyuncu.x += oyuncu.hiz * dt;
  oyuncu.x = Math.max(0, Math.min(W - oyuncu.w, oyuncu.x));

  if ((tus('Space') || tus('KeyW') || tus('ArrowUp')) && oyuncu.yerde) {
    oyuncu.vy = -ziplamaGucu;
    oyuncu.yerde = false;
  }

  const oncekiAlt = oyuncu.y + oyuncu.h;
  oyuncu.vy += yercekimi * dt;
  oyuncu.y += oyuncu.vy * dt;
  oyuncu.yerde = false;

  for (const p of platformlar) {
    const xCakisiyor = oyuncu.x + oyuncu.w > p.x && oyuncu.x < p.x + p.w;
    if (xCakisiyor && oyuncu.vy >= 0 && oncekiAlt <= p.y + 8 && oyuncu.y + oyuncu.h >= p.y) {
      oyuncu.y = p.y - oyuncu.h;
      oyuncu.vy = 0;
      oyuncu.yerde = true;
    }
  }

  const dx = oyuncu.x + oyuncu.w / 2 - yildiz.x;
  const dy = oyuncu.y + oyuncu.h / 2 - yildiz.y;
  if (!yildiz.alindi && Math.hypot(dx, dy) < 26) {
    yildiz.alindi = true;
    skor += 1;
  }
}

function draw() {
  ctx.fillStyle = '#071521';
  ctx.fillRect(0, 0, W, H);

  ctx.fillStyle = '#1E293B';
  for (const p of platformlar) {
    ctx.fillRect(p.x, p.y, p.w, p.h);
    ctx.fillStyle = '#334155';
    ctx.fillRect(p.x, p.y, p.w, 4);
    ctx.fillStyle = '#1E293B';
  }

  if (!yildiz.alindi) {
    ctx.fillStyle = '#FBBF24';
    ctx.beginPath();
    ctx.arc(yildiz.x, yildiz.y, 12, 0, Math.PI * 2);
    ctx.fill();
  }

  ctx.fillStyle = oyuncu.yerde ? '#10B981' : '#38BDF8';
  ctx.fillRect(oyuncu.x, oyuncu.y, oyuncu.w, oyuncu.h);

  ctx.fillStyle = '#E2E8F0';
  ctx.font = 'bold 14px monospace';
  ctx.fillText(yildiz.alindi ? 'Tebrikler! Yıldız alındı!' : 'Skor: ' + skor, 16, 26);
  ctx.fillStyle = '#94A3B8';
  ctx.font = '12px monospace';
  ctx.fillText('vy:' + Math.round(oyuncu.vy) + ' yerde:' + oyuncu.yerde, 16, 46);
}`,
    checkpoints: [
      {
        id: 'pj-gravity',
        label: 'Yerçekimi ivmesi uygulanıyor (vy += yercekimi * dt)',
        pattern: 'oyuncu\\.vy\\s*\\+=\\s*yercekimi\\s*\\*\\s*dt',
        errorMessage: 'oyuncu.vy += yercekimi * dt satırını koru.',
      },
      {
        id: 'pj-jump',
        label: 'Yerdeyken negatif zıplama hızı veriliyor',
        pattern: 'oyuncu\\.vy\\s*=\\s*-ziplamaGucu',
        errorMessage: 'Zıplama koşulunun içinde oyuncu.vy = -ziplamaGucu kullan.',
      },
      {
        id: 'pj-ground',
        label: 'Havada tekrar zıplama oyuncu.yerde ile engellendi',
        pattern: '&&\\s*oyuncu\\.yerde',
        errorMessage: 'Sonsuz zıplamayı önlemek için && oyuncu.yerde koşulunu ekle.',
      },
    ],
    engineEquivalents: [
      {
        engine: 'Godot (GDScript)',
        code: `if not is_on_floor():\n    velocity.y += gravity * delta\nif Input.is_action_just_pressed("jump") and is_on_floor():\n    velocity.y = -jump_force`,
      },
      {
        engine: 'Unity (C#)',
        code: `if (isGrounded && Input.GetKeyDown(KeyCode.Space))\n    rb.velocity = new Vector2(rb.velocity.x, jumpForce);`,
      },
      {
        engine: 'Roblox (Luau)',
        code: `humanoid.JumpPower = 50\n-- veya özel hız için AssemblyLinearVelocity`,
      },
    ],
    canvasWidth: 560,
    canvasHeight: 360,
  },
  {
    id: 'aabb-collision',
    order: 3,
    title: '03. Altın Toplama ve Çarpışma (AABB)',
    shortTitle: 'Çarpışma & Skor',
    concept: 'AABB Formülü · Dizi Yönetimi · Hız Artışı',
    difficulty: 'Orta',
    xp: 170,
    controlsHint: 'Hareket: W A S D veya Ok Tuşları',
    summary:
      'İki dikdörtgenin birbirine değip değmediğini bulmak oyun geliştirmedeki en temel matematiksel kontrol olan AABB (Axis-Aligned Bounding Box) formülüyle yapılır.',
    concepts: [
      {
        title: 'AABB Çarpışma Testi',
        detail:
          'İki kutu şu 4 koşul aynı anda doğruysa çarpışır: a.x < b.x + b.w, a.x + a.w > b.x, a.y < b.y + b.h ve a.y + a.h > b.y.',
      },
      {
        title: 'Süre ve Rekor Sistemi',
        detail:
          'Her altın +10 puan kazandırır ve düşen hız zamanla artar. Süre dolduğunda veya engele çarpıldığında skor ve tekrar oynama ekranı görünür.',
      },
    ],
    challenge:
      'carpisiyorMu(a, b) fonksiyonundaki AABB koşulunu tamamla ve her altın alındığında skor değerini 10 artır.',
    hint: 'function carpisiyorMu(a, b) {\n  return a.x < b.x + b.w && a.x + a.w > b.x && a.y < b.y + b.h && a.y + a.h > b.y;\n}',
    starterCode: `const oyuncu = { x: W / 2 - 28, y: H - 52, w: 56, h: 18, hiz: 340 };
let dusenler = [];
let zamanlayici = 0;
let skor = 0;
let sure = 30;

function carpisiyorMu(a, b) {
  // Görev: 4 AABB koşulunu true/false olarak döndür
  return false;
}

function update(dt) {
  if (sure <= 0) {
    if (tus('KeyR')) { skor = 0; sure = 30; dusenler = []; }
    return;
  }
  sure = Math.max(0, sure - dt);

  if (tus('ArrowLeft') || tus('KeyA')) oyuncu.x -= oyuncu.hiz * dt;
  if (tus('ArrowRight') || tus('KeyD')) oyuncu.x += oyuncu.hiz * dt;
  oyuncu.x = Math.max(0, Math.min(W - oyuncu.w, oyuncu.x));

  zamanlayici -= dt;
  if (zamanlayici <= 0) {
    dusenler.push({ x: Math.random() * (W - 22), y: -22, w: 22, h: 22, hiz: 150 + skor * 0.4 });
    zamanlayici = 0.55;
  }

  for (let i = dusenler.length - 1; i >= 0; i--) {
    const d = dusenler[i];
    d.y += d.hiz * dt;
    if (carpisiyorMu(oyuncu, d)) {
      skor += 10;
      dusenler.splice(i, 1);
    } else if (d.y > H + 30) {
      dusenler.splice(i, 1);
    }
  }
}

function draw() {
  ctx.fillStyle = '#071521';
  ctx.fillRect(0, 0, W, H);

  ctx.fillStyle = '#FBBF24';
  for (const d of dusenler) {
    ctx.fillRect(d.x, d.y, d.w, d.h);
  }

  ctx.fillStyle = '#10B981';
  ctx.fillRect(oyuncu.x, oyuncu.y, oyuncu.w, oyuncu.h);

  ctx.fillStyle = '#E2E8F0';
  ctx.font = 'bold 14px monospace';
  ctx.fillText('Skor: ' + skor, 16, 26);
  ctx.fillText('Süre: ' + Math.ceil(sure) + 's', W - 96, 26);

  if (sure <= 0) {
    ctx.fillStyle = 'rgba(7, 21, 33, 0.8)';
    ctx.fillRect(0, 0, W, H);
    ctx.fillStyle = '#FBBF24';
    ctx.font = 'bold 24px sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('Süre Doldu! Skor: ' + skor, W / 2, H / 2 - 8);
    ctx.fillStyle = '#CBD5E1';
    ctx.font = '14px sans-serif';
    ctx.fillText('Tekrar oynamak için R tuşuna bas', W / 2, H / 2 + 24);
    ctx.textAlign = 'left';
  }
}`,
    solutionCode: `const oyuncu = { x: W / 2 - 28, y: H - 52, w: 56, h: 18, hiz: 340 };
let dusenler = [];
let zamanlayici = 0;
let skor = 0;
let sure = 30;

function carpisiyorMu(a, b) {
  return a.x < b.x + b.w && a.x + a.w > b.x && a.y < b.y + b.h && a.y + a.h > b.y;
}

function update(dt) {
  if (sure <= 0) {
    if (tus('KeyR')) { skor = 0; sure = 30; dusenler = []; }
    return;
  }
  sure = Math.max(0, sure - dt);

  if (tus('ArrowLeft') || tus('KeyA')) oyuncu.x -= oyuncu.hiz * dt;
  if (tus('ArrowRight') || tus('KeyD')) oyuncu.x += oyuncu.hiz * dt;
  oyuncu.x = Math.max(0, Math.min(W - oyuncu.w, oyuncu.x));

  zamanlayici -= dt;
  if (zamanlayici <= 0) {
    dusenler.push({ x: Math.random() * (W - 22), y: -22, w: 22, h: 22, hiz: 150 + skor * 0.4 });
    zamanlayici = 0.55;
  }

  for (let i = dusenler.length - 1; i >= 0; i--) {
    const d = dusenler[i];
    d.y += d.hiz * dt;
    if (carpisiyorMu(oyuncu, d)) {
      skor += 10;
      dusenler.splice(i, 1);
    } else if (d.y > H + 30) {
      dusenler.splice(i, 1);
    }
  }
}

function draw() {
  ctx.fillStyle = '#071521';
  ctx.fillRect(0, 0, W, H);

  ctx.fillStyle = '#FBBF24';
  for (const d of dusenler) {
    ctx.fillRect(d.x, d.y, d.w, d.h);
  }

  ctx.fillStyle = '#10B981';
  ctx.fillRect(oyuncu.x, oyuncu.y, oyuncu.w, oyuncu.h);

  ctx.fillStyle = '#E2E8F0';
  ctx.font = 'bold 14px monospace';
  ctx.fillText('Skor: ' + skor, 16, 26);
  ctx.fillText('Süre: ' + Math.ceil(sure) + 's', W - 96, 26);

  if (sure <= 0) {
    ctx.fillStyle = 'rgba(7, 21, 33, 0.8)';
    ctx.fillRect(0, 0, W, H);
    ctx.fillStyle = '#FBBF24';
    ctx.font = 'bold 24px sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('Süre Doldu! Skor: ' + skor, W / 2, H / 2 - 8);
    ctx.fillStyle = '#CBD5E1';
    ctx.font = '14px sans-serif';
    ctx.fillText('Tekrar oynamak için R tuşuna bas', W / 2, H / 2 + 24);
    ctx.textAlign = 'left';
  }
}`,
    checkpoints: [
      {
        id: 'ac-x',
        label: 'X ekseni AABB çakışması yazıldı',
        pattern: 'a\\.x\\s*<\\s*b\\.x\\s*\\+\\s*b\\.w',
        errorMessage: 'carpisiyorMu içinde a.x < b.x + b.w && a.x + a.w > b.x koşulunu yaz.',
      },
      {
        id: 'ac-y',
        label: 'Y ekseni AABB çakışması yazıldı',
        pattern: 'a\\.y\\s*<\\s*b\\.y\\s*\\+\\s*b\\.h',
        errorMessage: 'carpisiyorMu içinde a.y < b.y + b.h && a.y + a.h > b.y koşulunu yaz.',
      },
      {
        id: 'ac-score',
        label: 'Çarpışmada skor += 10 artışı korunuyor',
        pattern: 'skor\\s*\\+=\\s*10',
        errorMessage: 'Altın alındığında skor += 10 ekle.',
      },
    ],
    engineEquivalents: [
      {
        engine: 'Godot (GDScript)',
        code: `func _on_area_entered(area):\n    score += 10\n    area.queue_free()`,
      },
      {
        engine: 'Unity (C#)',
        code: `void OnTriggerEnter2D(Collider2D other) {\n    score += 10;\n    Destroy(other.gameObject);\n}`,
      },
      {
        engine: 'Roblox (Luau)',
        code: `coin.Touched:Connect(function(hit)\n    score += 10\n    coin:Destroy()\nend)`,
      },
    ],
    canvasWidth: 560,
    canvasHeight: 360,
  },
  {
    id: 'enemy-ai',
    order: 4,
    title: '04. Düşman Takip Yapay Zekâsı (Vektör)',
    shortTitle: 'Düşman AI',
    concept: 'Takip Vektörü · Hasar Koruması · Oyun Bitti Döngüsü',
    difficulty: 'Orta',
    xp: 200,
    controlsHint: 'Kaç: W A S D / Oklar · Tekrar: R',
    summary:
      'Bir düşmanın seni gerçekçi bir şekilde kovalaması için aradaki fark vektörünü (dx, dy) hesaplayıp mesafeye bölmen (normalize) yeterlidir.',
    concepts: [
      {
        title: 'Birim Vektör ile Takip',
        detail:
          'dx = oyuncu.x - d.x ve dy = oyuncu.y - d.y farkını mesafeye böldüğümüzde uzunluğu 1 olan bir yön vektörü elde ederiz. Bunu düşmanın hızıyla çarpınca düşman hep aynı hızda sana yürür.',
      },
      {
        title: 'Kısa Dokunulmazlık (i-frames)',
        detail:
          'Oyuncu hasar aldığında hasarSayac = 1.0 saniye ayarlanır; böylece tek bir dokunuşta 60 kare boyunca can anında sıfırlanmaz.',
      },
    ],
    challenge:
      'Düşmanın takip hareketini (d.x += (dx / mesafe) * d.hiz * dt) tamamla ve oyuncu hayatta kaldığı sürece puan biriktir.',
    hint: 'if (mesafe > 1) {\n  d.x += (dx / mesafe) * d.hiz * dt;\n  d.y += (dy / mesafe) * d.hiz * dt;\n}',
    starterCode: `const oyuncu = { x: W / 2, y: H / 2, r: 15, hiz: 260, can: 3, hasarSayac: 0 };
let dusmanlar = [
  { x: 40, y: 40, r: 14, hiz: 105 },
  { x: W - 40, y: H - 40, r: 14, hiz: 125 },
];
let hayattaSure = 0;

function update(dt) {
  if (oyuncu.can <= 0) {
    if (tus('KeyR')) {
      oyuncu.x = W / 2; oyuncu.y = H / 2; oyuncu.can = 3; oyuncu.hasarSayac = 0;
      hayattaSure = 0;
      dusmanlar = [
        { x: 40, y: 40, r: 14, hiz: 105 },
        { x: W - 40, y: H - 40, r: 14, hiz: 125 },
      ];
    }
    return;
  }

  hayattaSure += dt;
  oyuncu.hasarSayac = Math.max(0, oyuncu.hasarSayac - dt);

  let yx = 0, yy = 0;
  if (tus('ArrowLeft') || tus('KeyA')) yx -= 1;
  if (tus('ArrowRight') || tus('KeyD')) yx += 1;
  if (tus('ArrowUp') || tus('KeyW')) yy -= 1;
  if (tus('ArrowDown') || tus('KeyS')) yy += 1;
  const len = Math.hypot(yx, yy);
  if (len > 0) { yx /= len; yy /= len; }
  oyuncu.x = Math.max(oyuncu.r, Math.min(W - oyuncu.r, oyuncu.x + yx * oyuncu.hiz * dt));
  oyuncu.y = Math.max(oyuncu.r, Math.min(H - oyuncu.r, oyuncu.y + yy * oyuncu.hiz * dt));

  for (const d of dusmanlar) {
    const dx = oyuncu.x - d.x;
    const dy = oyuncu.y - d.y;
    const mesafe = Math.hypot(dx, dy);

    // Görev: mesafe > 1 iken düşmanı oyuncuya doğru yürüt
    if (mesafe > 1) {
      // Burayı tamamla: d.x += ... ve d.y += ...
    }

    if (mesafe < oyuncu.r + d.r && oyuncu.hasarSayac <= 0) {
      oyuncu.can -= 1;
      oyuncu.hasarSayac = 1.0;
    }
  }
}

function draw() {
  ctx.fillStyle = '#071521';
  ctx.fillRect(0, 0, W, H);

  for (const d of dusmanlar) {
    ctx.fillStyle = '#F43F5E';
    ctx.beginPath();
    ctx.arc(d.x, d.y, d.r, 0, Math.PI * 2);
    ctx.fill();
  }

  ctx.fillStyle = oyuncu.hasarSayac > 0 ? '#FBBF24' : '#38BDF8';
  ctx.beginPath();
  ctx.arc(oyuncu.x, oyuncu.y, oyuncu.r, 0, Math.PI * 2);
  ctx.fill();

  ctx.fillStyle = '#E2E8F0';
  ctx.font = 'bold 14px monospace';
  ctx.fillText('Can: ' + oyuncu.can + '  |  Süre: ' + hayattaSure.toFixed(1) + 's', 16, 26);

  if (oyuncu.can <= 0) {
    ctx.fillStyle = 'rgba(7, 21, 33, 0.85)';
    ctx.fillRect(0, 0, W, H);
    ctx.fillStyle = '#F43F5E';
    ctx.font = 'bold 24px sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('Yakalandın! (' + hayattaSure.toFixed(1) + ' sn)', W / 2, H / 2 - 8);
    ctx.fillStyle = '#CBD5E1';
    ctx.font = '14px sans-serif';
    ctx.fillText('Tekrar denemek için R tuşuna bas', W / 2, H / 2 + 24);
    ctx.textAlign = 'left';
  }
}`,
    solutionCode: `const oyuncu = { x: W / 2, y: H / 2, r: 15, hiz: 260, can: 3, hasarSayac: 0 };
let dusmanlar = [
  { x: 40, y: 40, r: 14, hiz: 105 },
  { x: W - 40, y: H - 40, r: 14, hiz: 125 },
];
let hayattaSure = 0;

function update(dt) {
  if (oyuncu.can <= 0) {
    if (tus('KeyR')) {
      oyuncu.x = W / 2; oyuncu.y = H / 2; oyuncu.can = 3; oyuncu.hasarSayac = 0;
      hayattaSure = 0;
      dusmanlar = [
        { x: 40, y: 40, r: 14, hiz: 105 },
        { x: W - 40, y: H - 40, r: 14, hiz: 125 },
      ];
    }
    return;
  }

  hayattaSure += dt;
  oyuncu.hasarSayac = Math.max(0, oyuncu.hasarSayac - dt);

  let yx = 0, yy = 0;
  if (tus('ArrowLeft') || tus('KeyA')) yx -= 1;
  if (tus('ArrowRight') || tus('KeyD')) yx += 1;
  if (tus('ArrowUp') || tus('KeyW')) yy -= 1;
  if (tus('ArrowDown') || tus('KeyS')) yy += 1;
  const len = Math.hypot(yx, yy);
  if (len > 0) { yx /= len; yy /= len; }
  oyuncu.x = Math.max(oyuncu.r, Math.min(W - oyuncu.r, oyuncu.x + yx * oyuncu.hiz * dt));
  oyuncu.y = Math.max(oyuncu.r, Math.min(H - oyuncu.r, oyuncu.y + yy * oyuncu.hiz * dt));

  for (const d of dusmanlar) {
    const dx = oyuncu.x - d.x;
    const dy = oyuncu.y - d.y;
    const mesafe = Math.hypot(dx, dy);

    if (mesafe > 1) {
      d.x += (dx / mesafe) * d.hiz * dt;
      d.y += (dy / mesafe) * d.hiz * dt;
    }

    if (mesafe < oyuncu.r + d.r && oyuncu.hasarSayac <= 0) {
      oyuncu.can -= 1;
      oyuncu.hasarSayac = 1.0;
    }
  }
}

function draw() {
  ctx.fillStyle = '#071521';
  ctx.fillRect(0, 0, W, H);

  for (const d of dusmanlar) {
    ctx.fillStyle = '#F43F5E';
    ctx.beginPath();
    ctx.arc(d.x, d.y, d.r, 0, Math.PI * 2);
    ctx.fill();
  }

  ctx.fillStyle = oyuncu.hasarSayac > 0 ? '#FBBF24' : '#38BDF8';
  ctx.beginPath();
  ctx.arc(oyuncu.x, oyuncu.y, oyuncu.r, 0, Math.PI * 2);
  ctx.fill();

  ctx.fillStyle = '#E2E8F0';
  ctx.font = 'bold 14px monospace';
  ctx.fillText('Can: ' + oyuncu.can + '  |  Süre: ' + hayattaSure.toFixed(1) + 's', 16, 26);

  if (oyuncu.can <= 0) {
    ctx.fillStyle = 'rgba(7, 21, 33, 0.85)';
    ctx.fillRect(0, 0, W, H);
    ctx.fillStyle = '#F43F5E';
    ctx.font = 'bold 24px sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('Yakalandın! (' + hayattaSure.toFixed(1) + ' sn)', W / 2, H / 2 - 8);
    ctx.fillStyle = '#CBD5E1';
    ctx.font = '14px sans-serif';
    ctx.fillText('Tekrar denemek için R tuşuna bas', W / 2, H / 2 + 24);
    ctx.textAlign = 'left';
  }
}`,
    checkpoints: [
      {
        id: 'ea-x',
        label: 'Düşman X yönünde birim vektörle ilerliyor',
        pattern: 'dx\\s*/\\s*mesafe',
        errorMessage: 'd.x += (dx / mesafe) * d.hiz * dt satırını ekle.',
      },
      {
        id: 'ea-y',
        label: 'Düşman Y yönünde birim vektörle ilerliyor',
        pattern: 'dy\\s*/\\s*mesafe',
        errorMessage: 'd.y += (dy / mesafe) * d.hiz * dt satırını ekle.',
      },
      {
        id: 'ea-iframe',
        label: 'Hasar sonrası dokunulmazlık süresi aktif',
        pattern: 'hasarSayac\\s*<=\\s*0',
        errorMessage: 'hasarSayac <= 0 korumasını bırak.',
      },
    ],
    engineEquivalents: [
      {
        engine: 'Godot (GDScript)',
        code: `var dir := (player.global_position - global_position).normalized()\nposition += dir * speed * delta`,
      },
      {
        engine: 'Unity (C#)',
        code: `Vector2 dir = (player.position - transform.position).normalized;\ntransform.position += (Vector3)(dir * speed * Time.deltaTime);`,
      },
      {
        engine: 'Roblox (Luau)',
        code: `local dir = (player.Position - enemy.Position).Unit\nenemy.Position += dir * speed * dt`,
      },
    ],
    canvasWidth: 560,
    canvasHeight: 360,
  },
  {
    id: 'space-shooter-capstone',
    order: 5,
    title: '05. Bitirme Projesi: Uzay Savunma Oyunu',
    shortTitle: 'Uzay Oyunu',
    concept: 'Tüm Sistemler: Hareket · Ateş · Dalgalar · Skor · Patlama',
    difficulty: 'İleri',
    xp: 300,
    controlsHint: 'Hareket: A/D veya ←/→ · Ateş: Space · Tekrar: R',
    summary:
      'Öğrendiğin tüm parçaları (hareket, çarpışma, bekleme süresi, düşman dalgaları, skor ve parçacık patlamaları) birleştirip oynanabilir gerçek bir oyun üret. İstersen tek tıkla .html dosyası olarak bilgisayarına indirip arkadaşlarına gönder!',
    concepts: [
      {
        title: 'Ateş Bekleme Süresi (Cooldown)',
        detail:
          'Space basılı tutulduğunda her karede mermi doğmasını önlemek için atesBekleme = 0.2 sn sayacı kullanırız.',
      },
      {
        title: 'Parçacık Patlamaları',
        detail:
          'Bir düşman vurulduğunda rastgele yön ve hızda 8 küçük kare oluşturup ömürleri bittikçe silerek oyuna vuruş hissi (game feel) katarız.',
      },
      {
        title: 'Kendi Dokunuşunu Ekle',
        detail:
          'Mermi hızını, çift namlu ateşlemeyi, düşman rengini veya gemi hızını değiştirerek kendi versiyonunu tasarla ve indir.',
      },
    ],
    challenge:
      'atesEt() fonksiyonuna mermi ekle, mermi–düşman çarpışmasında skor += 25 ekle ve istersen gemi hızını/rengini özelleştirip oyununu indir!',
    hint: 'function atesEt() {\n  mermiler.push({ x: gemi.x + gemi.w / 2 - 2, y: gemi.y, w: 4, h: 12, hiz: 520 });\n}',
    starterCode: `const gemi = { x: W / 2 - 18, y: H - 46, w: 36, h: 20, hiz: 320, can: 3 };
let mermiler = [];
let dusmanlar = [];
let parcalar = [];
let atesBekleme = 0;
let dogumSayac = 0;
let skor = 0;
let oyunBitti = false;

function atesEt() {
  // Görev: buraya yeni bir mermi ekle (ipucu butonuna bakabilirsin)
}

function patlama(x, y, renk) {
  for (let i = 0; i < 8; i++) {
    const aci = Math.random() * Math.PI * 2;
    const hiz = 40 + Math.random() * 140;
    parcalar.push({ x, y, vx: Math.cos(aci) * hiz, vy: Math.sin(aci) * hiz, omur: 0.45, renk });
  }
}

function update(dt) {
  if (oyunBitti) {
    if (tus('KeyR')) {
      gemi.x = W / 2 - 18; gemi.can = 3;
      mermiler = []; dusmanlar = []; parcalar = [];
      skor = 0; oyunBitti = false;
    }
    return;
  }

  if (tus('ArrowLeft') || tus('KeyA')) gemi.x -= gemi.hiz * dt;
  if (tus('ArrowRight') || tus('KeyD')) gemi.x += gemi.hiz * dt;
  gemi.x = Math.max(0, Math.min(W - gemi.w, gemi.x));

  atesBekleme -= dt;
  if (tus('Space') && atesBekleme <= 0) {
    atesEt();
    atesBekleme = 0.2;
  }

  dogumSayac -= dt;
  if (dogumSayac <= 0) {
    const w = 28;
    dusmanlar.push({ x: Math.random() * (W - w), y: -26, w, h: 22, hiz: 95 + Math.min(180, skor * 0.15) });
    dogumSayac = Math.max(0.32, 0.9 - skor * 0.0005);
  }

  for (let i = mermiler.length - 1; i >= 0; i--) {
    mermiler[i].y -= mermiler[i].hiz * dt;
    if (mermiler[i].y < -20) mermiler.splice(i, 1);
  }

  for (let i = dusmanlar.length - 1; i >= 0; i--) {
    const d = dusmanlar[i];
    d.y += d.hiz * dt;
    if (d.y > H) {
      dusmanlar.splice(i, 1);
      gemi.can -= 1;
      if (gemi.can <= 0) oyunBitti = true;
      continue;
    }

    for (let j = mermiler.length - 1; j >= 0; j--) {
      const m = mermiler[j];
      const carpisma = m.x < d.x + d.w && m.x + m.w > d.x && m.y < d.y + d.h && m.y + m.h > d.y;
      if (carpisma) {
        patlama(d.x + d.w / 2, d.y + d.h / 2, '#F43F5E');
        mermiler.splice(j, 1);
        dusmanlar.splice(i, 1);
        skor += 25;
        break;
      }
    }
  }

  for (let i = parcalar.length - 1; i >= 0; i--) {
    const p = parcalar[i];
    p.x += p.vx * dt;
    p.y += p.vy * dt;
    p.omur -= dt;
    if (p.omur <= 0) parcalar.splice(i, 1);
  }
}

function draw() {
  ctx.fillStyle = '#071521';
  ctx.fillRect(0, 0, W, H);

  // Parçacıklar
  for (const p of parcalar) {
    ctx.globalAlpha = Math.max(0, p.omur * 2);
    ctx.fillStyle = p.renk;
    ctx.fillRect(p.x, p.y, 4, 4);
  }
  ctx.globalAlpha = 1;

  // Mermiler
  ctx.fillStyle = '#38BDF8';
  for (const m of mermiler) ctx.fillRect(m.x, m.y, m.w, m.h);

  // Düşmanlar
  ctx.fillStyle = '#F43F5E';
  for (const d of dusmanlar) ctx.fillRect(d.x, d.y, d.w, d.h);

  // Gemi
  ctx.fillStyle = '#10B981';
  ctx.beginPath();
  ctx.moveTo(gemi.x + gemi.w / 2, gemi.y - 6);
  ctx.lineTo(gemi.x + gemi.w, gemi.y + gemi.h);
  ctx.lineTo(gemi.x, gemi.y + gemi.h);
  ctx.closePath();
  ctx.fill();

  ctx.fillStyle = '#E2E8F0';
  ctx.font = 'bold 14px monospace';
  ctx.fillText('Skor: ' + skor, 16, 26);
  ctx.fillText('Can: ' + gemi.can, W - 76, 26);

  if (oyunBitti) {
    ctx.fillStyle = 'rgba(7, 21, 33, 0.85)';
    ctx.fillRect(0, 0, W, H);
    ctx.fillStyle = '#FBBF24';
    ctx.font = 'bold 26px sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('Oyun Bitti! Skor: ' + skor, W / 2, H / 2 - 10);
    ctx.fillStyle = '#CBD5E1';
    ctx.font = '14px sans-serif';
    ctx.fillText('Yeniden başlamak için R tuşuna bas', W / 2, H / 2 + 22);
    ctx.textAlign = 'left';
  }
}`,
    solutionCode: `const gemi = { x: W / 2 - 18, y: H - 46, w: 36, h: 20, hiz: 320, can: 3 };
let mermiler = [];
let dusmanlar = [];
let parcalar = [];
let atesBekleme = 0;
let dogumSayac = 0;
let skor = 0;
let oyunBitti = false;

function atesEt() {
  mermiler.push({ x: gemi.x + gemi.w / 2 - 2, y: gemi.y, w: 4, h: 12, hiz: 520 });
}

function patlama(x, y, renk) {
  for (let i = 0; i < 8; i++) {
    const aci = Math.random() * Math.PI * 2;
    const hiz = 40 + Math.random() * 140;
    parcalar.push({ x, y, vx: Math.cos(aci) * hiz, vy: Math.sin(aci) * hiz, omur: 0.45, renk });
  }
}

function update(dt) {
  if (oyunBitti) {
    if (tus('KeyR')) {
      gemi.x = W / 2 - 18; gemi.can = 3;
      mermiler = []; dusmanlar = []; parcalar = [];
      skor = 0; oyunBitti = false;
    }
    return;
  }

  if (tus('ArrowLeft') || tus('KeyA')) gemi.x -= gemi.hiz * dt;
  if (tus('ArrowRight') || tus('KeyD')) gemi.x += gemi.hiz * dt;
  gemi.x = Math.max(0, Math.min(W - gemi.w, gemi.x));

  atesBekleme -= dt;
  if (tus('Space') && atesBekleme <= 0) {
    atesEt();
    atesBekleme = 0.2;
  }

  dogumSayac -= dt;
  if (dogumSayac <= 0) {
    const w = 28;
    dusmanlar.push({ x: Math.random() * (W - w), y: -26, w, h: 22, hiz: 95 + Math.min(180, skor * 0.15) });
    dogumSayac = Math.max(0.32, 0.9 - skor * 0.0005);
  }

  for (let i = mermiler.length - 1; i >= 0; i--) {
    mermiler[i].y -= mermiler[i].hiz * dt;
    if (mermiler[i].y < -20) mermiler.splice(i, 1);
  }

  for (let i = dusmanlar.length - 1; i >= 0; i--) {
    const d = dusmanlar[i];
    d.y += d.hiz * dt;
    if (d.y > H) {
      dusmanlar.splice(i, 1);
      gemi.can -= 1;
      if (gemi.can <= 0) oyunBitti = true;
      continue;
    }

    for (let j = mermiler.length - 1; j >= 0; j--) {
      const m = mermiler[j];
      const carpisma = m.x < d.x + d.w && m.x + m.w > d.x && m.y < d.y + d.h && m.y + m.h > d.y;
      if (carpisma) {
        patlama(d.x + d.w / 2, d.y + d.h / 2, '#F43F5E');
        mermiler.splice(j, 1);
        dusmanlar.splice(i, 1);
        skor += 25;
        break;
      }
    }
  }

  for (let i = parcalar.length - 1; i >= 0; i--) {
    const p = parcalar[i];
    p.x += p.vx * dt;
    p.y += p.vy * dt;
    p.omur -= dt;
    if (p.omur <= 0) parcalar.splice(i, 1);
  }
}

function draw() {
  ctx.fillStyle = '#071521';
  ctx.fillRect(0, 0, W, H);

  for (const p of parcalar) {
    ctx.globalAlpha = Math.max(0, p.omur * 2);
    ctx.fillStyle = p.renk;
    ctx.fillRect(p.x, p.y, 4, 4);
  }
  ctx.globalAlpha = 1;

  ctx.fillStyle = '#38BDF8';
  for (const m of mermiler) ctx.fillRect(m.x, m.y, m.w, m.h);

  ctx.fillStyle = '#F43F5E';
  for (const d of dusmanlar) ctx.fillRect(d.x, d.y, d.w, d.h);

  ctx.fillStyle = '#10B981';
  ctx.beginPath();
  ctx.moveTo(gemi.x + gemi.w / 2, gemi.y - 6);
  ctx.lineTo(gemi.x + gemi.w, gemi.y + gemi.h);
  ctx.lineTo(gemi.x, gemi.y + gemi.h);
  ctx.closePath();
  ctx.fill();

  ctx.fillStyle = '#E2E8F0';
  ctx.font = 'bold 14px monospace';
  ctx.fillText('Skor: ' + skor, 16, 26);
  ctx.fillText('Can: ' + gemi.can, W - 76, 26);

  if (oyunBitti) {
    ctx.fillStyle = 'rgba(7, 21, 33, 0.85)';
    ctx.fillRect(0, 0, W, H);
    ctx.fillStyle = '#FBBF24';
    ctx.font = 'bold 26px sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('Oyun Bitti! Skor: ' + skor, W / 2, H / 2 - 10);
    ctx.fillStyle = '#CBD5E1';
    ctx.font = '14px sans-serif';
    ctx.fillText('Yeniden başlamak için R tuşuna bas', W / 2, H / 2 + 22);
    ctx.textAlign = 'left';
  }
}`,
    checkpoints: [
      {
        id: 'ss-shoot',
        label: 'atesEt() yeni mermi oluşturuyor',
        pattern: '^\\s*mermiler\\.push\\s*\\(',
        flags: 'm',
        errorMessage: 'atesEt() fonksiyonunda mermiler.push({...}) çağrısı ekle.',
      },
      {
        id: 'ss-cooldown',
        label: 'Ateş bekleme süresi kontrol ediliyor',
        pattern: 'atesBekleme\\s*<=\\s*0',
        errorMessage: 'Space basılıyken sürekli mermi yağmaması için atesBekleme <= 0 kontrolünü koru.',
      },
      {
        id: 'ss-score',
        label: 'Vurulan düşmandan puan kazanılıyor',
        pattern: 'skor\\s*\\+=\\s*\\d+',
        errorMessage: 'Düşman yok edildiğinde skor değerini artır.',
      },
    ],
    engineEquivalents: [
      {
        engine: 'Godot (GDScript)',
        code: `func shoot():\n    var bullet = BulletScene.instantiate()\n    bullet.position = position\n    get_parent().add_child(bullet)`,
      },
      {
        engine: 'Unity (C#)',
        code: `void Shoot() {\n    Instantiate(bulletPrefab, firePoint.position, Quaternion.identity);\n}`,
      },
      {
        engine: 'Roblox (Luau)',
        code: `local function shoot()\n    local bullet = bulletTemplate:Clone()\n    bullet.Parent = workspace\nend`,
      },
    ],
    canvasWidth: 560,
    canvasHeight: 360,
  },
];
