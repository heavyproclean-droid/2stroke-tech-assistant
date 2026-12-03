import assert from "node:assert/strict";
import test from "node:test";
import {
  convertLegacyServiceLogs,
  createDiagnosticSession,
  createEquipmentProfile,
  createServiceRecord,
  createTechnicalReference,
  findLegacyEquipmentMatches,
  isReferenceVerifiedForEquipment,
  searchVerifiedRepairKnowledge,
  validateAppBackup
} from "../js/storage/records.js";

test("equipment profiles retain separate machine identity and optional model details", () => {
  const profile = createEquipmentProfile({ nickname: "Backpack blower", equipmentType: "Blower", make: "RedMax" });
  assert.equal(profile.nickname, "Backpack blower");
  assert.equal(profile.make, "RedMax");
  assert.equal(profile.model, "");
  assert.throws(() => createEquipmentProfile({ equipmentType: "Blower" }), /Equipment name/);
});

test("legacy logs are preserved with stable ids and remain unassigned pending review", () => {
  const logs = [{ machine: "EBZ8500", notes: "Customer says dies hot", date: "2026-01-02" }];
  const first = convertLegacyServiceLogs(logs, "2026-01-03T00:00:00Z");
  const second = convertLegacyServiceLogs(logs, "2026-02-03T00:00:00Z");
  assert.equal(first[0].id, second[0].id);
  assert.equal(first[0].legacyMachineLabel, "EBZ8500");
  assert.equal(first[0].notes, "Customer says dies hot");
  assert.equal(first[0].equipmentId, null);
  assert.equal(findLegacyEquipmentMatches(first[0], [createEquipmentProfile({ nickname: "EBZ8500", equipmentType: "Blower" })]).length, 1);
});

test("service records retain paused job status and next step for later resume", () => {
  const waiting = createServiceRecord({
    equipmentId: "equipment-1",
    status: "waiting-for-parts",
    nextStep: "Install carburetor kit and test hot restart",
    partsReplaced: ["Carburetor kit"]
  });
  assert.equal(waiting.status, "waiting-for-parts");
  assert.equal(waiting.nextStep, "Install carburetor kit and test hot restart");
  const finished = createServiceRecord({ ...waiting, status: "completed", outcome: "Started and ran normally" });
  assert.equal(finished.id, waiting.id);
  assert.equal(finished.status, "completed");
  assert.equal(finished.nextStep, waiting.nextStep);
  assert.equal(createServiceRecord({ status: "unknown-status" }).status, "in-progress");
});

test("verified repair knowledge includes only complete, tested, named outcomes", () => {
  const equipment = createEquipmentProfile({ id: "unit-1", nickname: "Blower", equipmentType: "Blower", make: "RedMax", model: "EBZ9000" });
  const verified = createServiceRecord({
    equipmentId: equipment.id, status: "completed", customerComplaint: "Dies at idle",
    confirmedFinding: "Cracked fuel line", partsReplaced: ["Fuel line"], testResults: ["Hot restart passed"],
    outcome: "Idled and restarted normally", outcomeVerified: true, verifiedBy: "Shop tech"
  });
  const unverified = createServiceRecord({ ...verified, id: "draft", outcomeVerified: false });
  assert.equal(searchVerifiedRepairKnowledge([verified, unverified], [equipment], "fuel line").length, 1);
  assert.equal(searchVerifiedRepairKnowledge([verified], [equipment], "hot restart")[0].record.id, verified.id);
  assert.equal(searchVerifiedRepairKnowledge([verified], [equipment], "", { ...equipment, model: "EBZ8500" }).length, 0);
  assert.equal(createServiceRecord({ ...verified, testResults: [], outcomeVerified: true }).outcomeVerified, false);
});

test("unit intake, diagnostic and repair records retain optional photos and condition details", () => {
  const photos = [{ id: "photo-1", category: "before", dataUrl: "data:image/jpeg;base64,AA==" }];
  const equipment = createEquipmentProfile({ nickname: "Unit", equipmentType: "Blower", intakeConditionNotes: "Scuffed housing", photos });
  const diagnosis = createDiagnosticSession({ photos });
  const repair = createServiceRecord({ photos });
  assert.equal(equipment.intakeConditionNotes, "Scuffed housing");
  assert.deepEqual(equipment.photos, photos);
  assert.deepEqual(diagnosis.photos, photos);
  assert.deepEqual(repair.photos, photos);
});

test("diagnostic sessions preserve prior work as reported context", () => {
  const priorWork = [{ system: "recoil-starter", description: "Customer replaced recoil", source: "customer-report", outcome: "unchanged", date: "last week" }];
  const session = createDiagnosticSession({ priorWork });
  assert.deepEqual(session.priorWork, priorWork);
});

test("diagnostic sessions preserve technician observations without interpreting them", () => {
  const observations = "Compression: 150 PSI; heavy carbon visible in exhaust port.";
  const session = createDiagnosticSession({ technicianObservations: observations });
  assert.equal(session.technicianObservations, observations);
  assert.equal(createDiagnosticSession({}).technicianObservations, "");
});

test("only exact, sourced, reviewed model references are applicable", () => {
  const equipment = createEquipmentProfile({ nickname: "Shop blower", equipmentType: "Blower", make: "RedMax", model: "EBZ8500" });
  const reference = createTechnicalReference({
    make: "RedMax", model: "EBZ8500", referenceType: "Specification", specificationKey: "compression-minimum",
    numericValue: "100", unit: "PSI", title: "Compression minimum", content: "Verified service-manual minimum.",
    sourceTitle: "Service manual", sourceLocation: "Section 3, page 12", reviewedBy: "Shop technician", reviewStatus: "verified"
  });
  assert.equal(isReferenceVerifiedForEquipment(reference, equipment), true);
  assert.equal(isReferenceVerifiedForEquipment(reference, { ...equipment, model: "EBZ8500RH" }), false);
  assert.equal(isReferenceVerifiedForEquipment({ ...reference, reviewStatus: "draft" }, equipment), false);
  assert.throws(() => createTechnicalReference({ ...reference, numericValue: "not a number" }), /numeric value/);
});

test("backup validation requires the versioned record stores", () => {
  const emptyRecords = Object.fromEntries(["equipmentProfiles", "diagnosticSessions", "serviceRecords", "technicalReferences", "appMeta"].map(key => [key, []]));
  assert.equal(validateAppBackup({ app: "2-Stroke Tech Assistant", formatVersion: 1, records: emptyRecords }).formatVersion, 1);
  assert.throws(() => validateAppBackup({ app: "Other", formatVersion: 1, records: emptyRecords }), /not a 2-Stroke/);
});
