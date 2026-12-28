@echo off
setlocal
title Frame and Tale
cd /d "%~dp0"
echo.
echo  ===== FRAME AND TALE =====
echo.

where node >nul 2>&1
if errorlevel 1 goto nonode
for /f "tokens=1 delims=." %%v in ('node -v') do set "NODEMAJOR=%%v"
set "NODEMAJOR=%NODEMAJOR:v=%"
if %NODEMAJOR% LSS 18 goto oldnode

rem Hentikan versi lama yang masih berjalan di port 8787 supaya versi baru yang dipakai
for /f "tokens=5" %%p in ('netstat -ano ^| findstr /R /C:":8787 .*LISTENING"') do (
  tasklist /FI "PID eq %%p" 2^>nul | findstr /I "node.exe" >nul && taskkill /PID %%p /F >nul 2>&1
)
timeout /t 1 /nobreak >nul

echo  Menyalakan aplikasi, browser akan terbuka sendiri...
echo  Biarkan jendela ini terbuka selama aplikasi dipakai.
echo.
node server.mjs --open
if errorlevel 1 (
  echo.
  echo  Aplikasi berhenti karena ada error. Salin pesan di atas dan kirim ke pembuatnya.
  pause
)
exit /b 0

:nonode
echo  Node.js belum terpasang. Pasang versi LTS dari:
echo  https://nodejs.org/en/download
start "" "https://nodejs.org/en/download"
echo.
echo  Setelah terpasang, klik dua kali jalankan.bat lagi.
pause
exit /b 1

:oldnode
echo  Node.js kamu versi %NODEMAJOR%, aplikasi butuh versi 18 atau lebih baru.
echo  Perbarui dari https://nodejs.org/en/download
start "" "https://nodejs.org/en/download"
pause
exit /b 1
