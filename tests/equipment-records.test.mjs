import assert from "node:assert/strict";
import test from "node:test";
import {
  convertLegacyServiceLogs,
  createEquipmentProfile,
  createTechnicalReference,
  findLegacyEquipmentMatches,
  isReferenceVerifiedForEquipment,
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
