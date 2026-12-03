export const APP_RECORD_STORES = [
  "equipmentProfiles",
  "diagnosticSessions",
  "serviceRecords",
  "technicalReferences",
  "researchSources",
  "researchClaims",
  "appMeta"
];

export const BACKUP_FORMAT_VERSION = 2;
export const LEGACY_BACKUP_FORMAT_VERSION = 1;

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
    intakeConditionNotes: String(input.intakeConditionNotes || "").trim(),
    photos: Array.isArray(input.photos) ? input.photos : [],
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
    technicianObservations: String(input.technicianObservations || "").trim(),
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
    photos: Array.isArray(input.photos) ? input.photos : [],
    createdAt: now,
    updatedAt: now
  };
}

export function createServiceRecord(input, now = new Date().toISOString()) {
  const verifiedBy = String(input.verifiedBy || "").trim();
  const outcome = String(input.outcome || "").trim();
  const confirmedFinding = String(input.confirmedFinding || "").trim();
  const testResults = Array.isArray(input.testResults) ? input.testResults : [];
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
    confirmedFinding,
    workPerformed: String(input.workPerformed || "").trim(),
    partsReplaced: Array.isArray(input.partsReplaced) ? input.partsReplaced : [],
    testResults,
    outcome,
    outcomeVerified: Boolean(input.outcomeVerified && verifiedBy && outcome && confirmedFinding && testResults.length && input.status === "completed"),
    verifiedBy,
    photos: Array.isArray(input.photos) ? input.photos : [],
    notes: String(input.notes || "").trim(),
    legacyMachineLabel: String(input.legacyMachineLabel || "").trim(),
    legacyDate: String(input.legacyDate || "").trim(),
    legacyImported: Boolean(input.legacyImported),
    createdAt: input.createdAt || now,
    updatedAt: now
  };
}

export function searchVerifiedRepairKnowledge(serviceRecords, equipmentProfiles, query = "", equipment = null) {
  const terms = normalizeEquipmentText(query).split(/\s+/).filter(Boolean);
  const profiles = new Map(equipmentProfiles.map(profile => [profile.id, profile]));
  const normalized = value => normalizeEquipmentText(value);
  return serviceRecords.filter(record => {
    if (!record.outcomeVerified || !record.verifiedBy || !record.confirmedFinding || !record.testResults?.length ||
      !record.outcome || record.status !== "completed") return false;
    const profile = profiles.get(record.equipmentId);
    if (!profile?.make || !profile?.model) return false;
    if (equipment && (normalized(profile.make) !== normalized(equipment.make) || normalized(profile.model) !== normalized(equipment.model))) return false;
    const searchable = normalized([
      profile.make, profile.model, profile.engineModel, record.customerComplaint,
      record.confirmedFinding, record.workPerformed, (record.partsReplaced || []).join(" "),
      (record.testResults || []).join(" "), record.outcome
    ].join(" "));
    return terms.every(term => searchable.includes(term));
  }).map(record => ({ record, equipment: profiles.get(record.equipmentId) }));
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

const RESEARCH_CLAIM_TYPES = ["equipment", "specification", "manual", "part", "fitment", "shared-component", "failure", "market-signal", "other"];

export function createResearchSource(input, now = new Date().toISOString()) {
  return {
    id: input.id || createId("source"),
    sourceType: requiredText(input.sourceType, "Source type"),
    title: requiredText(input.title, "Source title"),
    publisher: String(input.publisher || "").trim(),
    url: String(input.url || "").trim(),
    sourceLocation: String(input.sourceLocation || "").trim(),
    publicationDate: String(input.publicationDate || "").trim(),
    accessedAt: input.accessedAt || now,
    market: String(input.market || "US").trim(),
    rightsNotes: String(input.rightsNotes || "").trim(),
    notes: String(input.notes || "").trim(),
    createdAt: input.createdAt || now,
    updatedAt: now
  };
}

export function createResearchClaim(input, now = new Date().toISOString()) {
  const claimType = requiredText(input.claimType, "Claim type");
  if (!RESEARCH_CLAIM_TYPES.includes(claimType)) throw new Error("Choose a supported research claim type.");
  const reviewStatus = ["draft", "verified", "rejected"].includes(input.reviewStatus) ? input.reviewStatus : "draft";
  const confidence = Number(input.confidence ?? 0);
  if (!Number.isFinite(confidence) || confidence < 0 || confidence > 100) {
    throw new Error("Confidence must be between 0 and 100.");
  }
  const sources = Array.isArray(input.sourceIds) ? [...new Set(input.sourceIds.filter(Boolean))] : [];
  const reviewer = String(input.reviewer || "").trim();
  const statement = requiredText(input.statement, "Claim");
  const specificationKey = String(input.specificationKey || "").trim();
  const rawNumericValue = input.numericValue;
  const numericValue = rawNumericValue === "" || rawNumericValue === null || rawNumericValue === undefined ? null : Number(rawNumericValue);
  const unit = String(input.unit || "").trim();
  if (numericValue !== null && !Number.isFinite(numericValue)) throw new Error("Enter a valid numeric value for this claim.");
  if (specificationKey === "compression-minimum" && (numericValue === null || numericValue <= 0 || unit.toLocaleLowerCase() !== "psi")) {
    throw new Error("A compression minimum needs a positive PSI value.");
  }
  if (reviewStatus === "verified" && (!sources.length || !reviewer)) {
    throw new Error("A verified claim needs at least one source and a named reviewer.");
  }
  return {
    id: input.id || createId("claim"),
    claimType,
    make: String(input.make || "").trim(),
    model: String(input.model || "").trim(),
    modelYear: String(input.modelYear || "").trim(),
    serialApplicability: String(input.serialApplicability || "").trim(),
    subject: String(input.subject || "").trim(),
    statement,
    details: String(input.details || "").trim(),
    relatedPartNumber: String(input.relatedPartNumber || "").trim(),
    relatedModel: String(input.relatedModel || "").trim(),
    specificationKey,
    numericValue,
    unit,
    metric: String(input.metric || "").trim(),
    metricValue: String(input.metricValue || "").trim(),
    timePeriod: String(input.timePeriod || "").trim(),
    geography: String(input.geography || "US").trim(),
    sourceIds: sources,
    confidence,
    reviewStatus,
    reviewer,
    reviewedAt: reviewStatus === "verified" ? (input.reviewedAt || now) : "",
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
  if (![LEGACY_BACKUP_FORMAT_VERSION, BACKUP_FORMAT_VERSION].includes(backup.formatVersion)) {
    throw new Error("This backup version is not supported by this app.");
  }
  if (!backup.records || typeof backup.records !== "object") {
    throw new Error("The backup is missing its saved records.");
  }

  for (const storeName of APP_RECORD_STORES) {
    if (!Array.isArray(backup.records[storeName]) && !(backup.formatVersion === LEGACY_BACKUP_FORMAT_VERSION && ["researchSources", "researchClaims"].includes(storeName))) {
      throw new Error(`The backup is missing the ${storeName} record list.`);
    }
    if (Array.isArray(backup.records[storeName]) && backup.records[storeName].some(record => !record || typeof record.id !== "string")) {
      throw new Error(`The ${storeName} list contains an invalid record.`);
    }
  }
  if (backup.formatVersion === LEGACY_BACKUP_FORMAT_VERSION) {
    backup.records.researchSources ||= [];
    backup.records.researchClaims ||= [];
  }
  return backup;
}
