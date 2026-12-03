const MAX_PHOTO_COUNT = 8;
const MAX_IMAGE_EDGE = 1500;

function loadImage(file) {
  return new Promise((resolve, reject) => {
    const url = URL.createObjectURL(file);
    const image = new Image();
    image.onload = () => { URL.revokeObjectURL(url); resolve(image); };
    image.onerror = () => { URL.revokeObjectURL(url); reject(new Error(`Could not read ${file.name || "this photo"}.`)); };
    image.src = url;
  });
}

export async function preparePhotos(files, category, existing = []) {
  const selected = Array.from(files || []).filter(file => file.type.startsWith("image/"));
  if (existing.length + selected.length > MAX_PHOTO_COUNT) {
    throw new Error(`Choose up to ${MAX_PHOTO_COUNT} photos for each record.`);
  }
  const additions = await Promise.all(selected.map(async file => {
    const image = await loadImage(file);
    const scale = Math.min(1, MAX_IMAGE_EDGE / Math.max(image.naturalWidth, image.naturalHeight));
    const canvas = document.createElement("canvas");
    canvas.width = Math.max(1, Math.round(image.naturalWidth * scale));
    canvas.height = Math.max(1, Math.round(image.naturalHeight * scale));
    canvas.getContext("2d").drawImage(image, 0, 0, canvas.width, canvas.height);
    return {
      id: `photo-${globalThis.crypto?.randomUUID?.() || `${Date.now()}-${Math.random().toString(36).slice(2)}`}`,
      category,
      name: file.name || "Photo",
      dataUrl: canvas.toDataURL("image/jpeg", 0.82),
      createdAt: new Date().toISOString()
    };
  }));
  return [...existing, ...additions];
}

export function renderPhotos(parent, photos = []) {
  if (!parent || !photos.length) return;
  const gallery = document.createElement("div");
  gallery.className = "photo-gallery";
  photos.forEach(photo => {
    if (!photo?.dataUrl?.startsWith("data:image/")) return;
    const figure = document.createElement("figure");
    const image = document.createElement("img");
    image.src = photo.dataUrl;
    image.alt = `${photo.category || "Condition"} photo: ${photo.name || "Photo"}`;
    image.loading = "lazy";
    figure.appendChild(image);
    const caption = document.createElement("figcaption");
    caption.textContent = `${photo.category || "Photo"} Â· ${photo.name || "Photo"}`;
    figure.appendChild(caption);
    gallery.appendChild(figure);
  });
  if (gallery.childElementCount) parent.appendChild(gallery);
}
