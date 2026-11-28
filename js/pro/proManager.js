// proManager.js

export function isProUser() {
    return localStorage.getItem("proActivated") === "true";
}

export function hasFeature(feature) {
    return isProUser();
}