@echo off
cd /d "%~dp0"
start http://localhost:8000/login.html
python -m http.server 8000 --bind 127.0.0.1
pause
