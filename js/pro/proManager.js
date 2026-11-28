// proManager.js

const LOCAL_OWNER_ACCESS_KEY = "localOwnerAccess";

export function isProUser() {
  return (
    localStorage.getItem("proActivated") === "true" ||
    isLocalOwnerAccessEnabled()
  );
}

export function hasFeature(feature) {
  return isProUser();
}

export function isLocalOwnerAccessEnabled() {
  return localStorage.getItem(LOCAL_OWNER_ACCESS_KEY) === "true";
}

export function setLocalOwnerAccessEnabled(enabled) {
  if (enabled) {
    localStorage.setItem(LOCAL_OWNER_ACCESS_KEY, "true");
  } else {
    localStorage.removeItem(LOCAL_OWNER_ACCESS_KEY);
  }
}
