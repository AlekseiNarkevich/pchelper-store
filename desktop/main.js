/**
 * PCHelper (PCHMI) — главный процесс desktop-приложения.
 *
 * Один EXE умеет запускать два режима:
 *   • веб-версию PCHMI в обычном окне (можно менять размер);
 *   • мобильную версию mobile.html в окне фиксированного размера 390×844
 *     (как на телефоне; размер окна менять нельзя).
 *
 * Electron сам поднимает встроенный backend на свободном локальном порту
 * (начиная с 3101, чтобы не конфликтовать с Docker-портом 3001),
 * передаёт ему SERVE_WEB=1 и открывает окно с локального адреса.
 * Backend и собранный frontend лежат в resources рядом с EXE.
 */

const { app, BrowserWindow, Menu, dialog, ipcMain, shell } = require('electron');
const fs = require('fs');
const http = require('http');
const net = require('net');
const path = require('path');
const { spawn } = require('child_process');

// Стартовый порт локального backend. Docker-стек занимает 3001, поэтому
// для desktop-приложения берём отдельный диапазон 3101+.
const DEFAULT_BACKEND_PORT = Number(process.env.PORT || 3101);
let backendPort = DEFAULT_BACKEND_PORT;

// Собственное имя и AppUserModelId для PCHMI. Они отличаются от другого
// desktop-приложения PCHelper, чтобы Windows не группировал PCHMI с его
// закреплённым ярлыком в панели задач и установщик не перезаписал его.
app.setName('PCHelper PCHMI');
app.setAppUserModelId('com.pchelper.pchmi');

// Portable-сборка хранит настройки отдельно от установленной версии, чтобы
// два варианта не путали сессии и localStorage.
const isPortable = Boolean(
  process.env.PORTABLE_EXECUTABLE_DIR || process.env.PORTABLE_EXECUTABLE_FILE,
);
if (isPortable) {
  const portableUserData = path.join(app.getPath('appData'), 'PCHelper-PCHMI-Portable');
  fs.mkdirSync(portableUserData, { recursive: true });
  app.setPath('userData', portableUserData);
}

let backendProcess = null;
let splashWindow = null;
let launcherWindow = null;
let webWindow = null;
let mobileWindow = null;
let splashStartedAt = 0;

const appIconPath = app.isPackaged
  ? path.join(process.resourcesPath, 'icon.ico')
  : path.resolve(__dirname, 'icon.ico');

/**
 * Проверяет, свободен ли порт на localhost.
 *
 * @param {number} port Порт для проверки.
 * @returns {Promise<boolean>}
 */
function isPortFree(port) {
  return new Promise((resolve) => {
    const tester = net.createServer();
    tester.once('error', () => resolve(false));
    tester.once('listening', () => tester.close(() => resolve(true)));
    tester.listen(port, '127.0.0.1');
  });
}

/**
 * Подбирает свободный порт, начиная с предпочтительного.
 *
 * @param {number} startPort Стартовый порт.
 * @returns {Promise<number>}
 */
async function findFreePort(startPort) {
  const lastPort = startPort + 50;
  for (let port = startPort; port < lastPort; port += 1) {
    if (await isPortFree(port)) return port;
  }
  throw new Error(`Не найден свободный порт в диапазоне ${startPort}–${lastPort - 1}`);
}

/**
 * Показывает заставку на время запуска backend.
 */
function createSplash() {
  splashStartedAt = Date.now();
  splashWindow = new BrowserWindow({
    width: 520,
    height: 320,
    frame: false,
    resizable: false,
    movable: false,
    show: false,
    center: true,
    alwaysOnTop: true,
    skipTaskbar: true,
    backgroundColor: '#0b2a4a',
    icon: appIconPath,
    webPreferences: {
      contextIsolation: true,
      nodeIntegration: false,
    },
  });

  splashWindow.loadFile(path.join(__dirname, 'splash.html'));
  splashWindow.once('ready-to-show', () => {
    if (splashWindow && !splashWindow.isDestroyed()) splashWindow.show();
  });
  splashWindow.on('closed', () => {
    splashWindow = null;
  });
}

/**
 * Меняет подпись на заставке.
 *
 * @param {string} text Новый статус.
 */
function setSplashStatus(text) {
  if (!splashWindow || splashWindow.isDestroyed()) return;
  splashWindow.webContents
    .executeJavaScript(
      `document.getElementById('status').textContent = ${JSON.stringify(text)};`,
    )
    .catch(() => {
      /* заставка могла уже закрыться */
    });
}

/** Закрывает заставку после появления окна выбора режима. */
function closeSplash() {
  const splash = splashWindow;
  splashWindow = null;
  if (splash && !splash.isDestroyed()) {
    splash.hide();
    splash.destroy();
  }
}

/**
 * Читает файл .env без сторонних зависимостей.
 *
 * @param {string} file Путь к файлу.
 * @returns {Record<string, string>}
 */
