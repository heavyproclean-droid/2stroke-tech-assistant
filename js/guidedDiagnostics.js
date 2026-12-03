import { createDiagnosticSession } from "./storage/records.js";
import { preparePhotos } from "./storage/photos.js";

function addText(parent, tag, className, value) {
  const element = document.createElement(tag);
  if (className) element.className = className;
  element.textContent = value;
  parent.appendChild(element);
  return element;
}

function addList(parent, title, values) {
  if (!values?.length) return;
  addText(parent, "h4", "", title);
  const list = document.createElement("ul");
  values.forEach(value => addText(list, "li", "", value));
  parent.appendChild(list);
}

export function initializeGuidedDiagnostics({
  getEquipmentId,
  getVerifiedReferences,
  saveSession,
  onSaved
}) {
  const beginButton = document.getElementById("beginGuidedDiagnosis");
  const symptomSelect = document.getElementById("symptom");
  const complaintInput = document.getElementById("customerComplaint");
  const observationsInput = document.getElementById("diagnosticObservations");
  const questions = document.getElementById("questions");
  const result = document.getElementById("diagnosticResult");
  const status = document.getElementById("guidedDiagnosisStatus");
  const photoInput = document.getElementById("diagnosticPhotos");

  if (!beginButton || !symptomSelect || !questions || !result) return;

  let currentRun = null;
  const symptomMap = {
    nostart: "no_start_spark",
    dies: "starts_dies_idle",
    nospark: "ignition_failure",
    overheat: "overheat_cooling",
    bogging: "bog_wot_filter",
    smoke: "smoke_mix",
    unsure: "not_sure_start",
    engineNoise: "engine_noise_triage",
    runsOther: "runs_other_triage"
  };

  const saveRun = async ({ node = null, outcome = "incomplete" } = {}) => {
    if (!currentRun || currentRun.saved) return;
    const equipmentId = getEquipmentId?.() || null;
    const references = getVerifiedReferences?.(equipmentId) || [];
    let photos;
    try {
      photos = await preparePhotos(photoInput?.files, "diagnosis");
    } catch (error) {
      photos = [];
      if (status) status.textContent = `${error.message || "Photos could not be attached."} The diagnosis will still be saved.`;
    }
    currentRun.saved = true;
    const session = createDiagnosticSession({
      equipmentId,
      startedAt: currentRun.startedAt,
      customerComplaint: currentRun.customerComplaint,
      technicianObservations: currentRun.technicianObservations,
      startingSymptom: currentRun.startingSymptom,
      answers: currentRun.answers,
      suggestedCause: node?.diagnosis || "",
      suggestedChecks: node?.repairs || [],
      outcome: node ? "needs-verification" : outcome,
      sourceReferenceIds: references.map(reference => reference.id),
      photos
    });

    try {
      await saveSession?.(session);
      if (photoInput) photoInput.value = "";
      if (status) status.textContent = "Diagnosis saved on this device.";
      onSaved?.(session);
      return session;
    } catch (error) {
      currentRun.saved = false;
      if (status) status.textContent = error.message || "Could not save this diagnosis. It is still visible above.";
      return null;
    }
  };

  const showResult = async node => {
    questions.replaceChildren();
    result.replaceChildren();
    addText(result, "h3", "", node.diagnosis || "Next steps");
    addText(result, "p", "diagnostic-caveat", "Possible cause based on these answers. Confirm the finding and use the equipment maker’s service procedure before replacing parts or making adjustments.");
    addList(result, "Checks to make next", node.repairs || []);
    addList(result, "Tools", node.tools?.length ? node.tools : ["No special tool is listed for this observation. Check the model manual before disassembly."]);
    addList(result, "Safety", node.safety || ["Stop the engine before inspection. Let hot parts cool and keep fuel away from ignition sources."]);

    const equipmentId = getEquipmentId?.() || null;
    const references = getVerifiedReferences?.(equipmentId) || [];
    references.forEach(reference => {
      const card = document.createElement("article");
      card.className = "reference-card verified-reference";
      addText(card, "h4", "", `Verified model reference: ${reference.title}`);
      addText(card, "p", "", `${reference.content} Source: ${reference.sourceTitle}, ${reference.sourceLocation}. Reviewed by ${reference.reviewedBy}.`);
      result.appendChild(card);
    });

    if (!references.length) {
      addText(result, "p", "knowledge-note", "General guidance only. No verified exact-model reference is attached to this machine.");
    }

    const saved = await saveRun({ node });
    if (saved) addText(result, "p", "record-date", "This suggestion was saved in machine history. It is not a confirmed diagnosis until the repair outcome is recorded.");
  };

  const showQuestion = nodeId => {
    const node = window.diagnosticTree?.[nodeId];
    if (!node) return;
    questions.replaceChildren();
    result.replaceChildren();

    if (node.diagnosis) {
      void showResult(node);
      return;
    }

    addText(questions, "h3", "guided-question-title", node.question);
    addText(questions, "p", "knowledge-note", node.why || "Choose the answer that matches what you observed. The next step depends on this check.");
    addList(questions, "Tools for this check", node.tools || ["No special tool is listed for this observation."]);
    addList(questions, "Safety", node.safety || ["Keep the engine off while inspecting it; let hot parts cool."]);

    (node.options || []).forEach(option => {
      const answer = document.createElement("button");
      answer.type = "button";
      answer.className = "diagnostic-answer";
      answer.textContent = option.text;
      answer.addEventListener("click", () => {
        currentRun.answers.push({ question: node.question, answer: option.text });
        currentRun.nodeStack.push(option.next);
        showQuestion(option.next);
      });
      questions.appendChild(answer);
    });

    const controls = document.createElement("div");
    controls.className = "guided-question-controls";
    if (currentRun.nodeStack.length > 1) {
      const backButton = document.createElement("button");
      backButton.type = "button";
      backButton.className = "quiet-action";
      backButton.textContent = "Back";
      backButton.addEventListener("click", () => {
        currentRun.nodeStack.pop();
        currentRun.answers.pop();
        showQuestion(currentRun.nodeStack.at(-1));
      });
      controls.appendChild(backButton);
    }

    const unsureButton = document.createElement("button");
    unsureButton.type = "button";
    unsureButton.className = "quiet-action unsure-answer";
    unsureButton.textContent = "I’m not sure yet";
    unsureButton.addEventListener("click", () => {
      const help = document.createElement("div");
      help.className = "unknown-answer-panel diagnostic-caveat";
      addText(help, "p", "", "No problem. Don’t guess. Save what you know, then return after checking the model label or the service information. This unknown answer will not be treated as yes or no.");
      const saveButton = document.createElement("button");
      saveButton.type = "button";
      saveButton.textContent = "Save what I know";
      saveButton.addEventListener("click", async () => {
        currentRun.answers.push({ question: node.question, answer: "Not sure yet" });
        const saved = await saveRun({ outcome: "incomplete" });
        if (saved) addText(result, "p", "record-date", "Partial diagnosis saved. No cause was inferred from the unknown answer.");
      });
      help.appendChild(saveButton);
      questions.appendChild(help);
    });
    controls.appendChild(unsureButton);
    questions.appendChild(controls);
  };

  beginButton.addEventListener("click", () => {
    const symptom = symptomSelect.value;
    if (!symptom) {
      symptomSelect.focus();
      if (status) status.textContent = "Choose a symptom or select “Not sure yet” to begin.";
      return;
    }
    const startingNode = symptomMap[symptom];
    if (!startingNode) {
      if (status) status.textContent = "That symptom is not available yet.";
      return;
    }

    currentRun = {
      startedAt: new Date().toISOString(),
      customerComplaint: complaintInput?.value.trim() || "",
      technicianObservations: observationsInput?.value.trim() || "",
      startingSymptom: symptom,
      answers: [],
      nodeStack: [startingNode],
      saved: false
    };
    if (photoInput) photoInput.value = "";
    if (status) status.textContent = "Answer what you can. Choose “I’m not sure yet” instead of guessing.";
    showQuestion(startingNode);
  });
}
