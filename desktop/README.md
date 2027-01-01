# PCHelper (PCHMI) — desktop-приложение

Electron-обёртка для PCHMI: один EXE запускает локальный Express-backend
(с `SERVE_WEB=1`), собранный веб-клиент React и мобильный клиент
`mobile.html`. Интернет для работы окна не нужен — нужен только `.env`
для подключения к Supabase (без него приложение работает на фикстуре).

## Режимы

Стартовый экран предлагает выбрать:

- **Веб-версия** — окно 1400×900 (минимум 1400×900), размер можно менять
  и разворачивать; открывает основной React-интерфейс.
- **Мобильная версия** — окно фиксированного размера 390×844 (как телефон);
  `resizable`, `maximizable`, `fullscreenable` отключены, размер менять нельзя;
  открывает `http://127.0.0.1:<port>/mobile.html`.

Переключаться между режимами можно из меню: **PCHelper → Веб-версия /
Мобильная версия / Выбор режима…** (горячие клавиши `Ctrl+1`, `Ctrl+2`,
`Ctrl+Shift+O`). Оба окна работают с одним локальным backend и одной базой.

## Файлы

| Файл | Назначение |
|------|------------|
| `main.js` | главный процесс: заставка, выбор режима, запуск backend, окна, меню |
| `preload.js` | безопасный мост `window.pchelperDesktop` (режим, выбор окна, выход) |
| `launcher.html` | стартовый экран «Веб-версия / Мобильная версия» |
| `splash.html`, `splash.bmp`, `splash-icon.png` | заставка при запуске |
| `icon.ico`, `logo.png` | иконка приложения и логотип |
| `package.json` | зависимости Electron и конфигурация electron-builder |

## Запуск в разработке

```powershell
cd frontend
npm run build

cd ..\backend
npm ci

cd ..\desktop
npm ci
npm run dev
```

`.env` для backend берётся из `backend/.env` или из корня PCHMI
(корневой `.env` при сборке копируется в `backend/.env`).

## Сборка EXE

Из корня `pchelper-pchmi`:

```powershell
.\СОБРАТЬ EXE.bat
```

Скрипт собирает frontend, копирует корневой `.env` в `backend/.env`,
собирает `electron-builder --win` (portable + NSIS setup) и копирует
артефакты в `release/`:

- `release\PCHelper-PCHMI-Portable-1.1.0-x64.exe`
- `release\PCHelper-PCHMI-Setup-1.1.0-x64.exe`

Или вручную:

```powershell
cd desktop
npm run build:win
```

> `backend/.env` попадает внутрь сборки (как в desktop-версии PCHelper).
> Не публикуйте собранный EXE с рабочими ключами Supabase — для публикации
> пересоберите без `.env`, тогда приложение запустится в демо-режиме.
