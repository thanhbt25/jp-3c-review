@echo off
cd /d "%~dp0"
node -e "fetch('http://127.0.0.1:3173/api/data').then(r=>r.json()).then(x=>process.exit(typeof x.ai==='boolean'?0:1)).catch(()=>process.exit(1))"
if errorlevel 1 (
  if not exist public\app.js node build.cjs
  start "Kotoba 3C" /min node --env-file-if-exists=.env server.cjs
  timeout /t 2 /nobreak >nul
)
start "" "http://127.0.0.1:3173"
