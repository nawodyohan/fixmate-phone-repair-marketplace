@echo off
REM FixMate - one-click start for Windows (web app on Supabase)
title FixMate
cd /d "%~dp0"

echo.
echo  FixMate - Mobile Repair ^& Technician Finder
echo  ============================================
echo.

where node >nul 2>nul
if errorlevel 1 (
  echo  Node.js is not installed. Get it from https://nodejs.org
  echo.
  pause
  exit /b 1
)

if not exist node_modules (
  echo  First run - installing dependencies. This takes a minute...
  call npm install
  if errorlevel 1 (
    echo  Install failed. Check your internet connection and try again.
    pause
    exit /b 1
  )
)

if not exist .env (
  copy .env.example .env >nul
  echo  I created a file called .env for you.
  echo  Paste your Supabase URL and anon key into it, save, then run this again.
  echo  Step-by-step help: SUPABASE-SETUP.md
  echo.
  start notepad .env
  pause
  exit /b 0
)

echo.
echo  Starting FixMate. The app opens at http://localhost:5173
echo  Close this window to stop it.
echo.

start "" http://localhost:5173
call npm run dev
pause
