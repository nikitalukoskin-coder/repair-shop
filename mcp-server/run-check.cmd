@echo off
rem Приёмочная проверка MCP-сервера в Windows через cmd.
rem Сервер должен быть уже запущен (run-server.cmd в другом окне).
chcp 65001 >nul
set "PYTHONIOENCODING=utf-8"
cd /d "%~dp0"

if defined MCP_TOKEN goto token_ready
set "MCP_TOKEN=repair-shop-local-token-2026"
echo [!] MCP_TOKEN не задан, использую учебный токен: repair-shop-local-token-2026
:token_ready

if defined MCP_URL goto url_ready
set "MCP_URL=http://127.0.0.1:8000/mcp"
:url_ready

set "PYEXE=.venv\Scripts\python.exe"
if not exist "%PYEXE%" goto no_venv

echo [i] Сервер: %MCP_URL%
"%PYEXE%" check.py
exit /b %errorlevel%

:no_venv
echo [x] Нет окружения .venv. Сначала запустите run-server.cmd.
exit /b 1
