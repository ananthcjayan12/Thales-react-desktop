import { useRef } from 'react';
import Papa from 'papaparse';

function BarcodeInput({
    csvFileName,
    serialNumber,
    onSerialChange,
    onLookup,
    onCsvLoad,
    onClear
}) {
    const fileInputRef = useRef(null);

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
            },
            error: (err) => {
                alert(`Error parsing CSV: ${err.message}`);
            }
        });
    };

    const handleKeyDown = (e) => {
        if (e.key === 'Enter') {
            onLookup();
        }
    };

    return (
        <>
            {/* CSV File Selection */}
            <div className="form-group">
                <label>CSV File</label>
                <div className="file-input-wrapper">
                    <span className="file-name">
                        {csvFileName || 'No file selected'}
                    </span>
                    <input
                        type="file"
                        accept=".csv"
                        ref={fileInputRef}
                        onChange={handleFileChange}
                    />
                    <button
                        className="btn btn-secondary"
                        onClick={() => fileInputRef.current?.click()}
                    >
                        Browse
                    </button>
                </div>
            </div>

            {/* Serial Number Input */}
            <div className="form-group">
                <label>Scan or type serial number</label>
                <input
                    type="text"
                    className="form-input"
                    value={serialNumber}
                    onChange={(e) => onSerialChange(e.target.value)}
                    onKeyDown={handleKeyDown}
                    placeholder="Enter serial number..."
                    autoFocus
                />
            </div>

            {/* Action Buttons */}
            <div className="btn-group">
                <button className="btn btn-primary" onClick={onLookup}>
                    Lookup
                </button>
                <button className="btn btn-secondary" onClick={onClear}>
                    Clear
                </button>
            </div>
        </>
    );
}

export default BarcodeInput;
