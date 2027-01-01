# Запуск PCHMI на ноутбуке

Инструкция для показа финального PCHMI: полный стек, веб-приложение,
мобильный PWA, админка, конфигуратор, калькулятор БП, диагностика и тесты.

---

## 1. Что нужно установить

- **Docker Desktop** (Windows/macOS) или Docker Engine + Compose (Linux).
- **Node.js 22** и npm — для запуска без Docker, backend-тестов и Playwright.
- **Python 3.12+** — только если MCP запускается без Docker.
- Браузер Chrome/Edge.

Проверка:

```powershell
docker --version
docker compose version
node --version
```

---

## 2. Быстрый запуск через Docker

Открыть терминал в корне репозитория (там, где `docker-compose.yml`).

```powershell
Copy-Item .env.example .env
# прописать в .env SUPABASE_URL и SUPABASE_KEY (service role),
# JWT_SECRET и при необходимости SMTP_* для писем о заказах
docker compose up -d --build
docker compose --profile mcp up -d mcp
```

Первый запуск занимает 1–3 минуты: скачиваются образы и собирается frontend.

Проверить состояние:

```powershell
docker compose ps
```

Все сервисы должны быть `Up (healthy)`.

### Адреса

| Что | Адрес |
|-----|-------|
| Веб-приложение | <http://localhost:8080> |
| Мобильный PWA | <http://localhost:8080/mobile.html> |
| Backend health | <http://localhost:3001/api/v1/health> |
| MCP-сервер | <http://localhost:8081/mcp> |

Демо-пользователь: `demo@pchelper.by` / `demo1234`.
Администратор: `admin@pchelper.by` / `admin2026`.
В веб-версии после входа администратора открывается `/admin`; в мобильной —
«Ещё → Админ-панель».

Что посмотреть в финале:

- **Веб (`http://localhost:8080`)** — новый стиль PCHMI: однострочная шапка,
  gradient hero, каталог из 96 товаров, фильтры, карточка товара с отзывами,
  готовые сборки, корзина, оформление заказа, заказы, профиль, конфигуратор
  с проверкой совместимости, калькулятор БП, диагностика, админка;
- **Мобильный PWA (`/mobile.html`)** — тот же API: вход/регистрация, каталог,
  карточка, серверная корзина, оформление заказа, заказы, профиль,
  конфигуратор, калькулятор БП, диагностика, отзывы, админка, тёмная тема,
  offline-баннер;
- **Админка** — заказы со сменой статуса, товары (цена/остаток), отзывы
  (публикация/отклонение/удаление), пользователи (блокировка);
- **Изображения** — локальные файлы в `frontend/public/images/products` и
  `images/prebuilt`, внешние картинки Supabase не загружаются.

Без `SUPABASE_URL`/`SUPABASE_KEY` backend работает в демо-режиме на фикстуре
(16 товаров и 3 сборки с локальными картинками); для полного каталога и
админки нужны ключи Supabase.

### Остановка

```powershell
docker compose down
```

Если нужно удалить данные локальной БД:

```powershell
docker compose down -v
```

---

## 2а. Windows EXE (без Docker)

В корне `pchelper-pchmi` лежит `СОБРАТЬ EXE.bat`: он собирает frontend,
копирует корневой `.env` в `backend/.env`, собирает Electron-приложение
(`portable` + `NSIS setup`) и копирует результаты в `release/`:

- `release\PCHelper-PCHMI-Portable-1.1.0-x64.exe`
- `release\PCHelper-PCHMI-Setup-1.1.0-x64.exe`

При запуске EXE показывает стартовый экран **«Веб-версия / Мобильная версия»**:

- **Веб-версия** — окно 1400×900 (минимум 1400×900), размер можно менять;
- **Мобильная версия** — `mobile.html` в фиксированном окне 390×844
  (размер менять нельзя — как на телефоне).

Переключение режимов: меню **PCHelper → Веб-версия / Мобильная версия /
Выбор режима…** или `Ctrl+1`, `Ctrl+2`, `Ctrl+Shift+O`. Встроенный backend
занимает свободный порт начиная с `3101`, поэтому не конфликтует с Docker-стеком
на `3001`. `.env` попадает внутрь EXE — не публикуйте такой файл с рабочими
ключами Supabase; без `.env` приложение работает в демо-режиме на фикстуре.

---

## 2б. Linux / macOS (скрипт start-pchmi.sh)

В корне проекта есть `start-pchmi.sh` (нужен Node.js 22+ и при первом запуске npm):

```bash
chmod +x start-pchmi.sh
./start-pchmi.sh
```

