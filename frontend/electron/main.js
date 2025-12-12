const { app, BrowserWindow, shell } = require('electron');
const path = require('path');
const { spawn } = require('child_process');

// Handle creating/removing shortcuts on Windows when installing/uninstalling
if (require('electron-squirrel-startup')) {
    app.quit();
}

let mainWindow;
let printServerProcess = null;

// Check if running in development
const isDev = !app.isPackaged;

function createWindow() {
    mainWindow = new BrowserWindow({
        width: 1400,
        height: 900,
        minWidth: 1000,
        minHeight: 700,
        webPreferences: {
            nodeIntegration: false,
            contextIsolation: true,
        },
        icon: path.join(__dirname, '../public/logo.png'),
        title: 'Barcode Label Generator',
        autoHideMenuBar: true,
    });

    // Load the app
    if (isDev) {
        // Development: load from Vite dev server
        mainWindow.loadURL('http://localhost:5173');
        mainWindow.webContents.openDevTools();
    } else {
        // Production: load from built files
        mainWindow.loadFile(path.join(__dirname, '../dist/index.html'));
    }

    // Open external links in default browser
    mainWindow.webContents.setWindowOpenHandler(({ url }) => {
        shell.openExternal(url);
        return { action: 'deny' };
    });

    mainWindow.on('closed', () => {
        mainWindow = null;
    });
}

// Start the print server if bundled
function startPrintServer() {
    // In a bundled app, the print server would be in resources/print-server
    const printServerPath = isDev
        ? path.join(__dirname, '../../print-server/print_server.py')
        : path.join(process.resourcesPath, 'print-server', 'BarcodePrintServer');

    console.log('Print server path:', printServerPath);

    // Only auto-start in production if the executable exists
    if (!isDev) {
        try {
            const fs = require('fs');
            if (fs.existsSync(printServerPath)) {
                printServerProcess = spawn(printServerPath, [], {
                    detached: false,
                    stdio: 'pipe'
                });

                printServerProcess.stdout.on('data', (data) => {
                    console.log(`Print Server: ${data}`);
                });

                printServerProcess.stderr.on('data', (data) => {
                    console.error(`Print Server Error: ${data}`);
                });
            }
        } catch (error) {
            console.error('Failed to start print server:', error);
        }
    }
}

app.whenReady().then(() => {
    startPrintServer();
    createWindow();

    app.on('activate', () => {
        if (BrowserWindow.getAllWindows().length === 0) {
            createWindow();
        }
    });
});

app.on('window-all-closed', () => {
    // Stop print server if we started it
    if (printServerProcess) {
        printServerProcess.kill();
    }

    if (process.platform !== 'darwin') {
        app.quit();
    }
});

app.on('before-quit', () => {
    if (printServerProcess) {
        printServerProcess.kill();
    }
});
