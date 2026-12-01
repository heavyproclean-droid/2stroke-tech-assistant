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

function showView(viewId) {

  const selectedView = document.getElementById(viewId);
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

const beginDiagnosisBtn =
  document.getElementById("beginDiagnosis");

const symptomSelect =
  document.getElementById("symptom");

const questionsContainer =
  document.getElementById("questions");

const diagnosticResult =
  document.getElementById("diagnosticResult");

window.renderNode = function(nodeId) {

  const node =
    window.diagnosticTree[nodeId];

  if (!node) return;

  questionsContainer.innerHTML = "";
  diagnosticResult.innerHTML = "";

  // A guided result is a starting point for inspection, not a confirmed failure.
  if (node.diagnosis) {
    const heading = document.createElement("h3");
    heading.textContent = node.diagnosis;
    diagnosticResult.appendChild(heading);

    const explanation = document.createElement("p");
    explanation.className = "diagnostic-caveat";
    explanation.textContent = "Possible cause based on these answers. Confirm with the equipment manufacturer’s service procedure before replacing parts or making adjustments.";
    diagnosticResult.appendChild(explanation);

    const checksHeading = document.createElement("h4");
    checksHeading.textContent = "Checks to make next";
    diagnosticResult.appendChild(checksHeading);

    const repairList = document.createElement("ul");
    (node.repairs || []).forEach(repair => {
      const item = document.createElement("li");
      item.textContent = repair;
      repairList.appendChild(item);
    });
    diagnosticResult.appendChild(repairList);
    return;
  }

  // Question node

  const question =
    document.createElement("h3");

  question.textContent =
    node.question;

  questionsContainer.appendChild(
    question
  );

 node.options.forEach(option => {

  questionsContainer.innerHTML += `
    <button
      type="button"
      onclick="renderNode('${option.next}')"
      style="
        display:block;
        width:100%;
        margin:10px 0;
        padding:15px;
      ">
      ${option.text}
    </button>
  `;

});

}

if (beginDiagnosisBtn) {

  beginDiagnosisBtn.addEventListener(
    "click",
    () => {

      const symptom =
        symptomSelect.value;

      if (!symptom) {

        alert(
          "Please select a symptom."
        );

        return;
      }

      const symptomMap = {
        nostart: "no_start_spark",
        dies: "starts_dies_idle",
        nospark: "ignition_failure",
        overheat: "overheat_cooling",
        bogging: "bog_wot_filter",
        smoke: "smoke_mix"
      };

      const startNode =
        symptomMap[symptom];

      renderNode(startNode);

    }
  );


}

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
  const compressionMinimumValue =
    document.getElementById("compressionMinimumInput")?.value.trim() || "";

  return {

    ...diagnosticState,

    compression:
      compressionValue === ""
        ? null
        : Number(compressionValue),

    compressionMinimum:
      compressionMinimumValue === ""
        ? null
        : Number(compressionMinimumValue)

  };

}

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
    () => {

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

      advancedResults.replaceChildren();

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
        compressionNote.textContent = "Compression was not scored because the model-specific minimum was not entered.";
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
  initializeSettingsUI();
  applySettings();
  initializeKnowledgeBase();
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
