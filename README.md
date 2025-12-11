# Barcode Label Printer

Web-based barcode label generator with direct USB/IP printer support.

## 🚀 Quick Start

### Option 1: Docker (Recommended)
```bash
docker-compose up --build
```
- Frontend: http://localhost:5173
- Print API: http://localhost:5001

### Option 2: Manual Setup

**Print Server:**
```bash
cd print-server
pip install -r requirements.txt
python print_server.py
```

**Frontend:**
```bash
cd frontend
npm install
npm run dev
```

## 📁 Structure

```
├── frontend/          # React web app
│   ├── Dockerfile
│   ├── src/
│   └── package.json
├── print-server/      # Flask print API
│   ├── Dockerfile
│   ├── print_server.py
│   └── requirements.txt
└── docker-compose.yml
```

## ✨ Features

- CSV serial number range lookup
- 4 label templates (text, barcode, QR code)
- Canvas preview with adjustable settings
- Direct printing to USB/IP printers
- Save as PNG

## 🖨️ Printer Setup

Set your label printer as the default system printer:
- **Windows**: Win32 API printing
- **macOS/Linux**: `lpr` command

## License

MIT
