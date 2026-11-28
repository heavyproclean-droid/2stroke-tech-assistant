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