export const API_URL = "";

export const ALLOWED_ACCEPT =
  ".jpg,.jpeg,.png,.webp,.avif,.gif,.mp4,.webm,.mov,.m4v,image/jpeg,image/png,image/webp,image/avif,image/gif,video/mp4,video/webm,video/quicktime,video/x-m4v";

export const ALLOWED_EXTENSIONS = [
  ".jpg",
  ".jpeg",
  ".png",
  ".webp",
  ".avif",
  ".gif",
  ".mp4",
  ".webm",
  ".mov",
  ".m4v",
];

export const MAX_UPLOAD_SIZE_BYTES = 25 * 1024 * 1024;
export const MAX_UPLOAD_FILES = 15;

export const HOMEPAGE_SLOTS = {
  banner: {
    key: "banner",
    label: "Bannière",
    description: "Image ou vidéo d'en-tête principale",
    endpoint: "/api/media/homepage-slots/banner",
    ratio: 2,
    ratioLabel: "2:1",
  },
  introduction: {
    key: "introduction",
    label: "Introduction",
    description: "Visuel de la section Qualité & suivi",
    endpoint: "/api/media/homepage-slots/introduction",
    ratio: 2,
    ratioLabel: "2:1",
  },
  finale: {
    key: "finale",
    label: "Finale",
    description: "Visuel d'appel à l'action en bas de page",
    endpoint: "/api/media/homepage-slots/finale",
    ratio: 2,
    ratioLabel: "2:1",
  },
};

export const GALLERY_ASPECT_RATIO = 16 / 10;
export const GALLERY_RATIO_LABEL = "16:10";

export function getMediaType(item) {
  if (!item) return "unknown";
  if (item.type === "image" || item.type === "video") return item.type;
  if (item.mimeType?.startsWith("image/")) return "image";
  if (item.mimeType?.startsWith("video/")) return "video";
  const name = (
    item.name ||
    item.originalName ||
    item.filename ||
    item.id ||
    item.file ||
    ""
  ).toLowerCase();
  if ([".jpg", ".jpeg", ".png", ".webp", ".gif", ".avif"].some((ext) => name.endsWith(ext))) {
    return "image";
  }
  if ([".mp4", ".webm", ".mov", ".m4v"].some((ext) => name.endsWith(ext))) {
    return "video";
  }
  return "image";
}

export function getMediaUrl(item) {
  const raw =
    typeof item === "string"
      ? item
      : item?.url || item?.file || item?.filename || item?.path || item?.id || "";
  if (!raw) return "";
  if (
    raw.startsWith("http://") ||
    raw.startsWith("https://") ||
    raw.startsWith("blob:") ||
    raw.startsWith("data:")
  ) {
    return raw;
  }
  if (raw.startsWith("/api/")) return `${API_URL}${raw}`;
  return `${API_URL}/api/media/file/${encodeURIComponent(raw)}`;
}

export function isAllowedUploadFile(file) {
  if (!file) return false;
  const lowerName = String(file.name || "").toLowerCase();
  const hasAllowedExt = ALLOWED_EXTENSIONS.some((ext) => lowerName.endsWith(ext));
  const mime = String(file.type || "").toLowerCase();
  if (mime === "image/svg+xml") return false;
  const hasAllowedMime = !mime || mime.startsWith("image/") || mime.startsWith("video/");
  return hasAllowedExt && hasAllowedMime;
}

export function buildMediaUsageMap(slots = {}, projects = []) {
  const usageMap = new Map();

  const addRef = (filename, label) => {
    if (!filename) return;
    if (!usageMap.has(filename)) {
      usageMap.set(filename, []);
    }
    const list = usageMap.get(filename);
    if (!list.includes(label)) {
      list.push(label);
    }
  };

  Object.entries(HOMEPAGE_SLOTS).forEach(([slotKey, meta]) => {
    const slot = slots?.[slotKey];
    if (slot?.file) {
      addRef(slot.file, meta.label);
    }
  });

  (projects || []).forEach((project) => {
    const idx = project?.index ?? "?";
    if (project?.file) {
      addRef(project.file, `Projet #${idx}`);
    }
    if (Array.isArray(project?.subimages)) {
      project.subimages.forEach((subFile) => {
        if (subFile) {
          addRef(subFile, `Galerie #${idx}`);
        }
      });
    }
  });

  return usageMap;
}

export function clampCrop(
  x,
  y,
  width,
  containerWidth = 1000,
  containerHeight = 500,
  aspectRatio = 2
) {
  const ratio = aspectRatio || 2;
  const safeContainerWidth = Math.max(containerWidth || 1000, 50);
  const safeContainerHeight = Math.max(containerHeight || 500, 50);
  const widthToHeightPercent = safeContainerWidth / safeContainerHeight / ratio;
  const minWidth = 12;
  const safeX = Number.isFinite(Number(x)) ? Number(x) : 50;
  const safeY = Number.isFinite(Number(y)) ? Number(y) : 50;

  const maxWidthByContainer = Math.min(100, 100 / (widthToHeightPercent || 1));
  const safeMin = Math.min(minWidth, maxWidthByContainer);
  const newWidth = Math.min(
    Math.max(safeMin, Number(width) || safeMin),
    maxWidthByContainer
  );
  const newHeight = newWidth * widthToHeightPercent;
  const halfWidth = newWidth / 2;
  const halfHeight = newHeight / 2;
  const newX = Math.max(halfWidth, Math.min(100 - halfWidth, safeX));
  const newY = Math.max(halfHeight, Math.min(100 - halfHeight, safeY));

  return {
    x: Number(newX.toFixed(4)),
    y: Number(newY.toFixed(4)),
    width: Number(newWidth.toFixed(4)),
    height: Number(newHeight.toFixed(4)),
  };
}

export function buildCropPayload(fileId, crop, isVideo) {
  if (isVideo) {
    return {
      file: fileId,
      x: 50,
      y: 50,
      width: 100,
      height: 100,
      zoom: 1,
      offsetX: 0,
      offsetY: 0,
    };
  }

  const safeWidth = Math.max(Number(crop?.width) || 70, 0.01);
  const safeHeight = Math.max(Number(crop?.height) || 35, 0.01);
  const safeX = Number.isFinite(Number(crop?.x)) ? Number(crop.x) : 50;
  const safeY = Number.isFinite(Number(crop?.y)) ? Number(crop.y) : 50;
  const zoom = 100 / safeWidth;

  return {
    file: fileId,
    x: Number(safeX.toFixed(4)),
    y: Number(safeY.toFixed(4)),
    width: Number(safeWidth.toFixed(4)),
    height: Number(safeHeight.toFixed(4)),
    zoom: Number(zoom.toFixed(4)),
    offsetX: Number((-(zoom * (safeX - 50))).toFixed(4)),
    offsetY: Number((-(zoom * (safeY - 50))).toFixed(4)),
  };
}
