@echo off
rem Запуск всего проекта в Windows через cmd: сервер и веб-приложение в двух окнах.
chcp 65001 >nul
cd /d "%~dp0"

echo [i] Открываю окно MCP-сервера ...
start "MCP-сервер" /D "%~dp0mcp-server" cmd /k run-server.cmd

echo [i] Жду запуска сервера ...
timeout /t 5 /nobreak >nul

echo [i] Открываю окно веб-приложения ...
start "Веб-приложение" /D "%~dp0web" cmd /k run-web.cmd

echo.
echo [i] Через несколько секунд откройте http://127.0.0.1:3000
echo [i] Приёмка сервера: mcp-server\run-check.cmd в отдельном окне.
echo.
pause
