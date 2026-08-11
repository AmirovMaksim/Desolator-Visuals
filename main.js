const { app, BrowserWindow, ipcMain, shell } = require('electron');
const { Client, Authenticator } = require('minecraft-launcher-core');
const path = require('path');
const fs = require('fs');

let mainWindow;
const launcher = new Client();

function createWindow() {
    mainWindow = new BrowserWindow({
        width: 950,
        height: 650,
        resizable: false,
        autoHideMenuBar: true,
        title: "Desolator Client",
        webPreferences: {
            nodeIntegration: true,
            contextIsolation: false
        }
    });

    mainWindow.loadFile('index.html');
}

app.whenReady().then(createWindow);

// Обработчик кнопки "Открыть папку с модами"
ipcMain.on('open-mods-folder', () => {
    const modsPath = path.join(__dirname, ".minecraft", "mods");
    if (!fs.existsSync(modsPath)) {
        fs.mkdirSync(modsPath, { recursive: true });
    }
    shell.openPath(modsPath);
});

// Обработчик кнопки "ИГРАТЬ"
ipcMain.on('launch-game', (event, data) => {
    const { username, ram } = data;

    // Автоматический поиск установленного профиля Fabric в папке .minecraft/versions
    const versionsDir = path.join(__dirname, ".minecraft", "versions");
    let customVersion = null;

    if (fs.existsSync(versionsDir)) {
        const folders = fs.readdirSync(versionsDir);
        // Находим папку Fabric Loader
        customVersion = folders.find(f => f.startsWith('fabric-loader'));
    }

    console.log("[Desolator] Custom Version:", customVersion);

    let opts = {
        authorization: Authenticator.getAuth(username || "DesolatorUser"),
        root: path.join(__dirname, ".minecraft"),
        version: {
            number: "1.20.4",
            type: "release",
            custom: customVersion || undefined
        },
        memory: {
            max: `${ram}G`,
            min: "2G"
        }
    };

    mainWindow.webContents.send('status', 'Загрузка Desolator Client (Fabric)...');
    launcher.launch(opts);
});

// Отслеживание событий запуска
launcher.on('debug', (e) => console.log('[DEBUG]', e));
launcher.on('data', (e) => console.log('[LOG]', e));

launcher.on('progress', (e) => {
    if (!e.total || e.total === 0) {
        mainWindow.webContents.send('status', 'Загрузка ресурсов...');
    } else {
        let percent = Math.round((e.current / e.total) * 100);
        if (isNaN(percent)) {
            mainWindow.webContents.send('status', 'Подготовка...');
        } else {
            mainWindow.webContents.send('status', `Скачивание: ${percent}%`);
        }
    }
});

launcher.on('close', (e) => {
    mainWindow.webContents.send('status', 'Игра закрыта');
});