function readEnvFile(file) {
  try {
    const text = fs.readFileSync(file, 'utf8');
    const env = {};
    for (const line of text.split(/\r?\n/)) {
      const trimmed = line.trim();
      if (!trimmed || trimmed.startsWith('#')) continue;
      const separator = trimmed.indexOf('=');
      if (separator < 0) continue;
      env[trimmed.slice(0, separator).trim()] = trimmed.slice(separator + 1).trim();
    }
    return env;
  } catch {
    return {};
  }
}

/**
 * Ждёт, пока локальный backend начнёт отвечать на health-check.
 *
 * @param {string} url Адрес проверки.
 * @param {number} [timeoutMs=30000] Максимальное ожидание.
 * @returns {Promise<void>}
 */
function waitForServer(url, timeoutMs = 30000) {
  const started = Date.now();
  return new Promise((resolve, reject) => {
    function attempt() {
      const req = http.get(url, (res) => {
        res.resume();
        if (res.statusCode && res.statusCode < 500) {
          resolve();
          return;
        }
        retry();
      });
      req.on('error', retry);
      req.setTimeout(2000, () => {
        req.destroy();
        retry();
      });
    }

    function retry() {
      if (Date.now() - started > timeoutMs) {
        reject(new Error(`Backend не поднялся за ${timeoutMs} мс`));
        return;
      }
      setTimeout(attempt, 500);
    }

    attempt();
  });
}

/**
 * Запускает встроенный backend дочерним процессом Electron.
 * Как и в desktop-версии PCHelper, читает backend/.env (и корневой .env
 * рядом с backend) и передаёт переменные окружения дочернему процессу.
 */
function startBackend() {
  const backendDir = app.isPackaged
    ? path.join(process.resourcesPath, 'backend')
    : path.resolve(__dirname, '../backend');

  const serverPath = path.join(backendDir, 'src', 'server.js');
  // В упакованной сборке .env лежит в resources/backend/.env; в разработке
  // может лежать в backend/.env или в корне проекта рядом с backend.
  const fileEnv = {
    ...readEnvFile(path.join(backendDir, '..', '.env')),
    ...readEnvFile(path.join(backendDir, '.env')),
  };

  backendProcess = spawn(process.execPath, [serverPath], {
    cwd: backendDir,
    stdio: 'pipe',
    env: {
      ...process.env,
      ...fileEnv,
      PORT: String(backendPort),
      SERVE_WEB: '1',
      ELECTRON_RUN_AS_NODE: '1',
    },
  });

  backendProcess.stdout.on('data', (data) => {
    console.log(`[backend] ${String(data).trimEnd()}`);
  });
  backendProcess.stderr.on('data', (data) => {
    console.error(`[backend] ${String(data).trimEnd()}`);
  });
  backendProcess.on('exit', (code) => {
    if (!app.isQuitting) console.error(`[backend] Процесс завершился с кодом ${code}`);
  });
}

/** Останавливает дочерний backend при выходе. */
function stopBackend() {
  if (backendProcess && !backendProcess.killed) backendProcess.kill();
  backendProcess = null;
}

/**
 * Настраивает окно: внешние ссылки открываются в системном браузере.
 *
 * @param {BrowserWindow} win Окно Electron.
 */
function configureWindow(win) {
  const appUrl = `http://127.0.0.1:${backendPort}`;

  function isInternalUrl(target) {
    try {
      return new URL(target).origin === new URL(appUrl).origin;
    } catch {
      return false;
    }
  }

  win.webContents.setWindowOpenHandler(({ url }) => {
    if (!isInternalUrl(url)) {
      shell.openExternal(url);
      return { action: 'deny' };
    }
    return { action: 'allow' };
  });

  win.webContents.on('will-navigate', (event, url) => {
    if (!isInternalUrl(url)) {
      event.preventDefault();
      shell.openExternal(url);
    }
  });
}

/** Создаёт окно выбора режима «Веб-версия / Мобильная версия». */
function openLauncher() {
  if (launcherWindow && !launcherWindow.isDestroyed()) {
    launcherWindow.show();
    launcherWindow.focus();
    return;
  }

  launcherWindow = new BrowserWindow({
    width: 700,
    height: 480,
    resizable: false,
    maximizable: false,
    fullscreenable: false,
    show: false,
    autoHideMenuBar: true,
    center: true,
    backgroundColor: '#0d47a1',
    icon: appIconPath,
    webPreferences: {
      contextIsolation: true,
      nodeIntegration: false,
      preload: path.join(__dirname, 'preload.js'),
    },
  });

  launcherWindow.loadFile(path.join(__dirname, 'launcher.html'));
  launcherWindow.once('ready-to-show', () => {
    if (launcherWindow && !launcherWindow.isDestroyed()) launcherWindow.show();
  });
  launcherWindow.on('closed', () => {
    launcherWindow = null;
  });
}

/**
 * Создаёт веб-окно PCHMI. Правила размера — как в desktop-версии PCHelper:
 * стартовый размер и минимум 1400×900, окно можно менять и разворачивать.
 */
