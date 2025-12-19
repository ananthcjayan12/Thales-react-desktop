import { useRef } from 'react';

function LabelSettings({ settings, onSettingChange, onReset, onLogoChange }) {
    const logoInputRef = useRef(null);

    // Resize image to reduce storage size
    const resizeImage = (file, maxWidth = 200, maxHeight = 100) => {
        return new Promise((resolve) => {
            const reader = new FileReader();
            reader.onload = (e) => {
                const img = new Image();
                img.onload = () => {
                    const canvas = document.createElement('canvas');
                    let width = img.width;
                    let height = img.height;

                    // Calculate new dimensions
                    if (width > maxWidth) {
                        height = (height * maxWidth) / width;
                        width = maxWidth;
                    }
                    if (height > maxHeight) {
                        width = (width * maxHeight) / height;
                        height = maxHeight;
                    }

                    canvas.width = width;
                    canvas.height = height;
                    const ctx = canvas.getContext('2d');
                    ctx.drawImage(img, 0, 0, width, height);

                    // Convert to PNG data URL
                    resolve(canvas.toDataURL('image/png'));
                };
                img.src = e.target.result;
            };
            reader.readAsDataURL(file);
        });
    };

    const handleLogoChange = async (e) => {
        const file = e.target.files[0];
        if (file) {
            try {
                // Resize image for storage efficiency
                const resizedDataUrl = await resizeImage(file);
                onLogoChange(resizedDataUrl);
            } catch (err) {
                console.error('Error processing logo:', err);
                alert('Failed to process logo image');
            }
        }
    };

    const handleSaveSettings = () => {
        localStorage.setItem('labelSettings', JSON.stringify(settings));
        // You might want to show a toast here via the parent, but for now a simple alert or passive save is fine.
        // In the new SaaS app, settings persist automatically via useEffect in App.jsx, 
        // so this button is mostly for manual confirmation or valid "Save" feel
    };

    const SliderControl = ({ label, setting, min, max }) => (
        <div className="form-group slider-control">
            <div className="slider-header">
                <label>{label}</label>
                <span className="badge">{settings[setting]}</span>
            </div>
            <div className="range-wrapper">
                <input
                    type="range"
                    className="saas-range"
                    min={min}
                    max={max}
                    value={settings[setting]}
                    onChange={(e) => onSettingChange(setting, parseInt(e.target.value, 10))}
                />
            </div>
        </div>
    );

    return (
        <div className="settings-container">
            {/* 1. Template Selection */}
            <div className="saas-card settings-card">
                <h3>Label Template</h3>
                <div className="template-grid">
                    {[
                        { id: 1, label: 'Template 1', desc: 'Text Only (Standard)', icon: '📄' },
                        { id: 2, label: 'Template 2', desc: 'Text Only (Minimal)', icon: '📝' },
                        { id: 3, label: 'Template 3', desc: 'Barcode Style', icon: '║█║' },
                        { id: 4, label: 'Template 4', desc: 'QR Code Style', icon: '🏁' }
                    ].map(t => (
                        <div
                            key={t.id}
                            className={`template-card ${settings.template === t.id ? 'selected' : ''}`}
                            onClick={() => onSettingChange('template', t.id)}
                        >
                            <div className="template-icon">{t.icon}</div>
                            <div className="template-info">
                                <div className="template-name">{t.label}</div>
                                <div className="template-desc">{t.desc}</div>
                            </div>
                            {settings.template === t.id && <div className="check-mark">✓</div>}
                        </div>
                    ))}
                </div>
            </div>

            {/* 2. Dimensions & Fonts */}
            <div className="saas-card settings-card">
                <h3>Dimensions & Typography</h3>
                <div className="settings-split-grid">
                    <div className="settings-col">
                        <h4 className="settings-subhead">Canvas Size</h4>
                        <SliderControl label="Width" setting="width" min={300} max={700} />
                        <SliderControl label="Height" setting="height" min={150} max={350} />
                    </div>
                    <div className="settings-col">
                        <h4 className="settings-subhead">Font Sizes</h4>
                        <SliderControl label="Company" setting="fontCompanySize" min={8} max={24} />
                        <SliderControl label="Label" setting="fontLabelSize" min={6} max={18} />
                        <SliderControl label="Data" setting="fontDataSize" min={6} max={16} />
                    </div>
                </div>
            </div>

            {/* 3. Layout Configuration */}
            <div className="saas-card settings-card">
                <h3>Layout Configuration</h3>

                {/* Logo Section */}
                <div className="logo-config-section">
                    <div className="form-group">
                        <label>Logo Image</label>
                        <div className="file-input-wrapper">
                            <span className="file-name">Current Logo</span>
                            <button
                                className="btn btn-secondary"
                                onClick={() => logoInputRef.current?.click()}
                            >
                                Change Logo
                            </button>
                            <button
                                className="btn btn-secondary"
                                onClick={() => {
                                    onLogoChange('/logo.png');
                                    localStorage.removeItem('logoUrl');
                                }}
                            >
                                Reset Logo
                            </button>
                            <input
                                type="file"
                                accept="image/*"
                                style={{ display: 'none' }}
                                ref={logoInputRef}
                                onChange={handleLogoChange}
                            />
                        </div>
                    </div>
                    <div className="settings-grid three-col">
                        <SliderControl label="Logo X" setting="logoX" min={0} max={200} />
                        <SliderControl label="Logo Y" setting="logoY" min={0} max={100} />
                        <SliderControl label="Size" setting="logoWidth" min={50} max={200} />
                    </div>
                </div>

                <div className="separator" />

                {/* Field Positions */}
                <h4 className="settings-subhead">Field Positions</h4>
                <div className="settings-grid four-col">
                    <div className="position-group">
                        <label>P/N</label>
                        <input type="number" value={settings.pnX} onChange={(e) => onSettingChange('pnX', parseInt(e.target.value))} placeholder="X" />
                        <input type="number" value={settings.pnY} onChange={(e) => onSettingChange('pnY', parseInt(e.target.value))} placeholder="Y" />
                    </div>
                    <div className="position-group">
                        <label>Desc</label>
                        <input type="number" value={settings.pdX} onChange={(e) => onSettingChange('pdX', parseInt(e.target.value))} placeholder="X" />
                        <input type="number" value={settings.pdY} onChange={(e) => onSettingChange('pdY', parseInt(e.target.value))} placeholder="Y" />
                    </div>
                    <div className="position-group">
                        <label>Serial</label>
                        <input type="number" value={settings.snX} onChange={(e) => onSettingChange('snX', parseInt(e.target.value))} placeholder="X" />
                        <input type="number" value={settings.snY} onChange={(e) => onSettingChange('snY', parseInt(e.target.value))} placeholder="Y" />
                    </div>
                    <div className="position-group">
                        <label>PO</label>
                        <input type="number" value={settings.poX} onChange={(e) => onSettingChange('poX', parseInt(e.target.value))} placeholder="X" />
                        <input type="number" value={settings.poY} onChange={(e) => onSettingChange('poY', parseInt(e.target.value))} placeholder="Y" />
                    </div>
                    <div className="position-group">
                        <label>QTY</label>
                        <input type="number" value={settings.qtyX} onChange={(e) => onSettingChange('qtyX', parseInt(e.target.value))} placeholder="X" />
                        <input type="number" value={settings.qtyY} onChange={(e) => onSettingChange('qtyY', parseInt(e.target.value))} placeholder="Y" />
                    </div>
                </div>

                <div className="separator" />

                {/* QR Code Settings (Template 4) */}
                <h4 className="settings-subhead">QR Code (Template 4)</h4>
                <div className="settings-grid three-col">
                    <SliderControl label="Size" setting="qrSize" min={40} max={120} />
                    <div className="position-group">
                        <label>Position</label>
                        <input type="number" value={settings.qrX} onChange={(e) => onSettingChange('qrX', parseInt(e.target.value))} placeholder="X" />
                        <input type="number" value={settings.qrY} onChange={(e) => onSettingChange('qrY', parseInt(e.target.value))} placeholder="Y" />
                    </div>
                </div>

                <div className="separator" />

                {/* Text Wrapping */}
                <h4 className="settings-subhead">Text Options</h4>
                <SliderControl label="Word Wrap Width" setting="wrapWidth" min={100} max={350} />
            </div>

            {/* Settings Actions */}
            <div className="settings-actions">
                <button className="btn btn-secondary" onClick={onReset}>
                    Reset to Defaults
                </button>
            </div>
        </div>
    );
}

export default LabelSettings;
