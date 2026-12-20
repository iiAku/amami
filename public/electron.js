// Module to control the application lifecycle and the native browser window.
const {
  app,
  BrowserWindow,
  shell,
  net,
  ipcMain,
  protocol,
  clipboard,
  Menu,
  session,
} = require("electron");
const path = require("path");
const url = require("url");
const process = require("process");
const electronUpdater = require("electron-updater");
const { Level } = require("level");
const log = require("electron-log");
const fs = require("fs");

// The AppImage is packed from the deb/rpm tree, so it can carry their package-type marker, and a
// deb/rpm install started from another AppImage inherits that one's APPIMAGE and APPDIR: only a
// binary inside the AppDir it runs from (APPDIR, holding the AppImage's AppRun) updates as one.
const appDir = process.env.APPDIR;
const runsFromAppImage =
  Boolean(appDir) &&
  !path.relative(appDir, process.execPath).startsWith("..") &&
  fs.existsSync(path.join(appDir, "AppRun"));
const autoUpdater = runsFromAppImage
  ? new electronUpdater.AppImageUpdater()
  : electronUpdater.autoUpdater;

const APP_PROTOCOL = "app";
const APP_HOST = "assets";
// Height of the native window controls overlay. Keep in sync with the drag
// region height in src/components/WindowDragRegion.tsx.
const TITLE_BAR_HEIGHT = 30;

// Keep a global reference of the window object, if you don't, the window will
// be closed automatically when the JavaScript object is garbage collected.
let mainWindow;
let deeplinkURL;

const isTrustedURL = value => {
  try {
    const { protocol, hostname, port } = new URL(value);

    if (protocol === `${APP_PROTOCOL}:` && hostname === APP_HOST) {
      return true;
    }

    return (
      !app.isPackaged && protocol === "http:" && hostname === "localhost" && port === "3000"
    );
  } catch {
    return false;
  }
};

const openExternalURL = value => {
  let protocol;

  try {
    ({ protocol } = new URL(value));
  } catch {
    return;
  }

  if (protocol !== "https:" && protocol !== "mailto:") {
    return;
  }

  shell.openExternal(value).catch(error => log.error("Unable to open external URL", error));
};

const isTrustedSender = event => {
  try {
    const frameURL = event.senderFrame?.url;

    return (
      Boolean(frameURL) &&
      isTrustedURL(frameURL) &&
      event.sender === mainWindow?.webContents
    );
  } catch {
    return false;
  }
};

const appURL = app.isPackaged
  ? url.format({
    pathname: `${APP_HOST}/index.html`,
    protocol: `${APP_PROTOCOL}:`,
    slashes: true,
  })
  : "http://localhost:3000";

protocol.registerSchemesAsPrivileged([
  {
    scheme: APP_PROTOCOL,
    privileges: {
      standard: true,
      secure: true,
      supportFetchAPI: true,
    },
  },
]);

// Configure electron-log
log.transports.file.resolvePathFn = () => path.join(app.getPath("userData"), "amami-desktop.log");

const getLocalStoragePath = () => path.join(app.getPath("userData"), "Local Storage");
const getLevelDbPath = () => path.join(getLocalStoragePath(), "leveldb");
const getLegacyBackupPath = () => path.join(getLocalStoragePath(), "backup_leveldb.json");
const getLevelDbBackupPath = () => path.join(getLocalStoragePath(), "leveldb_backup");
const getLegacyMigrationMarkerPath = () =>
  path.join(app.getPath("userData"), "legacy-migration.json");

const isObject = value => typeof value === "object" && value !== null && !Array.isArray(value);

const isLegacyPersistValue = value => typeof value === "string" || isObject(value);

const isLegacyBackup = data =>
  isObject(data) &&
  isLegacyPersistValue(data["persist:accounts"]) &&
  isLegacyPersistValue(data["persist:root"]);

const isPreparedLegacyBackup = data =>
  isObject(data) && isObject(data["persist:accounts"]) && isObject(data["persist:root"]);

