// diagnostics.js
// 2-Stroke Tech Assistant
// Guided Diagnostic Tree v1.0

const diagnosticTree = {

  not_sure_start: {
    question: "Which description is closest, even if you are unsure?",
    why: "A rough symptom is enough to choose a safe first check. You can save what you know without guessing.",
    options: [
      { text: "It will not start", next: "no_start_spark" },
      { text: "It starts, then stops", next: "starts_dies_idle" },
      { text: "It gets hot or loses power", next: "overheat_cooling" },
      { text: "I still cannot tell", next: "not_sure_stop" }
    ]
  },

  not_sure_stop: {
    diagnosis: "Save the symptoms before choosing a test",
    repairs: [
      "Write down what the machine does and when it happens.",
      "Find the model label if it is safe and practical; model-specific specifications require an exact match.",
      "If the machine is unusually hot, leaking fuel, or making new mechanical noise, stop and let a qualified technician inspect it."
    ],
    safety: ["Do not run a machine that is leaking fuel, overheating, or making abnormal mechanical noise."]
  },

  start: {
    question: "What symptom best matches the machine?",
    options: [
      { text: "Engine Will Not Start", next: "no_start_spark" },
      { text: "Starts Then Dies", next: "starts_dies_idle" },
      { text: "Bogs At Full Throttle", next: "bog_wot_filter" },
      { text: "Excessive Smoke", next: "smoke_mix" }
    ]
  },

  // =====================================
  // NO START
  // =====================================

  no_start_spark: {
    question: "Does the engine have spark?",
    options: [
      { text: "Yes", next: "no_start_compression" },
      { text: "No", next: "ignition_failure" }
    ]
  },

  ignition_failure: {
    diagnosis: "Ignition System Failure",    repairs: [
      "Inspect spark plug",
      "Check ignition module",
      "Inspect kill-switch wiring",
      "Inspect flywheel key",
      "Verify coil air gap"
    ]
  },

  no_start_compression: {
    question: "Does the measured compression meet the specification for this equipment model?",
    options: [
      { text: "Yes, it meets spec", next: "no_start_fuel" },
      { text: "No, it is below spec", next: "low_compression" },
      { text: "I do not know the spec", next: "compression_spec_check" }
    ]
  },

  compression_spec_check: {
    diagnosis: "Compression reading needs model-specific context",
    repairs: [
      "Find the compression-test procedure and specifications for the exact model.",
      "Check the gauge, test setup, and any decompression system before interpreting the reading.",
      "Use a leakdown test or the manufacturer’s next diagnostic step before engine teardown."
    ]
  },

  low_compression: {
    diagnosis: "Low Compression",    repairs: [
      "Inspect piston rings",
      "Inspect cylinder scoring",
      "Inspect piston damage",
      "Perform leakdown test"
    ]
  },

  no_start_fuel: {
    question: "Is the spark plug wet after cranking?",
    options: [
      { text: "Yes", next: "flooded_engine" },
      { text: "No", next: "fuel_delivery" }
    ]
  },

  flooded_engine: {
    diagnosis: "Engine Flooding",    repairs: [
      "Inspect metering needle",
      "Inspect metering diaphragm",
      "Inspect fuel inlet needle",
      "Verify choke operation"
    ]
  },

  fuel_delivery: {
    diagnosis: "Fuel Delivery Failure",    repairs: [
      "Replace fuel filter",
      "Inspect fuel line in tank",
      "Inspect fuel line at carburetor",
      "Inspect fuel lines for leaks",
      "Clean carburetor",
      "Inspect fuel tank vent"
    ]
  },

  // =====================================
  // STARTS THEN DIES
  // =====================================

  starts_dies_idle: {
    question: "How does the engine behave after starting?",
    options: [
      { text: "Will Idle Normally", next: "starts_dies_tank_vent" },
      { text: "Will Not Idle", next: "idle_circuit" },
      { text: "Only Runs With Choke", next: "runs_on_choke" }
    ]
  },

  idle_circuit: {
    diagnosis: "Idle Circuit Restriction",    repairs: [
      "Clean idle circuit",
      "Adjust low-speed circuit",
      "Rebuild carburetor",
      "Inspect intake gasket"
    ]
  },

  runs_on_choke: {
    diagnosis: "Lean Fuel Condition",    repairs: [
      "Clean carburetor low-speed circuit",
      "Inspect fuel filter",
      "Inspect fuel lines",
      "Inspect crank seals",
      "Inspect intake gasket",
      "Verify carburetor adjustment"
    ]
  },

  starts_dies_tank_vent: {
    question: "Does loosening the fuel cap improve operation?",
    options: [
      { text: "Yes", next: "tank_vent_issue" },
      { text: "No", next: "intermittent_fuel" }
    ]
  },

  tank_vent_issue: {
    diagnosis: "Blocked Tank Vent",    repairs: [
      "Clean vent",
      "Replace vent valve",
      "Check fuel cap",
      "Inspect tank vent line"
    ]
  },

  intermittent_fuel: {
    diagnosis: "Intermittent Fuel Delivery",    repairs: [
      "Check fuel pickup",
      "Inspect fuel lines",
      "Test fuel pump diaphragm",
      "Inspect carburetor metering system"
    ]
  },

  // =====================================
  // OVERHEATING
  // =====================================

  overheat_cooling: {
    question: "After the engine cools, are the cooling fins or fan-air inlet blocked with grass, dust, or debris?",
    options: [
      { text: "Yes", next: "cooling_airflow_blocked" },
      { text: "No", next: "overheat_lean_symptoms" }
    ]
  },

  cooling_airflow_blocked: {
    diagnosis: "Cooling airflow may be restricted",
    repairs: [
      "Stop the engine and let it cool completely before inspection.",
      "Check the cooling-air inlet, fan, shroud, and cylinder fins for packed debris.",
      "Clean only as directed by the equipment manufacturer and reinstall all covers."
    ]
  },

  overheat_lean_symptoms: {
    question: "Does it also surge or race at idle, or run only with the choke partly on?",
    options: [
      { text: "Yes", next: "overheat_lean_condition" },
      { text: "No", next: "overheat_exhaust_check" }
    ]
  },

  overheat_lean_condition: {
    diagnosis: "A lean-running condition needs to be ruled out",
    repairs: [
      "Avoid continued operation until the cause is checked.",
      "Inspect fuel quality, fuel lines, filter, tank vent, intake, and carburetor settings.",
      "Have the crankcase pressure- and vacuum-tested to the manufacturer’s specification if an air leak is suspected.",
      "Use the exact carburetor procedure for this equipment model; do not guess at adjustment settings."
    ]
  },

  overheat_exhaust_check: {
    question: "Is the spark-arrestor screen or exhaust outlet visibly restricted?",
    options: [
      { text: "Yes", next: "overheat_exhaust_restriction" },
      { text: "No", next: "overheat_fuel_check" }
    ]
  },

  overheat_exhaust_restriction: {
    diagnosis: "An exhaust restriction may be contributing",
    repairs: [
      "Let the muffler cool completely before inspection.",
      "Clean or replace the spark-arrestor screen according to the equipment maker’s instructions.",
      "Reinstall all guards and exhaust parts before running the equipment."
    ]
  },

  overheat_fuel_check: {
    question: "Is the fuel fresh and mixed to the ratio specified for this exact model?",
    options: [
      { text: "No or unsure", next: "overheat_fuel_mixture" },
      { text: "Yes", next: "overheat_unresolved" }
    ]
  },

  overheat_fuel_mixture: {
    diagnosis: "Fuel quality or mixture needs verification",
    repairs: [
      "Confirm the required fuel type and oil ratio in the model’s manual.",
      "Replace stale or incorrectly mixed fuel using an approved container and disposal method.",
      "Recheck operation only after the correct fuel is installed."
    ]
  },

  overheat_unresolved: {
    diagnosis: "Overheating cause not identified by these checks",
    repairs: [
      "Do not keep running an engine that continues to overheat.",
      "Verify carburetor, ignition, cooling-system, and fuel specifications for the exact model.",
      "Use model-specific service information or have a qualified technician inspect the engine."
    ]
  },

  // =====================================
  // BOGS AT FULL THROTTLE
  // =====================================

  bog_wot_filter: {
    question: "Is the air filter clean and unrestricted?",
    options: [
      { text: "No", next: "air_filter" },
      { text: "Yes", next: "bog_wot_fuel" }
    ]
  },

  air_filter: {
    diagnosis: "Restricted Air Filter",    repairs: [
      "Clean or replace air filter",
      "Clean filter housing",
      "Inspect intake for restriction"
    ]
  },

  bog_wot_fuel: {
    question: "Is the fuel mixture rich or lean?",
    options: [
      { text: "Rich", next: "rich_mix" },
      { text: "Lean", next: "lean_mix" },
      { text: "Unknown", next: "carburetor_bog" }
    ]
  },

  rich_mix: {
    diagnosis: "Rich Fuel Mixture",    repairs: [
      "Clean carburetor",
      "Inspect metering diaphragm",
      "Verify choke operation",
      "Verify approved fuel mixture"
    ]
  },

  lean_mix: {
    diagnosis: "Lean Fuel Mixture",    repairs: [
      "Check tank vent",
      "Inspect fuel delivery",
      "Check carburetor settings",
      "Inspect crank seals"
    ]
  },

  carburetor_bog: {
    diagnosis: "Carburetor or Fuel Delivery Issue",    repairs: [
      "Service carburetor",
      "Replace fuel filter",
      "Inspect fuel lines",
      "Verify correct fuel mixture"
    ]
  },

  // =====================================
  // EXCESSIVE SMOKE
  // =====================================

  smoke_mix: {
    question: "What color is the smoke?",
    options: [
      { text: "Blue or White", next: "oil_mix" },
      { text: "Black", next: "rich_smoke" }
    ]
  },

  oil_mix: {
    diagnosis: "Oil-Rich or Oil-Fouled Operation",    repairs: [
      "Verify manufacturer oil ratio",
      "Drain contaminated fuel",
      "Inspect spark plug",
      "Inspect crankshaft seals"
    ]
  },

  rich_smoke: {
    diagnosis: "Black Smoke / Rich Mixture",    repairs: [
      "Clean air filter",
      "Clean carburetor",
      "Check choke operation",
      "Verify fuel mixture"
    ]
  }

};

// Make globally accessible to app.js
window.diagnosticTree = diagnosticTree;
