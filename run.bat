@echo off
REM Launch the app: starts the tiny local server and opens Google Chrome.
REM Fully offline. Needs only Node.js + Chrome (no node_modules required to run
REM if dist\ is already built).
cd /d "%~dp0"
if not exist "dist\bundle.js" (
  echo dist\bundle.js not found. Run setup.bat first ^(needs internet once^).
  pause
  exit /b 1
)
node serve.cjs
