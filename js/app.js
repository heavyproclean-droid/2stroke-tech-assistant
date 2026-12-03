import { scoreEngine }
  from "./engine/scoreEngine.js";
import { applySettings, initializeSettingsUI }
  from "./settings.js";
import {
  hideUpgradeModal,
  initializeUpgradeModal,
  showUpgradeModal
} from "./pro/upgradeModal.js";
import { hasFeature } from "./pro/proManager.js";
import { initializeKnowledgeBase } from "./pro/knowledgeBase.js";
import { initializeLocalAccessControls } from "./pro/localAccess.js";
import { initializeFeedback } from "./feedback.js";
import {
  initializeCarburetorGuide,
  openCarburetorGuide,
  shouldOfferCarburetorGuide
} from "./pro/carburetorGuide.js";
import { initializeEquipmentWorkspace } from "./equipmentWorkspace.js";
import { initializeResearchWorkspace } from "./researchWorkspace.js";
import { createDiagnosticSession } from "./storage/records.js";
import { preparePhotos } from "./storage/photos.js";
import { initializeGuidedDiagnostics } from "./guidedDiagnostics.js";

/* =====================================
   2-STROKE TECH ASSISTANT
   APP.JS
===================================== */

/* =====================================
   MENU / NAVIGATION
===================================== */

const menuBtn = document.getElementById("menuBtn");
const closeMenu = document.getElementById("closeMenu");
const sideMenu = document.getElementById("sideMenu");
const menuBackdrop = document.getElementById("menuBackdrop");

function setMenuOpen(isOpen) {
  sideMenu?.classList.toggle("open", isOpen);
  sideMenu?.setAttribute("aria-hidden", String(!isOpen));
  menuBtn?.setAttribute("aria-expanded", String(isOpen));
  if (menuBackdrop) menuBackdrop.hidden = !isOpen;
  document.body.classList.toggle("menu-open", isOpen);
}

menuBtn?.addEventListener("click", () => setMenuOpen(true));
closeMenu?.addEventListener("click", () => setMenuOpen(false));
menuBackdrop?.addEventListener("click", () => setMenuOpen(false));
document.addEventListener("keydown", event => {
  if (event.key === "Escape") setMenuOpen(false);
});

/* =====================================
   VIEW MANAGEMENT
===================================== */

const views = document.querySelectorAll(".view");
let technicianMode = false;
let selectedEquipmentId = null;
let equipmentWorkspace = null;
let currentGuidedRun = null;

function setTechnicianMode(enabled) {
  technicianMode = Boolean(enabled);
  document.body.classList.toggle("technician-mode", technicianMode);
  localStorage.setItem("twoStrokeUserMode", technicianMode ? "technician" : "homeowner");

  const toggle = document.getElementById("technicianModeToggle");
  if (toggle) {
    toggle.setAttribute("aria-pressed", String(technicianMode));
    toggle.textContent = technicianMode ? "Homeowner view" : "Technician tools";
  }

  document.querySelectorAll("[data-technician-only], [data-view='advancedView']")
    .forEach(element => {
      element.hidden = !technicianMode;
    });
  const advancedNav = document.querySelector(".nav-item[data-view='advancedView']");
  if (advancedNav) advancedNav.hidden = !technicianMode;
}

function showView(viewId) {

  const selectedView = document.getElementById(viewId);
  if (selectedView?.hasAttribute("data-technician-only") && !technicianMode) {
    return;
  }
  if (
    selectedView &&
    selectedView.hasAttribute("data-pro-only") &&
    !hasFeature(selectedView.dataset.featureName)
  ) {
    setMenuOpen(false);
    showUpgradeModal(selectedView.dataset.featureName || "Pro Feature");
    return;
  }

  views.forEach(view => {
    view.classList.add("hidden");
  });

  if (selectedView) {
    selectedView.classList.remove("hidden");
  }

  setMenuOpen(false);

  document.querySelectorAll(".nav-item[data-view]").forEach(item => {
    item.classList.toggle("active", item.dataset.view === viewId);
  });

  window.scrollTo({
    top: 0,
    behavior: "smooth"
  });
}

document
  .querySelectorAll("[data-view]")
  .forEach(item => {

    item.addEventListener("click", () => {

      const target =
        item.dataset.view;

      showView(target);

    });

  });

