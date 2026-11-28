import {
  isLocalOwnerAccessEnabled,
  setLocalOwnerAccessEnabled
} from "./proManager.js";

export function initializeLocalAccessControls() {
  const toggle = document.getElementById("localOwnerAccessToggle");
  const status = document.getElementById("localOwnerAccessStatus");
  if (!toggle || !status) return;

  const updateStatus = () => {
    const enabled = isLocalOwnerAccessEnabled();
    toggle.checked = enabled;
    status.textContent = enabled
      ? "Full app access is enabled on this device."
      : "Owner/test access is off on this device.";
  };

  toggle.addEventListener("change", () => {
    setLocalOwnerAccessEnabled(toggle.checked);
    updateStatus();
  });

  updateStatus();
}
