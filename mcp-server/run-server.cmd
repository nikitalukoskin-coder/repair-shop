@echo off
rem Запуск MCP-сервера мастерской в Windows через cmd.
rem Проверяет окружение и порт, ставит зависимости при первом запуске и стартует сервер.
chcp 65001 >nul
set "PYTHONIOENCODING=utf-8"
cd /d "%~dp0"

if defined MCP_TOKEN goto token_ready
set "MCP_TOKEN=repair-shop-local-token-2026"
echo [!] MCP_TOKEN не задан, использую учебный токен: repair-shop-local-token-2026
echo     Свой токен задаётся так: set MCP_TOKEN=... и запуск повторить.
:token_ready

if not defined MCP_HOST set "MCP_HOST=127.0.0.1"
if not defined MCP_PORT set "MCP_PORT=8000"
if not defined MCP_PUBLIC_URL set "MCP_PUBLIC_URL=http://%MCP_HOST%:%MCP_PORT%"

rem Проверяем, свободен ли порт: иначе uvicorn упадёт с WinError 10048.
set "PORT_BUSY="
for /f "tokens=5" %%P in ('netstat -ano ^| findstr ":%MCP_PORT% " ^| findstr "LISTENING"') do set "PORT_BUSY=%%P"
if not defined PORT_BUSY goto port_free

echo [x] Порт %MCP_PORT% уже занят процессом PID %PORT_BUSY%.
echo.
echo     Вариант 1: закрыть старое окно сервера или остановить процесс:
echo         taskkill /PID %PORT_BUSY% /F
echo.
echo     Вариант 2: запустить на другом порту:
echo         set MCP_PORT=8001
echo         mcp-server\run-server.cmd
echo     и указать этот порт веб-приложению в web\.env.local:
echo         MCP_URL=http://127.0.0.1:8001/mcp
echo.
echo     Кто занял порт: netstat -ano ^| findstr :%MCP_PORT%
exit /b 1
:port_free

set "PYEXE=.venv\Scripts\python.exe"
if exist "%PYEXE%" goto venv_ready
echo [i] Создаю виртуальное окружение .venv ...
py -3 -m venv .venv
if exist "%PYEXE%" goto venv_ready
python -m venv .venv
if exist "%PYEXE%" goto venv_ready
echo [x] Не удалось создать .venv. Проверьте Python: py -V
exit /b 1
:venv_ready

"%PYEXE%" -c "import mcp" >nul 2>nul
if not errorlevel 1 goto deps_ready
echo [i] Устанавливаю зависимости из requirements.txt ...
"%PYEXE%" -m pip install -r requirements.txt
if errorlevel 1 goto pip_failed
:deps_ready

echo [i] MCP-сервер: %MCP_PUBLIC_URL%/mcp
echo [i] Токен: %MCP_TOKEN%
echo [i] Остановить: Ctrl+C
echo.
"%PYEXE%" server.py
exit /b %errorlevel%

:pip_failed
echo [x] Не удалось установить зависимости. Проверьте интернет и pip.
exit /b 1