/* =====================================
   ONLINE / OFFLINE STATUS
===================================== */

const connectionStatus =
  document.getElementById("connectionStatus");

function updateConnectionStatus() {

  if (!connectionStatus) return;

  if (navigator.onLine) {

    connectionStatus.textContent =
      "Online";

    connectionStatus.classList.remove("offline");
    connectionStatus.classList.add("online");

  } else {

    connectionStatus.textContent =
      "Offline";

    connectionStatus.classList.remove("online");
    connectionStatus.classList.add("offline");
  }
}

window.addEventListener(
  "online",
  updateConnectionStatus
);

window.addEventListener(
  "offline",
  updateConnectionStatus
);

updateConnectionStatus();

/* =====================================
   PWA INSTALL
===================================== */

let deferredPrompt;

const installBtn =
  document.getElementById("installBtn");

window.addEventListener(
  "beforeinstallprompt",
  (event) => {

    event.preventDefault();

    deferredPrompt = event;

    if (installBtn) {
      installBtn.hidden = false;
    }
  }
);

if (installBtn) {

  installBtn.addEventListener(
    "click",
    async () => {

      if (!deferredPrompt) return;

      deferredPrompt.prompt();

      const choice =
        await deferredPrompt.userChoice;

      console.log(
        "Install choice:",
        choice.outcome
      );

      deferredPrompt = null;

      installBtn.hidden = true;
    }
  );
}

/* =====================================
   SERVICE LOGS
===================================== */

const saveLogBtn =
  document.getElementById("saveLog");

const exportLogsBtn =
  document.getElementById("exportLogs");

const backupLogsBtn =
  document.getElementById("backupLogs");

function getLogs() {

  return JSON.parse(
    localStorage.getItem("serviceLogs")
  ) || [];
}

function saveLogs(logs) {

  localStorage.setItem(
    "serviceLogs",
    JSON.stringify(logs)
  );
}

if (saveLogBtn) {

  saveLogBtn.addEventListener(
    "click",
    () => {

      const machine =
        document.getElementById("machine")
          ?.value
          .trim();

      const notes =
        document.getElementById("notes")
          ?.value
          .trim();

      if (!machine) {

        alert(
          "Please enter a machine name."
        );

        return;
      }

      const logs = getLogs();

      logs.push({

        machine,

        notes,

        date:
          new Date().toLocaleString()

      });

      saveLogs(logs);

      alert("Service log saved.");

      document.getElementById("machine").value = "";
      document.getElementById("notes").value = "";
    }
  );
}

/* =====================================
   EXPORT LOGS
===================================== */

if (exportLogsBtn) {

  exportLogsBtn.addEventListener(
    "click",
    () => {

      const logs = getLogs();

      const blob = new Blob(
        [JSON.stringify(logs, null, 2)],
        {
          type: "application/json"
        }
      );

      const url =
        URL.createObjectURL(blob);

      const link =
        document.createElement("a");

      link.href = url;

      link.download =
        "service-logs.json";

      link.click();

      URL.revokeObjectURL(url);
    }
  );
}

/* =====================================
   BACKUP ENTIRE APP DATA
===================================== */

if (backupLogsBtn) {

  backupLogsBtn.addEventListener(
    "click",
    () => {

      const backupData = {

        serviceLogs:
          getLogs(),

        exported:
          new Date().toISOString(),

        version:
          "1.0"

      };

      const blob = new Blob(

        [
          JSON.stringify(
            backupData,
            null,
            2
          )
        ],

        {
          type:
            "application/json"
        }
      );

      const url =
        URL.createObjectURL(blob);

      const link =
        document.createElement("a");

      link.href = url;

      link.download =
        "2stroke-assistant-backup.json";

      link.click();

      URL.revokeObjectURL(url);

    }
  );
}

/* =====================================
   RESTORE BACKUP
   (for future file picker)
===================================== */

const restoreButton =
  document.getElementById(
    "restoreBackup"
  );

if (restoreButton) {

  restoreButton.addEventListener(
    "click",
    () => {

      const fileInput =
        document.getElementById(
          "restoreFile"
        );

      const file =
        fileInput?.files?.[0];

      if (!file) {

        alert(
          "Select a backup file."
        );

        return;
      }

      const reader =
        new FileReader();

      reader.onload = (event) => {

        try {

          const data =
            JSON.parse(
              event.target.result
            );

          if (
            data.serviceLogs
          ) {

            localStorage.setItem(
              "serviceLogs",
              JSON.stringify(
                data.serviceLogs
              )
            );

            alert(
              "Backup restored."
            );

          } else {

            throw new Error();
          }

        } catch {

          alert(
            "Invalid backup file."
          );

        }
      };

      reader.readAsText(file);
    }
  );
}