const readLegacyMigrationMarker = () => {
  const markerPath = getLegacyMigrationMarkerPath();

  if (!fs.existsSync(markerPath)) {
    return;
  }

  try {
    const marker = JSON.parse(fs.readFileSync(markerPath, "utf-8"));

    return marker && typeof marker.reason === "string" ? marker : undefined;
  } catch (error) {
    log.error("Unable to read legacy migration marker. Code:EM10", error);
    return;
  }
};

const writeFileAtomic = (filePath, content) => {
  const tmpPath = `${filePath}.tmp`;

  fs.writeFileSync(tmpPath, content, "utf-8");

  try {
    fs.renameSync(tmpPath, filePath);
  } catch (error) {
    fs.rmSync(filePath, { force: true });
    fs.renameSync(tmpPath, filePath);
  }
};

const writeLegacyMigrationMarker = reason => {
  try {
    writeFileAtomic(
      getLegacyMigrationMarkerPath(),
      JSON.stringify({ reason, completedAt: new Date().toISOString() }, null, 2)
    );
  } catch (error) {
    log.error("Unable to write legacy migration marker. Code:EM11", error);
    throw error;
  }
};

const removeLevelDbBackup = () => {
  try {
    fs.rmSync(getLevelDbBackupPath(), { recursive: true, force: true });
  } catch (error) {
    log.error("Unable to remove the LevelDB backup. Code:EM19", error);
  }
};

const removeLegacyArtifacts = () => {
  const localStoragePath = getLocalStoragePath();

  try {
    if (fs.existsSync(localStoragePath)) {
      for (const entry of fs.readdirSync(localStoragePath)) {
        if (entry.startsWith("backup_leveldb.json")) {
          fs.rmSync(path.join(localStoragePath, entry), { recursive: true, force: true });
        }
      }
    }
  } catch (error) {
    log.error("Unable to remove legacy backup files. Code:EM18", error);
  }

  removeLevelDbBackup();
};

const quarantineLegacyBackup = () => {
  const backupPath = getLegacyBackupPath();

  if (!fs.existsSync(backupPath)) {
    return;
  }

  const quarantinePath = `${backupPath}.corrupt-${Date.now()}.json`;

  try {
    fs.renameSync(backupPath, quarantinePath);
    log.warn("Invalid legacy backup moved to", quarantinePath);
  } catch (error) {
    log.error("Unable to quarantine the invalid legacy backup. Code:EM12", error);
  }
};

const readLegacyBackup = () => {
  try {
    const data = JSON.parse(fs.readFileSync(getLegacyBackupPath(), "utf-8"));

    if (!isPreparedLegacyBackup(data)) {
      return { error: "The previous wallet data is incomplete." };
    }

    return { data };
  } catch (error) {
    return { error: error instanceof Error ? error.message : String(error) };
  }
};

let legacyBackupStatus = { status: "none" };

const getLegacyBackupStatus = () => {
  if (readLegacyMigrationMarker()) {
    return { status: "none" };
  }

  return legacyBackupStatus;
};

