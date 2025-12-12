#!/usr/bin/env python3
"""
Barcode Label Print Server - All-in-One Edition
Serves both the React frontend AND handles printing.
Single executable for customers!
"""

from flask import Flask, request, jsonify, render_template_string, send_from_directory
from flask_cors import CORS
import base64
import io
import os
import platform
import subprocess
import sys
import threading
import webbrowser
from datetime import datetime
from PIL import Image

# PDF generation
from reportlab.pdfgen import canvas as pdf_canvas
from reportlab.lib.units import mm
from reportlab.lib.utils import ImageReader

# Windows-specific imports
WINDOWS_AVAILABLE = False
if platform.system() == 'Windows':
    try:
        import win32print, win32ui, win32con
        from PIL import ImageWin
        WINDOWS_AVAILABLE = True
    except ImportError:
        print("Note: win32print not available, using lpr fallback")

# Determine directories
if getattr(sys, 'frozen', False):
    # Running as compiled executable
    # PyInstaller extracts bundled data to sys._MEIPASS
    BUNDLE_DIR = sys._MEIPASS
    BASE_DIR = os.path.dirname(sys.executable)
else:
    # Running as script
    BUNDLE_DIR = os.path.dirname(os.path.abspath(__file__))
    BASE_DIR = BUNDLE_DIR

# Static files directory (React build) - in bundle for frozen, in BASE_DIR for script
STATIC_DIR = os.path.join(BUNDLE_DIR, "static")
OUTPUT_DIR = os.path.join(BASE_DIR, "output_labels")
os.makedirs(OUTPUT_DIR, exist_ok=True)

# Check if static folder exists
HAS_FRONTEND = os.path.exists(os.path.join(STATIC_DIR, "index.html"))

app = Flask(__name__, static_folder=STATIC_DIR if HAS_FRONTEND else None)
CORS(app, origins=["*"], supports_credentials=True)

# Server configuration
PORT = 5001
VERSION = "2.0.0"

# Selected printer
selected_printer = None
last_error = None


def get_available_printers():
    """Get list of available printers"""
    printers = []
    system = platform.system()
    
    try:
        if system == 'Windows' and WINDOWS_AVAILABLE:
            for printer in win32print.EnumPrinters(win32print.PRINTER_ENUM_LOCAL | win32print.PRINTER_ENUM_CONNECTIONS):
                printers.append({
                    'name': printer[2],
                    'is_default': printer[2] == win32print.GetDefaultPrinter()
                })
        else:
            result = subprocess.run(['lpstat', '-a'], capture_output=True, text=True)
            if result.returncode == 0:
                for line in result.stdout.strip().split('\n'):
                    if line:
                        printer_name = line.split()[0]
                        printers.append({'name': printer_name, 'is_default': False})
            
            result = subprocess.run(['lpstat', '-d'], capture_output=True, text=True)
            if 'system default destination:' in result.stdout:
                default = result.stdout.replace('system default destination:', '').strip()
                for p in printers:
                    if p['name'] == default:
                        p['is_default'] = True
    except Exception as e:
        print(f"Error getting printers: {e}")
    
    return printers


def get_current_printer():
    """Get the currently selected or default printer"""
    global selected_printer
    
    if selected_printer:
        return selected_printer
    
    system = platform.system()
    try:
        if system == 'Windows' and WINDOWS_AVAILABLE:
            return win32print.GetDefaultPrinter()
        else:
            result = subprocess.run(['lpstat', '-d'], capture_output=True, text=True)
            if 'no system default' in result.stdout.lower():
                return None
            return result.stdout.replace('system default destination:', '').strip()
    except:
        return None


def decode_base64_image(base64_string):
    if 'base64,' in base64_string:
        base64_string = base64_string.split('base64,')[1]
    image_data = base64.b64decode(base64_string)
    return Image.open(io.BytesIO(image_data))


def create_pdf_from_image(image, filename):
    label_width_mm = 173
    label_height_mm = 60
    c = pdf_canvas.Canvas(filename, pagesize=(label_width_mm * mm, label_height_mm * mm))
    img_buffer = io.BytesIO()
    image.save(img_buffer, format='PNG')
    img_buffer.seek(0)
    c.drawImage(ImageReader(img_buffer), 0, 0, label_width_mm * mm, label_height_mm * mm)
    c.save()
    return filename


def print_on_windows(image, printer_name=None):
    global last_error
    if not WINDOWS_AVAILABLE:
        last_error = "Windows print libraries not found."
        return False, last_error
    
    try:
        if not printer_name:
            printer_name = win32print.GetDefaultPrinter()
        
        hDC = win32ui.CreateDC()
        hDC.CreatePrinterDC(printer_name)
        printable_area = (hDC.GetDeviceCaps(win32con.HORZRES), hDC.GetDeviceCaps(win32con.VERTRES))
        ratio = min(printable_area[0] / image.size[0], printable_area[1] / image.size[1])
        scaled_size = (int(image.size[0] * ratio), int(image.size[1] * ratio))
        
        bmp = image.resize(scaled_size)
        dib = ImageWin.Dib(bmp)
        
        hDC.StartDoc("Barcode Label")
        hDC.StartPage()
        x = (printable_area[0] - scaled_size[0]) // 2
        y = (printable_area[1] - scaled_size[1]) // 2
        dib.draw(hDC.GetHandleOutput(), (x, y, x + scaled_size[0], y + scaled_size[1]))
        hDC.EndPage()
        hDC.EndDoc()
        hDC.DeleteDC()
        
        last_error = None
        return True, f"Printed to {printer_name}"
    except Exception as e:
        last_error = str(e)
        return False, last_error