/* =====================================
   GUIDED DIAGNOSTICS
===================================== */

/* =====================================
   ADVANCED DIAGNOSTICS
===================================== */

const diagnosticState = {};

document
  .querySelectorAll(".symptom-tile")
  .forEach(tile => {

    const symptom =
      tile.dataset.symptom;

    diagnosticState[symptom] = null;

    tile.addEventListener(
      "click",
      () => {

        const currentState =
          diagnosticState[symptom];

        if (currentState === null) {

          diagnosticState[symptom] = true;

          tile.classList.remove(
            "negative"
          );

          tile.classList.add(
            "active"
          );

        } else if (
          currentState === true
        ) {

          diagnosticState[symptom] = false;

          tile.classList.remove(
            "active"
          );

          tile.classList.add(
            "negative"
          );

        } else {

          diagnosticState[symptom] = null;

          tile.classList.remove(
            "active",
            "negative"
          );

        }

      }
    );

  });

function buildDiagnosticState() {
  const compressionValue =
    document.getElementById("compressionInput")?.value.trim() || "";
  const compressionMinimum = equipmentWorkspace?.getVerifiedCompressionMinimum(selectedEquipmentId) ?? null;

  return {

    ...diagnosticState,

    compression:
      compressionValue === ""
        ? null
        : Number(compressionValue),

    compressionMinimum

  };

}

function getPriorWorkEntry() {
  const system = document.getElementById("priorWorkSystem")?.value || "";
  const description = document.getElementById("priorWorkDescription")?.value.trim() || "";
  const source = document.getElementById("priorWorkSource")?.value || "customer-report";
  const outcome = document.getElementById("priorWorkOutcome")?.value || "unknown";
  const date = document.getElementById("priorWorkDate")?.value.trim() || "";
  if (!system && !description) return null;
  return { system, description, source, outcome, date };
}

const priorWorkChecks = {
  "recoil-starter": "With the engine off, check that the starter assembly fits correctly, its fasteners are secure, and the rope and engagement parts move as the exact-model procedure describes.",
  "fuel-carburetor": "With the engine off, recheck the repaired fuel-system area for correct connections, routing, and leaks before starting.",
  ignition: "With the engine off, recheck the ignition connectors and wiring disturbed during the repair against the exact-model diagram.",
  "engine-internals": "Before running, verify the reassembled parts, clearances, and fasteners against the exact-model service procedure.",
  exhaust: "When cool, recheck exhaust fasteners, gasket seating, and guards before running.",
  "clutch-driveline": "With the engine off, inspect the repaired drive area and guards; do not run it if looseness or abnormal noise remains."
};

const runAdvancedBtn =
  document.getElementById(
    "runAdvancedDiagnosis"
  );

const advancedResults =
  document.getElementById(
    "advancedResults"
  );