async function createBackupFromPrevDB({ force = false } = {}) {
  const marker = readLegacyMigrationMarker();

  if (marker) {
    if (marker.reason === "offboarded") {
      removeLegacyArtifacts();
    } else {
      removeLevelDbBackup();
    }

    legacyBackupStatus = { status: "none" };
    return legacyBackupStatus;
  }

  const backupPath = getLegacyBackupPath();
  let hadInvalidBackup = false;

  if (fs.existsSync(backupPath) && !force) {
    const { data } = readLegacyBackup();

    if (data) {
      legacyBackupStatus = { status: "ready", data };
      return legacyBackupStatus;
    }

    hadInvalidBackup = true;
    log.warn("Existing legacy backup is invalid. Regenerating. Code:EM13");
    quarantineLegacyBackup();
  }

  if (force) {
    hadInvalidBackup = hadInvalidBackup || fs.existsSync(backupPath);
    removeLegacyArtifacts();
  }

  const dbPath = getLevelDbPath();

  if (!fs.existsSync(dbPath)) {
    log.error("LevelDB database not found at path. Code:EM01", dbPath);
    legacyBackupStatus = hadInvalidBackup
      ? { status: "error", message: "The previous wallet data is not available." }
      : { status: "none" };

    return legacyBackupStatus;
  }

  const dbBackupPath = getLevelDbBackupPath();

  try {
    removeLevelDbBackup();
    fs.cpSync(dbPath, dbBackupPath, { recursive: true });
  } catch (error) {
    log.error("Error copying the LevelDB database. Code:EM3.", error);
    legacyBackupStatus = { status: "error", message: "Unable to read the previous wallet data." };

    return legacyBackupStatus;
  }

  let db;
  let removeDbBackupAfterClose = false;

  try {
    db = new Level(dbBackupPath);

    // Retry logic for opening the database
    const maxRetries = 3;
    const retryDelay = 1000;

    const tryOpenDb = async retriesLeft => {
      try {
        log.info(`Attempting to open DB. Retries left: ${retriesLeft}`);
        await db.open();
        log.info("DB opened successfully");
        return;
      } catch (error) {
        if (retriesLeft <= 0) {
          log.error("Failed to open DB after all retries", error);
          throw error;
        }

        log.warn(`Failed to open DB. Retrying in ${retryDelay}ms...`, error);
        await new Promise(resolve => setTimeout(resolve, retryDelay));
        return tryOpenDb(retriesLeft - 1);
      }
    };

    await tryOpenDb(maxRetries);

    const storage = {};

    // Function to clean up the string (removing non-printable chars)
    function cleanString(str) {
      str = str.replace(/[\x00\x01\x17\x10\x0f]/g, "");

      return str;
    }

    const KEYS_TO_MIGRATE = ["_file://\x00\x01persist:accounts", "_file://\x00\x01persist:root"];
    const ROOT_KEYS_TO_MIGRATE = [
      "batches",
      "beacon",
      "networks",
      "contacts",
      "protocolSettings",
      "_persist",
    ];

    const extractKeys = json => {
      // if json is not a string, it's already a valid object
      if (typeof json !== "string") {
        return json;
      }

      const regexp = /"([^"]+)":("(?:[^"\\]|\\.)*"|\{[^}]+\})/g;

      const result = {};
      const matches = json.matchAll(regexp);

      for (const [_, key, value] of matches) {
        if (ROOT_KEYS_TO_MIGRATE.includes(key)) {
          try {
            // Try to parse the value if it's a valid JSON
            result[key] = JSON.parse(value);
          } catch {
            // If parsing fails, store as raw string
            result[key] = value.replace(/^"|"$/g, "");
          }
        }
      }

      return result;
    };

    for await (const [_key, value] of db.iterator()) {
      if (KEYS_TO_MIGRATE.includes(_key)) {
        let cleanedValue = cleanString(value);

        const key = _key.includes("_file://\x00\x01persist:root")
          ? "persist:root"
          : "persist:accounts";

        try {
          storage[key] = JSON.parse(cleanedValue);
        } catch (_) {
          // Store as raw value if JSON parsing fails
          storage[key] = cleanedValue;
        }
      }
    }

    if (Object.keys(storage).length === 0) {
      log.info("No data found to migrate. Code:EM02");
      removeDbBackupAfterClose = true;
      legacyBackupStatus = { status: "none" };
      return legacyBackupStatus;
    }

    if (!isLegacyBackup(storage)) {
      log.error("Legacy wallet data is incomplete. Code:EM14", Object.keys(storage));
      legacyBackupStatus = {
        status: "error",
        message: "The previous wallet data is incomplete.",
      };

      return legacyBackupStatus;
    }

    const preparedStorage = {
      ...storage,
      "persist:root": extractKeys(storage["persist:root"]),
    };

    if (!isPreparedLegacyBackup(preparedStorage)) {
      log.error("Prepared legacy wallet data is invalid. Code:EM15");
      legacyBackupStatus = {
        status: "error",
        message: "The previous wallet data is incomplete.",
      };

      return legacyBackupStatus;
    }

    writeFileAtomic(backupPath, JSON.stringify(preparedStorage, null, 2));
    log.info("Backup successfully created at:", backupPath);
    legacyBackupStatus = { status: "ready", data: preparedStorage };

    return legacyBackupStatus;
  } catch (err) {
    log.error("Error during key migration. Code:EM4.", err);
    legacyBackupStatus = { status: "error", message: "Unable to read the previous wallet data." };

    return legacyBackupStatus;
  } finally {
    if (db) {
      await db.close().catch(err => {
        log.error("Error closing the database. Code:EM5", err);
      });
    }

    if (removeDbBackupAfterClose) {
      removeLevelDbBackup();
    }
  }
}

