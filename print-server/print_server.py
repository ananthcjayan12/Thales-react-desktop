#!/usr/bin/env python3
"""
Flask Print Server for Barcode Label Web App
Receives label images from React frontend and prints via USB/IP printer
"""

from flask import Flask, request, jsonify
from flask_cors import CORS
import base64
import io
import os
import platform
import subprocess
from datetime import datetime
from PIL import Image

# PDF generation
from reportlab.pdfgen import canvas as pdf_canvas
from reportlab.lib.units import mm
from reportlab.lib.utils import ImageReader

# Windows-specific imports
if platform.system() == 'Windows':
    try:
        import win32print, win32ui, win32con
        from PIL import ImageWin
        WINDOWS_AVAILABLE = True
    except ImportError:
        WINDOWS_AVAILABLE = False
        print("Windows print libraries not available")
else:
    WINDOWS_AVAILABLE = False

app = Flask(__name__)
CORS(app)  # Enable CORS for React frontend

# Create output directory
OUTPUT_DIR = os.path.join(os.path.dirname(__file__), "output_labels")
os.makedirs(OUTPUT_DIR, exist_ok=True)


def decode_base64_image(base64_string):
    """Decode base64 image data to PIL Image"""
    # Remove data URL prefix if present
    if 'base64,' in base64_string:
        base64_string = base64_string.split('base64,')[1]
    
    image_data = base64.b64decode(base64_string)
    return Image.open(io.BytesIO(image_data))


def create_pdf_from_image(image, filename):
    """Convert PIL Image to PDF file"""
    # Label dimensions in mm
    label_width_mm = 173
    label_height_mm = 60
    
    # Create PDF with exact label size
    c = pdf_canvas.Canvas(filename, pagesize=(label_width_mm * mm, label_height_mm * mm))
    
    # Save image to temporary buffer
    img_buffer = io.BytesIO()
    image.save(img_buffer, format='PNG')
    img_buffer.seek(0)
    
    # Draw image on PDF
    img_reader = ImageReader(img_buffer)
    c.drawImage(img_reader, 0, 0, label_width_mm * mm, label_height_mm * mm)
    
    c.save()
    return filename


def print_on_windows(image):
    """Print directly using Windows print API"""
    if not WINDOWS_AVAILABLE:
        return False, "Windows print libraries not available"
    
    try:
        printer_name = win32print.GetDefaultPrinter()
        print(f"Printing to: {printer_name}")
        
        hDC = win32ui.CreateDC()
        hDC.CreatePrinterDC(printer_name)
        
        # Get printable area
        printable_area = (
            hDC.GetDeviceCaps(win32con.HORZRES),
            hDC.GetDeviceCaps(win32con.VERTRES)
        )
        
        # Calculate scaling to fit printable area
        ratio = min(
            printable_area[0] / image.size[0],
            printable_area[1] / image.size[1]
        )
        scaled_size = (
            int(image.size[0] * ratio),
            int(image.size[1] * ratio)
        )
        
        # Resize image
        bmp = image.resize(scaled_size)
        dib = ImageWin.Dib(bmp)
        
        # Print
        hDC.StartDoc("Label Print")
        hDC.StartPage()
        
        # Center on page
        x = (printable_area[0] - scaled_size[0]) // 2
        y = (printable_area[1] - scaled_size[1]) // 2
        
        dib.draw(hDC.GetHandleOutput(), (x, y, x + scaled_size[0], y + scaled_size[1]))
        
        hDC.EndPage()
        hDC.EndDoc()
        hDC.DeleteDC()
        
        return True, "Printed successfully"
        
    except Exception as e:
        return False, str(e)


def print_on_mac(pdf_path):
    """Print using macOS lpr command"""
    try:
        # Get default printer
        result = subprocess.run(['lpstat', '-d'], capture_output=True, text=True)
        
        # Print the PDF
        subprocess.run(['lpr', pdf_path], check=True)
        return True, "Sent to printer"
        
    except Exception as e:
        return False, str(e)


def print_on_linux(pdf_path):
    """Print using Linux lpr command"""
    try:
        subprocess.run(['lpr', pdf_path], check=True)
        return True, "Sent to printer"
    except Exception as e:
        return False, str(e)


@app.route('/print', methods=['POST'])
def print_label():
    """Receive label image and print it"""
    try:
        data = request.get_json()
        
        if not data or 'image' not in data:
            return jsonify({'success': False, 'error': 'No image data provided'}), 400
        
        # Decode image
        image = decode_base64_image(data['image'])
        
        # Convert to RGB if needed
        if image.mode != 'RGB':
            image = image.convert('RGB')
        
        # Generate filename
        timestamp = datetime.now().strftime("%Y%m%d_%H%M%S")
        pdf_filename = os.path.join(OUTPUT_DIR, f"label_{timestamp}.pdf")
        png_filename = os.path.join(OUTPUT_DIR, f"label_{timestamp}.png")
        
        # Save PNG for reference
        image.save(png_filename, 'PNG', dpi=(300, 300))
        
        # Create PDF
        create_pdf_from_image(image, pdf_filename)
        
        # Print based on platform
        system = platform.system()
        
        if system == 'Windows':
            success, message = print_on_windows(image)
        elif system == 'Darwin':  # macOS
            success, message = print_on_mac(pdf_filename)
        else:  # Linux
            success, message = print_on_linux(pdf_filename)
        
        if success:
            return jsonify({
                'success': True,
                'message': message,
                'pdf': pdf_filename,
                'png': png_filename
            })
        else:
            # Fallback: return the files for manual printing
            return jsonify({
                'success': False,
                'error': f'Auto-print failed: {message}',
                'pdf': pdf_filename,
                'png': png_filename,
                'fallback': True
            })
            
    except Exception as e:
        print(f"Print error: {e}")
        return jsonify({'success': False, 'error': str(e)}), 500


@app.route('/status', methods=['GET'])
def get_status():
    """Get printer status"""
    try:
        system = platform.system()
        
        if system == 'Windows' and WINDOWS_AVAILABLE:
            printer_name = win32print.GetDefaultPrinter()
            return jsonify({
                'connected': True,
                'printer': printer_name,
                'platform': 'Windows'
            })
        elif system == 'Darwin':
            result = subprocess.run(['lpstat', '-d'], capture_output=True, text=True)
            if 'no system default destination' in result.stdout.lower():
                return jsonify({
                    'connected': False,
                    'printer': None,
                    'platform': 'macOS'
                })
            else:
                printer = result.stdout.replace('system default destination:', '').strip()
                return jsonify({
                    'connected': True,
                    'printer': printer,
                    'platform': 'macOS'
                })
        else:
            result = subprocess.run(['lpstat', '-d'], capture_output=True, text=True)
            return jsonify({
                'connected': 'default' in result.stdout.lower(),
                'printer': result.stdout.strip(),
                'platform': 'Linux'
            })
            
    except Exception as e:
        return jsonify({
            'connected': False,
            'error': str(e),
            'platform': platform.system()
        })


@app.route('/health', methods=['GET'])
def health_check():
    """Health check endpoint"""
    return jsonify({'status': 'ok', 'platform': platform.system()})


if __name__ == '__main__':
    print("=" * 50)
    print("Barcode Label Print Server")
    print("=" * 50)
    print(f"Platform: {platform.system()}")
    print(f"Output directory: {OUTPUT_DIR}")
    print(f"Windows printing: {'Available' if WINDOWS_AVAILABLE else 'Not available'}")
    print()
    print("Starting server on http://localhost:5001")
    print("=" * 50)
    
    app.run(host='0.0.0.0', port=5001, debug=True)