Скрипт поднимает встроенный backend (`SERVE_WEB=1`) на свободном порту начиная с
`3101` и открывает в браузере веб-версию и `mobile.html`. Для Linux Mint
подготовлен готовый архив `PCHMI-Ilya-Linux.tar.gz` в корне папки `ПЧМИ`:
внутри уже есть `start-pchmi.sh`, `backend` с `node_modules`, `frontend/dist` и
`.env` (с ключами — не выкладывайте архив публично).

---

## 3. Запуск без Docker

Нужны три терминала.

### Backend

```powershell
cd backend
npm ci
npm run dev
```

API: <http://127.0.0.1:3001/api/v1/health>.

Backend сам читает `.env` из `backend/.env` или из корня проекта. Без Supabase
используется демонстрационный каталог из фикстуры.

### Frontend

```powershell
cd frontend
npm ci
npm run dev
```

Приложение: <http://127.0.0.1:5173>.
Мобильный PWA: <http://127.0.0.1:5173/mobile.html>.

### MCP

```powershell
cd mcp
python -m venv .venv
.\.venv\Scripts\Activate.ps1
pip install -r requirements.txt
python server.py --http --port 8080
```

MCP: <http://127.0.0.1:8080/mcp>.

---

## 4. Тесты

### Backend

```powershell
cd backend
npm test
```

Ожидаемый результат: **107 тестов, 0 ошибок** (node:test + supertest).

### Сборка frontend

```powershell
cd frontend
npm run build
```

### Сборка Windows EXE

```powershell
.\СОБРАТЬ EXE.bat
```

Или вручную: `cd desktop; npm run build:win`. Результаты — в `release/`.

### E2E Playwright

При запущенных backend и frontend:

```powershell
cd tests/e2e
npm ci
npx playwright install chrome
npm test
```

HTML-отчёт:

```powershell
npm run report
```

Если тесты запускаются против Docker-стека, указать адрес:

```powershell
$env:BASE_URL="http://localhost:8080"
npm test
```

---

## 5. Что показывать на защите

### Мобильное приложение — Бельский Т. Д.

1. Открыть `http://localhost:8080/mobile.html`.
2. Пройти главную → каталог → карточка → корзина.
3. Нажать кнопку темы: светлая/тёмная, выбор сохраняется.
4. Отключить сеть — появится баннер «Нет сети»; открыть `offline.html`.
5. Войти как `demo@pchelper.by`: проверить серверную корзину, оформление
   заказа, заказы, профиль.
6. Раздел «Ещё»: конфигуратор, калькулятор БП, диагностика.
7. Войти как `admin@pchelper.by` → «Ещё → Админ-панель».

### Веб-приложение — Бирюк И. А.

1. Открыть `http://localhost:8080`.
2. Показать новый стиль PCHMI: шапка, hero, категории, каталог с фильтрами.
3. Открыть карточку товара, оставить отзыв (после входа).
4. Добавить товар в корзину и оформить заказ.
5. Показать `/builder` (проверка совместимости), `/psu`, `/diagnostics`.
6. Войти как `admin@pchelper.by` → `/admin`: заказы, товары, отзывы,
   пользователи.

### Стек и репозиторий — Наркевич А. С.

1. `docker compose ps` — контейнеры healthy.
2. `http://localhost:3001/api/v1/health` — API.
3. `http://localhost:8081/mcp` — MCP.
4. `cd backend && npm test` — 107 тестов.
5. Playwright и HTML-отчёт.

---

## 6. Частые проблемы

| Симптом | Причина | Решение |
|---------|---------|---------|
| `port is already allocated` | Порт занят | Остановить старый контейнер или изменить порт в `.env` |
| `Cannot connect to the Docker daemon` | Docker Desktop не запущен | Запустить Docker Desktop и дождаться статуса Running |
| Белая страница на `:8080` | Frontend не собрался | `docker compose logs web`, пересобрать `docker compose build web` |
| API отвечает 502 | Backend не поднялся | `docker compose logs api`, проверить `docker compose ps` |
| Каталог пустой / мало товаров | Нет ключей Supabase | Прописать `SUPABASE_URL` и `SUPABASE_KEY` в `.env` |
| Картинки не загружаются | Не собран `dist` | Пересобрать frontend (`npm run build` / `docker compose build web`) |
| MCP не открывается | Не включён профиль | `docker compose --profile mcp up -d mcp` |
| Playwright не находит Chrome | Браузер не установлен | `npx playwright install chrome` |

---

## 7. Полезные команды

```powershell
docker compose logs -f api
docker compose logs -f web
docker compose restart api
docker compose build --no-cache
```
