@echo off
chcp 65001 >nul
cd /d "%~dp0"
echo Останавливаю PCHelper...
docker compose --profile mcp down
echo Готово.
pause
