/**
 * PCHelper — точка входа backend-сервиса.
 *
 * Подхватывает .env рядом с backend/ (если файл есть), не перетирая
 * переменные, которые уже заданы окружением (Docker/Render).
 */

import { existsSync, readFileSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const CURRENT_DIR = dirname(fileURLToPath(import.meta.url));
// .env может лежать в backend/.env (локальный запуск из backend) или
// в корне репозитория (PCHMI): проверяем оба варианта.
const ENV_FILES = [
  resolve(CURRENT_DIR, '../.env'),
  resolve(CURRENT_DIR, '../../.env'),
].filter((file) => existsSync(file));

for (const envFile of ENV_FILES) {
  for (const rawLine of readFileSync(envFile, 'utf8').split(/\r?\n/)) {
    const line = rawLine.trim();
    if (!line || line.startsWith('#')) continue;
    const index = line.indexOf('=');
    if (index < 1) continue;
    const key = line.slice(0, index).trim();
    const value = line
      .slice(index + 1)
      .trim()
      .replace(/^"(.*)"$/, '$1');
    if (process.env[key] === undefined) process.env[key] = value;
  }
}

const { createApp } = await import('./app.js');

const PORT = Number(process.env.PORT || 3001);
const app = createApp();

app.listen(PORT, '0.0.0.0', () => {
  console.log(`[pchelper-api] Сервер запущен: http://0.0.0.0:${PORT}`);
  console.log(`[pchelper-api] Режим: ${process.env.NODE_ENV || 'development'}`);
  console.log(
    `[pchelper-api] База: ${process.env.SUPABASE_URL ? 'Supabase подключён' : 'демо-режим без Supabase'}`,
  );
  console.log(`[pchelper-api] Проверка:  http://localhost:${PORT}/api/v1/health`);
  console.log(`[pchelper-api] Hello:     http://localhost:${PORT}/api/v1/hello`);
});