if (
  runAdvancedBtn &&
  advancedResults
) {

  runAdvancedBtn.addEventListener(
    "click",
    async () => {

      const state =
        buildDiagnosticState();

      if (
        state.compression !== null &&
        (
          !Number.isFinite(state.compression) ||
          state.compression < 0 ||
          state.compression > 300
        )
      ) {
        alert("Enter a compression reading from 0 to 300 PSI.");
        return;
      }

      if (
        state.compressionMinimum !== null &&
        (
          !Number.isFinite(state.compressionMinimum) ||
          state.compressionMinimum <= 0 ||
          state.compressionMinimum > 300
        )
      ) {
        alert("Enter the model’s service-manual minimum from 1 to 300 PSI.");
        return;
      }

      const rankedResults =
        scoreEngine(state);
      const priorWorkEntry = getPriorWorkEntry();
      const photoInput = document.getElementById("diagnosticPhotos");
      const photos = await preparePhotos(photoInput?.files, "diagnosis").catch(() => []);
      if (photoInput) photoInput.value = "";

      void equipmentWorkspace?.saveDiagnosticSession(createDiagnosticSession({
        equipmentId: selectedEquipmentId,
        customerComplaint: document.getElementById("customerComplaint")?.value || "",
        technicianObservations: document.getElementById("diagnosticObservations")?.value || "",
        startingSymptom: "technician-review",
        answers: Object.entries(diagnosticState)
          .filter(([, answer]) => answer !== null)
          .map(([question, answer]) => ({ question, answer: answer ? "Observed" : "Not observed" })),
        measurements: state.compression === null ? [] : [{
          name: "compression",
          value: state.compression,
          unit: "PSI",
          condition: document.getElementById("compressionTestCondition")?.value || "unknown",
          method: document.getElementById("compressionMethod")?.value || ""
        }],
        priorWork: priorWorkEntry ? [priorWorkEntry] : [],
        suggestedCause: rankedResults[0]?.name || "",
        suggestedChecks: rankedResults[0]?.inspections || [],
        outcome: "needs-verification",
        photos
      })).catch(error => console.error("Could not save technician diagnostic:", error));

      advancedResults.replaceChildren();

      if (priorWorkEntry) {
        const contextCard = document.createElement("aside");
        contextCard.className = "prior-work-context diagnostic-caveat";
        const contextTitle = document.createElement("h3");
        contextTitle.textContent = "Recent work to keep in mind";
        contextCard.appendChild(contextTitle);
        const contextDescription = document.createElement("p");
        const sourceLabel = {
          "customer-report": "Customer reported",
          "shop-record": "Prior shop record",
          observed: "Observed or verified"
        }[priorWorkEntry.source] || "Reported";
        contextDescription.textContent = `${sourceLabel}: ${priorWorkEntry.description || priorWorkEntry.system}${priorWorkEntry.date ? ` (${priorWorkEntry.date})` : ""}`;
        contextCard.appendChild(contextDescription);
        if (priorWorkEntry.outcome !== "unknown") {
          const outcomeLabel = {
            improved: "reported improvement",
            unchanged: "problem reportedly unchanged",
            worsened: "problem reportedly worsened"
          }[priorWorkEntry.outcome];
          const outcome = document.createElement("p");
          outcome.textContent = `Reported result: ${outcomeLabel}.`;
          contextCard.appendChild(outcome);
        }
        const relatedCheck = document.createElement("p");
        relatedCheck.textContent = priorWorkChecks[priorWorkEntry.system] || "Use the repair history to decide what to inspect next; confirm any procedure with information for the exact model.";
        contextCard.appendChild(relatedCheck);
        const caution = document.createElement("p");
        caution.textContent = "This history is context only. It does not confirm the cause or change the ranked evidence score.";
        contextCard.appendChild(caution);
        advancedResults.appendChild(contextCard);
      }

      const heading = document.createElement("h3");
      heading.textContent = "Possible causes, ranked by matching evidence";
      advancedResults.appendChild(heading);

      const scoreNote = document.createElement("p");
      scoreNote.className = "diagnostic-caveat";
      scoreNote.textContent = "Scores help prioritize checks; they are not probabilities. Confirm readings and repair steps with the equipment maker’s service information.";
      advancedResults.appendChild(scoreNote);

      if (state.compression !== null && state.compressionMinimum === null) {
        const compressionNote = document.createElement("p");
        compressionNote.className = "diagnostic-caveat";
        compressionNote.textContent = "Compression was saved but not scored because this machine has no verified exact-model minimum.";
        advancedResults.appendChild(compressionNote);
      }

      if (rankedResults.length === 0) {
        const emptyState = document.createElement("p");
        emptyState.textContent =
          "Select a symptom or enter both a compression reading and the model-specific minimum to see ranked results.";
        advancedResults.appendChild(emptyState);
        return;
      }

      const appendList = (container, title, items) => {
        if (!items.length) return;

        const listHeading = document.createElement("h4");
        listHeading.textContent = title;
        container.appendChild(listHeading);

        const list = document.createElement("ul");
        items.forEach(item => {
          const listItem = document.createElement("li");
          listItem.textContent = item;
          list.appendChild(listItem);
        });
        container.appendChild(list);
      };

      rankedResults.forEach((result, index) => {
        const card = document.createElement("article");
        card.className = "diagnosis-card";

        const causeHeading = document.createElement("h4");
        causeHeading.textContent = `${index + 1}. ${result.name}`;
        card.appendChild(causeHeading);

        const scoreSummary = document.createElement("p");
        scoreSummary.textContent =
          `Evidence score: ${result.score} - ` +
          `${result.difficulty} - ${result.repairTime}`;
        card.appendChild(scoreSummary);

        appendList(card, "Inspections", result.inspections);
        appendList(card, "Tests", result.tests);
        appendList(card, "Recommended repairs", result.repairs);

        if (result.procedure) {
          const procedureHeading = document.createElement("h4");
          procedureHeading.textContent = result.procedure.title;
          card.appendChild(procedureHeading);

          appendList(card, "Safety", result.procedure.safety);
          appendList(card, "Tools", result.procedure.tools);
          appendList(card, "Procedure", result.procedure.steps);
        }

        if (shouldOfferCarburetorGuide(result)) {
          const carburetorGuideButton = document.createElement("button");
          carburetorGuideButton.type = "button";
          carburetorGuideButton.className = "carburetor-guide-action";
          carburetorGuideButton.textContent =
            "Open enlarged carburetor exploded view";
          carburetorGuideButton.addEventListener(
            "click",
            openCarburetorGuide
          );
          card.appendChild(carburetorGuideButton);
        }

        advancedResults.appendChild(card);
      });

      console.log("Ranked diagnostic results:", rankedResults);

    }
  );

}

