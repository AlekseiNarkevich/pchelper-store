@echo off
chcp 65001 >nul
cd /d "%~dp0"

echo ============================================
echo   PCHelper - запуск стека для ЛР9
echo ============================================
echo.

where docker >nul 2>nul
if errorlevel 1 (
  echo [ОШИБКА] Docker не найден. Установите Docker Desktop.
  pause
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
  pause
  exit /b 1
)

echo [3/3] Запускаю MCP-сервер...
docker compose --profile mcp up -d mcp

echo.
echo Ждём готовности сервисов...
timeout /t 12 /nobreak >nul
docker compose ps

echo.
echo ============================================
echo   Готово. Открываю страницы:
echo   http://localhost:8080            - веб-приложение
echo   http://localhost:8080/mobile.html - мобильный PWA
echo   http://localhost:8080/web-demo.html - веб-демо
echo   http://localhost:3001/api/v1/health - API
echo   http://localhost:8081/mcp        - MCP
echo ============================================
start "" "http://localhost:8080"
start "" "http://localhost:8080/mobile.html"
start "" "http://localhost:8080/web-demo.html"
pause
