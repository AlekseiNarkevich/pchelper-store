# Запуск PCHelper на ноутбуке

Инструкция для показа ЛР9: полный стек, мобильный прототип, веб-демо и тесты.

---

## 1. Что нужно установить

- **Docker Desktop** (Windows/macOS) или Docker Engine + Compose (Linux).
- **Node.js 22** и npm — для запуска без Docker и Playwright.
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
| Веб-демо с ИИ-подбором | <http://localhost:8080/web-demo.html> |
| Backend health | <http://localhost:3001/api/v1/health> |
| MCP-сервер | <http://localhost:8081/mcp> |

Демо-пользователь: `demo@pchelper.by` / `demo1234`.

Администратор веб-демо: `admin@pchelper.by` / `admin2026`.
После входа в `web-demo.html` появляется раздел «Админка»: заказы, товары, отзывы.

Что посмотреть в финале:

- `web-demo.html` — конфигуратор, калькулятор БП, заказы и админ-панель;
- `mobile.html` — вкладка «Ещё»: конфигуратор, БП, заказы, профиль;
- обе страницы работают и без backend: при недоступном API показываются демо-данные.

### Остановка

```powershell
docker compose down
```

Если нужно удалить данные БД:

```powershell
docker compose down -v
```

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

Без Supabase backend использует демонстрационный каталог.

### Frontend

```powershell
cd frontend
npm ci
npm run dev
```

Приложение: <http://127.0.0.1:5173>.

Мобильный прототип: <http://127.0.0.1:5173/mobile.html>.
Веб-демо: <http://127.0.0.1:5173/web-demo.html>.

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

## 4. Тесты Playwright

При запущенном backend и frontend:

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

### Мобильный прототип — Бельский Т. Д.

1. Открыть `http://localhost:8080/mobile.html`.
2. Пройти главную → каталог → карточку → корзину.
3. Нажать кнопку темы: светлая/тёмная, выбор сохраняется.
4. Отключить Wi-Fi/сеть — появится баннер «Нет сети».
5. Открыть `offline.html` как страницу PWA.
6. Показать блок «ИИ-подбор».

### Веб-прототип — Бирюк И. А.

1. Открыть `http://localhost:8080/web-demo.html`.
2. Перейти в «ИИ-подбор».
3. Ввести бюджет 4000 BYN, выбрать «Игры 1080p», нажать «Подобрать сборку».
4. Показать skeleton загрузки и готовый состав.
5. Ввести 1000 BYN — показать ошибку и кнопку «Повторить».

### Стек и репозиторий — Наркевич А. С.

1. `docker compose ps` — все контейнеры healthy.
2. Открыть `http://localhost:8080` — React-приложение.
3. `http://localhost:3001/api/v1/health` — API.
4. `http://localhost:8081/mcp` — MCP.
5. Запустить Playwright и показать HTML-отчёт.

---

## 6. Частые проблемы

| Симптом | Причина | Решение |
|---------|---------|---------|
| `port is already allocated` | Порт занят | Остановить старый контейнер или изменить порт в `.env` |
| `Cannot connect to the Docker daemon` | Docker Desktop не запущен | Запустить Docker Desktop и дождаться статуса Running |
| Белая страница на `:8080` | Frontend не собрался | `docker compose logs web`, пересобрать `docker compose build web` |
| API отвечает 502 | Backend не поднялся | `docker compose logs api`, проверить `docker compose ps` |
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
