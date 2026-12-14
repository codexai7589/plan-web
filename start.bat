@echo off
REM Opens the plan website locally at http://localhost:8000 (Ctrl+C to stop).
REM The local server also relays the AI tutor's NVIDIA Nemotron requests and lets it reach Ollama.
REM Keep this window open while you study.
cd /d "%~dp0"
where node >nul 2>nul && node scripts\build.mjs
start "" http://localhost:8000/
where py >nul 2>nul && (py tools\serve.py --port 8000) || (python tools\serve.py --port 8000)
