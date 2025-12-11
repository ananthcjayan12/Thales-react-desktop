# Barcode Label Web App

A React-based barcode label generator with Python Flask print server for Brady/label printers.

## Features

- 📊 CSV file loading with serial number range lookup
- 🏷️ 4 label templates (text-only, barcode, QR code)
- 🖼️ Real-time canvas preview with adjustable positions
- 🖨️ Direct printing to USB/IP label printers
- 💾 Save labels as PNG
- ⚙️ Persistent settings (localStorage)

## Quick Start with Docker

```bash
# Clone the repository
git clone <your-repo-url>
cd barcode-label-web

# Build and run with Docker Compose
docker-compose up --build

# Access the app
# Frontend: http://localhost:5173
# Print Server: http://localhost:5001
```

## Manual Setup

### Frontend (React)

```bash
cd frontend
npm install
npm run dev
# Opens at http://localhost:5173
```

### Print Server (Python Flask)

```bash
cd print-server
pip install -r requirements.txt
python print_server.py
# Runs at http://localhost:5001
```

## Project Structure

```
barcode-label-web/
├── docker-compose.yml
├── frontend/              # React app
│   ├── Dockerfile
│   ├── package.json
│   └── src/
└── print-server/          # Flask print server
    ├── Dockerfile
    ├── requirements.txt
    └── print_server.py
```

## Environment Variables

| Variable | Default | Description |
|----------|---------|-------------|
| `VITE_API_URL` | `http://localhost:5001` | Print server URL |
| `FLASK_PORT` | `5001` | Print server port |

## Printing

The print server automatically detects your platform:
- **Windows**: Uses `win32print` for direct printing
- **macOS/Linux**: Uses `lpr` command

Make sure your label printer is set as the default printer.

## License

MIT
