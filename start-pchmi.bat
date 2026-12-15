@echo off
chcp 65001 >nul
title PCHelper - запуск стека
cd /d "%~dp0"

echo ============================================
echo   PCHelper - запуск стека для ЛР9
echo ============================================
echo.

where docker >nul 2>nul
if errorlevel 1 (
  echo [ОШИБКА] Docker не найден. Установите Docker Desktop.
  echo.
  echo Нажмите любую клавишу, чтобы закрыть окно...
  pause >nul
  exit /b 1
)

if not exist ".env" (
  echo [1/3] Создаю .env из .env.example
  copy /Y ".env.example" ".env" >nul
) else (
  echo [1/3] .env уже есть
)

echo [2/3] Поднимаю контейнеры...
docker compose up -d --build
if errorlevel 1 (
  echo [ОШИБКА] Не удалось поднять стек. Проверьте Docker Desktop.
  echo.
  echo Нажмите любую клавишу, чтобы закрыть окно...
  pause >nul
  exit /b 1
)

echo [3/3] Запускаю MCP-сервер...
docker compose --profile mcp up -d mcp

echo.
echo Ожидаю готовности веб-приложения (до 3 минут)...
call :wait_web

echo.
echo ============================================
echo   Готово. Открываю страницы:
echo   http://localhost:8080            - веб-приложение
echo   http://localhost:8080/mobile.html - мобильный PWA
echo   http://localhost:8080/web-demo.html - веб-демо
echo   http://localhost:3001/api/v1/health - API
echo   http://localhost:8081/mcp        - MCP
echo ============================================
docker compose ps
start "" "http://localhost:8080"
start "" "http://localhost:8080/mobile.html"
start "" "http://localhost:8080/web-demo.html"
echo.
echo Нажмите любую клавишу, чтобы закрыть окно...
pause >nul
exit /b 0

:wait_web
for /l %%i in (1,1,90) do (
  curl -fsS http://localhost:8080/ >nul 2>nul
  if not errorlevel 1 exit /b 0
  timeout /t 2 /nobreak >nul
)
echo [ПРЕДУПРЕЖДЕНИЕ] Веб-приложение ещё не ответило.
echo Проверьте: docker compose ps и docker compose logs web
exit /b 0
