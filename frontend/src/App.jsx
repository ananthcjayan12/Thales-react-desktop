import { useState, useCallback, useRef, useEffect } from 'react';
import BarcodeInput from './components/BarcodeInput';
import LabelPreview from './components/LabelPreview';
import LabelSettings from './components/LabelSettings';
import ActionButtons from './components/ActionButtons';

// Default label settings matching Python app
const DEFAULT_SETTINGS = {
    width: 490,
    height: 170,
    logoX: 14,
    logoY: 6,
    logoWidth: 99,
    logoHeight: 48,
    pnX: 127,
    pnY: 17,
    pdX: 127,
    pdY: 40,
    snX: 127,
    snY: 82,
    poX: 127,
    poY: 130,
    qtyX: 127,
    qtyY: 165,
    prX: 127,
    prY: 82,
    barcodeWidth: 255,
    barcodeHeight: 23,
    fontCompanySize: 14,
    fontLabelSize: 10,
    fontDataSize: 9,
    fontDlmSize: 8,
    template: 1
};

function App() {
    const [activeTab, setActiveTab] = useState('main');
    const [csvData, setCsvData] = useState(null);
    const [csvFileName, setCsvFileName] = useState('');
    const [serialNumber, setSerialNumber] = useState('');
    const [currentData, setCurrentData] = useState(null);
    const [settings, setSettings] = useState(() => {
        const saved = localStorage.getItem('labelSettings');
        return saved ? { ...DEFAULT_SETTINGS, ...JSON.parse(saved) } : DEFAULT_SETTINGS;
    });
    const [status, setStatus] = useState({ type: 'info', message: 'Ready - Load CSV file and enter serial number' });
    const [logoUrl, setLogoUrl] = useState('/logo.png');
    const [isPrinting, setIsPrinting] = useState(false);
    const [autoPrint, setAutoPrint] = useState(true); // Auto-print on Enter
    const pendingPrintRef = useRef(false); // Flag for pending print after lookup

    const canvasRef = useRef(null);

    // Save settings to localStorage when they change
    useEffect(() => {
        localStorage.setItem('labelSettings', JSON.stringify(settings));
    }, [settings]);

    // Auto-print when data is loaded and pending print flag is set
    useEffect(() => {
        if (pendingPrintRef.current && currentData && canvasRef.current) {
            pendingPrintRef.current = false;
            // Small delay to ensure canvas is rendered
            const timer = setTimeout(() => {
                handlePrintInternal();
            }, 300);
            return () => clearTimeout(timer);
        }
    }, [currentData]);

    // Extract numeric part from serial number
    const extractSerialNumber = (serialStr) => {
        if (!serialStr) return null;
        const str = String(serialStr).trim();

        // Try different patterns
        const patterns = [
            /(\d+)$/,           // Numbers at the end
            /(\d+)-(\d+)/,      // Pattern like CDL2349-1195
            /(\d+)/             // Any numbers
        ];

        for (const pattern of patterns) {
            const matches = str.match(pattern);
            if (matches) {
                // For patterns with multiple groups, take the last number
                const num = matches[matches.length - 1] || matches[1];
                return parseInt(num, 10);
            }
        }
        return null;
    };

    // Lookup data in CSV
    const handleLookup = useCallback(() => {
        if (!csvData || csvData.length === 0) {
            setStatus({ type: 'error', message: 'No CSV file loaded!' });
            return;
        }

        if (!serialNumber.trim()) {
            setStatus({ type: 'error', message: 'Please enter a serial number!' });
            return;
        }

        const inputSerial = extractSerialNumber(serialNumber);
        if (inputSerial === null) {
            setStatus({ type: 'error', message: `Could not extract numeric part from: ${serialNumber}` });
            return;
        }

        // Find matching range
        let foundRow = null;
        const columns = Object.keys(csvData[0]);

        // Find SL.From and SL.End columns
        const slFromCol = columns.find(col =>
            /sl\.?from|serial\s*from|from/i.test(col)
        );
        const slEndCol = columns.find(col =>
            /sl\.?end|serial\s*end|end|to/i.test(col)
        );

        if (!slFromCol || !slEndCol) {
            setStatus({ type: 'error', message: `Could not find serial range columns. Available: ${columns.join(', ')}` });
            return;
        }

        for (const row of csvData) {
            const fromVal = extractSerialNumber(row[slFromCol]);
            const endVal = extractSerialNumber(row[slEndCol]);

            if (fromVal !== null && endVal !== null) {
                if (inputSerial >= fromVal && inputSerial <= endVal) {
                    foundRow = row;
                    break;
                }
            }
        }

        if (foundRow) {
            // Check for template in CSV FIRST before setting data
            const templateCol = columns.find(col => /template/i.test(col));
            let foundTemplate = null;

            if (templateCol && foundRow[templateCol]) {
                const templateNum = parseInt(foundRow[templateCol], 10);
                if ([1, 2, 3, 4].includes(templateNum)) {
                    foundTemplate = templateNum;
                    setSettings(prev => ({ ...prev, template: templateNum }));
                }
            }

            setCurrentData({
                ...foundRow,
                serialNumber: serialNumber.trim(),
                _template: foundTemplate  // Store template info
            });

            const templateMsg = foundTemplate ? ` (Template ${foundTemplate})` : '';
            setStatus({ type: 'success', message: `Found: ${serialNumber}${templateMsg} - Printing...` });

            // Trigger auto-print after a short delay for canvas to render
            if (autoPrint) {
                pendingPrintRef.current = true;
            }
        } else {
            setCurrentData(null);
            setStatus({ type: 'error', message: `No range found for serial: ${serialNumber}` });
        }
    }, [csvData, serialNumber]);

    // Handle CSV file load
    const handleCsvLoad = useCallback((data, fileName) => {
        setCsvData(data);
        setCsvFileName(fileName);
        setStatus({ type: 'success', message: `Loaded CSV: ${fileName} (${data.length} rows)` });
    }, []);

    // Internal print function (used by auto-print and manual print)
    const handlePrintInternal = async () => {
        if (!canvasRef.current) {
            setStatus({ type: 'error', message: 'No label to print!' });
            return;
        }

        setIsPrinting(true);
        setStatus({ type: 'info', message: 'Sending to printer...' });

        try {
            const imageData = canvasRef.current.toDataURL('image/png');

            const apiUrl = import.meta.env.VITE_API_URL || 'http://localhost:5001';
            const response = await fetch(`${apiUrl}/print`, {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                },
                body: JSON.stringify({
                    image: imageData,
                    copies: 1
                })
            });

            const result = await response.json();

            if (result.success) {
                setStatus({ type: 'success', message: `✅ Printed! (${result.printer || 'default'})` });
                // Clear serial number and data for next scan
                setSerialNumber('');
                setCurrentData(null);
            } else {
                setStatus({ type: 'error', message: result.error || 'Print failed' });
            }
        } catch (err) {
            setStatus({ type: 'error', message: `Print error: ${err.message}` });
        } finally {
            setIsPrinting(false);
        }
    };

    // Handle manual print button click
    const handlePrint = () => {
        handlePrintInternal();
    };

    // Handle save
    const handleSave = () => {
        if (!canvasRef.current) {
            setStatus({ type: 'error', message: 'No label to save!' });
            return;
        }

        const link = document.createElement('a');
        link.download = `label_${Date.now()}.png`;
        link.href = canvasRef.current.toDataURL('image/png');
        link.click();
        setStatus({ type: 'success', message: 'Label saved as PNG!' });
    };

    // Update setting
    const updateSetting = (key, value) => {
        setSettings(prev => ({ ...prev, [key]: value }));
    };

    // Reset settings
    const resetSettings = () => {
        setSettings(DEFAULT_SETTINGS);
        setStatus({ type: 'info', message: 'Settings reset to defaults' });
    };

    // Get field data helper
    const getFieldData = (keys) => {
        if (!currentData) return null;
        for (const key of keys) {
            for (const [col, val] of Object.entries(currentData)) {
                if (col.toUpperCase().includes(key.toUpperCase())) {
                    return String(val);
                }
            }
        }
        return null;
    };

    // Prepare label data
    const labelData = currentData ? {
        pn: getFieldData(['P/N', 'PN', 'PART', 'CPN']) || 'CZ5S1000B',
        pd: getFieldData(['P/D', 'PD', 'DESCRIPTION', 'DESC']) || 'SCB CCA',
        pr: getFieldData(['P/R', 'PR', 'REVISION', 'REV']) || '02',
        sn: currentData.serialNumber || 'CDL2349-1195',
        po: getFieldData(['PO', 'PO_NO', 'PURCHASE_ORDER']) || 'PO123456',
        qty: '1'
    } : {
        pn: 'CZ5S1000B',
        pd: 'SCB CCA',
        pr: '02',
        sn: 'CDL2349-1195',
        po: 'PO123456',
        qty: '1'
    };

    return (
        <div className="app">
            <header className="app-header">
                <h1>Barcode Label Generator</h1>
                <p>Scan serial numbers and print labels</p>
            </header>

            <div className="main-layout">
                {/* Left Panel - Controls */}
                <div className="card">
                    <div className="tabs">
                        <button
                            className={`tab ${activeTab === 'main' ? 'active' : ''}`}
                            onClick={() => setActiveTab('main')}
                        >
                            Main
                        </button>
                        <button
                            className={`tab ${activeTab === 'settings' ? 'active' : ''}`}
                            onClick={() => setActiveTab('settings')}
                        >
                            Settings
                        </button>
                    </div>

                    <div className="card-body">
                        {activeTab === 'main' ? (
                            <>
                                <BarcodeInput
                                    csvFileName={csvFileName}
                                    serialNumber={serialNumber}
                                    onSerialChange={setSerialNumber}
                                    onLookup={handleLookup}
                                    onCsvLoad={handleCsvLoad}
                                    onClear={() => {
                                        setSerialNumber('');
                                        setCurrentData(null);
                                        setStatus({ type: 'info', message: 'Cleared' });
                                    }}
                                />

                                <ActionButtons
                                    onPrint={handlePrint}
                                    onSave={handleSave}
                                    isPrinting={isPrinting}
                                    hasData={!!currentData}
                                />

                                <div className={`status-bar ${status.type}`}>
                                    {status.message}
                                </div>
                            </>
                        ) : (
                            <LabelSettings
                                settings={settings}
                                onSettingChange={updateSetting}
                                onReset={resetSettings}
                                onLogoChange={setLogoUrl}
                            />
                        )}
                    </div>
                </div>

                {/* Right Panel - Preview */}
                <div className="card">
                    <div className="card-header">Label Preview</div>
                    <div className="card-body">
                        <LabelPreview
                            ref={canvasRef}
                            settings={settings}
                            data={labelData}
                            logoUrl={logoUrl}
                        />
                    </div>
                </div>
            </div>
        </div>
    );
}

export default App;