function createWebWindow() {
  const appUrl = `http://127.0.0.1:${backendPort}`;

  webWindow = new BrowserWindow({
    width: 1400,
    height: 900,
    minWidth: 1400,
    minHeight: 900,
    show: false,
    autoHideMenuBar: false,
    icon: appIconPath,
    webPreferences: {
      contextIsolation: true,
      nodeIntegration: false,
      preload: path.join(__dirname, 'preload.js'),
    },
  });

  configureWindow(webWindow);

  webWindow.once('ready-to-show', () => {
    if (webWindow && !webWindow.isDestroyed()) webWindow.show();
  });
  webWindow.on('closed', () => {
    webWindow = null;
  });

  webWindow.loadURL(appUrl);
}

/**
 * Создаёт мобильное окно PCHMI фиксированного размера 390×844.
 * content size задаёт размер именно области страницы, как у телефона;
 * resizable/maximizable/fullscreenable отключены, min/max совпадают,
 * поэтому изменить размер окна нельзя.
 */
function createMobileWindow() {
  const mobileUrl = `http://127.0.0.1:${backendPort}/mobile.html`;
  const width = 390;
  const height = 844;

  mobileWindow = new BrowserWindow({
    width,
    height,
    useContentSize: true,
    resizable: false,
    maximizable: false,
    fullscreenable: false,
    minWidth: width,
    maxWidth: width,
    minHeight: height,
    maxHeight: height,
    show: false,
    autoHideMenuBar: false,
    icon: appIconPath,
    title: 'PCHelper — мобильная версия',
    backgroundColor: '#f5f5f5',
    webPreferences: {
      contextIsolation: true,
      nodeIntegration: false,
      preload: path.join(__dirname, 'preload.js'),
    },
  });

  configureWindow(mobileWindow);

  mobileWindow.once('ready-to-show', () => {
    if (mobileWindow && !mobileWindow.isDestroyed()) mobileWindow.show();
  });
  mobileWindow.on('closed', () => {
    mobileWindow = null;
  });

  mobileWindow.loadURL(mobileUrl);
}

/**
 * Открывает выбранный режим и закрывает стартовое окно выбора.
 *
 * @param {'web'|'mobile'} mode Режим.
 */
function openMode(mode) {
  if (mode === 'mobile') {
    if (!mobileWindow || mobileWindow.isDestroyed()) createMobileWindow();
    if (launcherWindow && !launcherWindow.isDestroyed()) launcherWindow.close();
    if (mobileWindow) {
      mobileWindow.show();
      mobileWindow.focus();
    }
    return;
  }

  if (!webWindow || webWindow.isDestroyed()) createWebWindow();
  if (launcherWindow && !launcherWindow.isDestroyed()) launcherWindow.close();
  if (webWindow) {
    webWindow.show();
    webWindow.focus();
  }
}

/** Создаёт верхнее меню для переключения режимов и управления окном. */
function buildMenu() {
  const template = [
    {
      label: 'PCHelper',
      submenu: [
        {
          label: 'Выбор режима…',
          accelerator: 'CmdOrCtrl+Shift+O',
          click: () => openLauncher(),
        },
        { type: 'separator' },
        {
          label: 'Веб-версия',
          accelerator: 'CmdOrCtrl+1',
          click: () => openMode('web'),
        },
        {
          label: 'Мобильная версия',
          accelerator: 'CmdOrCtrl+2',
          click: () => openMode('mobile'),
        },
        { type: 'separator' },
        { label: 'Выход', role: 'quit' },
      ],
    },
    {
      label: 'Вид',
      submenu: [
        { label: 'Перезагрузить', role: 'reload' },
        { label: 'DevTools', role: 'toggleDevTools' },
        { type: 'separator' },
        { label: 'Закрыть окно', role: 'close' },
      ],
    },
  ];

  Menu.setApplicationMenu(Menu.buildFromTemplate(template));
}

/** Запуск: заставка → поиск порта → backend → окно выбора режима. */
async function bootstrap() {
  createSplash();
  setSplashStatus('Запускаем локальный сервер…');

  try {
    backendPort = await findFreePort(DEFAULT_BACKEND_PORT);
    console.log(`[desktop] порт backend: ${backendPort}`);
  } catch (error) {
    closeSplash();
    dialog.showErrorBox('Ошибка запуска PCHelper', error.message);
    app.quit();
    return;
  }

  startBackend();

  try {
    await waitForServer(`http://127.0.0.1:${backendPort}/api/v1/health`);
    setSplashStatus('Готово');
  } catch (error) {
    closeSplash();
    dialog.showErrorBox(
      'Ошибка запуска PCHelper',
      `Не удалось запустить локальный сервер.\n${error.message}`,
    );
    app.quit();
    return;
  }

  buildMenu();
  openLauncher();

  // Не даём заставке мигнуть, если backend поднялся слишком быстро.
  const visibleFor = Date.now() - splashStartedAt;
  setTimeout(closeSplash, Math.max(150, 900 - visibleFor));
}

ipcMain.on('open-mode', (_event, mode) => {
  if (mode === 'web' || mode === 'mobile') openMode(mode);
});
ipcMain.on('quit-app', () => app.quit());

app.isQuitting = false;
app.whenReady().then(bootstrap);

app.on('before-quit', () => {
  app.isQuitting = true;
  closeSplash();
  stopBackend();
});

app.on('window-all-closed', () => {
  app.quit();
});
