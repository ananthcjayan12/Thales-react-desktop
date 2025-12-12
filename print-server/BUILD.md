# Build Instructions for Barcode Print Server

## Build Executable for Distribution

### Prerequisites
```bash
pip install pyinstaller
```

### Windows Build (on Windows machine)
```bash
cd print-server
pip install -r requirements.txt pywin32
pyinstaller --onefile --name BarcodePrintServer print_server.py
```
Output: `dist/BarcodePrintServer.exe`

### macOS Build (on Mac)
```bash
cd print-server
pip install -r requirements.txt
pyinstaller --onefile --name BarcodePrintServer print_server.py
```
Output: `dist/BarcodePrintServer`

### Linux Build (on Linux)
```bash
cd print-server
pip install -r requirements.txt
pyinstaller --onefile --name BarcodePrintServer print_server.py
```
Output: `dist/BarcodePrintServer`

---

## Customer Installation

### For Windows Users:
1. Download `BarcodePrintServer.exe`
2. Double-click to run
3. Windows may show a security warning - click "Run anyway"
4. Browser will open showing server status
5. Go to https://your-label-app.vercel.app to use the app

### For macOS Users:
1. Download `BarcodePrintServer`
2. Open Terminal and run: `chmod +x BarcodePrintServer && ./BarcodePrintServer`
3. Or right-click → Open to bypass Gatekeeper
4. Browser will open showing server status
5. Go to https://your-label-app.vercel.app to use the app

---

## Hosting the React App

### Option 1: Vercel (Recommended - Free)
```bash
cd frontend
npm install -g vercel
vercel
```

### Option 2: Netlify (Free)
```bash
cd frontend
npm run build
# Upload dist/ folder to Netlify
```

### Option 3: GitHub Pages
```bash
cd frontend
npm run build
# Push dist/ to gh-pages branch
```

---

## Architecture

```
Customer's Browser
       │
       ▼
┌──────────────────────────┐
│  React App (Vercel)      │  ← Hosted free on cloud
│  https://app.vercel.app  │
└──────────┬───────────────┘
           │ POST http://localhost:5001/print
           ▼
┌──────────────────────────┐
│  Print Server (Local)    │  ← Customer runs this
│  BarcodePrintServer.exe  │
│  http://localhost:5001   │
└──────────┬───────────────┘
           │
           ▼
      USB/IP Printer
```
