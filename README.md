# Barcode Label Generator

A cross-platform barcode label generator with direct printer support for USB and IP-connected Brady printers.

![Version](https://img.shields.io/badge/version-2.0.0-blue)
![Platform](https://img.shields.io/badge/platform-Windows%20%7C%20Mac%20%7C%20Linux-green)

---

## 📋 Table of Contents

- [Quick Start](#-quick-start)
- [Installation Methods](#-installation-methods)
  - [Method 1: Scripts Bundle (Recommended)](#method-1-scripts-bundle-recommended)
  - [Method 2: Standalone Executable](#method-2-standalone-executable)
  - [Method 3: Docker](#method-3-docker)
  - [Method 4: Development Setup](#method-4-development-setup)
- [Usage Guide](#-usage-guide)
- [CSV Format](#-csv-format)
- [Troubleshooting](#-troubleshooting)
- [Building from Source](#-building-from-source)

---

## 🚀 Quick Start

The fastest way to get started:

1. Download `BarcodeLabelApp-Scripts.zip` from [Releases](../../releases)
2. Extract the ZIP file
3. **Windows**: Double-click `START.bat`
4. **Mac/Linux**: Run `./start.sh` in terminal
5. Browser opens automatically at `http://localhost:5001`

---

## 📦 Installation Methods

### Method 1: Scripts Bundle (Recommended)

**Best for**: Enterprise environments, no security warnings

**Requirements**: Python 3.8+ installed

#### Windows

```batch
# 1. Install Python from https://python.org
#    ⚠️ Check "Add Python to PATH" during installation

# 2. Extract BarcodeLabelApp-Scripts.zip

# 3. Double-click START.bat
```

#### Mac

```bash
# 1. Install Python (if not installed)
brew install python3

# 2. Extract the ZIP and navigate to folder
cd BarcodeLabelApp

# 3. Make script executable and run
chmod +x start.sh
./start.sh
```

#### Linux

```bash
# 1. Install Python
sudo apt install python3 python3-pip

# 2. Install CUPS for printing
sudo apt install cups

# 3. Run the app
chmod +x start.sh
./start.sh
```

---

### Method 2: Standalone Executable

**Best for**: Users who don't have Python installed

**Note**: Windows Defender may show a warning (see [Troubleshooting](#windows-defender-warning))

#### Windows

1. Download `BarcodeLabelApp-Windows.exe`
2. Right-click → Properties → Check "Unblock" → OK
3. Double-click to run

#### Mac

1. Download `BarcodeLabelApp-Mac`
2. Open Terminal and run:
   ```bash
   chmod +x BarcodeLabelApp-Mac
   ./BarcodeLabelApp-Mac
   ```
3. If blocked: System Preferences → Security → "Allow Anyway"

---

### Method 3: Docker

**Best for**: Developers, consistent environments, CI/CD

**Requirements**: Docker Desktop installed

```bash
# Clone the repository
git clone https://github.com/your-repo/Thales-react-desktop.git
cd Thales-react-desktop

# Start with Docker Compose
docker-compose up -d

# Or use Makefile
make up

# View logs
make logs

# Stop
make down
```

**URLs**:
- Frontend: http://localhost:5173
- Print Server: http://localhost:5001

> ⚠️ **Note**: Docker has limited access to USB printers. For direct printing, use Method 1 or 2.

---

### Method 4: Development Setup

**Best for**: Developers, customization

#### Prerequisites

- Node.js 18+
- Python 3.8+
- Git

#### Setup

```bash
# Clone repository
git clone https://github.com/your-repo/Thales-react-desktop.git
cd Thales-react-desktop

# Install frontend dependencies
cd frontend
npm install

# Install backend dependencies
cd ../print-server
pip install -r requirements.txt
```

#### Running in Development

**Option A: Separate terminals**

```bash
# Terminal 1: Run print server
cd print-server
python print_server.py

# Terminal 2: Run React dev server
cd frontend
npm run dev
```

**Option B: Using Makefile**

```bash
# In separate terminals:
make dev-server
make dev-frontend
```

**URLs**:
- React Dev Server: http://localhost:5173
- Print Server: http://localhost:5001

---

## 📖 Usage Guide

### Step 1: Load CSV File

Click "Choose CSV File" and select your data file. The CSV should contain:
- Serial number ranges (SL.From, SL.End)
- Product information (CPN, PRODUCT DESC, etc.)
- Template number (optional)

### Step 2: Enter Serial Number

Type or scan a serial number. The app will:
- Find matching data in CSV
- Apply the correct template
- Show preview

### Step 3: Print

- **Auto-print**: Press Enter after serial number
- **Manual**: Click "Print" button

### Printer Selection

1. Open http://localhost:5001 in browser
2. Select printer from dropdown
3. Click "Set Printer"

---

## 📄 CSV Format

### Required Columns

| Column       | Description                  |
| ------------ | ---------------------------- |
| SL.From      | Start of serial number range |
| SL.End       | End of serial number range   |
| CPN          | Part Number                  |
| PRODUCT DESC | Product Description          |

### Optional Columns

| Column   | Description           |
| -------- | --------------------- |
| Template | Template number (1-4) |
| WO/PO NO | Work/Purchase Order   |
| KIT SIZE | Quantity              |
| Rev      | Revision              |

### Template Types

| #   | Description                        |
| --- | ---------------------------------- |
| 1   | Text only (P/N, P/D, S/N, PO, QTY) |
| 2   | Text only (no PO)                  |
| 3   | With Barcode                       |
| 4   | With QR Code                       |

### Example CSV

```csv
DATE,CPN,PRODUCT DESC,SL.From,SL.End,KIT SIZE,Template
12/4/2025,63215031AA,CVCS VSYS BOX,63215031-100351,63215031-100370,20,1
12/4/2025,63993503AA,DISPLAY BOX,63993503-100544,63993503-100573,30,3
```

---

## 🔧 Troubleshooting

### Windows Defender Warning

Windows may block the `.exe` file. To fix:

1. Right-click the file → Properties
2. Check "Unblock" at the bottom
3. Click OK

Or when SmartScreen appears:
1. Click "More info"
2. Click "Run anyway"

### Printer Not Found

**Windows**:
```batch
# List printers
wmic printer list brief
```

**Mac/Linux**:
```bash
# List printers
lpstat -a

# Check default printer
lpstat -d
```

### Port Already in Use

If port 5001 is busy:

```bash
# Find process using port
lsof -i :5001

# Kill it
kill -9 <PID>
```

### Python Not Found (Windows)

1. Download from https://python.org
2. **Important**: Check "Add Python to PATH"
3. Restart command prompt

---

## 🔨 Building from Source

### Build All-in-One Bundle

```bash
# Build everything (React + Python executable)
make bundle-all
```

Output: `print-server/dist/BarcodeLabelApp`

### Build Frontend Only

```bash
make build-frontend
```

Output: `frontend/dist/` (deploy to any static host)

### Build Scripts Bundle

```bash
# Build React
cd frontend && npm run build

# Copy to print-server
cp -r dist ../print-server/static
```

---

## 📁 Project Structure

```
Thales-react-desktop/
├── frontend/               # React web app
│   ├── src/
│   │   ├── App.jsx         # Main component
│   │   ├── App.css         # Styles
│   │   └── components/     # UI components
│   └── package.json
│
├── print-server/           # Python Flask server
│   ├── print_server.py     # Main server
│   ├── START.bat           # Windows launcher
│   ├── start.sh            # Mac/Linux launcher
│   └── requirements.txt    # Python dependencies
│
├── .github/workflows/      # CI/CD
│   └── build.yml           # GitHub Actions
│
├── docker-compose.yml      # Docker configuration
├── Makefile                # Build commands
└── samplecsv.csv           # Example data
```

---

## 📝 Makefile Commands

| Command               | Description                  |
| --------------------- | ---------------------------- |
| `make up`             | Start with Docker (dev mode) |
| `make down`           | Stop Docker containers       |
| `make logs`           | View container logs          |
| `make bundle-all`     | Build all-in-one executable  |
| `make build-frontend` | Build React for hosting      |
| `make dev-server`     | Run print server locally     |
| `make dev-frontend`   | Run React dev server         |
| `make clean`          | Remove all containers/images |

---

## 🤝 Support

For issues or feature requests, please open a GitHub issue.

---

## 📄 License

MIT License - see LICENSE file for details.
