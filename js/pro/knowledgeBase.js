import { knowledgeBaseParts } from "../data/knowledgeBase.js";

export function searchKnowledgeBaseParts(query, parts = knowledgeBaseParts) {
  const searchTerm = query.trim().toLowerCase();
  if (!searchTerm) return parts;

  return parts.filter(part =>
    [
      part.name,
      part.system,
      part.function,
      part.referenceNumber,
      part.partNumber
    ]
      .filter(Boolean)
      .some(value => value.toLowerCase().includes(searchTerm))
  );
}

export function initializeKnowledgeBase() {
  const searchInput = document.getElementById("partSearch");
  const results = document.getElementById("partSearchResults");
  const details = document.getElementById("partDetails");
  const explodedParts = document.getElementById("explodedParts");

  function showPart(part) {
    details.replaceChildren();

    const heading = document.createElement("h4");
    heading.textContent = `${part.referenceNumber} - ${part.name}`;
    details.appendChild(heading);

    const description = document.createElement("p");
    description.textContent = part.function;
    details.appendChild(description);

    const partNumber = document.createElement("p");
    const label = document.createElement("strong");
    label.textContent = "OEM part number: ";
    partNumber.append(label, document.createTextNode(
      part.partNumber || "Not in this generic reference; confirm by equipment make, model, and serial number."
    ));
    details.appendChild(partNumber);
  }

  function renderSearchResults() {
    results.replaceChildren();
    const matches = searchKnowledgeBaseParts(searchInput.value);

    if (matches.length === 0) {
      const emptyState = document.createElement("p");
      emptyState.textContent = "No matching parts in this reference.";
      results.appendChild(emptyState);
      return;
    }

    matches.forEach(part => {
      const result = document.createElement("button");
      result.type = "button";
      result.className = "part-result";
      result.textContent = `${part.referenceNumber} - ${part.name}`;
      result.addEventListener("click", () => showPart(part));
      results.appendChild(result);
    });
  }

  explodedParts.querySelectorAll("[data-part-id]").forEach(diagramPart => {
    const selectPart = () => {
      const part = knowledgeBaseParts.find(item => item.id === diagramPart.dataset.partId);
      if (part) showPart(part);
    };

    diagramPart.addEventListener("click", selectPart);
    diagramPart.addEventListener("keydown", event => {
      if (event.key === "Enter" || event.key === " ") {
        event.preventDefault();
        selectPart();
      }
    });
  });

  searchInput.addEventListener("input", renderSearchResults);
  renderSearchResults();
}
