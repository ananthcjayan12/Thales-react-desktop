import { forwardRef, useEffect, useRef, useCallback } from 'react';
import JsBarcode from 'jsbarcode';
import QRCode from 'qrcode';

const LabelPreview = forwardRef(({ settings, data, logoUrl }, ref) => {
    const containerRef = useRef(null);

    // Generate barcode as data URL
    const generateBarcode = useCallback((text, width, height) => {
        try {
            const canvas = document.createElement('canvas');
            JsBarcode(canvas, text, {
                format: 'CODE128',
                width: 2,
                height: height,
                displayValue: false,
                margin: 0
            });
            return canvas;
        } catch (err) {
            console.error('Barcode generation error:', err);
            return null;
        }
    }, []);

    // Generate QR code as data URL
    const generateQRCode = useCallback(async (text, size) => {
        try {
            const dataUrl = await QRCode.toDataURL(text, {
                width: size,
                margin: 1,
                errorCorrectionLevel: 'L'
            });
            return dataUrl;
        } catch (err) {
            console.error('QR code generation error:', err);
            return null;
        }
    }, []);

    // Word wrap helper function
    const wrapText = (ctx, text, maxWidth) => {
        const words = text.split(' ');
        const lines = [];
        let currentLine = '';

        for (const word of words) {
            const testLine = currentLine ? `${currentLine} ${word}` : word;
            const testWidth = ctx.measureText(testLine).width;
            if (testWidth > maxWidth && currentLine) {
                lines.push(currentLine);
                currentLine = word;
            } else {
                currentLine = testLine;
            }
        }
        if (currentLine) {
            lines.push(currentLine);
        }
        return lines;
    };

    // Draw the label
    const drawLabel = useCallback(async () => {
        const canvas = ref.current;
        if (!canvas) return;

        const ctx = canvas.getContext('2d');
        const { width, height, template } = settings;

        // Fully clear canvas (reset and fill white)
        ctx.clearRect(0, 0, canvas.width, canvas.height);
        ctx.fillStyle = 'white';
        ctx.fillRect(0, 0, width, height);

        // Draw border only if setting is enabled
        if (settings.showBorder) {
            ctx.strokeStyle = 'black';
            ctx.lineWidth = 1;
            ctx.strokeRect(0, 0, width, height);
        }

        // Load and draw logo
        if (logoUrl) {
            try {
                const logoImg = new Image();
                logoImg.crossOrigin = 'anonymous';
                await new Promise((resolve, reject) => {
                    logoImg.onload = resolve;
                    logoImg.onerror = reject;
                    logoImg.src = logoUrl;
                });
                ctx.drawImage(
                    logoImg,
                    settings.logoX,
                    settings.logoY,
                    settings.logoWidth,
                    settings.logoHeight
                );
            } catch (err) {
                // Draw fallback text if logo fails
                ctx.font = `bold ${settings.fontCompanySize}px Arial`;
                ctx.fillStyle = 'black';
                ctx.fillText('CYIENT DLM', settings.logoX, settings.logoY + 20);
            }
        }

        // Define label layout based on template
        let fields = [];

        if (template === 1) {
            // Template 1: P/N, P/D, S/N, PO No, QTY (all text only)
            fields = [
                { label: 'P/N', value: data.pn, x: settings.pnX, y: settings.pnY },
                { label: 'P/D', value: data.pd, x: settings.pdX, y: settings.pdY },
                { label: 'S/N', value: data.sn, x: settings.snX, y: settings.snY },
                { label: 'PO No', value: data.po, x: settings.poX, y: settings.poY },
                { label: 'QTY', value: data.qty, x: settings.qtyX, y: settings.qtyY }
            ];
        } else if (template === 2) {
            // Template 2: P/N, P/D, S/N, QTY (text only, no PO)
            fields = [
                { label: 'P/N', value: data.pn, x: settings.pnX, y: settings.pnY },
                { label: 'P/D', value: data.pd, x: settings.pdX, y: settings.pdY },
                { label: 'S/N', value: data.sn, x: settings.snX, y: settings.snY },
                { label: 'QTY', value: data.qty, x: settings.poX, y: settings.poY }
            ];
        } else if (template === 3) {
            // Template 3: P/N, P/D, S/N (barcode), QTY
            fields = [
                { label: 'P/N', value: data.pn, x: settings.pnX, y: settings.pnY },
                { label: 'P/D', value: data.pd, x: settings.pdX, y: settings.pdY },
                { label: 'S/N', value: data.sn, x: settings.snX, y: settings.snY, hasBarcode: true },
                { label: 'QTY', value: data.qty, x: settings.poX, y: settings.poY + 15 }
            ];
        } else if (template === 4) {
            // Template 4: P/N, P/D, S/N (QR code), QTY
            fields = [
                { label: 'P/N', value: data.pn, x: settings.pnX, y: settings.pnY },
                { label: 'P/D', value: data.pd, x: settings.pdX, y: settings.pdY },
                { label: 'S/N', value: data.sn, x: settings.snX, y: settings.snY, hasQRCode: true },
                { label: 'QTY', value: data.qty, x: settings.qtyX, y: settings.qtyY }
            ];
        }

        // Calculate max label width for alignment
        ctx.font = `bold ${settings.fontLabelSize}px Arial`;
        const maxLabelWidth = Math.max(...fields.map(f => ctx.measureText(f.label).width));
        const valueOffset = maxLabelWidth + 15;

        // Draw fields
        for (const field of fields) {
            // Draw label
            ctx.font = `bold ${settings.fontLabelSize}px Arial`;
            ctx.fillStyle = 'black';
            ctx.fillText(field.label, field.x, field.y);

            const valueX = field.x + valueOffset;

            if (field.hasBarcode) {
                // Draw barcode
                const barcodeCanvas = generateBarcode(field.value, settings.barcodeWidth, settings.barcodeHeight);
                if (barcodeCanvas) {
                    ctx.drawImage(barcodeCanvas, valueX, field.y - 15, settings.barcodeWidth, settings.barcodeHeight);
                }
                // Draw value below barcode
                ctx.font = `${settings.fontDataSize}px Arial`;
                ctx.fillText(field.value, valueX, field.y + settings.barcodeHeight);
            } else if (field.hasQRCode) {
                // Draw QR code using settings
                const qrSize = settings.qrSize || 70;
                const qrX = settings.qrX || (width - qrSize - 20);
                const qrY = settings.qrY || 60;

                try {
                    const qrDataUrl = await generateQRCode(field.value, qrSize);
                    if (qrDataUrl) {
                        const qrImg = new Image();
                        await new Promise((resolve, reject) => {
                            qrImg.onload = resolve;
                            qrImg.onerror = reject;
                            qrImg.src = qrDataUrl;
                        });
                        ctx.drawImage(qrImg, qrX, qrY, qrSize, qrSize);
                    }
                } catch (err) {
                    // Draw placeholder
                    ctx.strokeRect(qrX, qrY, qrSize, qrSize);
                    ctx.fillText('QR', qrX + 10, qrY + qrSize / 2);
                }

                // Draw value text
                ctx.font = `${settings.fontDataSize}px Arial`;
                ctx.fillText(field.value, valueX, field.y);
            } else {
                // Draw text value with word wrapping for P/D field
                ctx.font = `${settings.fontDataSize}px Arial`;

                // Use configurable wrap width setting
                const maxTextWidth = settings.wrapWidth || (width - valueX - 20);

                if (field.label === 'P/D' && ctx.measureText(field.value).width > maxTextWidth) {
                    // Word wrap long descriptions
                    const lines = wrapText(ctx, field.value, maxTextWidth);
                    const lineHeight = settings.fontDataSize + 2;
                    lines.forEach((line, index) => {
                        ctx.fillText(line, valueX, field.y + (index * lineHeight));
                    });
                } else {
                    ctx.fillText(field.value, valueX, field.y);
                }
            }
        }
    }, [settings, data, logoUrl, ref, generateBarcode, generateQRCode]);

    // Redraw when settings or data change
    useEffect(() => {
        drawLabel();
    }, [drawLabel]);

    return (
        <div className="label-preview-container">
            <canvas
                ref={ref}
                width={settings.width}
                height={settings.height}
                className="label-preview"
                style={{
                    maxWidth: '100%',
                    height: 'auto'
                }}
            />
            <div className="preview-info">
                Template {settings.template} | {settings.width}×{settings.height}px
            </div>
        </div>
    );
});

LabelPreview.displayName = 'LabelPreview';

export default LabelPreview;
