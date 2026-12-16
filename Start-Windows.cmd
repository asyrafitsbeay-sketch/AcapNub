@echo off
setlocal
cd /d "%~dp0"
where node.exe >nul 2>&1
if errorlevel 1 (
  echo To host the game, install Node.js 24 from https://nodejs.org/
  echo For solo play, open index.html. For the public game, open Play-Online.html.
  pause
  exit /b 1
)
node.exe start.mjs --open %*
if errorlevel 1 pause
