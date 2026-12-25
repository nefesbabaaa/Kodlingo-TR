#!/usr/bin/env bash
set -euo pipefail

echo "============================================"
echo "  KodLingo Linux .deb Paketi Olusturuluyor"
echo "============================================"

if ! command -v node >/dev/null 2>&1; then
  echo "[HATA] Node.js bulunamadi. Lutfen Node.js LTS kurun."
  exit 1
fi

echo "[1/4] Bagimliliklar yukleniyor..."
npm install

echo "[2/4] Electron ve paketleyici hazirlaniyor..."
npm install -D electron electron-builder --no-save

echo "[3/4] KodLingo arayuzu derleniyor..."
ELECTRON_BUILD=true npm run build

echo "[4/4] Linux .deb paketi olusturuluyor..."
npx electron-builder --config electron/electron-builder.yml --linux deb

echo
echo "Tamamlandi! .deb dosyasi 'release/' klasorunde olusturuldu:"
ls -lh release/*.deb 2>/dev/null || true
