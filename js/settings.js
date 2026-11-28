const defaultSettings = {
    darkMode: false,
    gloveMode: false,
    oneHandMode: false,
    largeText: false,
    highContrast: false
};

export function getSettings() {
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

export function applySettings() {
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

export function initializeSettingsUI() {
    const settings = getSettings();
    const toggles = {
        darkMode: document.getElementById('darkModeToggle'),
        gloveMode: document.getElementById('gloveModeToggle'),
        oneHandMode: document.getElementById('oneHandModeToggle'),
        largeText: document.getElementById('largeTextToggle'),
        highContrast: document.getElementById('highContrastToggle')
    };

    Object.entries(toggles).forEach(([key, toggle]) => {
        toggle.checked = settings[key];
        toggle.addEventListener('change', event => {
            updateSetting(key, event.target.checked);
        });
    });
}