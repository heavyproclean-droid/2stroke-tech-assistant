import {
  APP_RECORD_STORES,
  BACKUP_FORMAT_VERSION,
  convertLegacyServiceLogs,
  validateAppBackup
} from "./records.js";

const DATABASE_NAME = "twoStrokeTechAssistant";
const DATABASE_VERSION = 2;
let databasePromise = null;

function requestResult(request) {
  return new Promise((resolve, reject) => {
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error || new Error("Database request failed."));
  });
}

function transactionResult(transaction) {
  return new Promise((resolve, reject) => {
    transaction.oncomplete = () => resolve();
    transaction.onerror = () => reject(transaction.error || new Error("Database transaction failed."));
    transaction.onabort = () => reject(transaction.error || new Error("Database transaction was cancelled."));
  });
}

export function openAppDatabase() {
  if (!globalThis.indexedDB) {
    return Promise.reject(new Error("This browser does not support offline database storage."));
  }
  if (databasePromise) return databasePromise;

  databasePromise = new Promise((resolve, reject) => {
    const request = indexedDB.open(DATABASE_NAME, DATABASE_VERSION);

    request.onupgradeneeded = () => {
      const database = request.result;
      if (!database.objectStoreNames.contains("equipmentProfiles")) {
        const store = database.createObjectStore("equipmentProfiles", { keyPath: "id" });
        store.createIndex("makeModel", ["make", "model"], { unique: false });
      }
      if (!database.objectStoreNames.contains("diagnosticSessions")) {
        const store = database.createObjectStore("diagnosticSessions", { keyPath: "id" });
        store.createIndex("equipmentId", "equipmentId", { unique: false });
        store.createIndex("completedAt", "completedAt", { unique: false });
      }
      if (!database.objectStoreNames.contains("serviceRecords")) {
        const store = database.createObjectStore("serviceRecords", { keyPath: "id" });
        store.createIndex("equipmentId", "equipmentId", { unique: false });
        store.createIndex("diagnosticSessionId", "diagnosticSessionId", { unique: false });
        store.createIndex("occurredAt", "occurredAt", { unique: false });
      }
      if (!database.objectStoreNames.contains("technicalReferences")) {
        const store = database.createObjectStore("technicalReferences", { keyPath: "id" });
        store.createIndex("reviewStatus", "reviewStatus", { unique: false });
        store.createIndex("makeModel", ["make", "model"], { unique: false });
      }
      if (!database.objectStoreNames.contains("researchSources")) {
        const store = database.createObjectStore("researchSources", { keyPath: "id" });
        store.createIndex("sourceType", "sourceType", { unique: false });
        store.createIndex("accessedAt", "accessedAt", { unique: false });
      }
      if (!database.objectStoreNames.contains("researchClaims")) {
        const store = database.createObjectStore("researchClaims", { keyPath: "id" });
        store.createIndex("claimType", "claimType", { unique: false });
        store.createIndex("reviewStatus", "reviewStatus", { unique: false });
        store.createIndex("makeModel", ["make", "model"], { unique: false });
      }
      if (!database.objectStoreNames.contains("appMeta")) {
        database.createObjectStore("appMeta", { keyPath: "id" });
      }
    };

    request.onsuccess = () => {
      const database = request.result;
      database.onversionchange = () => database.close();
      resolve(database);
    };
    request.onerror = () => {
      databasePromise = null;
      reject(request.error || new Error("Could not open the equipment database."));
    };
    request.onblocked = () => {
      databasePromise = null;
      reject(new Error("Close other app tabs to finish updating the local database."));
    };
  });

  return databasePromise;
}

export async function saveRecord(storeName, record) {
  if (!APP_RECORD_STORES.includes(storeName)) throw new Error("Unknown record type.");
  if (!record || typeof record.id !== "string" || !record.id) {
    throw new Error("A saved record needs an ID.");
  }
  const database = await openAppDatabase();
  const transaction = database.transaction(storeName, "readwrite");
  const done = transactionResult(transaction);
  transaction.objectStore(storeName).put(record);
  await done;
  return record;
}

export async function getRecord(storeName, id) {
  if (!APP_RECORD_STORES.includes(storeName)) throw new Error("Unknown record type.");
  const database = await openAppDatabase();
  const transaction = database.transaction(storeName, "readonly");
  return requestResult(transaction.objectStore(storeName).get(id));
}

export async function listRecords(storeName) {
  if (!APP_RECORD_STORES.includes(storeName)) throw new Error("Unknown record type.");
  const database = await openAppDatabase();
  const transaction = database.transaction(storeName, "readonly");
  const records = await requestResult(transaction.objectStore(storeName).getAll());
  return records.sort((left, right) =>
    String(right.updatedAt || right.completedAt || right.occurredAt || right.createdAt || "")
      .localeCompare(String(left.updatedAt || left.completedAt || left.occurredAt || left.createdAt || ""))
  );
}

export async function exportAppBackup() {
  const records = {};
  for (const storeName of APP_RECORD_STORES) {
    records[storeName] = await listRecords(storeName);
  }
  return JSON.stringify({
    app: "2-Stroke Tech Assistant",
    formatVersion: BACKUP_FORMAT_VERSION,
    exportedAt: new Date().toISOString(),
    records
  }, null, 2);
}

export async function restoreAppBackup(backupInput) {
  const backup = validateAppBackup(backupInput);
  const database = await openAppDatabase();
  const transaction = database.transaction(APP_RECORD_STORES, "readwrite");
  const done = transactionResult(transaction);
  let added = 0;

  for (const storeName of APP_RECORD_STORES) {
    const store = transaction.objectStore(storeName);
    const readRequest = store.getAll();
    readRequest.onsuccess = () => {
      const existingIds = new Set(readRequest.result.map(record => record.id));
      for (const record of backup.records[storeName]) {
        if (existingIds.has(record.id)) continue;
        store.add(record);
        existingIds.add(record.id);
        added += 1;
      }
    };
    readRequest.onerror = () => transaction.abort();
  }

  await done;
  return { added };
}

export async function migrateLegacyServiceLogs(storage = globalThis.localStorage) {
  const markerId = "legacy-service-logs-migration-v1";
  const alreadyMigrated = await getRecord("appMeta", markerId);
  if (alreadyMigrated) return { migrated: 0, alreadyMigrated: true };

  let legacyLogs = [];
  const rawLogs = storage?.getItem("serviceLogs");
  if (rawLogs !== null && rawLogs !== undefined) {
    try {
      legacyLogs = JSON.parse(rawLogs);
    } catch {
      throw new Error("The older service log could not be read. Its saved data was left untouched.");
    }
  }

  const records = convertLegacyServiceLogs(legacyLogs);
  const database = await openAppDatabase();
  const transaction = database.transaction(["serviceRecords", "appMeta"], "readwrite");
  const done = transactionResult(transaction);
  const serviceStore = transaction.objectStore("serviceRecords");
  const readRequest = serviceStore.getAll();
  readRequest.onsuccess = () => {
    const existingIds = new Set(readRequest.result.map(record => record.id));
    records.forEach(record => {
      if (!existingIds.has(record.id)) serviceStore.add(record);
    });
    transaction.objectStore("appMeta").put({
      id: markerId,
      completedAt: new Date().toISOString(),
      importedCount: records.length
    });
  };
  readRequest.onerror = () => transaction.abort();
  await done;
  return { migrated: records.length, alreadyMigrated: false };
}