/* =====================================
   APP STARTUP
===================================== */

document.addEventListener('DOMContentLoaded', () => {
  setTechnicianMode(localStorage.getItem("twoStrokeUserMode") === "technician");
  document.getElementById("technicianModeToggle")?.addEventListener("click", () => setTechnicianMode(!technicianMode));
  equipmentWorkspace = initializeEquipmentWorkspace({
    hasFeature,
    onRequirePro: feature => showUpgradeModal(feature),
    onDiagnose: id => {
      selectedEquipmentId = id;
      equipmentWorkspace?.setSelectedEquipmentId(id);
      const profile = equipmentWorkspace?.getEquipment().find(item => item.id === id);
      const context = document.getElementById("diagnosisEquipmentContext");
      if (context) context.hidden = !profile;
      const name = document.getElementById("diagnosisEquipmentName");
      if (name && profile) name.textContent = `Diagnosing: ${profile.nickname} (${[profile.make, profile.model].filter(Boolean).join(" ") || "model not recorded"})`;
      showView("diagnosticsView");
    }
  });
  void equipmentWorkspace.refresh();
  document.getElementById("clearDiagnosisEquipment")?.addEventListener("click", () => {
    selectedEquipmentId = null;
    equipmentWorkspace?.setSelectedEquipmentId(null);
    const context = document.getElementById("diagnosisEquipmentContext");
    if (context) context.hidden = true;
  });
  initializeGuidedDiagnostics({
    getEquipmentId: () => selectedEquipmentId,
    getVerifiedReferences: id => equipmentWorkspace?.getVerifiedReferencesForEquipment(id) || [],
    saveSession: session => equipmentWorkspace?.saveDiagnosticSession(session)
  });
  initializeSettingsUI();
  applySettings();
  initializeKnowledgeBase();
  initializeResearchWorkspace();
  initializeLocalAccessControls();
  initializeFeedback();
  initializeCarburetorGuide();
});

showView("homeView");

const proPurchaseStatus =
  document.getElementById("proPurchaseStatus");

const openProUpgradeBtn =
  document.getElementById("openProUpgradeBtn");

if (openProUpgradeBtn) {
  openProUpgradeBtn.addEventListener("click", () => {
    if (proPurchaseStatus) {
      proPurchaseStatus.textContent = "";
      proPurchaseStatus.classList.add("hidden");
    }

    showUpgradeModal("Unlock Pro");
  });
}

initializeUpgradeModal({
  onUpgrade: () => {
    hideUpgradeModal();
    showView("proView");

    if (proPurchaseStatus) {
      proPurchaseStatus.textContent =
        "Pro purchases are not available in this version yet.";
      proPurchaseStatus.classList.remove("hidden");
    }
  }
});

if ("serviceWorker" in navigator) {
  window.addEventListener("load", () => {
    navigator.serviceWorker
      .register("./service-worker.js")
      .catch(error => {
        console.error("Service worker registration failed:", error);
      });
  });
}

console.log(
  "2-Stroke Tech Assistant Loaded"
);
