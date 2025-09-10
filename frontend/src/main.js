/**
 * Electron Main Process
 * Manages the floating window and system integration
 */
const { app, BrowserWindow, globalShortcut, screen, ipcMain, Tray, Menu } = require('electron');
const path = require('path');
const Store = require('electron-store');
const TextInjector = require('./text-injector');

// Initialize persistent storage
const store = new Store({
  defaults: {
    windowPosition: { x: 100, y: 100 },
    windowSize: { width: 400, height: 200 },
    currentTemplate: 'concise_professional',
    alwaysOnTop: true
  }
});

let mainWindow = null;
let tray = null;
let isRecording = false;
let textInjector = null;

function createWindow() {
  // Get stored window settings
  const { x, y } = store.get('windowPosition');
  const { width, height } = store.get('windowSize');
  
  // Create the floating window
  mainWindow = new BrowserWindow({
    width,
    height,
    x,
    y,
    frame: false,
    alwaysOnTop: true,
    level: 'normal', // Changed from 'floating' to 'normal' for better accessibility
    skipTaskbar: true,
    resizable: true,
    transparent: true,
    webPreferences: {
      nodeIntegration: false,
      contextIsolation: true,
      preload: path.join(__dirname, 'preload.js')
    }
  });

  // Load the UI
  mainWindow.loadFile(path.join(__dirname, '../dist/index.html'));
  
  // Enable dev tools with F12 key for debugging when needed
  mainWindow.webContents.once('dom-ready', () => {
    // Add F12 shortcut to toggle dev tools
    mainWindow.webContents.on('before-input-event', (event, input) => {
      if (input.key === 'F12') {
        event.preventDefault();
        if (mainWindow.webContents.isDevToolsOpened()) {
          mainWindow.webContents.closeDevTools();
        } else {
          mainWindow.webContents.openDevTools({ mode: 'detach' });
        }
      }
    });
  });

  // Save window position when moved
  mainWindow.on('moved', () => {
    const [x, y] = mainWindow.getPosition();
    store.set('windowPosition', { x, y });
  });

  // Save window size when resized
  mainWindow.on('resized', () => {
    const [width, height] = mainWindow.getSize();
    store.set('windowSize', { width, height });
  });

  // Handle window close properly
  mainWindow.on('close', (event) => {
    // When user clicks X button, actually quit the application
    if (!app.isQuiting) {
      app.isQuiting = true;
      // Unregister all global shortcuts before quitting
      globalShortcut.unregisterAll();
      app.quit();
    }
  });

  // Window ready
  mainWindow.once('ready-to-show', () => {
    // Ensure window stays on top but accessible
    mainWindow.setAlwaysOnTop(true, 'normal');
    mainWindow.setVisibleOnAllWorkspaces(true);
    // Register window shortcuts since window is visible
    registerWindowShortcuts();
    console.log('MindInput floating window ready');
  });
}

function createTray() {
  // Create tray icon with a simple 16x16 placeholder
  const iconPath = path.join(__dirname, '../assets/icon.png');
  try {
    tray = new Tray(iconPath);
  } catch (error) {
    // If icon file doesn't exist, create a simple one or use empty icon
    console.log('Icon file not found, using default');
    // Create a minimal tray without custom icon
    const { nativeImage } = require('electron');
    const icon = nativeImage.createEmpty();
    tray = new Tray(icon);
  }
  
  const contextMenu = Menu.buildFromTemplate([
    {
      label: 'Show MindInput',
      click: () => {
        mainWindow.show();
        mainWindow.focus();
        registerWindowShortcuts(); // Register window shortcuts when shown
      }
    },
    {
      label: 'Hide Window',
      click: () => {
        mainWindow.hide();
        unregisterWindowShortcuts(); // Unregister window shortcuts when hidden
      }
    },
    { type: 'separator' },
    {
      label: 'Settings',
      click: () => {
        // TODO: Open settings window
      }
    },
    { type: 'separator' },
    {
      label: 'Exit MindInput',
      click: () => {
        app.isQuiting = true;
        // Unregister all global shortcuts before quitting
        globalShortcut.unregisterAll();
        app.quit();
      }
    }
  ]);
  
  tray.setContextMenu(contextMenu);
  tray.setToolTip('MindInput - AI Voice Input');
  
  // Click to show/hide window
  tray.on('click', () => {
    if (mainWindow.isVisible()) {
      mainWindow.hide();
      unregisterWindowShortcuts(); // Unregister window shortcuts when hidden
    } else {
      mainWindow.show();
      mainWindow.focus();
      registerWindowShortcuts(); // Register window shortcuts when shown
    }
  });
}

// Track dynamic shortcuts
let windowShortcutsRegistered = false;

