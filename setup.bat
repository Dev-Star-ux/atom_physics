@echo off
REM One-time setup on a machine WITH internet. Installs build tools locally and
REM builds the app bundle. After this, the app runs fully offline in Chrome.
cd /d "%~dp0"
echo Installing build packages into node_modules (this folder)...
call npm install
if errorlevel 1 ( echo npm install failed. Install Node.js 18+ and retry. & pause & exit /b 1 )
echo.
echo Building the app bundle...
call npm run build
echo.
echo Done. Launch anytime with:  run.bat
pause
