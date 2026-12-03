@echo off
title Trade Screener — Windows App Launcher
cd /d "%~dp0"

REM Check if local preview server on port 5173 is already running
powershell -Command "try { $r = Invoke-WebRequest -Uri 'http://localhost:5173' -UseBasicParsing -TimeoutSec 2; exit 0 } catch { exit 1 }"
if %errorlevel% neq 0 (
  echo Starting Trade Screener local server...
  start "Trade Screener Server" /min cmd /c "npm run preview -- --port 5173 --host"
  timeout /t 3 /nobreak >nul
)

REM Launch in dedicated Windows standalone app window (Edge or Chrome)
if exist "%ProgramFiles(x86)%\Microsoft\Edge\Application\msedge.exe" (
  start "" "%ProgramFiles(x86)%\Microsoft\Edge\Application\msedge.exe" --app=http://localhost:5173
  exit /b 0
)
if exist "%ProgramFiles%\Microsoft\Edge\Application\msedge.exe" (
  start "" "%ProgramFiles%\Microsoft\Edge\Application\msedge.exe" --app=http://localhost:5173
  exit /b 0
)
if exist "%ProgramFiles%\Google\Chrome\Application\chrome.exe" (
  start "" "%ProgramFiles%\Google\Chrome\Application\chrome.exe" --app=http://localhost:5173
  exit /b 0
)

start "" http://localhost:5173
