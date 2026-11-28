const FEEDBACK_STORAGE_KEY = "twoStrokeFeedback";

export function getFeedbackEntries() {
  const storedEntries = localStorage.getItem(FEEDBACK_STORAGE_KEY);
  if (storedEntries === null) return [];

  const entries = JSON.parse(storedEntries);
  if (!Array.isArray(entries)) {
    throw new Error("Saved feedback must be a list.");
  }
  return entries;
}

export function saveFeedbackEntry({ category, message }) {
  const normalizedCategory =
    typeof category === "string" ? category.trim() : "";
  const normalizedMessage =
    typeof message === "string" ? message.trim() : "";
  if (!normalizedCategory || !normalizedMessage) {
    throw new Error("Choose a topic and enter feedback before saving.");
  }

  const entries = getFeedbackEntries();
  entries.push({
    submittedAt: new Date().toISOString(),
    category: normalizedCategory,
    message: normalizedMessage
  });
  localStorage.setItem(FEEDBACK_STORAGE_KEY, JSON.stringify(entries));
  return entries.length;
}

export function createFeedbackExport() {
  return JSON.stringify({
    app: "2-Stroke Tech Assistant",
    exportedAt: new Date().toISOString(),
    feedback: getFeedbackEntries()
  }, null, 2);
}

export function initializeFeedback() {
  const form = document.getElementById("feedbackForm");
  const count = document.getElementById("feedbackEntryCount");
  const status = document.getElementById("feedbackStatus");
  const exportButton = document.getElementById("exportFeedbackBtn");

  const refreshFeedbackState = () => {
    const entries = getFeedbackEntries();
    count.textContent =
      `${entries.length} feedback item${entries.length === 1 ? "" : "s"} saved on this device.`;
    exportButton.disabled = entries.length === 0;
  };

  form.addEventListener("submit", event => {
    event.preventDefault();
    try {
      saveFeedbackEntry({
        category: document.getElementById("feedbackCategory").value,
        message: document.getElementById("feedbackMessage").value
      });
      form.reset();
      refreshFeedbackState();
      status.textContent = "Feedback saved on this device.";
    } catch (error) {
      console.error("Could not save feedback:", error);
      status.textContent = error instanceof Error
        ? `Could not save feedback: ${error.message}`
        : "Could not save feedback. Check browser storage and try again.";
    }
  });

  exportButton.addEventListener("click", () => {
    try {
      const feedbackFile = new Blob([createFeedbackExport()], {
        type: "application/json"
      });
      const downloadUrl = URL.createObjectURL(feedbackFile);
      const downloadLink = document.createElement("a");
      downloadLink.href = downloadUrl;
      downloadLink.download = "2stroke-tech-feedback.json";
      downloadLink.hidden = true;
      document.body.appendChild(downloadLink);
      downloadLink.click();
      downloadLink.remove();
      window.setTimeout(() => URL.revokeObjectURL(downloadUrl), 0);
      status.textContent = "Feedback export downloaded.";
    } catch (error) {
      console.error("Could not export feedback:", error);
      status.textContent = "Could not export feedback. Try again on this device.";
    }
  });

  refreshFeedbackState();
}
