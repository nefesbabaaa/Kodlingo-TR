@echo off
chcp 65001 >nul
title KodLingo EXE Olusturucu

echo ============================================
echo   KodLingo Windows .exe Olusturuluyor
echo ============================================
echo.

where node >nul 2>&1
if errorlevel 1 (
  echo [HATA] Node.js bulunamadi. Lutfen https://nodejs.org adresinden Node.js LTS kurun.
  pause
  exit /b 1
)

echo [1/4] Bagimliliklar yukleniyor...
call npm install
if errorlevel 1 (
  echo [HATA] npm install basarisiz oldu.
  pause
  exit /b 1
)

echo [2/4] Electron ve paketleyici hazirlaniyor...
call npm install -D electron electron-builder --no-save
if errorlevel 1 (
  echo [HATA] Electron kurulumu basarisiz oldu.
  pause
  exit /b 1
)

echo [3/4] KodLingo arayuzu derleniyor...
set ELECTRON_BUILD=true
call npm run build
if errorlevel 1 (
  echo [HATA] Vite derlemesi basarisiz oldu.
  pause
  exit /b 1
)

echo [4/4] Windows .exe ve .msi paketleniyor (biraz surebilir)...
call npx electron-builder --config electron/electron-builder.yml --win
if errorlevel 1 (
  echo [HATA] Windows paketleme basarisiz oldu.
  pause
  exit /b 1
)

echo.
echo Tamamlandi! Dosyalar "release" klasorunde olusturuldu:
echo   - release\KodLingo.exe (tasinabilir, kurulumsuz)
echo   - release\KodLingo-Kurulum-1.0.0.exe (NSIS kurulum dosyasi)
echo   - release\KodLingo-1.0.0.msi (Windows MSI kurulum dosyasi)
echo.
if exist release explorer release
pause
