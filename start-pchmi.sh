#!/usr/bin/env bash
# PCHelper (PCHMI) — запуск веб- и мобильной версии на Linux/macOS без Docker.
# Скрипт поднимает встроенный backend Express с SERVE_WEB=1 на свободном
# локальном порту (начиная с 3101) и открывает в браузере веб-версию и
# mobile.html. Для работы нужен Node.js 22+; если зависимости ещё не
# установлены или frontend не собран — скрипт сделает это сам.

set -euo pipefail

ROOT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
cd "$ROOT_DIR"

if ! command -v node >/dev/null 2>&1; then
  echo "Ошибка: нужен Node.js 22+ (проверьте: node --version)."
  exit 1
fi

# Проверяем, что backend и frontend готовы к запуску.
if [ ! -d backend/node_modules ] || [ ! -d frontend/node_modules ] || [ ! -f frontend/dist/index.html ]; then
  echo "Подготовка зависимостей и сборка веб-клиента (первый запуск)..."
  if ! command -v npm >/dev/null 2>&1; then
    echo "Ошибка: нужен npm (установите Node.js 22+)."
    exit 1
  fi
  (cd backend && npm ci)
  (cd frontend && npm ci && npm run build)
fi

# Выбираем свободный порт начиная с 3101 (чтобы не конфликтовать с Docker 3001).
PORT="${PCHMI_PORT:-$(node -e "
const net=require('net');
(async()=>{
  for(let p=3101;p<3151;p++){
    const ok=await new Promise(r=>{
      const s=net.createServer();
      s.once('error',()=>r(false));
      s.once('listening',()=>s.close(()=>r(true)));
      s.listen(p,'127.0.0.1');
    });
    if(ok){console.log(p);process.exit(0);}
  }
  process.exit(1);
})();
")}"

if [ -z "$PORT" ]; then
  echo "Ошибка: не найден свободный порт в диапазоне 3101–3150."
  exit 1
fi

if [ ! -f ".env" ] && [ ! -f "backend/.env" ]; then
  echo "Предупреждение: .env не найден — приложение запустится в демо-режиме (фикстура)."
fi

# Запускаем backend, который отдаёт и API, и собранный frontend/dist.
SERVE_WEB=1 PORT="$PORT" node backend/src/server.js &
SERVER_PID=$!

cleanup() {
  kill "$SERVER_PID" 2>/dev/null || true
}
trap cleanup EXIT INT TERM

# Ждём ответа health-check (до 30 секунд); используем встроенный fetch Node.js,
# чтобы не зависеть от наличия curl/wget в системе.
for _ in $(seq 1 60); do
  if node -e "fetch('http://127.0.0.1:$PORT/api/v1/health').then(r=>process.exit(r.ok?0:1)).catch(()=>process.exit(1))" >/dev/null 2>&1; then
    break
  fi
  if ! kill -0 "$SERVER_PID" 2>/dev/null; then
    echo "Ошибка: backend не запустился. Проверьте, что установлен Node.js 22+ и зависимости."
    exit 1
  fi
  sleep 0.5
done

echo ""
echo "PCHelper (PCHMI) запущен:"
echo "  Веб-версия:    http://127.0.0.1:$PORT"
echo "  Мобильная:     http://127.0.0.1:$PORT/mobile.html"
echo "  API health:    http://127.0.0.1:$PORT/api/v1/health"
echo ""
echo "Демо-доступ: demo@pchelper.by / demo1234; администратор: admin@pchelper.by / admin2026"
echo "Для остановки нажмите Ctrl+C."

# Открываем страницы в браузере, если доступен графический интерфейс.
if command -v xdg-open >/dev/null 2>&1; then
  xdg-open "http://127.0.0.1:$PORT" >/dev/null 2>&1 &
  sleep 1
  xdg-open "http://127.0.0.1:$PORT/mobile.html" >/dev/null 2>&1 &
elif command -v open >/dev/null 2>&1; then
  open "http://127.0.0.1:$PORT" >/dev/null 2>&1 &
  sleep 1
  open "http://127.0.0.1:$PORT/mobile.html" >/dev/null 2>&1 &
fi

wait "$SERVER_PID"
