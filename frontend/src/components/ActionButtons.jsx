function ActionButtons({ onPrint, onSave, isPrinting, hasData }) {
    return (
        <div className="action-buttons">
            <button
                className="btn btn-success"
                onClick={onPrint}
                disabled={isPrinting}
            >
                {isPrinting ? '⏳ Printing...' : '🖨️ Print Label'}
            </button>
            <button
                className="btn btn-secondary"
                onClick={onSave}
            >
                💾 Save as PNG
            </button>
        </div>
    );
}

export default ActionButtons;