function registerPersistentShortcuts() {
  // Voice input shortcut (Ctrl+Space) - always active
  globalShortcut.register('CommandOrControl+Space', () => {
    if (!mainWindow) return;
    
    if (isRecording) {
      // Stop recording
      isRecording = false;
      mainWindow.webContents.send('stop-recording');
    } else {
      // Start recording
      isRecording = true;
      // Show window but don't steal focus from the input field
      if (!mainWindow.isVisible()) {
        mainWindow.show();
      }
      // Always ensure window shortcuts are registered when starting recording
      registerWindowShortcuts();
      // Don't call mainWindow.focus() to preserve input field focus
      mainWindow.webContents.send('start-recording');
    }
  });

  // Template shortcuts - always active for quick switching
  globalShortcut.register('Alt+1', () => {
    if (mainWindow) {
      mainWindow.webContents.send('switch-template', 'concise_professional');
      store.set('currentTemplate', 'concise_professional');
    }
  });

  globalShortcut.register('Alt+2', () => {
    if (mainWindow) {
      mainWindow.webContents.send('switch-template', 'polite_formal');
      store.set('currentTemplate', 'polite_formal');
    }
  });

  globalShortcut.register('Alt+3', () => {
    if (mainWindow) {
      mainWindow.webContents.send('switch-template', 'natural_fluent');
      store.set('currentTemplate', 'natural_fluent');
    }
  });

  // Quit application shortcut (Ctrl+Q) - always active
  globalShortcut.register('CommandOrControl+Q', () => {
    app.isQuiting = true;
    globalShortcut.unregisterAll();
    app.quit();
  });
}

function registerWindowShortcuts() {
  if (windowShortcutsRegistered) return;
  
  // Confirm shortcut (Enter) - only when window is visible
  globalShortcut.register('Return', () => {
    if (mainWindow && mainWindow.isVisible()) {
      mainWindow.webContents.send('confirm-text');
    }
  });

  // Cancel shortcut (Escape) - only when window is visible
  globalShortcut.register('Escape', () => {
    if (mainWindow && mainWindow.isVisible()) {
      mainWindow.webContents.send('cancel-input');
      mainWindow.hide();
      unregisterWindowShortcuts(); // Unregister when hidden
    }
  });
  
  windowShortcutsRegistered = true;
  console.log('Window shortcuts registered');
}

function unregisterWindowShortcuts() {
  if (!windowShortcutsRegistered) return;
  
  globalShortcut.unregister('Return');
  globalShortcut.unregister('Escape');
  windowShortcutsRegistered = false;
  console.log('Window shortcuts unregistered');
}

function registerGlobalShortcuts() {
  registerPersistentShortcuts();
}

// IPC handlers
ipcMain.handle('get-current-template', () => {
  return store.get('currentTemplate');
});

ipcMain.handle('set-template', (event, template) => {
  store.set('currentTemplate', template);
  return template;
});

ipcMain.handle('hide-window', () => {
  if (mainWindow) {
    mainWindow.hide();
    unregisterWindowShortcuts(); // Unregister window shortcuts when hidden
  }
});

ipcMain.handle('show-window', () => {
  if (mainWindow) {
    mainWindow.show();
    mainWindow.focus();
    registerWindowShortcuts(); // Register window shortcuts when shown
  }
});

ipcMain.handle('get-window-settings', () => {
  return {
    position: store.get('windowPosition'),
    size: store.get('windowSize'),
    alwaysOnTop: store.get('alwaysOnTop')
  };
});

ipcMain.handle('insert-text', async (event, text) => {
  if (textInjector) {
    return await textInjector.insertText(text);
  }
  return false;
});

// Disable GPU acceleration to prevent crashes
app.disableHardwareAcceleration();

// App event handlers
app.whenReady().then(() => {
  createWindow();
  createTray();
  registerGlobalShortcuts();
  
  // Initialize text injector
  textInjector = new TextInjector();
  
  app.on('activate', () => {
    if (BrowserWindow.getAllWindows().length === 0) {
      createWindow();
    }
  });
});

app.on('window-all-closed', () => {
  // Don't quit the app when all windows are closed
  // Keep running in system tray
});

app.on('will-quit', () => {
  // Unregister all shortcuts
  globalShortcut.unregisterAll();
});

// Prevent multiple instances
const gotTheLock = app.requestSingleInstanceLock();

if (!gotTheLock) {
  app.quit();
} else {
  app.on('second-instance', () => {
    // Someone tried to run a second instance, focus our window instead
    if (mainWindow) {
      if (mainWindow.isMinimized()) mainWindow.restore();
      mainWindow.focus();
    }
  });
}