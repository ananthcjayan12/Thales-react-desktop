import { useState, useCallback, useRef, useEffect } from 'react';
import BarcodeInput from './components/BarcodeInput';
import LabelPreview from './components/LabelPreview';
import LabelSettings from './components/LabelSettings';
import ActionButtons from './components/ActionButtons';

// Default label settings matching Python app
const DEFAULT_SETTINGS = {
    width: 501,
    height: 198,
    logoX: 14,
    logoY: 6,
    logoWidth: 79,
    logoHeight: 48,
    pnX: 95,
    pnY: 40,
    pdX: 95,
    pdY: 70,
    snX: 95,
    snY: 128,
    poX: 95,
    poY: 160,
    qtyX: 95,
    qtyY: 160,
    prX: 95,
    prY: 185,
    barcodeWidth: 255,
    barcodeHeight: 23,
    // QR Code settings (Template 4)
    qrSize: 70,
    qrX: 420,
    qrY: 60,
    // Word wrap settings
    wrapWidth: 200,
    // Display options
    showBorder: false,
    // Font sizes
    fontCompanySize: 9,
    fontLabelSize: 16,
    fontDataSize: 16,
    fontDlmSize: 8,
    template: 4
};

function App() {
    const [activeTab, setActiveTab] = useState('home');
    const [csvData, setCsvData] = useState(() => {
        try {
            const saved = localStorage.getItem('csvData');
            return saved ? JSON.parse(saved) : null;
        } catch (e) {
            console.error("Failed to load CSV data:", e);
            return null;
        }
    });
    const [csvFileName, setCsvFileName] = useState(() => {
        return localStorage.getItem('csvFileName') || '';
    });
    const [serialNumber, setSerialNumber] = useState('');
    const [currentData, setCurrentData] = useState(null);
    const [settings, setSettings] = useState(() => {
        const saved = localStorage.getItem('labelSettings');
        return saved ? { ...DEFAULT_SETTINGS, ...JSON.parse(saved) } : DEFAULT_SETTINGS;
    });
    const [status, setStatus] = useState({ type: 'ready', message: 'Ready' });
    const [logoUrl, setLogoUrl] = useState(() => {
        return localStorage.getItem('logoUrl') || '/logo.png';
    });
    const [isPrinting, setIsPrinting] = useState(false);
    const [autoPrint, setAutoPrint] = useState(() => {
        const saved = localStorage.getItem('autoPrint');
        return saved !== null ? JSON.parse(saved) : true;
    });
    const [settingsUnlocked, setSettingsUnlocked] = useState(false);
    const [passwordInput, setPasswordInput] = useState('');
    const [passwordError, setPasswordError] = useState('');
    const pendingPrintRef = useRef(false);

    // Settings password (you can change this)
    const SETTINGS_PASSWORD = 'admin2026';

    const canvasRef = useRef(null);

    // Persist Settings
    useEffect(() => {
        localStorage.setItem('labelSettings', JSON.stringify(settings));
    }, [settings]);

    // Persist AutoPrint preference
    useEffect(() => {
        localStorage.setItem('autoPrint', JSON.stringify(autoPrint));
    }, [autoPrint]);

    // Persist Logo URL
    useEffect(() => {
        if (logoUrl && logoUrl !== '/logo.png') {
            try {
                localStorage.setItem('logoUrl', logoUrl);
                console.log('Logo saved to localStorage');
            } catch (e) {
                console.error('Failed to save logo (may be too large):', e);
            }
        } else if (logoUrl === '/logo.png') {
            // Clear saved logo when reset to default
            localStorage.removeItem('logoUrl');
            console.log('Logo reset to default');
        }
    }, [logoUrl]);

    // Persist CSV Data
    useEffect(() => {
        if (csvData) {
            try {
                localStorage.setItem('csvData', JSON.stringify(csvData));
                localStorage.setItem('csvFileName', csvFileName);
            } catch (e) {
                console.error("Storage quota exceeded", e);
                setStatus({ type: 'warning', message: 'CSV too large to save for next session' });
            }
        }
    }, [csvData, csvFileName]);

    // Auto-print logic
    useEffect(() => {
        // Guard: Only print if pending flag is true and not already printing
        if (pendingPrintRef.current && currentData && canvasRef.current && !isPrinting) {
            pendingPrintRef.current = false;
            // Delay to ensure canvas is rendered
            const timer = setTimeout(() => {
                handlePrintInternal();
            }, 500);
            return () => clearTimeout(timer);
        }
    }, [currentData, isPrinting]);

    // Initial Status Check
    useEffect(() => {
        if (csvData) {
            setStatus({ type: 'info', message: `Loaded "${csvFileName}" - Ready to scan` });
        }
    }, []);

    const extractSerialNumber = (serialStr) => {
        if (!serialStr) return null;
        let str = String(serialStr).trim();

        // Remove everything after ~ (e.g., "63215031.100351~F0057~0026" -> "63215031.100351")
        if (str.includes('~')) {
            str = str.split('~')[0];
        }

        // Normalize separators: convert . to - for consistency
        str = str.replace(/\./g, '-');

        const patterns = [
            /(\d+)-(\d+)/,   // Match "prefix-number" format (e.g., "63215031-100351")
            /(\d+)$/,        // Match trailing digits
            /(\d+)/          // Match any digits
        ];

        for (const pattern of patterns) {
            const matches = str.match(pattern);
            if (matches) {
                // For prefix-number format, return just the serial part (last number)
                const num = matches[matches.length - 1] || matches[1];
                return parseInt(num, 10);
            }
        }
        return null;
    };

    const handleLookup = useCallback(() => {
        if (!csvData || csvData.length === 0) {
            setStatus({ type: 'error', message: 'No CSV file loaded!' });
            return;
        }

        if (!serialNumber.trim()) {
            setStatus({ type: 'error', message: 'Enter a serial number' });
            return;
        }

        const inputSerial = extractSerialNumber(serialNumber);
        if (inputSerial === null) {
            setStatus({ type: 'error', message: 'Invalid serial format' });
            return;
        }

        let foundRow = null;
        const columns = Object.keys(csvData[0]);

        const slFromCol = columns.find(col => /sl\.?from|serial\s*from|from/i.test(col));
        const slEndCol = columns.find(col => /sl\.?end|serial\s*end|end|to/i.test(col));

        if (!slFromCol || !slEndCol) {
            setStatus({ type: 'error', message: 'Invalid CSV format: Missing SL.From/SL.End' });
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
                _template: foundTemplate
            });

            setStatus({ type: 'success', message: `Found: ${serialNumber}` });

            if (autoPrint) {
                pendingPrintRef.current = true;
            }
        } else {
            setCurrentData(null);
            setStatus({ type: 'error', message: 'Serial not found in any range' });
        }
    }, [csvData, serialNumber, autoPrint]);

    const handleCsvLoad = useCallback((data, fileName) => {
        setCsvData(data);
        setCsvFileName(fileName);
        setStatus({ type: 'success', message: `Loaded ${fileName} (${data.length} records)` });
    }, []);

    const handlePrintInternal = async () => {
        if (!canvasRef.current) return;

        setIsPrinting(true);
        setStatus({ type: 'busy', message: 'Printing...' });

        try {
            const imageData = canvasRef.current.toDataURL('image/png');
            const apiUrl = import.meta.env.VITE_API_URL || 'http://localhost:5001';

            const response = await fetch(`${apiUrl}/print`, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ image: imageData, copies: 1 })
            });

            const result = await response.json();

            if (result.success) {
                setStatus({ type: 'success', message: `Printed successfully` });
                setSerialNumber('');
                setCurrentData(null);
            } else {
                setStatus({ type: 'error', message: result.error || 'Print failed' });
            }
        } catch (err) {
            setStatus({ type: 'error', message: 'Printer connection failed' });
        } finally {
            setIsPrinting(false);
        }
    };

    const handleSave = () => {
        if (!canvasRef.current) return;
        const link = document.createElement('a');
        link.download = `label_${Date.now()}.png`;
        link.href = canvasRef.current.toDataURL('image/png');
        link.click();
        setStatus({ type: 'success', message: 'Label saved to disk' });
    };

    const updateSetting = (key, value) => {
        setSettings(prev => ({ ...prev, [key]: value }));
    };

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

    const labelData = currentData ? {
        pn: getFieldData(['P/N', 'PN', 'PART', 'CPN']) || 'CZ5S1000B',
        pd: getFieldData(['P/D', 'PD', 'DESCRIPTION', 'DESC']) || 'SCB CCA',
        pr: getFieldData(['P/R', 'PR', 'REVISION', 'REV']) || '02',
        // Clean serial number: remove everything after ~ for display
        sn: (currentData.serialNumber || 'CDL2349-1195').split('~')[0],
        // Prioritize exact 'PO NO' match as requested
        po: currentData['PO NO'] || getFieldData(['PO', 'PO_NO', 'PURCHASE_ORDER']) || 'PO123456',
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
        <div className="saas-app">
            {/* Sidebar Navigation */}
            <aside className="saas-sidebar">
                <div className="brand">
                    <div className="brand-icon">⌘</div>
                    <span>Brady Label App</span>
                </div>

                <nav className="nav-links">
                    <button
                        className={`nav-item ${activeTab === 'home' ? 'active' : ''}`}
                        onClick={() => setActiveTab('home')}
                    >
                        <span>🏠</span> Dashboard
                    </button>
                    <button
                        className={`nav-item ${activeTab === 'settings' ? 'active' : ''}`}
                        onClick={() => {
                            setActiveTab('settings');
                            // Always require password when entering settings
                            setSettingsUnlocked(false);
                            setPasswordInput('');
                            setPasswordError('');
                        }}
                    >
                        <span>⚙️</span> Settings {settingsUnlocked ? '🔓' : '🔒'}
                    </button>
                </nav>

                <div className="sidebar-footer">
                    <div className="printer-status-mini">
                        <div className={`status-dot ${isPrinting ? 'busy' : 'connected'}`}></div>
                        <span>{isPrinting ? 'Printing...' : 'Printer Ready'}</span>
                    </div>
                </div>
            </aside>

            {/* Main Content Area */}
            <main className="saas-main">
                {activeTab === 'home' && (
                    <>
                        <header className="page-header">
                            <h1 className="page-title">Dashboard</h1>
                            <p className="page-subtitle">Scan products and manage label printing</p>
                        </header>

                        <div className="dashboard-grid">
                            {/* Left Column: Input */}
                            <div className="saas-card input-card">
                                <h3>Data Source</h3>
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

                                <div style={{ marginTop: '24px' }}>
                                    <h3>Actions</h3>
                                    <ActionButtons
                                        onPrint={handlePrintInternal}
                                        onSave={handleSave}
                                        isPrinting={isPrinting}
                                        hasData={!!currentData}
                                    />
                                </div>
                            </div>

                            {/* Right Column: Preview & Data */}
                            <div className="saas-card preview-card">
                                <h3>Label Preview</h3>
                                <div className="preview-canvas-wrapper">
                                    <LabelPreview
                                        ref={canvasRef}
                                        settings={settings}
                                        data={labelData}
                                        logoUrl={logoUrl}
                                    />
                                </div>

                                <div style={{ marginTop: '32px' }}>
                                    <h3>Label Metadata</h3>
                                    <table className="data-table">
                                        <tbody>
                                            <tr><td className="label-cell">Part Number</td><td>{labelData.pn}</td></tr>
                                            <tr><td className="label-cell">Description</td><td>{labelData.pd}</td></tr>
                                            <tr><td className="label-cell">Serial Number</td><td>{labelData.sn}</td></tr>
                                            <tr><td className="label-cell">Revision</td><td>{labelData.pr}</td></tr>
                                            <tr><td className="label-cell">PO Number</td><td>{labelData.po}</td></tr>
                                        </tbody>
                                    </table>
                                </div>
                            </div>
                        </div>
                    </>
                )}

                {activeTab === 'settings' && (
                    <>
                        <header className="page-header">
                            <h1 className="page-title">Settings</h1>
                            <p className="page-subtitle">Configure print defaults and layouts</p>
                        </header>

                        {!settingsUnlocked ? (
                            // Password prompt
                            <div className="saas-card" style={{ maxWidth: '400px', margin: '40px auto', textAlign: 'center' }}>
                                <div style={{ fontSize: '48px', marginBottom: '16px' }}>🔒</div>
                                <h3>Settings Locked</h3>
                                <p style={{ color: 'var(--text-grey)', marginBottom: '24px' }}>
                                    Enter password to access settings
                                </p>
                                <form onSubmit={(e) => {
                                    e.preventDefault();
                                    if (passwordInput === SETTINGS_PASSWORD) {
                                        setSettingsUnlocked(true);
                                        setPasswordError('');
                                    } else {
                                        setPasswordError('Incorrect password');
                                    }
                                }}>
                                    <input
                                        type="password"
                                        value={passwordInput}
                                        onChange={(e) => setPasswordInput(e.target.value)}
                                        placeholder="Enter password"
                                        style={{
                                            width: '100%',
                                            marginBottom: '12px',
                                            textAlign: 'center',
                                            fontSize: '16px'
                                        }}
                                        autoFocus
                                    />
                                    {passwordError && (
                                        <div style={{ color: '#dc3545', marginBottom: '12px', fontSize: '14px' }}>
                                            {passwordError}
                                        </div>
                                    )}
                                    <button type="submit" className="btn btn-primary" style={{ width: '100%' }}>
                                        Unlock Settings
                                    </button>
                                </form>
                            </div>
                        ) : (
                            // Unlocked settings
                            <>
                                <div style={{ marginBottom: '16px', textAlign: 'right' }}>
                                    <button
                                        className="btn btn-secondary"
                                        onClick={() => setSettingsUnlocked(false)}
                                        style={{ fontSize: '13px' }}
                                    >
                                        🔒 Lock Settings
                                    </button>
                                </div>
                                <div className="dashboard-grid settings-layout">
                                    {/* Left: Settings Controls */}
                                    <div className="settings-panel">
                                        <LabelSettings
                                            settings={settings}
                                            onSettingChange={updateSetting}
                                            onReset={() => setSettings(DEFAULT_SETTINGS)}
                                            onLogoChange={setLogoUrl}
                                        />
                                        <div className="saas-card" style={{ marginTop: '24px' }}>
                                            <h3>Preferences</h3>
                                            <label className="form-group" style={{ flexDirection: 'row', alignItems: 'center', gap: '12px' }}>
                                                <input
                                                    type="checkbox"
                                                    checked={autoPrint}
                                                    onChange={(e) => setAutoPrint(e.target.checked)}
                                                    style={{ width: 'auto', margin: 0 }}
                                                />
                                                <div>
                                                    <div style={{ fontWeight: 500 }}>Auto-Print on Scan</div>
                                                    <div style={{ fontSize: '12px', color: 'var(--text-grey)' }}>
                                                        Automatically send to printer when a valid serial number is identified.
                                                    </div>
                                                </div>
                                            </label>
                                        </div>
                                    </div>

                                    {/* Right: Live Preview */}
                                    <div className="preview-panel-sticky">
                                        <div className="saas-card">
                                            <h3>Live Preview</h3>
                                            <div className="preview-canvas-wrapper">
                                                <LabelPreview
                                                    ref={canvasRef}
                                                    settings={settings}
                                                    data={labelData} // Use same sample data as dashboard for consistent preview
                                                    logoUrl={logoUrl}
                                                />
                                            </div>
                                            <div style={{ padding: '16px', background: '#f0f4f8', borderRadius: '8px', marginTop: '16px', fontSize: '13px', color: 'var(--text-grey)' }}>
                                                <p style={{ margin: 0 }}>
                                                    <strong>💡 Tip:</strong> Adjust sliders to see real-time updates.
                                                    The preview uses sample data (PN: {labelData.pn}).
                                                </p>
                                            </div>
                                        </div>
                                    </div>
                                </div>
                            </>
                        )}
                    </>
                )}
            </main>

            {/* Status Toast */}
            {status.message && (
                <div className="toast-container">
                    <div className={`toast ${status.type}`}>
                        <span>{status.message}</span>
                    </div>
                </div>
            )}
        </div>
    );
}

export default App;
