import {
  exportAppBackup,
  listRecords,
  migrateLegacyServiceLogs,
  restoreAppBackup,
  saveRecord
} from "./storage/database.js";
import {
  createEquipmentProfile,
  createServiceRecord,
  createTechnicalReference,
  findLegacyEquipmentMatches,
  isReferenceVerifiedForEquipment,
  searchVerifiedRepairKnowledge
} from "./storage/records.js";
import { preparePhotos, renderPhotos } from "./storage/photos.js";

const MAX_FREE_EQUIPMENT = 1;

function byId(id) {
  return document.getElementById(id);
}

function makeButton(label, className, onClick) {
  const button = document.createElement("button");
  button.type = "button";
  button.className = className;
  button.textContent = label;
  button.addEventListener("click", onClick);
  return button;
}

function addText(parent, tagName, className, value) {
  const element = document.createElement(tagName);
  if (className) element.className = className;
  element.textContent = value;
  parent.appendChild(element);
  return element;
}

function dateLabel(value) {
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? String(value || "Date unknown") : date.toLocaleString();
}

function splitLines(value) {
  return String(value || "").split(/\r?\n/).map(line => line.trim()).filter(Boolean);
}

async function attachPhotos(input, category, existing, setStatus) {
  try {
    return await preparePhotos(input?.files, category, existing || []);
  } catch (error) {
    setStatus(`${error.message || "Photos could not be attached."} The record will still be saved without new photos.`, true);
    return existing || [];
  }
}

