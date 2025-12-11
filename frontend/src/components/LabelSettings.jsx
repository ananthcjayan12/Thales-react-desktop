import { useRef } from 'react';

function LabelSettings({ settings, onSettingChange, onReset, onLogoChange }) {
    const logoInputRef = useRef(null);

    const handleLogoChange = (e) => {
        const file = e.target.files[0];
        if (file) {
            const url = URL.createObjectURL(file);
            onLogoChange(url);
        }
    };

    const handleSaveSettings = () => {
        localStorage.setItem('labelSettings', JSON.stringify(settings));
        alert('Settings saved!');
    };

    const SliderControl = ({ label, setting, min, max }) => (
        <div className="slider-group">
            <div className="slider-header">
                <span className="slider-label">{label}</span>
                <span className="slider-value">{settings[setting]}</span>
            </div>
            <input
                type="range"
                className="slider"
                min={min}
                max={max}
                value={settings[setting]}
                onChange={(e) => onSettingChange(setting, parseInt(e.target.value, 10))}
            />
        </div>
    );

    return (
        <div className="settings-scroll">
            {/* Template Selection */}
            <div className="settings-section">
                <div className="settings-section-title">Label Template</div>
                <div className="template-options">
                    {[
                        { id: 1, label: 'Template 1 - P/N, P/D, S/N, PO No, QTY (text only)' },
                        { id: 2, label: 'Template 2 - P/N, P/D, S/N, QTY (text only)' },
                        { id: 3, label: 'Template 3 - P/N, P/D, S/N (barcode), QTY' },
                        { id: 4, label: 'Template 4 - P/N, P/D, S/N (QR code), QTY' }
                    ].map(t => (
                        <label
                            key={t.id}
                            className={`template-option ${settings.template === t.id ? 'selected' : ''}`}
                        >
                            <input
                                type="radio"
                                name="template"
                                value={t.id}
                                checked={settings.template === t.id}
                                onChange={() => onSettingChange('template', t.id)}
                            />
                            <span className="template-radio"></span>
                            <span className="template-label">{t.label}</span>
                        </label>
                    ))}
                </div>
            </div>

            {/* Dimensions */}
            <div className="settings-section">
                <div className="settings-section-title">Label Dimensions</div>
                <div className="settings-grid">
                    <SliderControl label="Width" setting="width" min={300} max={700} />
                    <SliderControl label="Height" setting="height" min={150} max={350} />
                </div>
            </div>

            {/* Logo Settings */}
            <div className="settings-section">
                <div className="settings-section-title">Logo</div>
                <div className="form-group">
                    <div className="file-input-wrapper">
                        <span className="file-name">Select logo image</span>
                        <input
                            type="file"
                            accept="image/*"
                            ref={logoInputRef}
                            onChange={handleLogoChange}
                        />
                        <button
                            className="btn btn-secondary"
                            onClick={() => logoInputRef.current?.click()}
                        >
                            Browse
                        </button>
                    </div>
                </div>
                <div className="settings-grid">
                    <SliderControl label="Logo X" setting="logoX" min={0} max={200} />
                    <SliderControl label="Logo Y" setting="logoY" min={0} max={100} />
                    <SliderControl label="Logo Width" setting="logoWidth" min={50} max={200} />
                    <SliderControl label="Logo Height" setting="logoHeight" min={20} max={100} />
                </div>
            </div>

            {/* Position Settings */}
            <div className="settings-section">
                <div className="settings-section-title">Field Positions</div>
                <div className="settings-grid">
                    <SliderControl label="P/N X" setting="pnX" min={0} max={480} />
                    <SliderControl label="P/N Y" setting="pnY" min={0} max={250} />
                    <SliderControl label="P/D X" setting="pdX" min={0} max={480} />
                    <SliderControl label="P/D Y" setting="pdY" min={0} max={250} />
                    <SliderControl label="S/N X" setting="snX" min={0} max={480} />
                    <SliderControl label="S/N Y" setting="snY" min={0} max={250} />
                    <SliderControl label="PO/QTY X" setting="poX" min={0} max={480} />
                    <SliderControl label="PO/QTY Y" setting="poY" min={0} max={250} />
                </div>
            </div>

            {/* Barcode Settings */}
            <div className="settings-section">
                <div className="settings-section-title">Barcode</div>
                <div className="settings-grid">
                    <SliderControl label="Barcode Width" setting="barcodeWidth" min={100} max={400} />
                    <SliderControl label="Barcode Height" setting="barcodeHeight" min={15} max={60} />
                </div>
            </div>

            {/* Font Settings */}
            <div className="settings-section">
                <div className="settings-section-title">Font Sizes</div>
                <div className="settings-grid">
                    <SliderControl label="Company Font" setting="fontCompanySize" min={8} max={24} />
                    <SliderControl label="Label Font" setting="fontLabelSize" min={6} max={18} />
                    <SliderControl label="Data Font" setting="fontDataSize" min={6} max={16} />
                </div>
            </div>

            {/* Settings Actions */}
            <div className="btn-group" style={{ marginTop: '20px' }}>
                <button className="btn btn-primary" onClick={handleSaveSettings}>
                    Save Settings
                </button>
                <button className="btn btn-secondary" onClick={onReset}>
                    Reset to Defaults
                </button>
            </div>
        </div>
    );
}

export default LabelSettings;
