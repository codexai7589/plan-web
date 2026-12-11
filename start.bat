@echo off
REM Opens the plan website locally at http://localhost:8000 (Ctrl+C to stop).
REM Double-clicking index.html also works; the server is only needed for the AI tutor with Ollama.
cd /d "%~dp0"
where node >nul 2>nul && node scripts\build.mjs
start "" http://localhost:8000/
where py >nul 2>nul && (py -m http.server 8000 --bind 127.0.0.1) || (python -m http.server 8000 --bind 127.0.0.1)
