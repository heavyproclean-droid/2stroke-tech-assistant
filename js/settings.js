const defaultSettings = {
    darkMode: false,
    gloveMode: false,
    oneHandMode: false,
    largeText: false,
    highContrast: false
};

function getSettings() {
    const saved = localStorage.getItem('twoStrokeSettings');

    if (!saved) {
        localStorage.setItem(
            'twoStrokeSettings',
            JSON.stringify(defaultSettings)
        );
        return defaultSettings;
    }

    return JSON.parse(saved);
}

function saveSettings(settings) {
    localStorage.setItem(
        'twoStrokeSettings',
        JSON.stringify(settings)
    );
}

function updateSetting(key, value) {
    const settings = getSettings();

    settings[key] = value;

    saveSettings(settings);

    applySettings();
}

function applySettings() {
    const settings = getSettings();

    document.body.classList.toggle(
        'dark-mode',
        settings.darkMode
    );

    document.body.classList.toggle(
        'glove-mode',
        settings.gloveMode
    );

    document.body.classList.toggle(
        'one-hand-mode',
        settings.oneHandMode
    );

    document.body.classList.toggle(
        'large-text',
        settings.largeText
    );

    document.body.classList.toggle(
        'high-contrast',
        settings.highContrast
    );
}

function initializeSettingsUI() {

    const settings = getSettings();

    darkModeToggle.checked = settings.darkMode;
    gloveModeToggle.checked = settings.gloveMode;
    oneHandModeToggle.checked = settings.oneHandMode;
    largeTextToggle.checked = settings.largeText;
    highContrastToggle.checked = settings.highContrast;

    darkModeToggle.addEventListener('change', e => {
        updateSetting('darkMode', e.target.checked);
    });

    gloveModeToggle.addEventListener('change', e => {
        updateSetting('gloveMode', e.target.checked);
    });

    oneHandModeToggle.addEventListener('change', e => {
        updateSetting('oneHandMode', e.target.checked);
    });

    largeTextToggle.addEventListener('change', e => {
        updateSetting('largeText', e.target.checked);
    });

    highContrastToggle.addEventListener('change', e => {
        updateSetting('highContrast', e.target.checked);
    });
}

document.addEventListener('DOMContentLoaded', () => {
    initializeSettingsUI();
    applySettings();
});