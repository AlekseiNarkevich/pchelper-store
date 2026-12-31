@echo off
rem PCHelper (PCHMI): остановка контейнеров и MCP-сервера.
chcp 65001 >nul
title PCHelper - остановка стека
cd /d "%~dp0"

echo Останавливаю PCHelper...
docker compose --profile mcp down
echo.
echo Готово.
echo.
echo Нажмите любую клавишу, чтобы закрыть окно...
pause >nul
