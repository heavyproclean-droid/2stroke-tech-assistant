import { listRecords, saveRecord } from "./storage/database.js";
import { createResearchClaim, createResearchSource } from "./storage/records.js";

const byId = id => document.getElementById(id);
const labelFor = value => String(value || "").replaceAll("-", " ").replace(/\b\w/g, letter => letter.toUpperCase());

export function initializeResearchWorkspace() {
  const sourceForm = byId("researchSourceForm");
  const claimForm = byId("researchClaimForm");
  const sourceList = byId("researchSourceList");
  const claimList = byId("researchClaimList");
  const sourceSelect = byId("researchClaimSources");
  const status = byId("researchStatus");
  let sources = [];
  let claims = [];

  const setStatus = (message, error = false) => {
    status.textContent = message;
    status.classList.toggle("error", error);
  };

  function render() {
    sourceList.replaceChildren();
    sourceSelect.replaceChildren();
    sources.forEach(source => {
      const option = document.createElement("option");
      option.value = source.id;
      option.textContent = `${source.title} (${labelFor(source.sourceType)})`;
      sourceSelect.appendChild(option);

      const item = document.createElement("article");
      item.className = "reference-card";
      const title = document.createElement("h4");
      title.textContent = source.title;
      const detail = document.createElement("p");
      detail.textContent = [labelFor(source.sourceType), source.publisher, source.market, source.sourceLocation, source.url].filter(Boolean).join(" · ");
      item.append(title, detail);
      sourceList.appendChild(item);
    });

    claimList.replaceChildren();
    if (!claims.length) {
      const empty = document.createElement("p");
      empty.className = "empty-state";
      empty.textContent = "No research claims saved yet. Add a source, then record a sourced finding.";
      claimList.appendChild(empty);
    }
    claims.forEach(claim => {
      const item = document.createElement("article");
      item.className = `reference-card ${claim.reviewStatus === "verified" ? "verified-reference" : "draft-reference"}`;
      const state = document.createElement("p");
      state.className = "reference-status";
      state.textContent = `${labelFor(claim.reviewStatus)} · ${labelFor(claim.claimType)} · confidence ${claim.confidence}%`;
      const title = document.createElement("h4");
      title.textContent = claim.statement;
      const scope = document.createElement("p");
      scope.textContent = [claim.make, claim.model, claim.modelYear && `Year ${claim.modelYear}`, claim.serialApplicability && `Serial ${claim.serialApplicability}`, claim.subject].filter(Boolean).join(" · ") || "General claim; equipment applicability not specified.";
      const detail = document.createElement("p");
      detail.textContent = [claim.details, claim.specificationKey && `${labelFor(claim.specificationKey)}: ${claim.numericValue} ${claim.unit}`, claim.metric && `${claim.metric}: ${claim.metricValue}`, claim.timePeriod, claim.geography].filter(Boolean).join(" · ");
      const sourceNames = claim.sourceIds.map(id => sources.find(source => source.id === id)?.title || "Missing source");
      const evidence = document.createElement("p");
      evidence.className = "reference-source";
      evidence.textContent = `Evidence: ${sourceNames.join(", ") || "No source attached"}${claim.reviewer ? ` · Reviewed by ${claim.reviewer}` : ""}`;
      item.append(state, title, scope, detail, evidence);
      if (claim.reviewStatus === "draft" && sources.length) {
        const verify = document.createElement("button");
        verify.type = "button";
        verify.className = "secondary-action";
        verify.textContent = "Review and verify";
        verify.addEventListener("click", async () => {
          const reviewer = window.prompt("Reviewer name (required to verify this claim):")?.trim();
          if (!reviewer) return;
          try {
            await saveRecord("researchClaims", createResearchClaim({ ...claim, reviewer, reviewStatus: "verified" }));
            await refresh();
            window.dispatchEvent(new Event("research-records-updated"));
            setStatus("Claim verified and saved on this device.");
          } catch (error) { setStatus(error.message || "Could not verify this claim.", true); }
        });
        item.appendChild(verify);
      }
      claimList.appendChild(item);
    });
  }

  async function refresh() {
    try {
      [sources, claims] = await Promise.all([listRecords("researchSources"), listRecords("researchClaims")]);
      render();
      return true;
    } catch (error) {
      setStatus(error.message || "Could not open local research records.", true);
      return false;
    }
  }

  sourceForm.addEventListener("submit", async event => {
    event.preventDefault();
    try {
      await saveRecord("researchSources", createResearchSource({
        sourceType: byId("researchSourceType").value,
        title: byId("researchSourceTitle").value,
        publisher: byId("researchSourcePublisher").value,
        url: byId("researchSourceUrl").value,
        sourceLocation: byId("researchSourceLocation").value,
        publicationDate: byId("researchSourceDate").value,
        market: byId("researchSourceMarket").value,
        rightsNotes: byId("researchSourceRights").value,
        notes: byId("researchSourceNotes").value
      }));
      sourceForm.reset();
      byId("researchSourceMarket").value = "US";
      await refresh();
      window.dispatchEvent(new Event("research-records-updated"));
      setStatus("Research source saved on this device.");
    } catch (error) { setStatus(error.message || "Could not save this source.", true); }
  });

  claimForm.addEventListener("submit", async event => {
    event.preventDefault();
    try {
      const selectedSources = [...sourceSelect.selectedOptions].map(option => option.value);
      await saveRecord("researchClaims", createResearchClaim({
        claimType: byId("researchClaimType").value,
        make: byId("researchClaimMake").value,
        model: byId("researchClaimModel").value,
        modelYear: byId("researchClaimYear").value,
        serialApplicability: byId("researchClaimSerial").value,
        subject: byId("researchClaimSubject").value,
        statement: byId("researchClaimStatement").value,
        details: byId("researchClaimDetails").value,
        relatedPartNumber: byId("researchClaimPart").value,
        relatedModel: byId("researchClaimRelatedModel").value,
        specificationKey: byId("researchClaimSpecKey").value,
        numericValue: byId("researchClaimNumericValue").value,
        unit: byId("researchClaimUnit").value,
        metric: byId("researchClaimMetric").value,
        metricValue: byId("researchClaimMetricValue").value,
        timePeriod: byId("researchClaimPeriod").value,
        geography: byId("researchClaimGeography").value,
        sourceIds: selectedSources,
        confidence: byId("researchClaimConfidence").value,
        reviewer: byId("researchClaimReviewer").value,
        reviewStatus: byId("researchClaimVerified").checked ? "verified" : "draft"
      }));
      claimForm.reset();
      byId("researchClaimGeography").value = "US";
      byId("researchClaimConfidence").value = "50";
      await refresh();
      window.dispatchEvent(new Event("research-records-updated"));
      setStatus("Research claim saved. Draft claims are clearly marked and are not diagnostic instructions.");
    } catch (error) { setStatus(error.message || "Could not save this claim.", true); }
  });

  void refresh();
  return { refresh };
}
