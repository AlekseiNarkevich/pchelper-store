/**
 * PCHelper (PCHMI) — preload-мост между Electron и страницами приложения.
 *
 * Наружу отдаём только безопасные функции: платформу, режим сборки
 * (portable/installed), выбор режима на стартовом экране и выход.
 * Доступ к Node.js и файловой системе страницам не даём.
 */

const { contextBridge, ipcRenderer } = require('electron');

const portable = Boolean(
  process.env.PORTABLE_EXECUTABLE_DIR || process.env.PORTABLE_EXECUTABLE_FILE,
);

contextBridge.exposeInMainWorld('pchelperDesktop', {
  platform: process.platform,
  mode: portable ? 'portable' : 'installed',
  /** Открыть веб-версию или мобильное окно. */
  openMode: (mode) => {
    if (mode === 'web' || mode === 'mobile') ipcRenderer.send('open-mode', mode);
  },
  /** Закрыть приложение со стартового экрана. */
  quit: () => ipcRenderer.send('quit-app'),
});
