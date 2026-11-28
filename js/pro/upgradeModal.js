// upgradeModal.js

export function showUpgradeModal(featureName = "Pro Feature") {

    const modal = document.getElementById("proModal");

    document.getElementById("proFeatureName").textContent =
        featureName;

    modal.classList.remove("hidden");
}

export function hideUpgradeModal() {

    document
        .getElementById("proModal")
        .classList.add("hidden");
}

export function initializeUpgradeModal({ onUpgrade } = {}) {

    const modal = document.getElementById("proModal");
    const upgradeButton = document.getElementById("upgradeBtn");
    const closeButton = document.getElementById("closeModalBtn");

    closeButton?.addEventListener("click", hideUpgradeModal);
    if (upgradeButton && onUpgrade) {
        upgradeButton.addEventListener("click", onUpgrade);
    }
    modal?.addEventListener("click", event => {
        if (event.target === modal) {
            hideUpgradeModal();
        }
    });

    document.addEventListener("keydown", event => {
        if (event.key === "Escape") {
            hideUpgradeModal();
        }
    });
}