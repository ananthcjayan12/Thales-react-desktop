import { useRef, useEffect } from 'react';
import Papa from 'papaparse';

function BarcodeInput({
    csvFileName,
    serialNumber,
    onSerialChange,
    onLookup,
    onCsvLoad,
    onClear,
    compact = false
}) {
    const fileInputRef = useRef(null);
    const debounceTimerRef = useRef(null);

    // Auto-submit after 1 second of no typing (for barcode scanners without Enter suffix)
    useEffect(() => {
        // Clear existing timer
        if (debounceTimerRef.current) {
            clearTimeout(debounceTimerRef.current);
        }

        // Only trigger if there's a valid serial number (at least 5 chars)
        if (serialNumber && serialNumber.trim().length >= 5) {
            debounceTimerRef.current = setTimeout(() => {
                onLookup();
            }, 1000); // 1 second delay
        }

        // Cleanup on unmount or value change
        return () => {
            if (debounceTimerRef.current) {
                clearTimeout(debounceTimerRef.current);
            }
        };
    }, [serialNumber, onLookup]);

    const handleFileChange = (e) => {
        const file = e.target.files[0];
        if (!file) return;

        Papa.parse(file, {
            header: true,
            skipEmptyLines: true,
            complete: (results) => {
                if (results.data && results.data.length > 0) {
                    onCsvLoad(results.data, file.name);
                } else {
                    alert('No data found in CSV file');
                }
                // Reset file input to allow re-uploading the same file
                if (fileInputRef.current) {
                    fileInputRef.current.value = '';
                }
            },
            error: (err) => {
                alert(`Error parsing CSV: ${err.message}`);
                // Reset file input on error too
                if (fileInputRef.current) {
                    fileInputRef.current.value = '';
                }
            }
        });
    };

    const handleKeyDown = (e) => {
        if (e.key === 'Enter') {
            // Clear debounce timer since user pressed Enter manually
            if (debounceTimerRef.current) {
                clearTimeout(debounceTimerRef.current);
            }
            onLookup();
        }
    };

    return (
        <div className={compact ? "barcode-input-compact" : ""}>
            {/* CSV File Selection */}
            <div className="form-group">
                {!compact && <label>CSV File</label>}
                <div className="file-input-wrapper">
                    {compact ? (
                        <div className="compact-file-info" title={csvFileName || 'No file selected'}>
                            {csvFileName || 'Select CSV'}
                        </div>
                    ) : (
                        <span className="file-name">
                            {csvFileName || 'No file selected'}
                        </span>
                    )}
                    <input
                        type="file"
                        accept=".csv"
                        ref={fileInputRef}
                        onChange={handleFileChange}
                    />
                    <button
                        className="btn btn-secondary btn-sm"
                        onClick={() => fileInputRef.current?.click()}
                    >
                        Browse
                    </button>
                </div>
            </div>

            {/* Serial Number Input */}
            <div className="form-group">
                {!compact && <label>Scan or type serial number</label>}
                <div style={{ display: 'flex', gap: '8px' }}>
                    <input
                        type="text"
                        className="form-input"
                        value={serialNumber}
                        onChange={(e) => onSerialChange(e.target.value)}
                        onKeyDown={handleKeyDown}
                        placeholder={compact ? "Enter serial..." : "Enter serial number..."}
                        autoFocus
                    />
                    {compact && (
                        <>
                            <button className="btn btn-primary btn-sm" onClick={onLookup}>
                                Go
                            </button>
                            <button className="btn btn-secondary btn-sm" onClick={onClear}>
                                ✕
                            </button>
                        </>
                    )}
                </div>
            </div>

            {/* Action Buttons (Non-compact only) */}
            {!compact && (
                <div className="btn-group">
                    <button className="btn btn-primary" onClick={onLookup}>
                        Lookup
                    </button>
                    <button className="btn btn-secondary" onClick={onClear}>
                        Clear
                    </button>
                </div>
            )}
        </div>
    );
}

export default BarcodeInput;
