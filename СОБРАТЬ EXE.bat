@echo off
rem PCHelper (PCHMI): сборка Portable и Setup EXE (веб + mobile.html в одном Electron-приложении).
setlocal
chcp 65001 >nul

echo [1/5] Проверка зависимостей и сборка веб-клиента...
cd /d "%~dp0frontend"
if not exist node_modules call npm ci
if errorlevel 1 goto :fail
call npm run build
if errorlevel 1 goto :fail

echo [2/5] Проверка зависимостей backend...
cd /d "%~dp0backend"
if not exist node_modules call npm ci
if errorlevel 1 goto :fail
if exist "%~dp0.env" copy /y "%~dp0.env" "%~dp0backend\.env" >nul
if not exist "%~dp0backend\.env" echo [ПРЕДУПРЕЖДЕНИЕ] .env не найден — EXE запустится в демо-режиме без Supabase.

echo [3/5] Проверка зависимостей desktop...
cd /d "%~dp0desktop"
if not exist node_modules call npm ci
if errorlevel 1 goto :fail

echo Очистка предыдущей сборки desktop\dist...
if exist "%~dp0desktop\dist" rmdir /s /q "%~dp0desktop\dist"

echo [4/5] Сборка Portable и Setup .exe...
call npm run build:win
if errorlevel 1 goto :fail

echo [5/5] Копирование результата в release\ ...
if not exist "%~dp0release" mkdir "%~dp0release"
del /q "%~dp0release\PCHelper-PCHMI-Portable-*.exe" >nul 2>nul
del /q "%~dp0release\PCHelper-PCHMI-Setup-*.exe" >nul 2>nul
for %%F in ("%~dp0desktop\dist\PCHelper-PCHMI-Portable-*.exe") do (
  copy /y "%%~fF" "%~dp0release\" >nul
)
for %%F in ("%~dp0desktop\dist\PCHelper-PCHMI-Setup-*.exe") do (
  copy /y "%%~fF" "%~dp0release\" >nul
)

echo.
echo Готово. Файлы:
echo   "%~dp0release\PCHelper-PCHMI-Portable-1.1.0-x64.exe"
echo   "%~dp0release\PCHelper-PCHMI-Setup-1.1.0-x64.exe"
echo.
echo Внимание: файл backend\.env попадает внутрь сборки. Не публикуйте .exe с рабочими ключами Supabase.
pause
exit /b 0

:fail
echo.
echo Ошибка сборки. Проверьте вывод выше.
pause
exit /b 1