export function initializeEquipmentWorkspace({ hasFeature, onRequirePro, onDiagnose, onStatus }) {
  let equipmentProfiles = [];
  let serviceRecords = [];
  let diagnosticSessions = [];
  let technicalReferences = [];
  let researchSources = [];
  let researchClaims = [];
  let selectedEquipmentId = null;
  let linkingLegacyRecordId = null;

  const equipmentList = byId("equipmentList");
  const equipmentStatus = byId("equipmentStatus");
  const equipmentModal = byId("equipmentModal");
  const equipmentForm = byId("equipmentForm");
  const serviceForm = byId("serviceRecordForm");
  const serviceList = byId("serviceRecordList");
  const legacyList = byId("legacyServiceRecords");
  const historySearch = byId("historySearch");
  const historySearchUpgrade = byId("historySearchUpgrade");
  const repairKnowledgeSearch = byId("repairKnowledgeSearch");
  const repairKnowledgeList = byId("repairKnowledgeList");
  const referenceList = byId("technicalReferenceList");
  const referenceForm = byId("technicalReferenceForm");

  function setStatus(message, isError = false) {
    if (equipmentStatus) {
      equipmentStatus.textContent = message;
      equipmentStatus.classList.toggle("error", isError);
    }
    onStatus?.(message, isError);
  }

  function isPro() {
    return Boolean(hasFeature?.("equipmentHistory"));
  }

  function populateEquipmentSelect(select, selectedId = "") {
    if (!select) return;
    select.replaceChildren();
    const unassigned = document.createElement("option");
    unassigned.value = "";
    unassigned.textContent = "Not linked to a machine yet";
    select.appendChild(unassigned);
    equipmentProfiles.forEach(profile => {
      const option = document.createElement("option");
      option.value = profile.id;
      option.textContent = `${profile.nickname} — ${[profile.make, profile.model].filter(Boolean).join(" ") || "model not recorded"}`;
      option.selected = profile.id === selectedId;
      select.appendChild(option);
    });
  }

  function openEquipmentForm(profile = null, { legacyRecordId = null, nickname = "" } = {}) {
    if (!equipmentModal || !equipmentForm) return;
    linkingLegacyRecordId = legacyRecordId;
    equipmentForm.reset();
    byId("equipmentId").value = profile?.id || "";
    byId("equipmentNickname").value = profile?.nickname || nickname;
    byId("equipmentType").value = profile?.equipmentType || "";
    byId("equipmentMake").value = profile?.make || "";
    byId("equipmentModel").value = profile?.model || "";
    byId("equipmentYear").value = profile?.year || "";
    byId("equipmentEngineModel").value = profile?.engineModel || "";
    byId("equipmentCarburetorModel").value = profile?.carburetorModel || "";
    byId("equipmentSerialNumber").value = profile?.serialNumber || "";
    byId("equipmentConditionNotes").value = profile?.intakeConditionNotes || "";
    byId("equipmentIntakePhotos").value = "";
    byId("equipmentModalTitle").textContent = profile ? "Edit equipment" : "Add equipment";
    equipmentModal.classList.remove("hidden");
    byId("equipmentNickname").focus();
  }

  function closeEquipmentForm() {
    equipmentModal?.classList.add("hidden");
    linkingLegacyRecordId = null;
  }

  function renderEquipment() {
    if (!equipmentList) return;
    equipmentList.replaceChildren();
    if (!equipmentProfiles.length) {
      addText(equipmentList, "p", "empty-state", "No machines saved yet. Add one now, or start diagnosing and attach it later.");
      return;
    }

    equipmentProfiles.forEach(profile => {
      const card = document.createElement("article");
      card.className = "equipment-card";
      const heading = document.createElement("h3");
      heading.textContent = profile.nickname;
      card.appendChild(heading);
      addText(card, "p", "equipment-model", [profile.make, profile.model].filter(Boolean).join(" ") || "Make and model not recorded");
      if (profile.intakeConditionNotes) addText(card, "p", "record-detail", `Arrival condition: ${profile.intakeConditionNotes}`);
      renderPhotos(card, profile.photos);
      const details = [
        profile.equipmentType,
        profile.year,
        profile.engineModel ? `Engine ${profile.engineModel}` : "",
        profile.carburetorModel ? `Carburetor ${profile.carburetorModel}` : ""
      ].filter(Boolean).join(" · ");
      if (details) addText(card, "p", "equipment-details", details);
      const actions = document.createElement("div");
      actions.className = "equipment-actions";
      actions.appendChild(makeButton("Diagnose this machine", "secondary-action", () => {
        selectedEquipmentId = profile.id;
        onDiagnose?.(profile.id);
      }));
      actions.appendChild(makeButton("Edit", "quiet-action", () => openEquipmentForm(profile)));
      card.appendChild(actions);
      equipmentList.appendChild(card);
    });
  }

  function renderServiceFormOptions() {
    const priorValue = byId("serviceEquipment")?.value || selectedEquipmentId || "";
    populateEquipmentSelect(byId("serviceEquipment"), priorValue);
  }

  function renderLegacyRecords() {
    if (!legacyList) return;
    legacyList.replaceChildren();
    const unassigned = serviceRecords.filter(record => record.legacyImported && !record.equipmentId);
    if (!unassigned.length) {
      addText(legacyList, "p", "empty-state", "No older unassigned logs need review.");
      return;
    }

    unassigned.forEach(record => {
      const item = document.createElement("article");
      item.className = "legacy-record-card";
      addText(item, "h4", "", record.legacyMachineLabel || "Unidentified equipment");
      addText(item, "p", "record-date", `Original date: ${record.legacyDate || "not recorded"}`);
      addText(item, "p", "", record.notes || "No repair notes in the original log.");

      const matches = findLegacyEquipmentMatches(record, equipmentProfiles);
      if (matches.length === 1) {
        addText(item, "p", "match-hint", `Possible match: ${matches[0].nickname}. Confirm before linking.`);
      } else if (matches.length > 1) {
        addText(item, "p", "match-hint", `${matches.length} possible machines found. Choose the correct one before linking.`);
      }

      const select = document.createElement("select");
      select.setAttribute("aria-label", `Choose a machine for ${record.legacyMachineLabel}`);
      populateEquipmentSelect(select, matches.length === 1 ? matches[0].id : "");
      item.appendChild(select);
      const actions = document.createElement("div");
      actions.className = "equipment-actions";
      actions.appendChild(makeButton("Confirm link", "secondary-action", async () => {
        if (!select.value) {
          setStatus("Choose a machine before confirming the link.", true);
          return;
        }
        try {
          await saveRecord("serviceRecords", { ...record, equipmentId: select.value, updatedAt: new Date().toISOString() });
          await refresh();
          setStatus("Older service log linked to the selected machine.");
        } catch (error) {
          setStatus(error.message || "Could not link that older service log.", true);
        }
      }));
      actions.appendChild(makeButton("Create machine from name", "quiet-action", () => {
        openEquipmentForm(null, { legacyRecordId: record.id, nickname: record.legacyMachineLabel });
      }));
      item.appendChild(actions);
      legacyList.appendChild(item);
    });
  }

  function renderHistory() {
    if (!serviceList) return;
    serviceList.replaceChildren();
    const query = isPro() ? String(historySearch?.value || "").trim().toLocaleLowerCase() : "";
    const profileById = new Map(equipmentProfiles.map(profile => [profile.id, profile]));
    const items = [
      ...serviceRecords.map(record => ({ type: "Service record", date: record.occurredAt, equipmentId: record.equipmentId, text: [record.customerComplaint, record.confirmedFinding, record.workPerformed, record.partsReplaced.join(" "), record.outcome, record.notes, record.legacyMachineLabel].join(" "), record })),
      ...diagnosticSessions.map(session => ({ type: "Diagnosis", date: session.completedAt, equipmentId: session.equipmentId, text: [session.customerComplaint, session.technicianObservations, session.startingSymptom, session.suggestedCause, session.confirmedFinding, session.outcome, ...(session.priorWork || []).map(work => work.description)].join(" "), session }))
    ].sort((left, right) => {
      const leftOpen = left.type === "Service record" && left.record.status !== "completed";
      const rightOpen = right.type === "Service record" && right.record.status !== "completed";
      return Number(rightOpen) - Number(leftOpen) || String(right.date || "").localeCompare(String(left.date || ""));
    })
      .filter(item => !query || `${item.text} ${profileById.get(item.equipmentId)?.nickname || ""} ${profileById.get(item.equipmentId)?.model || ""}`.toLocaleLowerCase().includes(query));

    if (!items.length) {
      addText(serviceList, "p", "empty-state", "No saved repair history yet. Save a diagnosis or add a service record to build this machine’s history.");
      return;
    }

    items.forEach(item => {
      const entry = document.createElement("article");
      entry.className = "history-card";
      const profile = profileById.get(item.equipmentId);
      addText(entry, "p", "history-type", item.type);
      addText(entry, "h3", "", profile?.nickname || item.session?.legacyMachineLabel || "Unassigned equipment");
      addText(entry, "p", "record-date", dateLabel(item.date));
      if (item.session) {
        addText(entry, "p", "", item.session.customerComplaint || item.session.startingSymptom || "No complaint recorded.");
        if (item.session.technicianObservations) addText(entry, "p", "record-detail", `Checks and observations: ${item.session.technicianObservations}`);
        if (item.session.suggestedCause) addText(entry, "p", "", `Possible cause: ${item.session.suggestedCause}`);
        if (item.session.confirmedFinding) addText(entry, "p", "", `Confirmed finding: ${item.session.confirmedFinding}`);
        renderPhotos(entry, item.session.photos);
        (item.session.measurements || []).forEach(measurement => {
          const condition = measurement.condition && measurement.condition !== "unknown" ? ` (${measurement.condition})` : "";
          addText(entry, "p", "record-detail", `${measurement.name}: ${measurement.value} ${measurement.unit}${condition}${measurement.method ? `; method: ${measurement.method}` : ""}`);
        });
        (item.session.priorWork || []).forEach(work => {
          const sourceLabel = work.source === "observed"
            ? "Observed prior work"
            : work.source === "shop-record" ? "Prior shop record" : "Customer-reported prior work";
          addText(entry, "p", "record-detail", `${sourceLabel}: ${work.description || work.system}${work.date ? ` (${work.date})` : ""}`);
        });
        const answers = item.session.answers.map(answer => `${answer.question}: ${answer.answer}`).join(" · ");
        if (answers) addText(entry, "p", "record-detail", answers);
        if (!item.session.equipmentId && equipmentProfiles.length) {
          const linkRow = document.createElement("div");
          linkRow.className = "equipment-actions history-link-controls";
          const select = document.createElement("select");
          select.setAttribute("aria-label", "Choose the machine for this diagnosis");
          populateEquipmentSelect(select);
          linkRow.appendChild(select);
          linkRow.appendChild(makeButton("Link to machine", "quiet-action", async () => {
            if (!select.value) {
              setStatus("Choose a machine before linking this diagnosis.", true);
              return;
            }
            try {
              await saveRecord("diagnosticSessions", { ...item.session, equipmentId: select.value, updatedAt: new Date().toISOString() });
              await refresh();
              setStatus("Diagnosis linked to the selected machine.");
            } catch (error) {
              setStatus(error.message || "Could not link this diagnosis.", true);
            }
          }));
          entry.appendChild(linkRow);
        }
      } else {
        const statusLabels = {
          "in-progress": "In progress",
          "waiting-for-parts": "Waiting for parts",
          "ready-to-test": "Ready to reassemble or test",
          completed: "Completed and tested"
        };
        addText(entry, "p", `job-status job-status-${item.record.status || "completed"}`, `Job status: ${statusLabels[item.record.status] || "Completed"}`);
        if (item.record.customerComplaint) addText(entry, "p", "", `Complaint: ${item.record.customerComplaint}`);
        if (item.record.confirmedFinding) addText(entry, "p", "", `Finding: ${item.record.confirmedFinding}`);
        if (item.record.workPerformed) addText(entry, "p", "", `Work: ${item.record.workPerformed}`);
        if (item.record.partsReplaced.length) addText(entry, "p", "", `Parts: ${item.record.partsReplaced.join(", ")}`);
        if (item.record.outcome) addText(entry, "p", "", `Outcome: ${item.record.outcome}`);
        if (item.record.testResults?.length) addText(entry, "p", "record-detail", `Test results: ${item.record.testResults.join(" · ")}`);
        if (item.record.outcomeVerified) addText(entry, "p", "record-detail", `Outcome verified by ${item.record.verifiedBy || "technician"}`);
        renderPhotos(entry, item.record.photos);
        if (item.record.nextStep) addText(entry, "p", "record-detail", `Next step: ${item.record.nextStep}`);
        if (item.record.notes) addText(entry, "p", "record-detail", item.record.notes);
        if (item.record.status && item.record.status !== "completed") {
          entry.appendChild(makeButton("Resume this job", "secondary-action", () => {
            byId("serviceRecordId").value = item.record.id;
            byId("serviceEquipment").value = item.record.equipmentId || "";
            byId("serviceStatus").value = item.record.status;
            byId("serviceNextStep").value = item.record.nextStep || "";
            byId("serviceOccurredAt").value = String(item.record.occurredAt || "").slice(0, 10);
            byId("serviceComplaint").value = item.record.customerComplaint || "";
            byId("serviceChecks").value = (item.record.checksPerformed || []).join("\n");
            byId("serviceFinding").value = item.record.confirmedFinding || "";
            byId("serviceWork").value = item.record.workPerformed || "";
            byId("serviceParts").value = (item.record.partsReplaced || []).join("\n");
            byId("serviceTests").value = (item.record.testResults || []).join("\n");
            byId("serviceOutcome").value = item.record.outcome || "";
            byId("serviceOutcomeVerified").checked = Boolean(item.record.outcomeVerified);
            byId("serviceVerifiedBy").value = item.record.verifiedBy || "";
            byId("servicePhotosCategory").value = "diagnosis";
            byId("saveServiceRecordBtn").textContent = "Update repair progress";
            byId("cancelServiceEditBtn").hidden = false;
            byId("serviceRecordForm").scrollIntoView({ behavior: "smooth", block: "start" });
            byId("serviceNextStep").focus();
          }));
        }
      }
      serviceList.appendChild(entry);
    });
  }

  function renderVerifiedRepairKnowledge() {
    if (!repairKnowledgeList) return;
    repairKnowledgeList.replaceChildren();
    const matches = searchVerifiedRepairKnowledge(serviceRecords, equipmentProfiles, repairKnowledgeSearch?.value || "");
    if (!matches.length) {
      addText(repairKnowledgeList, "p", "empty-state", "No verified repair record matches this search yet. Complete and verify a repair to add reusable shop knowledge.");
      return;
    }
    matches.forEach(({ record, equipment }) => {
      const card = document.createElement("article");
      card.className = "history-card verified-reference";
      addText(card, "p", "reference-status", `Verified repair · ${equipment.make} ${equipment.model}`);
      addText(card, "h4", "", record.confirmedFinding);
      if (record.customerComplaint) addText(card, "p", "", `Reported problem: ${record.customerComplaint}`);
      if (record.workPerformed) addText(card, "p", "", `Repair: ${record.workPerformed}`);
      if (record.partsReplaced?.length) addText(card, "p", "", `Parts: ${record.partsReplaced.join(", ")}`);
      if (record.testResults?.length) addText(card, "p", "", `Tests: ${record.testResults.join(" · ")}`);
      addText(card, "p", "", `Verified outcome: ${record.outcome}`);
      addText(card, "p", "reference-source", `Verified by ${record.verifiedBy} · ${dateLabel(record.occurredAt)}`);
      renderPhotos(card, record.photos);
      repairKnowledgeList.appendChild(card);
    });
  }

  function renderReferences() {
    if (!referenceList) return;
    referenceList.replaceChildren();
    populateEquipmentSelect(byId("referenceEquipment"), byId("referenceEquipment")?.value || selectedEquipmentId || "");
    byId("referenceEquipment")?.querySelector("option[value='']")?.replaceChildren(document.createTextNode("Choose equipment"));
    if (historySearch) {
      historySearch.disabled = !isPro();
      if (!isPro()) historySearch.placeholder = "Search across machines is a Pro feature";
    }
    if (historySearchUpgrade) historySearchUpgrade.hidden = isPro();
    const selectedProfile = equipmentProfiles.find(profile => profile.id === (byId("referenceEquipment")?.value || selectedEquipmentId));
    const exactVerified = technicalReferences.filter(reference =>
      selectedProfile && isReferenceVerifiedForEquipment(reference, selectedProfile)
    );
    const drafts = technicalReferences.filter(reference => reference.reviewStatus !== "verified");

    if (!selectedProfile) {
      addText(referenceList, "p", "empty-state", "Choose a saved machine with an exact make and model to see matching verified references.");
    } else if (!exactVerified.length) {
      addText(referenceList, "p", "empty-state", `No reviewed, exact-model references are saved for ${selectedProfile.nickname}. General guidance remains available.`);
    }

    exactVerified.forEach(reference => {
      const card = document.createElement("article");
      card.className = "reference-card verified-reference";
      addText(card, "p", "reference-status", "Verified for this exact model");
      addText(card, "h4", "", reference.title);
      addText(card, "p", "", reference.content);
      addText(card, "p", "reference-source", `Source: ${reference.sourceTitle}, ${reference.sourceLocation}. Reviewed by ${reference.reviewedBy}.`);
      referenceList.appendChild(card);
    });

    if (drafts.length) {
      const draftHeading = addText(referenceList, "h3", "", "Draft references (not used as instructions)");
      draftHeading.setAttribute("aria-label", "Draft technical references");
      drafts.forEach(reference => {
        const card = document.createElement("article");
        card.className = "reference-card draft-reference";
        addText(card, "p", "reference-status", `Draft — ${reference.make || "make unknown"} ${reference.model || "model unknown"}`);
        addText(card, "h4", "", reference.title);
        addText(card, "p", "", reference.content);
        referenceList.appendChild(card);
      });
    }
  }

  function getVerifiedResearchClaims(equipmentId) {
    const equipment = equipmentProfiles.find(profile => profile.id === equipmentId);
    if (!equipment?.make || !equipment?.model) return [];
    const same = (left, right) => String(left || "").trim().toLocaleLowerCase() === String(right || "").trim().toLocaleLowerCase();
    return researchClaims.filter(claim => {
      if (claim.reviewStatus !== "verified" || !claim.reviewer || !claim.sourceIds?.length) return false;
      if (!claim.sourceIds.some(id => researchSources.some(source => source.id === id))) return false;
      if (!same(claim.make, equipment.make) || !same(claim.model, equipment.model)) return false;
      if (claim.modelYear) {
        const year = Number(equipment.year);
        const range = claim.modelYear.match(/^(\d{4})\s*[-–]\s*(\d{4})$/);
        const applies = range
          ? Number.isFinite(year) && year >= Number(range[1]) && year <= Number(range[2])
          : same(claim.modelYear, equipment.year);
        if (!applies) return false;
      }
      if (claim.serialApplicability && !same(claim.serialApplicability, equipment.serialNumber)) return false;
      return true;
    });
  }

  async function refresh() {
    try {
      const migration = await migrateLegacyServiceLogs();
      [equipmentProfiles, serviceRecords, diagnosticSessions, technicalReferences, researchSources, researchClaims] = await Promise.all([
        listRecords("equipmentProfiles"),
        listRecords("serviceRecords"),
        listRecords("diagnosticSessions"),
        listRecords("technicalReferences"),
        listRecords("researchSources"),
        listRecords("researchClaims")
      ]);
      renderEquipment();
      renderServiceFormOptions();
      renderLegacyRecords();
      renderHistory();
      renderReferences();
      renderVerifiedRepairKnowledge();
      const message = migration.migrated
        ? `${migration.migrated} older service log${migration.migrated === 1 ? " was" : "s were"} preserved. Review possible machine matches below.`
        : `${equipmentProfiles.length} machine${equipmentProfiles.length === 1 ? "" : "s"} saved on this device.`;
      setStatus(message);
      return true;
    } catch (error) {
      setStatus(error.message || "Could not open the local equipment database.", true);
      return false;
    }
  }

  byId("addEquipmentBtn")?.addEventListener("click", () => {
    if (!isPro() && equipmentProfiles.length >= MAX_FREE_EQUIPMENT) {
      onRequirePro?.("Multiple Equipment Profiles");
      return;
    }
    openEquipmentForm();
  });
  byId("closeEquipmentModal")?.addEventListener("click", closeEquipmentForm);
  equipmentModal?.addEventListener("click", event => {
    if (event.target === equipmentModal) closeEquipmentForm();
  });

  equipmentForm?.addEventListener("submit", async event => {
    event.preventDefault();
    const existingId = byId("equipmentId").value;
    if (!existingId && !isPro() && equipmentProfiles.length >= MAX_FREE_EQUIPMENT) {
      closeEquipmentForm();
      onRequirePro?.("Multiple Equipment Profiles");
      return;
    }

    try {
      const existing = equipmentProfiles.find(profile => profile.id === existingId);
      const profile = createEquipmentProfile({
        id: existingId || undefined,
        nickname: byId("equipmentNickname").value,
        equipmentType: byId("equipmentType").value,
        make: byId("equipmentMake").value,
        model: byId("equipmentModel").value,
        year: byId("equipmentYear").value,
        engineModel: byId("equipmentEngineModel").value,
        carburetorModel: byId("equipmentCarburetorModel").value,
        serialNumber: byId("equipmentSerialNumber").value,
        intakeConditionNotes: byId("equipmentConditionNotes").value,
        photos: await attachPhotos(byId("equipmentIntakePhotos"), "intake", existing?.photos || [], setStatus),
        createdAt: existing?.createdAt
      });
      await saveRecord("equipmentProfiles", profile);
      if (linkingLegacyRecordId) {
        const legacyRecord = serviceRecords.find(record => record.id === linkingLegacyRecordId);
        if (legacyRecord) {
          await saveRecord("serviceRecords", { ...legacyRecord, equipmentId: profile.id, updatedAt: new Date().toISOString() });
        }
      }
      closeEquipmentForm();
      await refresh();
      setStatus(existing ? "Equipment profile updated." : "Equipment profile saved on this device.");
    } catch (error) {
      setStatus(error.message || "Could not save this equipment profile.", true);
    }
  });

  equipmentList?.addEventListener("click", event => {
    const button = event.target.closest("[data-equipment-action]");
    if (!button) return;
    const profile = equipmentProfiles.find(item => item.id === button.dataset.equipmentId);
    if (!profile) return;
    if (button.dataset.equipmentAction === "diagnose") {
      selectedEquipmentId = profile.id;
      onDiagnose?.(profile.id);
    }
  });

  serviceForm?.addEventListener("submit", async event => {
    event.preventDefault();
    try {
      const serviceDate = byId("serviceOccurredAt").value;
      const existingId = byId("serviceRecordId").value;
      const existing = serviceRecords.find(record => record.id === existingId);
      const record = createServiceRecord({
        id: existingId || undefined,
        createdAt: existing?.createdAt,
        equipmentId: byId("serviceEquipment").value || null,
        occurredAt: serviceDate ? new Date(`${serviceDate}T12:00:00`).toISOString() : new Date().toISOString(),
        status: byId("serviceStatus").value,
        nextStep: byId("serviceNextStep").value,
        customerComplaint: byId("serviceComplaint").value,
        checksPerformed: splitLines(byId("serviceChecks").value),
        confirmedFinding: byId("serviceFinding").value,
        workPerformed: byId("serviceWork").value,
        partsReplaced: splitLines(byId("serviceParts").value),
        testResults: splitLines(byId("serviceTests").value),
        outcome: byId("serviceOutcome").value,
        outcomeVerified: byId("serviceOutcomeVerified").checked,
        verifiedBy: byId("serviceVerifiedBy").value,
        photos: await attachPhotos(byId("servicePhotos"), byId("servicePhotosCategory").value, existing?.photos || [], setStatus)
      });
      await saveRecord("serviceRecords", record);
      serviceForm.reset();
      byId("serviceOccurredAt").value = new Date().toISOString().slice(0, 10);
      byId("serviceRecordId").value = "";
      byId("serviceStatus").value = "in-progress";
      byId("serviceTests").value = "";
      byId("serviceOutcomeVerified").checked = false;
      byId("serviceVerifiedBy").value = "";
      byId("servicePhotos").value = "";
      byId("saveServiceRecordBtn").textContent = "Save repair progress";
      byId("cancelServiceEditBtn").hidden = true;
      await refresh();
      setStatus(record.status === "completed"
        ? "Completed service record saved on this device."
        : "Repair progress saved. You can move on and resume this job later.");
    } catch (error) {
      setStatus(error.message || "Could not save this service record.", true);
    }
  });

  byId("cancelServiceEditBtn")?.addEventListener("click", () => {
    serviceForm?.reset();
    byId("serviceRecordId").value = "";
    byId("serviceOccurredAt").value = new Date().toISOString().slice(0, 10);
    byId("serviceStatus").value = "in-progress";
    byId("serviceTests").value = "";
    byId("serviceOutcomeVerified").checked = false;
    byId("serviceVerifiedBy").value = "";
    byId("servicePhotos").value = "";
    byId("saveServiceRecordBtn").textContent = "Save repair progress";
    byId("cancelServiceEditBtn").hidden = true;
  });

  historySearch?.addEventListener("input", renderHistory);
  repairKnowledgeSearch?.addEventListener("input", renderVerifiedRepairKnowledge);
  historySearchUpgrade?.addEventListener("click", () => onRequirePro?.("Searchable Machine History"));
  historySearch?.addEventListener("focus", () => {
    if (!isPro()) onRequirePro?.("Searchable Machine History");
  });
  byId("referenceEquipment")?.addEventListener("change", renderReferences);

  referenceForm?.addEventListener("submit", async event => {
    event.preventDefault();
    try {
      const reference = createTechnicalReference({
        make: byId("referenceMake").value,
        model: byId("referenceModel").value,
        engineModel: byId("referenceEngineModel").value,
        carburetorModel: byId("referenceCarburetorModel").value,
        referenceType: byId("referenceType").value,
        specificationKey: byId("referenceSpecificationKey").value,
        numericValue: byId("referenceNumericValue").value,
        unit: byId("referenceUnit").value,
        title: byId("referenceTitle").value,
        content: byId("referenceContent").value,
        sourceTitle: byId("referenceSourceTitle").value,
        sourceLocation: byId("referenceSourceLocation").value,
        sourceUrl: byId("referenceSourceUrl").value,
        reviewedBy: byId("referenceReviewedBy").value,
        reviewStatus: byId("referenceVerified").checked ? "verified" : "draft"
      });
      await saveRecord("technicalReferences", reference);
      referenceForm.reset();
      await refresh();
      setStatus(reference.reviewStatus === "verified"
        ? "Verified exact-model reference saved."
        : "Draft reference saved. Drafts are not shown as instructions.");
    } catch (error) {
      setStatus(error.message || "Could not save this technical reference.", true);
    }
  });

  byId("exportAppBackup")?.addEventListener("click", async () => {
    try {
      const file = new Blob([await exportAppBackup()], { type: "application/json" });
      const url = URL.createObjectURL(file);
      const link = document.createElement("a");
      link.href = url;
      link.download = "2stroke-tech-assistant-backup.json";
      link.click();
      window.setTimeout(() => URL.revokeObjectURL(url), 0);
      setStatus("Equipment and repair history backup downloaded.");
    } catch (error) {
      setStatus(error.message || "Could not create a backup.", true);
    }
  });

  byId("restoreAppBackup")?.addEventListener("click", () => byId("restoreBackupFile")?.click());
  byId("restoreBackupFile")?.addEventListener("change", async event => {
    const file = event.target.files?.[0];
    if (!file) return;
    try {
      const result = await restoreAppBackup(JSON.parse(await file.text()));
      event.target.value = "";
      await refresh();
      setStatus(`${result.added} new record${result.added === 1 ? "" : "s"} restored. Existing records were kept.`);
    } catch (error) {
      setStatus(error.message || "Could not restore that backup.", true);
    }
  });

  if (byId("serviceOccurredAt")) {
    byId("serviceOccurredAt").value = new Date().toISOString().slice(0, 10);
  }
  window.addEventListener("research-records-updated", () => { void refresh(); });

  return {
    refresh,
    getEquipment: () => equipmentProfiles,
    getVerifiedCompressionMinimum: equipmentId => {
      const equipment = equipmentProfiles.find(profile => profile.id === equipmentId);
      if (!equipment) return null;
      const reference = technicalReferences.find(item =>
        item.specificationKey === "compression-minimum" &&
        item.unit.toLocaleLowerCase() === "psi" &&
        Number.isFinite(item.numericValue) &&
        isReferenceVerifiedForEquipment(item, equipment)
      );
      if (reference) return reference.numericValue;
      const claim = getVerifiedResearchClaims(equipmentId).find(item =>
        item.specificationKey === "compression-minimum" && item.unit.toLocaleLowerCase() === "psi" && Number.isFinite(item.numericValue)
      );
      return claim?.numericValue ?? null;
    },
    getVerifiedReferencesForEquipment: equipmentId => {
      const equipment = equipmentProfiles.find(profile => profile.id === equipmentId);
      if (!equipment) return [];
      const established = technicalReferences.filter(reference => isReferenceVerifiedForEquipment(reference, equipment));
      const research = getVerifiedResearchClaims(equipmentId)
        .filter(claim => ["specification", "manual", "failure"].includes(claim.claimType))
        .map(claim => {
          const source = researchSources.find(item => claim.sourceIds.includes(item.id));
          return {
            id: claim.id,
            content: [claim.statement, claim.details].filter(Boolean).join(" "),
            sourceTitle: source?.title || "Research source",
            sourceLocation: source?.sourceLocation || "Location not recorded",
            reviewedBy: claim.reviewer
          };
        });
      return [...established, ...research];
    },
    getSelectedEquipmentId: () => selectedEquipmentId,
    setSelectedEquipmentId: id => {
      selectedEquipmentId = equipmentProfiles.some(profile => profile.id === id) ? id : null;
      renderServiceFormOptions();
    },
    saveDiagnosticSession: async record => {
      const session = record;
      await saveRecord("diagnosticSessions", session);
      await refresh();
      return session;
    },
    linkSessionToNewEquipment: async (sessionId, equipmentId) => {
      const session = diagnosticSessions.find(item => item.id === sessionId);
      if (!session) return;
      await saveRecord("diagnosticSessions", { ...session, equipmentId, updatedAt: new Date().toISOString() });
      await refresh();
    },
    openEquipmentForm,
    setStatus
  };
}
