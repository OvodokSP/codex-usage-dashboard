@echo off
setlocal
cd /d "%~dp0"
where node >nul 2>nul
if errorlevel 1 (
  echo Node.js was not found. Install it from the approved source and try again.
  exit /b 1
)
node "%~dp0launch.cjs" %*
