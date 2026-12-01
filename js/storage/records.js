export const APP_RECORD_STORES = [
  "equipmentProfiles",
  "diagnosticSessions",
  "serviceRecords",
  "technicalReferences",
  "appMeta"
];

export const BACKUP_FORMAT_VERSION = 1;

function createId(prefix) {
  const randomId = globalThis.crypto?.randomUUID?.();
  return `${prefix}-${randomId || `${Date.now().toString(36)}-${Math.random().toString(36).slice(2)}`}`;
}

function requiredText(value, label) {
  const normalized = typeof value === "string" ? value.trim() : "";
  if (!normalized) throw new Error(`${label} is required.`);
  return normalized;
}

export function normalizeEquipmentText(value) {
  return String(value || "").trim().toLocaleLowerCase().replace(/\s+/g, " ");
}

export function createEquipmentProfile(input, now = new Date().toISOString()) {
  return {
    id: input.id || createId("equipment"),
    nickname: requiredText(input.nickname, "Equipment name"),
    equipmentType: requiredText(input.equipmentType, "Equipment type"),
    make: String(input.make || "").trim(),
    model: String(input.model || "").trim(),
    year: String(input.year || "").trim(),
    engineModel: String(input.engineModel || "").trim(),
    carburetorModel: String(input.carburetorModel || "").trim(),
    serialNumber: String(input.serialNumber || "").trim(),
    createdAt: input.createdAt || now,
    updatedAt: now
  };
}

export function createDiagnosticSession(input, now = new Date().toISOString()) {
  return {
    id: input.id || createId("diagnosis"),
    equipmentId: input.equipmentId || null,
    startedAt: input.startedAt || now,
    completedAt: input.completedAt || now,
    customerComplaint: String(input.customerComplaint || "").trim(),
    startingSymptom: String(input.startingSymptom || "").trim(),
    answers: Array.isArray(input.answers) ? input.answers : [],
    measurements: Array.isArray(input.measurements) ? input.measurements : [],
    priorWork: Array.isArray(input.priorWork) ? input.priorWork : [],
    suggestedCause: String(input.suggestedCause || "").trim(),
    suggestedChecks: Array.isArray(input.suggestedChecks) ? input.suggestedChecks : [],
    confirmedFinding: String(input.confirmedFinding || "").trim(),
    outcome: String(input.outcome || "in-progress").trim(),
    sourceReferenceIds: Array.isArray(input.sourceReferenceIds)
      ? input.sourceReferenceIds
      : [],
    createdAt: now,
    updatedAt: now
  };
}

export function createServiceRecord(input, now = new Date().toISOString()) {
  return {
    id: input.id || createId("service"),
    equipmentId: input.equipmentId || null,
    diagnosticSessionId: input.diagnosticSessionId || null,
    occurredAt: input.occurredAt || now,
    status: ["in-progress", "waiting-for-parts", "ready-to-test", "completed"].includes(input.status)
      ? input.status
      : "in-progress",
    nextStep: String(input.nextStep || "").trim(),
    customerComplaint: String(input.customerComplaint || "").trim(),
    checksPerformed: Array.isArray(input.checksPerformed) ? input.checksPerformed : [],
    confirmedFinding: String(input.confirmedFinding || "").trim(),
    workPerformed: String(input.workPerformed || "").trim(),
    partsReplaced: Array.isArray(input.partsReplaced) ? input.partsReplaced : [],
    outcome: String(input.outcome || "").trim(),
    notes: String(input.notes || "").trim(),
    legacyMachineLabel: String(input.legacyMachineLabel || "").trim(),
    legacyDate: String(input.legacyDate || "").trim(),
    legacyImported: Boolean(input.legacyImported),
    createdAt: input.createdAt || now,
    updatedAt: now
  };
}

