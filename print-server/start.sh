#!/bin/bash
# Barcode Label App - Mac/Linux Starter

echo "========================================"
echo "  Barcode Label App"
echo "========================================"
echo ""

# Check if Python is installed
if ! command -v python3 &> /dev/null; then
    echo "ERROR: Python 3 is not installed!"
    echo "Install with: brew install python3"
    exit 1
fi

# Create or use virtual environment
VENV_DIR="env"

if [ -d "$VENV_DIR" ]; then
    echo "[1/3] Using existing virtual environment..."
else
    echo "[1/3] Creating virtual environment..."
    python3 -m venv "$VENV_DIR"
fi

# Activate virtual environment
source "$VENV_DIR/bin/activate"

echo "[2/3] Installing dependencies..."
pip install --quiet flask flask-cors pillow reportlab

echo "[3/3] Starting server..."
echo ""
echo "========================================"
echo "  App running at: http://localhost:5001"
echo "  Press Ctrl+C to stop"
echo "========================================"
echo ""

# Run the print server
python print_server.py
