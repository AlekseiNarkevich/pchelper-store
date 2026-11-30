# PCHelper — интернет-магазин комплектующих с конфигуратором и MCP

**PCHelper** — учебный интернет-магазин компьютерных комплектующих и готовых
ПК: каталог, карточка товара, готовые сборки, корзина, оформление заказа,
личный кабинет и мобильный PWA-экран. Отдельно реализован MCP-сервер,
через который ИИ-агент может искать комплектующие, проверять совместимость
и работать с корзиной и заказами.

Репозиторий фиксирует состояние **лабораторной работы № 9** курса
«Проектирование человеко-машинных интерфейсов»: завершённое приложение,
автотесты Playwright, исправленные дефекты, CI и материалы защиты.

- Ветка: `pchmi/lr9-final`
- Отчёт: `docs/lr9/Отчет_лр9.pdf`
- Презентация: `docs/lr9/Презентация_ЛР9.pptx` и `.pdf`

---

## Что реализовано

| Часть | Содержание |
|-------|------------|
| Веб-клиент | React 18 + Vite: главная, каталог, карточка товара, готовые ПК, корзина, вход, профиль, оформление |
| Мобильный PWA | автономный `mobile.html`: каталог, карточка, корзина, ИИ-подбор, тёмная тема, offline-страница, safe-area |
| Backend | Node.js 22 + Express, REST API `/api/v1`, JWT, каталог, корзина, заказы, профиль |
| База данных | PostgreSQL: каталог, пользователи, корзины, заказы, отзывы, сборки |
| MCP-сервер | Python + FastMCP: 13 инструментов, 9 ресурсов, 5 промптов |
| Инфраструктура | Docker Compose, nginx, GitHub Actions, Playwright |
| Документация | `docs/` (GitHub Pages), `wiki/` (страницы вики), отчёт ЛР9 |

### Демо-страницы

После запуска стека доступны:

| Адрес | Что открывается |
|-------|-----------------|
| <http://localhost:8080> | веб-приложение PCHelper |
| <http://localhost:8080/mobile.html> | мобильный PWA-прототип |
| <http://localhost:8080/web-demo.html> | автономный веб-прототип с ИИ-подбором |
| <http://localhost:3001/api/v1/health> | проверка backend |
| <http://localhost:8081/mcp> | MCP-сервер (профиль `mcp`) |

Демо-пользователь: `demo@pchelper.by` / `demo1234`.

---

## Быстрый старт на ноутбуке

Подробная инструкция — в [`docs/RUN.md`](docs/RUN.md).
Короткая версия:

```powershell
Copy-Item .env.example .env
docker compose up -d --build
docker compose --profile mcp up -d mcp
```

Через 40–90 секунд открыть <http://localhost:8080>.

Для Windows в корне лежит `start-pchmi.bat`: он копирует `.env`, поднимает
стек, запускает MCP и открывает браузер. Остановка — `stop-pchmi.bat` или
`docker compose down`.

### Запуск без Docker

```powershell
# backend
cd backend
npm ci
npm run dev

# frontend (второй терминал)
cd frontend
npm ci
npm run dev          # http://127.0.0.1:5173

# MCP (третий терминал)
cd mcp
python -m venv .venv
.\.venv\Scripts\Activate.ps1
pip install -r requirements.txt
python server.py --http --port 8080
```

Для backend без Supabase используется демонстрационный каталог из
`backend/src/data/catalog.fixture.js`.

---

## Тесты

```powershell
cd tests/e2e
npm ci
npx playwright install chrome
npm test
```

Требуется запущенный стек: backend на `:3001`, frontend на `:5173`.
Отчёт открывается командой `npm run report`.

Покрытие ЛР9:

- 42 автотеста: 31 UI + 11 API;
- 20/20 тест-кейсов;
- 3 исправленных дефекта с регрессионными тестами;
- HTML-отчёт и trace при падении.

---

## Структура

```text
backend/        Express API, JWT, каталог, корзина, заказы
frontend/       React + Vite, публичные mobile.html и web-demo.html
mcp/            MCP-сервер на Python
db/             SQL-схема и демонстрационные данные
tests/e2e/      Playwright, Page Object Model
docs/           сайт документации, RUN.md, демо
wiki/           страницы вики
docs/lr9/       отчёт и презентация ЛР9
```

---

## Команда

| Участник | Роль |
|----------|------|
| Наркевич А. С. | GitHub, README/вики, отчёт и презентация, согласование |
| Бельский Т. Д. | мобильный PWA-прототип, темы, offline, доступность |
| Бирюк И. А. | веб-прототип, ИИ-подбор, взаимодействие с MCP |

---

## Ссылки

- Репозиторий: <https://github.com/AlekseiNarkevich/pchelper-store>
- Документация: <https://alekseinarkevich.github.io/pchelper-store/>
- Отчёт ЛР9: [`docs/lr9/Отчет_лр9.pdf`](docs/lr9/Отчет_лр9.pdf)
- Презентация: [`docs/lr9/Презентация_ЛР9.pdf`](docs/lr9/Презентация_ЛР9.pdf)