export function createTechnicalReference(input, now = new Date().toISOString()) {
  const make = String(input.make || "").trim();
  const model = String(input.model || "").trim();
  const sourceTitle = String(input.sourceTitle || "").trim();
  const sourceLocation = String(input.sourceLocation || "").trim();
  const reviewedBy = String(input.reviewedBy || "").trim();
  const specificationKey = String(input.specificationKey || "").trim();
  const rawNumericValue = input.numericValue;
  const numericValue = rawNumericValue === "" || rawNumericValue === null || rawNumericValue === undefined
    ? null
    : Number(rawNumericValue);
  const unit = String(input.unit || "").trim();
  if (numericValue !== null && !Number.isFinite(numericValue)) {
    throw new Error("Enter a valid numeric value for this reference.");
  }
  if (specificationKey === "compression-minimum" && (
    numericValue === null || numericValue <= 0 || unit.toLocaleLowerCase() !== "psi"
  )) {
    throw new Error("A compression minimum needs a positive PSI value.");
  }
  const canVerify = Boolean(
    make && model && sourceTitle && sourceLocation && reviewedBy &&
    (!specificationKey || (numericValue !== null && unit))
  );

  return {
    id: input.id || createId("reference"),
    make,
    model,
    engineModel: String(input.engineModel || "").trim(),
    carburetorModel: String(input.carburetorModel || "").trim(),
    referenceType: requiredText(input.referenceType, "Reference type"),
    specificationKey,
    numericValue,
    unit,
    title: requiredText(input.title, "Reference title"),
    content: requiredText(input.content, "Reference details"),
    sourceTitle,
    sourceLocation,
    sourceUrl: String(input.sourceUrl || "").trim(),
    reviewedBy,
    reviewStatus: canVerify && input.reviewStatus === "verified" ? "verified" : "draft",
    verifiedAt: canVerify && input.reviewStatus === "verified" ? (input.verifiedAt || now) : "",
    createdAt: input.createdAt || now,
    updatedAt: now
  };
}

export function isReferenceVerifiedForEquipment(reference, equipment) {
  if (!reference || !equipment || reference.reviewStatus !== "verified") return false;
  if (!reference.sourceTitle || !reference.sourceLocation || !reference.reviewedBy) return false;
  if (!equipment.make || !equipment.model) return false;

  const exactTextMatches = (left, right) =>
    normalizeEquipmentText(left) === normalizeEquipmentText(right);

  return exactTextMatches(reference.make, equipment.make) &&
    exactTextMatches(reference.model, equipment.model) &&
    (!reference.engineModel || exactTextMatches(reference.engineModel, equipment.engineModel)) &&
    (!reference.carburetorModel || exactTextMatches(reference.carburetorModel, equipment.carburetorModel));
}

export function findLegacyEquipmentMatches(record, equipmentProfiles) {
  const legacyName = normalizeEquipmentText(record.legacyMachineLabel);
  if (!legacyName) return [];

  return equipmentProfiles.filter(profile => [
    profile.nickname,
    [profile.make, profile.model].filter(Boolean).join(" "),
    profile.model
  ].some(candidate => normalizeEquipmentText(candidate) === legacyName));
}

function stableHash(value) {
  let hash = 2166136261;
  for (let index = 0; index < value.length; index += 1) {
    hash ^= value.charCodeAt(index);
    hash = Math.imul(hash, 16777619);
  }
  return (hash >>> 0).toString(36);
}

export function convertLegacyServiceLogs(logs, migratedAt = new Date().toISOString()) {
  if (!Array.isArray(logs)) throw new Error("Saved service logs must be a list.");

  return logs.map((entry, index) => {
    const legacyDate = String(entry?.date || "");
    const parsedDate = legacyDate ? Date.parse(legacyDate) : NaN;
    const occurredAt = Number.isFinite(parsedDate)
      ? new Date(parsedDate).toISOString()
      : migratedAt;
    const machine = String(entry?.machine || "").trim() || "Unidentified equipment";
    const notes = String(entry?.notes || "").trim();
    const raw = JSON.stringify({ index, machine, notes, legacyDate });

    return createServiceRecord({
      id: `legacy-${stableHash(raw)}`,
      equipmentId: null,
      occurredAt,
      notes,
      legacyMachineLabel: machine,
      legacyDate,
      legacyOriginal: entry && typeof entry === "object" ? structuredClone(entry) : entry,
      legacyImported: true,
      status: "completed",
      createdAt: occurredAt
    }, migratedAt);
  });
}

export function validateAppBackup(backup) {
  if (!backup || backup.app !== "2-Stroke Tech Assistant") {
    throw new Error("This file is not a 2-Stroke Tech Assistant backup.");
  }
  if (backup.formatVersion !== BACKUP_FORMAT_VERSION) {
    throw new Error("This backup version is not supported by this app.");
  }
  if (!backup.records || typeof backup.records !== "object") {
    throw new Error("The backup is missing its saved records.");
  }

  for (const storeName of APP_RECORD_STORES) {
    if (!Array.isArray(backup.records[storeName])) {
      throw new Error(`The backup is missing the ${storeName} record list.`);
    }
    if (backup.records[storeName].some(record => !record || typeof record.id !== "string")) {
      throw new Error(`The ${storeName} list contains an invalid record.`);
    }
  }
  return backup;
}
