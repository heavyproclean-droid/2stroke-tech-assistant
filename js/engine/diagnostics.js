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
  },

  // =====================================
  // RUNS AND IDLES, BUT HAS ANOTHER ISSUE
  // =====================================

  runs_other_triage: {
    question: "What other problem are you noticing while it runs and idles?",
    why: "Choose the closest symptom. A new loud or clunking engine noise should be treated cautiously even if the machine still runs.",
    options: [
      { text: "Loud, clunking, or knocking noise", next: "engine_noise_triage" },
      { text: "Loss of power or bogging", next: "bog_wot_filter" },
      { text: "Overheating", next: "overheat_cooling" },
      { text: "Excessive smoke", next: "smoke_mix" },
      { text: "Something else or I am unsure", next: "runs_other_unlisted" }
    ]
  },

  runs_other_unlisted: {
    diagnosis: "Save the additional symptom and choose a safe next step",
    repairs: [
      "Record what is happening, when it occurs, and any checks or measurements already completed.",
      "Do not treat a symptom description or measurement alone as a confirmed failure.",
      "If the issue seems internal, worsens, or you feel stuck, pause and contact an experienced small-engine mechanic or authorized dealer."
    ],
    safety: ["Stop using the machine if it develops a loud mechanical noise, loses power suddenly, overheats, or feels unsafe."]
  },

  // =====================================
  // LOUD OR CLUNKING ENGINE NOISE
  // =====================================

  engine_noise_triage: {
    question: "Is the noise a new metallic clunk or knock, sudden, or paired with power loss or stalling?",
    why: "A loud mechanical noise can worsen if the engine keeps running. This path records symptoms and safe next steps; it does not identify a cause.",
    safety: ["If the noise is loud, metallic, sudden, or the engine is losing power, stop the engine and do not restart it for testing."],
    options: [
      { text: "Yes, or I am concerned", next: "engine_noise_stop" },
      { text: "No, it is a light rattle only", next: "engine_noise_external" },
      { text: "I am not sure", next: "engine_noise_pause" }
    ]
  },

  engine_noise_stop: {
    diagnosis: "Stop operation and arrange a mechanical inspection",
    repairs: [
      "Do not keep running or restart the engine to reproduce a loud or metallic noise.",
      "Let the machine cool. Record when the sound began, operating conditions, power changes, prior work, readings, and photos.",
      "A compression reading is one piece of evidence, not a complete inspection. A 150 PSI reading makes a large through-hole less likely if the test was performed correctly, but it does not prove the piston is undamaged or identify dark spots seen through the spark plug hole.",
      "Carbon or shadows can make a view through the spark plug hole hard to interpret. Do not call a spot a hole from that view alone; have an experienced technician inspect it using the exact model procedure if the condition is uncertain.",
      "Because major internal engine work may require specialized tools and experience, have an experienced small-engine shop or authorized dealer inspect it."
    ],
    safety: ["Do not run the machine with the muffler, guards, or covers removed.", "If you feel frustrated or unsure, pause here and ask an experienced mechanic or authorized dealer for help."]
  },

  engine_noise_external: {
    question: "With the engine stopped, cool, and ignition disabled, do you see a clearly loose or damaged external cover, guard, fan housing, or muffler?",
    why: "Only check parts that are accessible without dismantling the engine. Do not run it with exhaust or protective parts removed.",
    safety: ["Keep the engine off and allow hot exhaust parts to cool completely before looking."],
    options: [
      { text: "Yes, I found a loose or damaged external part", next: "engine_noise_external_found" },
      { text: "No, or the sound source is unclear", next: "engine_noise_internal" },
      { text: "I do not feel comfortable checking", next: "engine_noise_pause" }
    ]
  },

  engine_noise_external_found: {
    diagnosis: "External part needs attention; the noise cause is not confirmed",
    repairs: [
      "Record which part is loose or damaged and attach a photo if useful.",
      "Use the exact model service instructions to repair or replace it, then reinstall all guards and exhaust parts.",
      "If the noise remains, returns, or you are uncertain about the repair, stop and have a shop inspect the machine."
    ],
    safety: ["Do not operate with a guard, cover, or muffler removed or damaged.", "If you feel overwhelmed, stop and contact an experienced shop or authorized dealer."]
  },

  engine_noise_internal: {
    diagnosis: "Noise source is unknown; refer for experienced mechanical inspection",
    repairs: [
      "Do not continue diagnosis by running the engine or dismantling internal components without the exact service procedure and experience.",
      "Save the complaint, observations, measurements, and photos with this machine's history.",
      "Have an experienced small-engine shop or authorized dealer assess possible internal engine work."
    ],
    safety: ["Stop if you feel frustrated or overwhelmed. The next step can be a call to an experienced mechanic or authorized dealer."]
  },

  engine_noise_pause: {
    diagnosis: "Pause diagnosis and get help when you are ready",
    repairs: [
      "Save what you know; an unknown answer is not a diagnosis.",
      "Keep the engine off if the noise is loud, metallic, sudden, or its source is unclear.",
      "Ask an experienced small-engine mechanic or authorized dealer to guide the next step."
    ],
    safety: ["You can stop here. Do not feel pressured to continue a check that feels unsafe or overwhelming."]
  }

};

// Make globally accessible to app.js
window.diagnosticTree = diagnosticTree;
