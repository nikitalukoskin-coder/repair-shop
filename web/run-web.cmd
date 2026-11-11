@echo off
rem Запуск веб-приложения в Windows через cmd.
rem Создаёт .env.local при первом запуске и поднимает Next.js на порту 3000.
chcp 65001 >nul
cd /d "%~dp0"

if defined MCP_TOKEN goto token_ready
set "MCP_TOKEN=repair-shop-local-token-2026"
echo [!] MCP_TOKEN не задан, использую учебный токен: repair-shop-local-token-2026
echo     Токен должен совпадать с токеном сервера.
:token_ready

if defined MCP_PORT goto port_ready
set "MCP_PORT=8000"
:port_ready

if exist ".env.local" goto env_ready
echo [i] Создаю .env.local с адресом сервера и учебным токеном ...
>".env.local" echo MCP_URL=http://127.0.0.1:%MCP_PORT%/mcp
>>".env.local" echo MCP_TOKEN=%MCP_TOKEN%
>>".env.local" echo LLM_PROVIDER=ollama
>>".env.local" echo LLM_MODEL=qwen3:4b-instruct
>>".env.local" echo OLLAMA_BASE_URL=http://127.0.0.1:11434
:env_ready

where npm >nul 2>nul
if errorlevel 1 goto no_node

if exist "node_modules" goto deps_ready
echo [i] Устанавливаю зависимости npm, это может занять пару минут ...
call npm install
if errorlevel 1 goto npm_failed
:deps_ready

echo.
echo [i] Веб-приложение: http://127.0.0.1:3000
echo [i] Первый запуск компилируется 10-30 секунд: дождитесь строки Ready
echo [i] MCP-сервер из .env.local должен быть запущен
echo [i] Остановить: Ctrl+C
echo.
call npm run dev
exit /b %errorlevel%

:no_node
echo [x] Не найден npm. Установите Node.js 24: https://nodejs.org
exit /b 1

:npm_failed
echo [x] npm install завершился с ошибкой. Проверьте интернет и версию Node.js.
exit /b 1
