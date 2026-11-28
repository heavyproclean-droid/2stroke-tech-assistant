import { carburetorParts } from "../data/carburetorParts.js";

let modalOpener = null;

export function shouldOfferCarburetorGuide(result) {
  if (result.id === "cloggedCarb") return true;

  const recommendedActions = [
    ...(result.repairs || []),
    ...(result.procedure?.steps || []),
    result.procedure?.title || ""
  ];
  const carburetorServiceAction =
    /\b(?:clean(?:ing)?\s+(?:the\s+)?carburetor|carburetor\s+(?:cleaning|rebuild|service)|rebuild\s+(?:the\s+)?carburetor|service\s+(?:the\s+)?carburetor|carb\s+kit)\b/i;

  return recommendedActions.some(action => carburetorServiceAction.test(action));
}

export function openCarburetorGuide() {
  const modal = document.getElementById("carburetorGuideModal");
  const closeButton = document.getElementById("closeCarburetorGuideBtn");
  if (!modal || !closeButton) return;

  modalOpener = document.activeElement;
  modal.classList.remove("hidden");
  closeButton.focus();
}

export function initializeCarburetorGuide() {
  const modal = document.getElementById("carburetorGuideModal");
  const closeButton = document.getElementById("closeCarburetorGuideBtn");
  const partList = document.getElementById("carburetorPartList");
  const details = document.getElementById("carburetorPartDetails");
  const showPart = part => {
    details.replaceChildren();

    const heading = document.createElement("h3");
    heading.textContent = `${part.referenceNumber} - ${part.name}`;
    details.appendChild(heading);

    const description = document.createElement("p");
    description.textContent = part.function;
    details.appendChild(description);

    const note = document.createElement("p");
    note.textContent = part.serviceNote;
    details.appendChild(note);

    const partNumberNote = document.createElement("p");
    const strong = document.createElement("strong");
    strong.textContent = "Part number: ";
    partNumberNote.append(
      strong,
      document.createTextNode(
        "There is no universal number. Match the complete carburetor model and suffix in the manufacturer catalog."
      )
    );
    details.appendChild(partNumberNote);

    document.querySelectorAll("[data-carb-part-id]").forEach(element => {
      element.classList.toggle(
        "selected",
        element.dataset.carbPartId === part.id
      );
    });
  };

  const closeModal = () => {
    modal.classList.add("hidden");
    if (modalOpener) modalOpener.focus();
  };

  carburetorParts.forEach(part => {
    const button = document.createElement("button");
    button.type = "button";
    button.className = "carb-part-name";
    button.dataset.carbPartId = part.id;
    button.textContent = `${part.referenceNumber} - ${part.name}`;
    button.addEventListener("click", () => showPart(part));
    partList.appendChild(button);
  });

  document.querySelectorAll("[data-carb-part-id]").forEach(element => {
    const part = carburetorParts.find(
      item => item.id === element.dataset.carbPartId
    );
    if (!part || element.classList.contains("carb-part-name")) return;

    const selectPart = () => showPart(part);
    element.addEventListener("click", selectPart);
    element.addEventListener("keydown", event => {
      if (event.key === "Enter" || event.key === " ") {
        event.preventDefault();
        selectPart();
      }
    });
  });

  document.querySelectorAll("[data-open-carburetor-guide]").forEach(button => {
    button.addEventListener("click", openCarburetorGuide);
  });

  closeButton.addEventListener("click", closeModal);
  modal.addEventListener("click", event => {
    if (event.target === modal) closeModal();
  });
  document.addEventListener("keydown", event => {
    if (event.key === "Escape" && !modal.classList.contains("hidden")) {
      closeModal();
    }
  });
}