ipcMain.handle("getLegacyBackup", event => {
  if (!isTrustedSender(event)) {
    throw new Error("Untrusted IPC sender");
  }

  return getLegacyBackupStatus();
});

ipcMain.handle("retryLegacyBackup", async event => {
  if (!isTrustedSender(event)) {
    throw new Error("Untrusted IPC sender");
  }

  await createBackupFromPrevDB({ force: true });

  return getLegacyBackupStatus();
});

ipcMain.handle("completeLegacyMigration", event => {
  if (!isTrustedSender(event)) {
    throw new Error("Untrusted IPC sender");
  }

  const marker = readLegacyMigrationMarker();

  if (marker?.reason === "offboarded") {
    return;
  }

  writeLegacyMigrationMarker("migrated");
  removeLevelDbBackup();
});

ipcMain.handle("cleanupLegacyWalletData", async event => {
  if (!isTrustedSender(event)) {
    throw new Error("Untrusted IPC sender");
  }

  try {
    writeLegacyMigrationMarker("offboarded");
  } catch (error) {
    log.error("Unable to record the offboarding marker. Code:EM16", error);
  }

  removeLegacyArtifacts();

  for (const origin of ["file://", "http://localhost:3000"]) {
    try {
      await session.defaultSession.clearStorageData({
        origin,
        storages: ["localstorage"],
      });
    } catch (error) {
      log.warn("Unable to clear legacy localStorage for", origin, error);
    }
  }

  try {
    await session.defaultSession.clearStorageData({
      storages: ["indexdb", "cachestorage", "serviceworkers"],
    });
  } catch (error) {
    log.error("Unable to clear non-local storage during offboarding. Code:EM20", error);
  }
});

ipcMain.handle("offboardWallet", async event => {
  if (!isTrustedSender(event)) {
    throw new Error("Untrusted IPC sender");
  }

  try {
    writeLegacyMigrationMarker("offboarded");
  } catch (error) {
    log.error("Unable to record the offboarding marker. Code:EM17", error);
  }

  removeLegacyArtifacts();

  try {
    await session.defaultSession.clearStorageData();
  } catch (error) {
    log.error("Unable to clear storage during offboarding. Code:EM21", error);
  }
});

