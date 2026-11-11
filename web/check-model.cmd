@echo off
rem Проверка локальной модели Ollama для чата.
rem Запускать из папки web или двойным щелчком: подскажет, чего не хватает.
chcp 65001 >nul
cd /d "%~dp0"

if defined LLM_MODEL goto model_ready
set "LLM_MODEL=qwen3:4b-instruct"
:model_ready
if defined OLLAMA_BASE_URL goto host_ready
set "OLLAMA_BASE_URL=http://127.0.0.1:11434"
:host_ready

echo [i] Модель: %LLM_MODEL%
echo [i] Ollama: %OLLAMA_BASE_URL%
echo.

rem Ищем ollama в PATH, затем в папке установки: PATH обновляется только в новых окнах.
set "OLLAMA_EXE=ollama"
where ollama >nul 2>nul
if not errorlevel 1 goto have_ollama
if not exist "%LOCALAPPDATA%\Programs\Ollama\ollama.exe" goto no_ollama
set "OLLAMA_EXE=%LOCALAPPDATA%\Programs\Ollama\ollama.exe"
:have_ollama

curl -s --max-time 3 "%OLLAMA_BASE_URL%/api/tags" >nul 2>nul
if errorlevel 1 goto not_running

curl -s --max-time 5 "%OLLAMA_BASE_URL%/api/tags" | findstr /C:"%LLM_MODEL%" >nul
if errorlevel 1 goto no_model

"%OLLAMA_EXE%" show %LLM_MODEL% 2>nul | findstr /I "tools" >nul
if errorlevel 1 goto no_tools

echo [ok] Ollama запущена, модель %LLM_MODEL% установлена, вызов инструментов поддерживается.
echo [i] Чат: http://127.0.0.1:3000/chat
exit /b 0

:no_ollama
echo [x] Ollama не установлена.
echo.
echo     Установка в Windows:
echo         winget install --id Ollama.Ollama -e
echo     или установщик: https://ollama.com/download/windows
echo.
echo     После установки откройте Ollama из меню Пуск или выполните: ollama serve
echo     Затем скачайте модель: ollama pull %LLM_MODEL%
exit /b 1

:not_running
echo [x] Ollama установлена, но не отвечает на %OLLAMA_BASE_URL%.
echo     Запустите её из меню Пуск или командой: ollama serve
exit /b 1

:no_model
echo [x] Модель %LLM_MODEL% не скачана.
echo     Скачайте: ollama pull %LLM_MODEL%
echo     Это около 2,5 ГБ на диске и примерно столько же в памяти.
exit /b 1

:no_tools
echo [x] Модель %LLM_MODEL% не умеет вызывать инструменты.
echo     Возьмите модель поменьше: ollama pull qwen3:1.7b
echo     и укажите её в web\.env.local: LLM_MODEL=qwen3:1.7b
exit /b 1
