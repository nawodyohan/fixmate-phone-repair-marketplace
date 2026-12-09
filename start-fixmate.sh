#!/usr/bin/env bash
# FixMate - one-command start for macOS / Linux (web app on Supabase)
cd "$(dirname "$0")"

command -v node >/dev/null 2>&1 || { echo "Node.js is not installed. Get it from https://nodejs.org"; exit 1; }
[ -d node_modules ] || npm install
if [ ! -f .env ]; then
  cp .env.example .env
  echo "Created .env - paste your Supabase URL and anon key into it, then run this again."
  echo "Step-by-step help: SUPABASE-SETUP.md"
  exit 0
fi
echo "Starting FixMate on http://localhost:5173"
npm run dev