// Create the native browser window.
function createWindow() {
  mainWindow = new BrowserWindow({
    width: 1440,
    height: 1024,
    minWidth: 1200,
    minHeight: 900,
    backgroundColor: "#000000",
    show: false,
    titleBarStyle: "hidden",
    ...(process.platform !== "darwin" && {
      titleBarOverlay: {
        color: "#00000000",
        symbolColor: "#ffffff",
        height: TITLE_BAR_HEIGHT,
      },
    }),
    icon: path.join(__dirname, "icon.ico"),
    webPreferences: {
      // Set the path of an additional "preload" script that can be used to
      // communicate between node-land and browser-land.
      preload: path.join(__dirname, "preload.js"),
      contextIsolation: true,
      nodeIntegration: false,
      nodeIntegrationInWorker: false,
      sandbox: true,
      webSecurity: true,
      experimentalFeatures: false,
      spellcheck: false,
      devTools: false, // Do not change. It's important for security that devtools are disabled by default
    },
  });

  mainWindow.webContents.session.setSpellCheckerEnabled(false);

  // Auto grant device permission if served in electron container as electron is missing the chrome dialog
  // https://www.electronjs.org/docs/latest/api/session#sessetdevicepermissionhandlerhandler
  mainWindow.webContents.session.setDevicePermissionHandler(details => {
    return (
      details.deviceType === "usb" &&
      (details.origin === `${APP_PROTOCOL}://${APP_HOST}` ||
        details.origin === "http://localhost:3000")
    );
  });

  mainWindow.webContents.session.webRequest.onHeadersReceived((details, callback) => {
    const contentSecurityPolicy = app.isPackaged
      ? "script-src 'self'"
      : "script-src 'self' 'unsafe-inline'";

    callback({
      responseHeaders: {
        ...details.responseHeaders,
        "Content-Security-Policy": [contentSecurityPolicy],
      },
    });
  });

  mainWindow.webContents.session.setPermissionCheckHandler(
    (_, permission, requestingOrigin) => {
      if (!isTrustedURL(requestingOrigin)) {
        return false;
      }

      switch (permission) {
        case "usb":
        case "clipboard-sanitized-write":
        case "background-sync":
        case "accessibility-events":
          return true;
        default:
          return false;
      }
    }
  );

  mainWindow.webContents.session.setPermissionRequestHandler(
    (_, permission, callback, details) => {
      if (!isTrustedURL(details.requestingUrl)) {
        callback(false);
        return;
      }

      switch (permission) {
        case "clipboard-sanitized-write":
        case "clipboard-read":
          callback(true);
          break;
        default:
          callback(false);
      }
    }
  );

  mainWindow.webContents.session.webRequest.onBeforeRequest((details, callback) => {
    // Allow the Vite dev server while keeping all other plain HTTP traffic blocked.
    if (!app.isPackaged && details.url.startsWith("http://localhost:3000")) {
      return callback({});
    }
    if (details.url.startsWith("http://")) {
      return callback({ cancel: true });
    }
    callback({});
  });

  protocol.handle(APP_PROTOCOL, async req => {
    try {
      const uri = new URL(decodeURI(req.url));
      const pathname = uri.pathname === "/" ? "/index.html" : uri.pathname;
      if (
        req.url.includes("..") || // relative paths aren't allowed
        uri.protocol !== `${APP_PROTOCOL}:` || // protocol mismatch
        !pathname || // path must be defined
        uri.host !== APP_HOST // host must match
      ) {
        return new Response("Invalid request", { status: 400 });
      }

      const pathToServe = path.join(__dirname, pathname);
      const relativePath = path.relative(__dirname, pathToServe);
      if (!(relativePath && !relativePath.startsWith("..") && !path.isAbsolute(relativePath))) {
        return new Response("Invalid request", { status: 400 });
      }
      return net.fetch(url.pathToFileURL(pathToServe).href);
    } catch (e) {
      return new Response("Unexpected error in app:// protocol handler.", { status: 500 });
    }
  });

  mainWindow.loadURL(appURL);

  mainWindow.once("ready-to-show", () => {
    mainWindow.show();

    if (deeplinkURL) {
      mainWindow.webContents.send("deeplinkURL", deeplinkURL);
      deeplinkURL = null;
    } else if (process.platform === "win32" || process.platform === "linux") {
      // Protocol handler for windows & linux
      const argv = process.argv;
      const index = argv.findIndex(arg => arg.startsWith("amami://"));
      if (index !== -1) {
        mainWindow.webContents.send("deeplinkURL", argv[index]);
      }
    }
  });

  const handleWindowNavigation = (event, targetURL) => {
    if (isTrustedURL(targetURL)) {
      return;
    }

    event.preventDefault();
    openExternalURL(targetURL);
  };

  mainWindow.webContents.on("will-navigate", handleWindowNavigation);
  mainWindow.webContents.on("will-redirect", handleWindowNavigation);

  mainWindow.webContents.setWindowOpenHandler(({ url: targetURL }) => {
    openExternalURL(targetURL);

    return { action: "deny" };
  });

  // Emitted when the window is closed.
  mainWindow.on("closed", () => {
    // Dereference the window object, usually you would store windows
    // in an array if your app supports multi windows, this is the time
    // when you should delete the corresponding element.
    mainWindow = null;
  });
}

