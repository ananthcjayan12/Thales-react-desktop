function ActionButtons({ onPrint, onSave, isPrinting, hasData, compact = false }) {
    return (
        <div className={`action-buttons ${compact ? 'compact' : ''}`}>
            <button
                className={`btn btn-success ${compact ? 'btn-sm' : ''}`}
                onClick={onPrint}
                disabled={isPrinting}
            >
                {isPrinting ? '⏳ Printing...' : '🖨️ Print'}
            </button>
            <button
                className={`btn btn-secondary ${compact ? 'btn-sm' : ''}`}
                onClick={onSave}
                disabled={!hasData}
            >
                💾 Save PNG
            </button>
        </div>
    );
}

export default ActionButtons;