def print_on_mac_linux(pdf_path, printer_name=None):
    global last_error
    try:
        cmd = ['lpr']
        if printer_name:
            cmd.extend(['-P', printer_name])
        cmd.append(pdf_path)
        
        result = subprocess.run(cmd, capture_output=True, text=True)
        if result.returncode == 0:
            last_error = None
            return True, f"Sent to {printer_name or 'default printer'}"
        else:
            last_error = result.stderr or "Print failed"
            return False, last_error
    except FileNotFoundError:
        last_error = "lpr not found. Install CUPS."
        return False, last_error
    except Exception as e:
        last_error = str(e)
        return False, last_error


# ============== STATIC FILE ROUTES (React Frontend) ==============

@app.route('/')
def serve_frontend():
    """Serve React frontend or status page"""
    if HAS_FRONTEND:
        return send_from_directory(STATIC_DIR, 'index.html')
    else:
        # Fallback status page if no frontend bundled
        return get_status_page()


@app.route('/<path:path>')
def serve_static(path):
    """Serve static files from React build"""
    if HAS_FRONTEND:
        # Try to serve the file, fallback to index.html for SPA routing
        file_path = os.path.join(STATIC_DIR, path)
        if os.path.exists(file_path) and os.path.isfile(file_path):
            return send_from_directory(STATIC_DIR, path)
        else:
            return send_from_directory(STATIC_DIR, 'index.html')
    else:
        return get_status_page()


# ============== API ROUTES ==============

@app.route('/print', methods=['POST', 'OPTIONS'])
def print_label():
    global last_error
    
    if request.method == 'OPTIONS':
        return '', 200
    
    try:
        data = request.get_json()
        if not data or 'image' not in data:
            last_error = "No image data received"
            return jsonify({'success': False, 'error': last_error}), 400
        
        image = decode_base64_image(data['image'])
        if image.mode != 'RGB':
            image = image.convert('RGB')
        
        timestamp = datetime.now().strftime("%Y%m%d_%H%M%S")
        pdf_file = os.path.join(OUTPUT_DIR, f"label_{timestamp}.pdf")
        png_file = os.path.join(OUTPUT_DIR, f"label_{timestamp}.png")
        
        image.save(png_file, 'PNG', dpi=(300, 300))
        create_pdf_from_image(image, pdf_file)
        
        printer = selected_printer or get_current_printer()
        system = platform.system()
        
        if system == 'Windows':
            success, message = print_on_windows(image, printer)
        else:
            success, message = print_on_mac_linux(pdf_file, printer)
        
        return jsonify({
            'success': success,
            'message': message if success else None,
            'error': message if not success else None,
            'printer': printer,
            'pdf': pdf_file,
            'png': png_file
        })
    except Exception as e:
        last_error = str(e)
        return jsonify({'success': False, 'error': last_error}), 500


@app.route('/printers', methods=['GET'])
def list_printers():
    printers = get_available_printers()
    current = selected_printer or get_current_printer()
    return jsonify({'printers': printers, 'selected': current, 'count': len(printers)})


@app.route('/set-printer', methods=['POST'])
def set_printer():
    global selected_printer
    data = request.get_json()
    printer_name = data.get('printer')
    selected_printer = printer_name if printer_name else None
    return jsonify({'success': True, 'printer': printer_name or 'system default'})


@app.route('/status', methods=['GET'])
def get_status():
    printer = selected_printer or get_current_printer()
    printers = get_available_printers()
    return jsonify({
        'connected': printer is not None,
        'printer': printer,
        'available_printers': len(printers),
        'platform': platform.system(),
        'version': VERSION,
        'has_frontend': HAS_FRONTEND,
        'last_error': last_error
    })


@app.route('/health', methods=['GET'])
def health():
    return jsonify({'status': 'ok', 'version': VERSION})


def get_status_page():
    """Fallback status page when frontend is not bundled"""
    printers = get_available_printers()
    current = selected_printer or get_current_printer()
    
    return f'''
    <html>
    <head><title>Barcode Print Server v{VERSION}</title></head>
    <body style="font-family: Arial; padding: 40px; max-width: 600px; margin: 0 auto;">
        <h1>🖨️ Barcode Print Server v{VERSION}</h1>
        <p><strong>Status:</strong> ✅ Running</p>
        <p><strong>Platform:</strong> {platform.system()}</p>
        <p><strong>Printer:</strong> {current or 'Not found'}</p>
        <p><strong>Frontend:</strong> {'✅ Bundled' if HAS_FRONTEND else '❌ Not found - place React build in ./static/'}</p>
        <hr>
        <p>API Endpoints: /print, /printers, /status</p>
    </body>
    </html>
    '''


def open_browser():
    webbrowser.open(f'http://localhost:{PORT}')


if __name__ == '__main__':
    print("=" * 55)
    print(f"  Barcode Label App v{VERSION}")
    print("=" * 55)
    print(f"  Platform: {platform.system()}")
    print(f"  Printer: {get_current_printer() or 'Not found'}")
    print(f"  Frontend: {'Bundled ✓' if HAS_FRONTEND else 'Not found (API only)'}")
    print(f"  Output: {OUTPUT_DIR}")
    print()
    print(f"  Open: http://localhost:{PORT}")
    print("  Press Ctrl+C to stop")
    print("=" * 55)
    
    threading.Timer(1.5, open_browser).start()
    app.run(host='0.0.0.0', port=PORT, debug=False, use_reloader=False)