function start() {
  app.on("open-url", (_event, url) => {
    if (mainWindow) {
      mainWindow.webContents.send("deeplinkURL", url);
    } else {
      deeplinkURL = url;
    }
  });

  // Assure single instance
  if (!app.requestSingleInstanceLock()) {
    app.quit();
    return;
  }

  // Check for app updates, download and notify UI if update is available to be installed.
  try {
    autoUpdater.checkForUpdatesAndNotify();
  } catch (e) {
    log.error(e);
  }

  if (!app.isDefaultProtocolClient("amami")) {
    // Define custom protocol handler. Deep linking works on packaged versions of the application!
    app.setAsDefaultProtocolClient("amami");
  }

  // Quit when all windows are closed.
  app.on("window-all-closed", () => {
    // On macOS it is common for applications and their menu bar
    // to stay active until the user quits explicitly with Cmd + Q
    if (process.platform !== "darwin") {
      app.quit();
    }
  });

  app.on("second-instance", (_event, argv) => {
    if (mainWindow) {
      if (mainWindow.isMinimized()) {
        mainWindow.restore();
      }
      mainWindow.focus();
      // Protocol handler for win32
      // argv: An array of the second instance's (command line / deep linked) arguments
      if (process.platform === "win32" || process.platform === "linux") {
        // Protocol handler for windows & linux
        const index = argv.findIndex(arg => arg.startsWith("amami://"));
        if (index !== -1) {
          mainWindow.webContents.send("deeplinkURL", argv[index]);
        }
      }
    } else {
      createWindow();
    }
  });

  // This method will be called when Electron has finished its initialization and
  // is ready to create the browser windows.
  // Some APIs can only be used after this event occurs.
  app.whenReady().then(async () => {
    // Execute createBackupFromPrevDB at the beginning
    try {
      await createBackupFromPrevDB();
    } catch (error) {
      legacyBackupStatus = { status: "error", message: "Unable to read the previous wallet data." };
      log.error("Error has occured while migrating the app", error);
    }

    // Remove the default menu bar on Windows/Linux. macOS keeps its global
    // application menu so system shortcuts (Cmd+C, Cmd+V, etc.) keep working.
    if (process.platform !== "darwin") {
      Menu.setApplicationMenu(null);
    }

    createWindow();
  });

  app.on("activate", function () {
    // On macOS it's common to re-create a window in the app when the
    // dock icon is clicked and there are no other windows open.
    if (BrowserWindow.getAllWindows().length === 0) {
      createWindow();
    }
  });

  // Send event to UI when app update is ready to be installed.
  // If the update installation won't be triggered by the user, it will be applied the next time the app starts.
  autoUpdater.on("update-downloaded", event => {
    log.info(`Amami update ${event.version} downloaded and ready to be installed`);
    mainWindow?.webContents.send("app-update-downloaded", event.version);
  });

  let isInstallingUpdate = false;

  // Surface updater failures to the UI instead of failing silently.
  autoUpdater.on("error", error => {
    log.error("App update error", error);

    if (isInstallingUpdate) {
      mainWindow?.webContents.send(
        "app-update-error",
        error?.message ?? "Unknown update error"
      );
    }
  });

  // Listen to install-app-update event from UI, start update on getting the event.
  ipcMain.on("install-app-update", event => {
    if (!isTrustedSender(event)) {
      return;
    }

    isInstallingUpdate = true;

    try {
      autoUpdater.quitAndInstall();
    } catch (error) {
      log.error("Could not install the app update", error);
      event.sender.send("app-update-error", error?.message ?? "Could not install the update");
    }
  });

  ipcMain.on("clipboard-write", (event, text) => {
    if (!isTrustedSender(event)) {
      return;
    }

    clipboard.writeText(text);
  });

  ipcMain.on("clipboard-clear", event => {
    if (!isTrustedSender(event)) {
      return;
    }

    clipboard.clear();
  });
}

start();
