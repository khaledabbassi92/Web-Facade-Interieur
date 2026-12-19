import React, { useCallback, useEffect, useMemo, useRef, useState } from "react";
import {
  AlertCircle,
  Check,
  CheckCircle2,
  FileImage,
  Film,
  Image as ImageIcon,
  Layers,
  Loader2,
  Maximize2,
  MoreVertical,
  Move,
  Play,
  PlusCircle,
  RefreshCw,
  Search,
  Trash2,
  Upload,
  Video,
  X,
} from "lucide-react";
import {
  clearAdminSession,
  getAdminHeaders,
  getAdminToken,
  parseJsonResponse,
} from "../../shared/adminApi";

const API_URL = "";

const HOMEPAGE_SLOTS = {
  banner: {
    label: "Bannière",
    endpoint: "/api/media/homepage-slots/banner",
    ratio: 2,
  },
  introduction: {
    label: "Introduction",
    endpoint: "/api/media/homepage-slots/introduction",
    ratio: 2,
  },
  finale: {
    label: "Finale",
    endpoint: "/api/media/homepage-slots/finale",
    ratio: 2,
  },
};

export default function DynamicEditor() {
  const fileInputRef = useRef(null);
  const editorMediaRef = useRef(null);

  const [selectedFiles, setSelectedFiles] = useState([]);
  const [media, setMedia] = useState([]);
  const [isUploading, setIsUploading] = useState(false);
  const [isLoadingMedia, setIsLoadingMedia] = useState(true);
  const [dragActive, setDragActive] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");
  const [mediaLibraryOpen, setMediaLibraryOpen] = useState(false);
  const [showAllInLibrary, setShowAllInLibrary] = useState(false);
  const [mediaSearch, setMediaSearch] = useState("");
  const [mediaTypeFilter, setMediaTypeFilter] = useState("all");
  const [openMenuId, setOpenMenuId] = useState(null);
  const [mediaEditor, setMediaEditor] = useState(null);
  const [isSavingMedia, setIsSavingMedia] = useState(false);
  const [deleteTarget, setDeleteTarget] = useState(null);
  const [isDeleting, setIsDeleting] = useState(false);
  const [isDraggingCrop, setIsDraggingCrop] = useState(false);

  const [manageLibraryMode, setManageLibraryMode] = useState(false);
  const [manageTab, setManageTab] = useState("assign");
  const [selectedLibraryItems, setSelectedLibraryItems] = useState([]);
  const [libraryIndex, setLibraryIndex] = useState("");
  const [isApplyingLibrary, setIsApplyingLibrary] = useState(false);

  const [existingProjects, setExistingProjects] = useState([]);
  const [isLoadingProjects, setIsLoadingProjects] = useState(false);
  const [selectedDeleteIndices, setSelectedDeleteIndices] = useState([]);
  const [isDeletingProjects, setIsDeletingProjects] = useState(false);

  const [mediaCrop, setMediaCrop] = useState({
    x: 50,
    y: 50,
    width: 60,
    height: 45,
  });
  const [galleryTitle, setGalleryTitle] = useState("");
  const [galleryDescription, setGalleryDescription] = useState("");
  const [galleryIndex, setGalleryIndex] = useState("");

  const getMediaType = useCallback((item) => {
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
    if (
      [".jpg", ".jpeg", ".png", ".webp", ".gif", ".avif", ".bmp", ".svg"].some(
        (ext) => name.endsWith(ext)
      )
    )
      return "image";
    if (
      [".mp4", ".webm", ".mov", ".m4v", ".avi", ".mkv"].some((ext) =>
        name.endsWith(ext)
      )
    )
      return "video";
    return "image";
  }, []);

  const getMediaUrl = useCallback((item) => {
    const raw =
      typeof item === "string"
        ? item
        : item?.url ||
          item?.file ||
          item?.filename ||
          item?.path ||
          item?.id ||
          "";
    if (!raw) return "";
    if (
      raw.startsWith("http://") ||
      raw.startsWith("https://") ||
      raw.startsWith("blob:") ||
      raw.startsWith("data:")
    )
      return raw;
    if (raw.startsWith("/api/")) return `${API_URL}${raw}`;
    return `${API_URL}/api/media/file/${encodeURIComponent(raw)}`;
  }, []);

  const loadMedia = useCallback(async () => {
    setIsLoadingMedia(true);
    setError("");
    try {
      const response = await fetch(`${API_URL}/api/media`);
      const data = await parseJsonResponse(response);

      let list = [];
      if (response.ok && data.success && Array.isArray(data.media)) {
        list = data.media;
      } else if (Array.isArray(data)) {
        list = data;
      } else if (Array.isArray(data?.data)) {
        list = data.data;
      } else if (Array.isArray(data?.files)) {
        list = data.files;
      } else if (!response.ok) {
        setError(data?.message || "Impossible de charger les médias.");
      }

      setMedia(list);
    } catch (err) {
      console.error("Fetch media error:", err);
      setError("Erreur de chargement des médias.");
    } finally {
      setIsLoadingMedia(false);
    }
  }, []);

  const loadExistingProjects = useCallback(async () => {
    setIsLoadingProjects(true);
    try {
      const response = await fetch(`${API_URL}/api/media/gallery/facade`);
      const data = await parseJsonResponse(response);
      setExistingProjects(Array.isArray(data.facades) ? data.facades : []);
    } catch (err) {
      console.error("Fetch projects error:", err);
    } finally {
      setIsLoadingProjects(false);
    }
  }, []);

  useEffect(() => {
    loadMedia();
    loadExistingProjects();
  }, [loadMedia, loadExistingProjects]);

  const handleFiles = (files) => {
    const validFiles = Array.from(files).filter(
      (file) => file.type.startsWith("image/") || file.type.startsWith("video/")
    );
    if (!validFiles.length) {
      setError("Veuillez sélectionner des images ou des vidéos.");
      return;
    }
    setError("");
    setSuccess("");
    setSelectedFiles((prev) => [
      ...prev,
      ...validFiles.map((file) => ({
        id: `${file.name}-${file.size}-${Date.now()}-${Math.random()}`,
        file,
        preview: URL.createObjectURL(file),
        type: file.type.startsWith("video/") ? "video" : "image",
      })),
    ]);
  };

  const handleFileInput = (event) => {
    if (event.target.files) handleFiles(event.target.files);
    event.target.value = "";
  };

  const handleDragOver = (event) => {
    event.preventDefault();
    event.stopPropagation();
    setDragActive(true);
  };

  const handleDragLeave = (event) => {
    event.preventDefault();
    event.stopPropagation();
    setDragActive(false);
  };

  const handleDrop = (event) => {
    event.preventDefault();
    event.stopPropagation();
    setDragActive(false);
    if (event.dataTransfer.files) handleFiles(event.dataTransfer.files);
  };

  const removeSelectedFile = (id) => {
    setSelectedFiles((prev) => {
      const item = prev.find((file) => file.id === id);
      if (item) URL.revokeObjectURL(item.preview);
      return prev.filter((file) => file.id !== id);
    });
  };

  const handleUpload = async (event) => {
    if (event) {
      event.preventDefault();
      event.stopPropagation();
    }
    if (!selectedFiles.length || isUploading) return;

    setError("");
    setSuccess("");

    const token = getAdminToken();
    if (!token) {
      setError("Session administrateur introuvable. Veuillez vous reconnecter.");
      return;
    }

    setIsUploading(true);

    try {
      const formData = new FormData();
      selectedFiles.forEach((item) => formData.append("media", item.file));

      const response = await fetch(`${API_URL}/api/media/upload`, {
        method: "POST",
        headers: { ...getAdminHeaders() },
        body: formData,
      });

      const data = await parseJsonResponse(response);

      if (response.status === 401) {
        clearAdminSession();
        throw new Error(
          "Session administrateur invalide. Veuillez vous reconnecter."
        );
      }

      if (!response.ok || !data.success) {
        throw new Error(data?.message || `Erreur HTTP ${response.status}`);
      }

      selectedFiles.forEach((item) => URL.revokeObjectURL(item.preview));
      setSelectedFiles([]);
      setSuccess(data.message || "Médias importés avec succès.");

      await loadMedia();
    } catch (err) {
      console.error("Upload error:", err);
      setError(err.message || "Impossible d'importer les médias.");
    } finally {
      setIsUploading(false);
    }
  };

  useEffect(() => {
    return () => {
      selectedFiles.forEach((item) => URL.revokeObjectURL(item.preview));
    };
  }, [selectedFiles]);

  const openMediaLibrary = (e) => {
    if (e) {
      e.preventDefault();
      e.stopPropagation();
    }
    setOpenMenuId(null);
    setShowAllInLibrary(false);
    setMediaSearch("");
    setMediaTypeFilter("all");
    setManageLibraryMode(false);
    setMediaLibraryOpen(true);
  };

  const openManageLibrary = (e, initialTab = "assign") => {
    if (e) {
      e.preventDefault();
      e.stopPropagation();
    }
    setOpenMenuId(null);
    setError("");
    setSuccess("");
    setSelectedLibraryItems([]);
    setLibraryIndex("");
    setSelectedDeleteIndices([]);
    setShowAllInLibrary(false);
    setManageLibraryMode(true);
    setManageTab(initialTab);
    setMediaLibraryOpen(true);
    loadExistingProjects();
  };

  const toggleManageModeInLibrary = () => {
    setShowAllInLibrary(false);
    if (manageLibraryMode) {
      setManageLibraryMode(false);
      setSelectedLibraryItems([]);
      setLibraryIndex("");
      setSelectedDeleteIndices([]);
    } else {
      setManageLibraryMode(true);
      setManageTab("assign");
      setSelectedLibraryItems([]);
      setLibraryIndex("");
      setSelectedDeleteIndices([]);
      loadExistingProjects();
    }
  };

  const closeMediaLibrary = (e) => {
    if (e) {
      e.preventDefault();
      e.stopPropagation();
    }
    if (isApplyingLibrary || isDeletingProjects) return;
    setMediaLibraryOpen(false);
    setManageLibraryMode(false);
    setSelectedLibraryItems([]);
    setLibraryIndex("");
    setSelectedDeleteIndices([]);
    setMediaSearch("");
    setShowAllInLibrary(false);
  };

  const toggleLibraryItem = (item) => {
    setSelectedLibraryItems((prev) =>
      prev.some((sel) => sel.id === item.id)
        ? prev.filter((sel) => sel.id !== item.id)
        : [...prev, item]
    );
  };

  const isLibraryItemSelected = (item) =>
    selectedLibraryItems.some((sel) => sel.id === item.id);

  const getLibrarySelectionNumber = (item) => {
    if (!selectedLibraryItems.some((sel) => sel.id === item.id)) return null;
    return libraryIndex.trim() !== "" ? `#${libraryIndex.trim()}` : "✓";
  };

  const handleApplyLibrary = async (event) => {
    if (event) {
      event.preventDefault();
      event.stopPropagation();
    }
    if (!selectedLibraryItems.length || isApplyingLibrary) return;

    setError("");
    const token = getAdminToken();
    if (!token) {
      setError("Session administrateur introuvable. Veuillez vous reconnecter.");
      return;
    }

    const rawIndex = libraryIndex.trim();
    if (!rawIndex) {
      setError(
        "Veuillez d'abord spécifier un numéro d'index pour cette réalisation."
      );
      return;
    }

    const parsedIndex = Number(rawIndex);
    if (!Number.isInteger(parsedIndex) || parsedIndex < 1) {
      setError(
        "Veuillez entrer un numéro d'index valide (nombre entier supérieur ou égal à 1)."
      );
      return;
    }

    setIsApplyingLibrary(true);
    setSuccess("");

    try {
      const filenames = selectedLibraryItems.map(
        (item) => item.filename || item.name || item.originalName || item.id || ""
      );
      const response = await fetch(`${API_URL}/api/media/gallery/subimages`, {
        method: "PUT",
        headers: { "Content-Type": "application/json", ...getAdminHeaders() },
        body: JSON.stringify({ index: parsedIndex, filenames }),
      });

      const data = await parseJsonResponse(response);
      if (response.status === 401) {
        clearAdminSession();
        throw new Error(
          "Session administrateur invalide. Veuillez vous reconnecter."
        );
      }
      if (!response.ok || !data.success)
        throw new Error(data?.message || `Erreur HTTP ${response.status}`);

      setSuccess(
        `${selectedLibraryItems.length} média(s) associé(s) à la réalisation #${parsedIndex}.`
      );
      setSelectedLibraryItems([]);
      setLibraryIndex("");
      setManageLibraryMode(false);
      setMediaLibraryOpen(false);
      setMediaSearch("");
      await loadExistingProjects();
    } catch (err) {
      console.error("Apply subimages error:", err);
      setError(err.message || "Impossible d'enregistrer les médias associés.");
    } finally {
      setIsApplyingLibrary(false);
    }
  };

  const toggleProjectDeleteSelection = (idx) => {
    setSelectedDeleteIndices((prev) =>
      prev.includes(idx)
        ? prev.filter((i) => i !== idx)
        : [...prev, idx].sort((a, b) => a - b)
    );
  };

  const handleBatchDeleteProjects = async () => {
    if (!selectedDeleteIndices.length || isDeletingProjects) return;

    setError("");
    setSuccess("");

    const token = getAdminToken();
    if (!token) {
      setError("Session administrateur introuvable. Veuillez vous reconnecter.");
      return;
    }

    setIsDeletingProjects(true);

    try {
      let response = await fetch(`${API_URL}/api/media/gallery`, {
        method: "DELETE",
        headers: { "Content-Type": "application/json", ...getAdminHeaders() },
        body: JSON.stringify({ indices: selectedDeleteIndices }),
      });

      if (response.status === 401) {
        clearAdminSession();
        throw new Error(
          "Session administrateur invalide. Veuillez vous reconnecter."
        );
      }

      if (!response.ok && (response.status === 404 || response.status === 405)) {
        const targetFiles = existingProjects
          .filter((p) => selectedDeleteIndices.includes(p.index))
          .map((p) => p.file);
        for (const file of targetFiles) {
          const freshRes = await fetch(`${API_URL}/api/media/gallery/facade`);
          const freshData = await parseJsonResponse(freshRes);
          const currentItem = (freshData.facades || []).find(
            (p) => p.file === file
          );
          if (currentItem) {
            const singleDelRes = await fetch(
              `${API_URL}/api/media/gallery/${currentItem.index}`,
              {
                method: "DELETE",
                headers: {
                  "Content-Type": "application/json",
                  ...getAdminHeaders(),
                },
                body: JSON.stringify({ index: currentItem.index }),
              }
            );
            if (singleDelRes.status === 401) {
              clearAdminSession();
              throw new Error(
                "Session administrateur invalide. Veuillez vous reconnecter."
              );
            }
          }
        }
      } else {
        const data = await parseJsonResponse(response);
        if (!response.ok || !data.success)
          throw new Error(data?.message || `Erreur HTTP ${response.status}`);
      }

      const count = selectedDeleteIndices.length;
      setSuccess(
        count === 1
          ? "Réalisation supprimée."
          : `${count} réalisations supprimées.`
      );
      setSelectedDeleteIndices([]);
      await loadExistingProjects();
      await loadMedia();
    } catch (err) {
      console.error("Delete projects error:", err);
      setError(err.message || "Erreur lors de la suppression.");
    } finally {
      setIsDeletingProjects(false);
    }
  };

  const openDeleteInterface = (item) => {
    setOpenMenuId(null);
    setDeleteTarget(item);
  };

  const closeDeleteInterface = (e) => {
    if (e) {
      e.preventDefault();
      e.stopPropagation();
    }
    if (!isDeleting) setDeleteTarget(null);
  };

  const handleDelete = async (event) => {
    if (event) {
      event.preventDefault();
      event.stopPropagation();
    }
    if (!deleteTarget?.id || isDeleting) return;

    setError("");
    setSuccess("");

    const token = getAdminToken();
    if (!token) {
      setError("Session administrateur introuvable. Veuillez vous reconnecter.");
      return;
    }

    setIsDeleting(true);

    try {
      const response = await fetch(
        `${API_URL}/api/media/${encodeURIComponent(deleteTarget.id)}`,
        {
          method: "DELETE",
          headers: { ...getAdminHeaders() },
        }
      );

      const data = await parseJsonResponse(response);
      if (response.status === 401) {
        clearAdminSession();
        throw new Error(
          "Session administrateur invalide. Veuillez vous reconnecter."
        );
      }

      if (!response.ok || !data.success)
        throw new Error(data?.message || "Impossible de supprimer le média.");

      const deletedId = deleteTarget.id;
      setMedia((prev) => prev.filter((item) => item.id !== deletedId));
      setSelectedLibraryItems((prev) =>
        prev.filter((item) => item.id !== deletedId)
      );
      setDeleteTarget(null);
      setSuccess("Média supprimé avec succès.");
      await loadExistingProjects();
    } catch (err) {
      console.error("Delete media error:", err);
      setError(err.message || "Impossible de supprimer le média.");
    } finally {
      setIsDeleting(false);
    }
  };

  const clampCrop = useCallback(
    (x, y, width, containerWidth = 1000, containerHeight = 500, aspectRatio = 2) => {
      const ratio = aspectRatio || 2;
      const safeContainerWidth = Math.max(containerWidth || 1000, 50);
      const safeContainerHeight = Math.max(containerHeight || 500, 50);
      const widthToHeightPercent =
        safeContainerWidth / safeContainerHeight / ratio;
      const minWidth = 10;
      let newWidth = Math.max(minWidth, Number(width) || minWidth);

      const maxWidthHorizontal = Math.min(x, 100 - x) * 2;
      const maxHeightPercent = Math.min(y, 100 - y) * 2;
      const maxWidthVertical = maxHeightPercent / (widthToHeightPercent || 1);
      const maxAllowedWidth = Math.min(
        100,
        100 / (widthToHeightPercent || 1),
        maxWidthHorizontal,
        maxWidthVertical
      );

      newWidth = Math.min(newWidth, Math.max(minWidth, maxAllowedWidth));
      const newHeight = newWidth * widthToHeightPercent;
      const halfWidth = newWidth / 2;
      const halfHeight = newHeight / 2;
      const newX = Math.max(halfWidth, Math.min(100 - halfWidth, x));
      const newY = Math.max(halfHeight, Math.min(100 - halfHeight, y));

      return {
        x: Number(newX.toFixed(4)),
        y: Number(newY.toFixed(4)),
        width: Number(newWidth.toFixed(4)),
        height: Number(newHeight.toFixed(4)),
      };
    },
    []
  );

  const openHomepageEditor = (item, slot) => {
    setOpenMenuId(null);
    setError("");
    setSuccess("");
    const configuration = HOMEPAGE_SLOTS[slot];
    if (!configuration) return;
    const isVideo = getMediaType(item) === "video";
    setMediaCrop({
      x: 50,
      y: 50,
      width: isVideo ? 100 : 70,
      height: isVideo ? 100 : 35,
    });
    setMediaEditor({
      item,
      slot,
      label: configuration.label,
      endpoint: configuration.endpoint,
      ratio: configuration.ratio,
      type: isVideo ? "video" : "image",
    });
  };

  const openGalleryEditor = (item) => {
    setOpenMenuId(null);
    setError("");
    setSuccess("");
    setGalleryTitle("");
    setGalleryDescription("");
    setGalleryIndex("");
    const isVideo = getMediaType(item) === "video";
    setMediaCrop({
      x: 50,
      y: 50,
      width: isVideo ? 100 : 60,
      height: isVideo ? 100 : 45,
    });
    setMediaEditor({
      item,
      slot: "gallery",
      label: "Galerie Façade",
      endpoint: "/api/media/gallery/facade",
      ratio: 4 / 3,
      type: isVideo ? "video" : "image",
    });
  };

  const handleEditorMediaLoad = () => {
    if (mediaEditor?.type === "video") return;
    const el = editorMediaRef.current;
    if (!el) return;
    const rect = el.getBoundingClientRect();
    const width = rect.width || el.naturalWidth || 600;
    const height = rect.height || el.naturalHeight || 400;
    setMediaCrop((prev) =>
      clampCrop(
        50,
        50,
        prev.width || (mediaEditor?.slot === "gallery" ? 60 : 70),
        width,
        height,
        mediaEditor?.ratio || 2
      )
    );
  };

  const handleCropPointerDown = (event) => {
    if (
      event.target.closest("[data-image-resize]") ||
      event.pointerType === "touch"
    )
      return;
    event.preventDefault();
    event.stopPropagation();
    const container = event.currentTarget.parentElement;
    if (!container) return;

    const rect = container.getBoundingClientRect();
    const startPointerX = event.clientX;
    const startPointerY = event.clientY;
    const startX = mediaCrop.x;
    const startY = mediaCrop.y;

    setIsDraggingCrop(true);

    const handlePointerMove = (moveEvent) => {
      const deltaX = ((moveEvent.clientX - startPointerX) / rect.width) * 100;
      const deltaY = ((moveEvent.clientY - startPointerY) / rect.height) * 100;
      const halfWidth = mediaCrop.width / 2;
      const halfHeight = mediaCrop.height / 2;
      const newX = Math.max(
        halfWidth,
        Math.min(100 - halfWidth, startX + deltaX)
      );
      const newY = Math.max(
        halfHeight,
        Math.min(100 - halfHeight, startY + deltaY)
      );
      setMediaCrop((prev) => ({
        ...prev,
        x: Number(newX.toFixed(4)),
        y: Number(newY.toFixed(4)),
      }));
    };

    const handlePointerUp = () => {
      setIsDraggingCrop(false);
      window.removeEventListener("pointermove", handlePointerMove);
      window.removeEventListener("pointerup", handlePointerUp);
      window.removeEventListener("pointercancel", handlePointerUp);
    };

    window.addEventListener("pointermove", handlePointerMove);
    window.addEventListener("pointerup", handlePointerUp);
    window.addEventListener("pointercancel", handlePointerUp);
  };

  const resizeMediaCrop = (event) => {
    event.preventDefault();
    event.stopPropagation();
    const container = event.currentTarget.parentElement?.parentElement;
    if (!container) return;

    const rect = container.getBoundingClientRect();
    const startX = event.clientX;
    const startY = event.clientY;
    const startWidth = mediaCrop.width;

    const handlePointerMove = (moveEvent) => {
      const deltaX = moveEvent.clientX - startX;
      const deltaY = moveEvent.clientY - startY;
      const delta = Math.abs(deltaX) > Math.abs(deltaY) ? deltaX : deltaY;
      const deltaPercent = (delta / rect.width) * 100;
      setMediaCrop(
        clampCrop(
          mediaCrop.x,
          mediaCrop.y,
          startWidth + deltaPercent,
          rect.width,
          rect.height,
          mediaEditor?.ratio || 2
        )
      );
    };

    const handlePointerUp = () => {
      window.removeEventListener("pointermove", handlePointerMove);
      window.removeEventListener("pointerup", handlePointerUp);
      window.removeEventListener("pointercancel", handlePointerUp);
    };

    window.addEventListener("pointermove", handlePointerMove);
    window.addEventListener("pointerup", handlePointerUp);
    window.addEventListener("pointercancel", handlePointerUp);
  };

  const applyMedia = async (event) => {
    if (event) {
      event.preventDefault();
      event.stopPropagation();
    }
    if (!mediaEditor?.item?.id || isSavingMedia) return;

    setError("");
    setSuccess("");

    const token = getAdminToken();
    if (!token) {
      setError("Session administrateur introuvable. Veuillez vous reconnecter.");
      return;
    }

    if (mediaEditor.slot === "gallery") {
      const rawIndex = galleryIndex.trim();
      if (!rawIndex) {
        setError(
          "Veuillez d'abord spécifier un numéro d'index pour cette réalisation."
        );
        return;
      }
      const parsedIndex = Number(rawIndex);
      if (!Number.isInteger(parsedIndex) || parsedIndex < 1) {
        setError(
          "Veuillez entrer un numéro d'index valide (nombre entier supérieur ou égal à 1)."
        );
        return;
      }
    }

    setIsSavingMedia(true);

    try {
      const isVideo = mediaEditor.type === "video";
      const mediaPayload = isVideo
        ? {
            file: mediaEditor.item.id,
            x: 50,
            y: 50,
            width: 100,
            height: 100,
            zoom: 1,
            offsetX: 0,
            offsetY: 0,
          }
        : {
            file: mediaEditor.item.id,
            x: Number(mediaCrop.x.toFixed(4)),
            y: Number(mediaCrop.y.toFixed(4)),
            width: Number(Math.max(mediaCrop.width || 10, 0.01).toFixed(4)),
            height: Number(Math.max(mediaCrop.height || 10, 0.01).toFixed(4)),
            zoom: Number(
              (100 / Math.max(mediaCrop.width || 10, 0.01)).toFixed(4)
            ),
            offsetX: Number(
              (
                -(
                  (100 / Math.max(mediaCrop.width || 10, 0.01)) *
                  (mediaCrop.x - 50)
                )
              ).toFixed(4)
            ),
            offsetY: Number(
              (
                -(
                  (100 / Math.max(mediaCrop.width || 10, 0.01)) *
                  (mediaCrop.y - 50)
                )
              ).toFixed(4)
            ),
          };

      if (mediaEditor.slot === "gallery") {
        const galleryData = {
          ...mediaPayload,
          index: Number(galleryIndex.trim()),
        };
        const title = galleryTitle.trim();
        const description = galleryDescription.trim();
        if (title) galleryData.title = title;
        if (description) galleryData.description = description;

        const response = await fetch(`${API_URL}/api/media/gallery/facade`, {
          method: "PUT",
          headers: { "Content-Type": "application/json", ...getAdminHeaders() },
          body: JSON.stringify(galleryData),
        });

        const data = await parseJsonResponse(response);
        if (response.status === 401) {
          clearAdminSession();
          throw new Error(
            "Session administrateur invalide. Veuillez vous reconnecter."
          );
        }
        if (!response.ok || !data.success)
          throw new Error(data?.message || `Erreur HTTP ${response.status}`);

        setSuccess(`Réalisation #${galleryData.index} enregistrée avec succès.`);
        setMediaEditor(null);
        await loadExistingProjects();
        return;
      }

      const response = await fetch(`${API_URL}${mediaEditor.endpoint}`, {
        method: "PUT",
        headers: { "Content-Type": "application/json", ...getAdminHeaders() },
        body: JSON.stringify(mediaPayload),
      });

      const data = await parseJsonResponse(response);
      if (response.status === 401) {
        clearAdminSession();
        throw new Error(
          "Session administrateur invalide. Veuillez vous reconnecter."
        );
      }
      if (!response.ok || !data.success)
        throw new Error(data?.message || `Erreur HTTP ${response.status}`);

      setSuccess(`${mediaEditor.label} enregistré avec succès.`);
      setMediaEditor(null);
    } catch (err) {
      console.error("Save media error:", err);
      setError(err.message || "Impossible d'enregistrer le média.");
    } finally {
      setIsSavingMedia(false);
    }
  };

  const closeMediaEditor = (e) => {
    if (e) {
      e.preventDefault();
      e.stopPropagation();
    }
    if (isSavingMedia) return;
    setMediaEditor(null);
  };

  const renderHomepageMenu = (item) => {
    const slots = [
      ["banner", "Bannière", "2:1"],
      ["introduction", "Introduction", "2:1"],
      ["finale", "Finale", "2:1"],
    ];
    const isVideo = getMediaType(item) === "video";

    return (
      <>
        <div
          className="fixed inset-0 z-40 cursor-default"
          onClick={(e) => {
            e.preventDefault();
            e.stopPropagation();
            setOpenMenuId(null);
          }}
        />
        <div
          className="absolute right-0 top-10 z-50 w-56 overflow-hidden rounded-sm border border-rule-strong bg-white py-1 shadow-xl"
          onClick={(e) => e.stopPropagation()}
        >
          <div className="flex items-center justify-between border-b border-rule px-3 py-1.5 text-[10px] font-semibold uppercase tracking-[0.14em] text-stone">
            <span>Page d'accueil</span>
            {isVideo && (
              <span className="text-gold font-semibold">Vidéo</span>
            )}
          </div>
          {slots.map(([slot, label, ratio]) => (
            <button
              key={slot}
              type="button"
              onClick={(e) => {
                e.preventDefault();
                e.stopPropagation();
                openHomepageEditor(item, slot);
              }}
              className="flex w-full items-center justify-between px-3 py-2 text-left text-xs font-medium text-umber transition hover:bg-cream hover:text-gold cursor-pointer"
            >
              <span>{label}</span>
              <span className="font-mono text-[10px] text-stone-light">
                {isVideo ? "Plein écran" : ratio}
              </span>
            </button>
          ))}
          <div className="border-t border-rule my-1" />
          <button
            type="button"
            onClick={(e) => {
              e.preventDefault();
              e.stopPropagation();
              openGalleryEditor(item);
            }}
            className="flex w-full items-center justify-between px-3 py-2 text-left text-xs font-medium text-umber transition hover:bg-cream hover:text-gold cursor-pointer"
          >
            <span>Galerie Façade</span>
            <span className="font-mono text-[10px] text-stone-light">
              {isVideo ? "Vidéo" : "4:3"}
            </span>
          </button>
        </div>
      </>
    );
  };

  const renderMediaPreview = (item) => {
    const type = getMediaType(item);
    const url = getMediaUrl(item);

    if (type === "image") {
      return (
        <img
          src={url}
          alt={item.name || item.originalName || "Image"}
          referrerPolicy="no-referrer"
          className="block h-full w-full object-cover"
          loading="lazy"
          onError={(e) => {
            e.currentTarget.style.display = "none";
            if (e.currentTarget.nextElementSibling) {
              e.currentTarget.nextElementSibling.classList.remove("hidden");
            }
          }}
        />
      );
    }
    if (type === "video") {
      return (
        <div className="relative h-full w-full bg-umber">
          <video
            src={url}
            className="block h-full w-full object-cover"
            muted
            playsInline
            preload="metadata"
          />
          <div className="pointer-events-none absolute inset-0 flex items-center justify-center bg-umber/30">
            <div className="flex h-9 w-9 items-center justify-center rounded-full bg-umber/80 text-gold-bright border border-gold-bright/40">
              <Play size={14} className="ml-0.5 fill-gold-bright" />
            </div>
          </div>
        </div>
      );
    }
    return (
      <div className="flex h-full flex-col items-center justify-center gap-2 text-stone">
        <FileImage size={22} />
        <span className="text-xs">Type inconnu</span>
      </div>
    );
  };

  const renderMediaCard = (item, library = false) => {
    const type = getMediaType(item);
    const selected =
      manageLibraryMode &&
      manageTab === "assign" &&
      library &&
      isLibraryItemSelected(item);
    const selectionBadge = selected ? getLibrarySelectionNumber(item) : null;

    return (
      <article
        key={item.id}
        onClick={
          manageLibraryMode && manageTab === "assign" && library
            ? (e) => {
                e.preventDefault();
                toggleLibraryItem(item);
              }
            : undefined
        }
        className={`group relative rounded-sm border bg-white transition ${
          selected
            ? "border-gold ring-2 ring-gold/25"
            : "border-rule hover:border-gold-border"
        } ${
          manageLibraryMode && manageTab === "assign" && library
            ? "cursor-pointer"
            : ""
        } ${openMenuId === item.id ? "z-30" : "z-10"}`}
      >
        <div className="relative aspect-video overflow-hidden rounded-t-sm bg-cream">
          {renderMediaPreview(item)}
          <div className="hidden h-full w-full flex-col items-center justify-center bg-cream text-stone">
            <FileImage size={22} className="text-gold/60" />
            <span className="text-[10px] mt-1">Image indisponible</span>
          </div>

          {manageLibraryMode && manageTab === "assign" && library && (
            <>
              <div
                className={`absolute inset-0 transition ${
                  selected ? "bg-gold/20" : "bg-transparent group-hover:bg-umber/5"
                }`}
              />
              <div
                className={`absolute left-2 top-2 flex h-6 w-6 items-center justify-center rounded-sm border text-xs font-semibold ${
                  selected
                    ? "border-gold bg-gold text-ivory"
                    : "border-ivory/80 bg-white/90 text-transparent"
                }`}
              >
                {selected && <Check size={13} />}
              </div>
              {selected && (
                <div className="absolute bottom-2 right-2 flex h-6 min-w-6 items-center justify-center rounded-sm bg-umber px-2 font-mono text-[11px] font-medium text-gold-bright">
                  {selectionBadge}
                </div>
              )}
            </>
          )}

          {!manageLibraryMode && (
            <button
              type="button"
              onClick={(e) => {
                e.preventDefault();
                e.stopPropagation();
                openDeleteInterface(item);
              }}
              className="absolute bottom-2 left-2 z-20 flex h-8 w-8 items-center justify-center rounded-sm bg-umber/75 text-ivory backdrop-blur-xs transition hover:bg-rust cursor-pointer"
              title="Supprimer ce média"
              aria-label="Supprimer ce média"
            >
              <Trash2 size={14} />
            </button>
          )}
        </div>

        {!manageLibraryMode && (
          <div className="absolute right-2 top-2 z-20">
            <button
              type="button"
              onClick={(e) => {
                e.preventDefault();
                e.stopPropagation();
                setOpenMenuId(openMenuId === item.id ? null : item.id);
              }}
              className="flex h-8 w-8 items-center justify-center rounded-sm bg-ivory/92 text-umber border border-rule/60 backdrop-blur-xs transition hover:bg-white hover:text-gold cursor-pointer"
              title="Assigner à un emplacement"
              aria-label="Options du média"
            >
              <MoreVertical size={15} />
            </button>
            {openMenuId === item.id && renderHomepageMenu(item)}
          </div>
        )}

        <div
          className={`flex min-w-0 items-center gap-2 px-3 py-2.5 border-t border-rule ${
            library ? "px-2.5" : ""
          }`}
        >
          {type === "image" ? (
            <FileImage size={13} className="shrink-0 text-stone-light" />
          ) : (
            <Film size={13} className="shrink-0 text-gold" />
          )}
          <span className="truncate text-[11px] text-taupe">
            {item.name || item.originalName || item.filename || "Média"}
          </span>
        </div>
      </article>
    );
  };

  const previewMedia = media.slice(0, 4);
  const remainingMedia = Math.max(media.length - 4, 0);

  const filteredMedia = useMemo(() => {
    return media.filter((item) => {
      const search = mediaSearch.trim().toLowerCase();
      const matchSearch =
        !search ||
        (item.name || item.originalName || item.filename || "")
          .toLowerCase()
          .includes(search);
      if (!matchSearch) return false;

      if (mediaTypeFilter === "image") return getMediaType(item) === "image";
      if (mediaTypeFilter === "video") return getMediaType(item) === "video";
      return true;
    });
  }, [media, mediaSearch, mediaTypeFilter, getMediaType]);

  const INITIAL_LIMIT = 24;
  const displayedLibraryMedia = showAllInLibrary
    ? filteredMedia
    : filteredMedia.slice(0, INITIAL_LIMIT);
  const remainingLibraryCount = Math.max(
    filteredMedia.length - INITIAL_LIMIT,
    0
  );

  const isGalleryIndexValid =
    Number.isInteger(Number(galleryIndex.trim())) &&
    Number(galleryIndex.trim()) >= 1;
  const isLibraryIndexValid =
    Number.isInteger(Number(libraryIndex.trim())) &&
    Number(libraryIndex.trim()) >= 1;

  const renderCrop = () => (
    <div
      className="absolute border-2 border-gold-bright bg-transparent ring-2 ring-umber/60"
      style={{
        left: `${mediaCrop.x}%`,
        top: `${mediaCrop.y}%`,
        width: `${mediaCrop.width}%`,
        height: `${mediaCrop.height}%`,
        transform: "translate(-50%, -50%)",
        cursor: isDraggingCrop ? "grabbing" : "grab",
        touchAction: "none",
        userSelect: "none",
        WebkitUserSelect: "none",
      }}
      onPointerDown={handleCropPointerDown}
    >
      <div className="pointer-events-none absolute inset-0 flex items-center justify-center">
        <div className="flex h-9 w-9 items-center justify-center rounded-sm border border-gold-border bg-ivory/95 text-umber shadow-md sm:h-10 sm:w-10">
          <Move size={15} className="text-gold" />
        </div>
      </div>
      <div className="pointer-events-none absolute left-0 right-0 top-1/3 h-px bg-gold-bright/45" />
      <div className="pointer-events-none absolute left-0 right-0 top-2/3 h-px bg-gold-bright/45" />
      <div className="pointer-events-none absolute bottom-0 left-1/3 top-0 w-px bg-gold-bright/45" />
      <div className="pointer-events-none absolute bottom-0 left-2/3 top-0 w-px bg-gold-bright/45" />
      <div
        data-image-resize
        onPointerDown={resizeMediaCrop}
        className="absolute -bottom-2.5 -right-2.5 hidden h-6 w-6 cursor-se-resize items-center justify-center rounded-sm border-2 border-ivory bg-gold shadow-md transition-transform hover:scale-110 sm:flex"
        style={{ touchAction: "none", userSelect: "none" }}
      >
        <div className="h-1.5 w-1.5 rounded-full bg-ivory" />
      </div>
    </div>
  );

  return (
    <div className="space-y-8">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-end sm:justify-between gap-4 border-b border-rule pb-6">
        <div>
          <p className="text-[11px] font-semibold uppercase tracking-[0.2em] text-gold">
            Médiathèque &amp; galerie
          </p>
          <h1 className="mt-1.5 font-display text-3xl sm:text-4xl font-normal tracking-tight text-umber">
            Médias &amp; projets
          </h1>
          <p className="mt-1 text-sm text-stone">
            Importez vos visuels, ajustez le cadrage des emplacements de l'accueil et administrez les réalisations.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={(e) => openManageLibrary(e, "assign")}
            className="inline-flex h-9 items-center gap-1.5 rounded-sm border border-rule-strong bg-white px-3.5 text-xs font-medium text-umber hover:border-gold hover:text-gold transition cursor-pointer whitespace-nowrap"
          >
            <Layers size={14} />
            <span>Gérer la galerie</span>
          </button>
          <button
            type="button"
            onClick={() => {
              loadMedia();
              loadExistingProjects();
            }}
            disabled={isLoadingMedia}
            className="inline-flex h-9 items-center gap-1.5 rounded-sm border border-rule-strong bg-white px-3.5 text-xs font-medium text-umber hover:border-gold hover:text-gold transition cursor-pointer whitespace-nowrap disabled:opacity-50"
          >
            <RefreshCw
              size={13}
              className={isLoadingMedia ? "animate-spin" : ""}
            />
            <span>Actualiser</span>
          </button>
        </div>
      </div>

      {/* Status Alerts */}
      {error && (
        <div
          role="alert"
          className="flex items-center justify-between gap-3 rounded-sm border border-rust-border bg-rust-bg px-4 py-3 text-xs font-medium text-rust"
        >
          <div className="flex items-center gap-2">
            <AlertCircle size={15} className="shrink-0" />
            <span>{error}</span>
          </div>
          <button
            type="button"
            onClick={() => setError("")}
            className="text-rust hover:opacity-75 cursor-pointer"
            aria-label="Fermer l'alerte"
          >
            <X size={15} />
          </button>
        </div>
      )}

      {success && (
        <div
          role="status"
          className="flex items-center justify-between gap-3 rounded-sm border border-olive-border bg-olive-bg px-4 py-3 text-xs font-medium text-olive"
        >
          <div className="flex items-center gap-2">
            <CheckCircle2 size={15} className="shrink-0" />
            <span>{success}</span>
          </div>
          <button
            type="button"
            onClick={() => setSuccess("")}
            className="text-olive hover:opacity-75 cursor-pointer"
            aria-label="Fermer la notification"
          >
            <X size={15} />
          </button>
        </div>
      )}

      {/* Upload Section */}
      <section className="rounded-sm border border-rule bg-white overflow-hidden">
        <div className="flex items-center justify-between border-b border-rule bg-ivory-soft px-6 py-4">
          <div>
            <h2 className="font-display text-2xl font-normal text-umber leading-tight">
              Importer des médias
            </h2>
            <p className="mt-0.5 text-xs text-stone">
              Images et vidéos · sélection multiple ou glisser-déposer
            </p>
          </div>
          <div className="flex items-center gap-2 text-stone-light">
            <ImageIcon size={16} />
            <Video size={16} />
          </div>
        </div>

        <div className="p-6">
          <div
            onDragOver={handleDragOver}
            onDragLeave={handleDragLeave}
            onDrop={handleDrop}
            onClick={() => fileInputRef.current?.click()}
            className={`cursor-pointer rounded-sm border border-dashed px-6 py-8 text-center transition ${
              dragActive
                ? "border-gold bg-gold-soft/50"
                : "border-rule-strong bg-ivory/60 hover:border-gold hover:bg-cream/40"
            }`}
          >
            <div className="mx-auto flex h-11 w-11 items-center justify-center rounded-sm border border-rule bg-white text-gold">
              <Upload size={18} strokeWidth={1.7} />
            </div>
            <p className="mt-3 text-sm font-medium text-umber">
              Déposez vos fichiers ici
            </p>
            <p className="mt-1 text-xs text-stone">
              ou cliquez pour parcourir vos images et vidéos
            </p>
            <input
              ref={fileInputRef}
              type="file"
              multiple
              accept="image/*,video/*"
              onChange={handleFileInput}
              className="hidden"
            />
          </div>

          {selectedFiles.length > 0 && (
            <div className="mt-6 space-y-4">
              <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4">
                {selectedFiles.map((item) => (
                  <div
                    key={item.id}
                    className="group relative overflow-hidden rounded-sm border border-rule bg-white"
                  >
                    <div className="aspect-video bg-cream">
                      {item.type === "image" ? (
                        <img
                          src={item.preview}
                          alt={item.file.name}
                          className="h-full w-full object-cover"
                        />
                      ) : (
                        <video
                          src={item.preview}
                          className="h-full w-full object-cover"
                          muted
                          controls
                        />
                      )}
                    </div>
                    <button
                      type="button"
                      onClick={(e) => {
                        e.preventDefault();
                        e.stopPropagation();
                        removeSelectedFile(item.id);
                      }}
                      className="absolute right-2 top-2 flex h-7 w-7 items-center justify-center rounded-sm bg-umber/80 text-ivory transition hover:bg-rust cursor-pointer"
                      aria-label="Retirer ce fichier"
                    >
                      <X size={13} />
                    </button>
                    <div className="border-t border-rule px-2.5 py-2">
                      <span className="block truncate text-[11px] text-taupe">
                        {item.file.name}
                      </span>
                    </div>
                  </div>
                ))}
              </div>

              <div className="flex items-center justify-between pt-2 border-t border-rule">
                <span className="text-xs text-stone font-mono tabular-nums">
                  {selectedFiles.length} fichier(s) prêt(s)
                </span>
                <button
                  type="button"
                  onClick={handleUpload}
                  disabled={isUploading}
                  className="inline-flex h-10 items-center gap-2 rounded-sm bg-umber px-5 text-xs font-semibold uppercase tracking-[0.14em] text-ivory transition hover:bg-gold disabled:opacity-50 cursor-pointer"
                >
                  {isUploading ? (
                    <Loader2 size={14} className="animate-spin" />
                  ) : (
                    <Upload size={14} />
                  )}
                  <span>
                    {isUploading ? "Importation..." : "Importer la sélection"}
                  </span>
                </button>
              </div>
            </div>
          )}
        </div>
      </section>

      {/* Media Grid Preview */}
      <section className="rounded-sm border border-rule bg-white overflow-hidden">
        <div className="flex flex-col gap-3 border-b border-rule bg-ivory-soft px-6 py-4 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <h2 className="font-display text-2xl font-normal text-umber leading-tight">
              Médias disponibles
            </h2>
            <p className="mt-0.5 text-xs text-stone font-mono tabular-nums">
              {media.length} média(s) enregistré(s) · menu ⋮ pour placer ou recadrer
            </p>
          </div>
          {media.length > 0 && (
            <button
              type="button"
              onClick={openMediaLibrary}
              className="self-start sm:self-auto inline-flex h-9 items-center gap-1.5 rounded-sm border border-rule-strong bg-white px-3.5 text-xs font-medium text-umber hover:border-gold hover:text-gold transition cursor-pointer whitespace-nowrap"
            >
              <Maximize2 size={13} />
              <span>Ouvrir la bibliothèque</span>
            </button>
          )}
        </div>

        <div className="p-6">
          {isLoadingMedia ? (
            <div className="flex min-h-[180px] flex-col items-center justify-center gap-2 text-stone">
              <Loader2 size={20} className="animate-spin text-gold" />
              <span className="text-xs">Chargement de la médiathèque...</span>
            </div>
          ) : media.length === 0 ? (
            <p className="text-center text-sm text-stone py-10">
              Aucun média disponible. Importez des photos ou vidéos ci-dessus.
            </p>
          ) : (
            <>
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
                {previewMedia.map((item) => renderMediaCard(item))}
              </div>
              {remainingMedia > 0 && (
                <div className="mt-6 flex justify-center">
                  <button
                    type="button"
                    onClick={openMediaLibrary}
                    className="inline-flex h-10 items-center gap-2 rounded-sm border border-rule-strong bg-ivory-soft px-5 text-xs font-medium text-umber hover:border-gold hover:bg-cream hover:text-gold transition cursor-pointer"
                  >
                    <Maximize2 size={14} />
                    <span>
                      Afficher les {remainingMedia} autre(s) média(s)
                    </span>
                  </button>
                </div>
              )}
            </>
          )}
        </div>
      </section>

      {/* Published Projects Summary Strip */}
      <section className="rounded-sm border border-rule bg-white overflow-hidden">
        <div className="flex flex-col gap-3 border-b border-rule bg-ivory-soft px-6 py-4 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <h2 className="font-display text-2xl font-normal text-umber leading-tight">
              Réalisations en ligne
            </h2>
            <p className="mt-0.5 text-xs text-stone font-mono tabular-nums">
              {existingProjects.length} projet(s) publié(s) dans la galerie
            </p>
          </div>
          <button
            type="button"
            onClick={(e) => openManageLibrary(e, "delete")}
            className="self-start sm:self-auto inline-flex h-9 items-center gap-1.5 rounded-sm border border-rule-strong bg-white px-3.5 text-xs font-medium text-taupe hover:border-rust-border hover:bg-rust-bg hover:text-rust transition cursor-pointer whitespace-nowrap"
          >
            <Trash2 size={13} />
            <span>Supprimer des réalisations</span>
          </button>
        </div>

        <div className="p-6">
          {isLoadingProjects ? (
            <div className="flex min-h-[110px] items-center justify-center">
              <Loader2 size={18} className="animate-spin text-gold" />
            </div>
          ) : existingProjects.length === 0 ? (
            <p className="text-center text-sm text-stone py-6">
              Aucune réalisation enregistrée dans la galerie.
            </p>
          ) : (
            <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-5">
              {existingProjects.map((project) => (
                <div
                  key={project.index}
                  className="rounded-sm border border-rule bg-ivory/40 overflow-hidden"
                >
                  <div className="relative aspect-[4/3] bg-cream overflow-hidden">
                    <img
                      src={getMediaUrl(project)}
                      alt={project.title || `Réalisation ${project.index}`}
                      referrerPolicy="no-referrer"
                      className="h-full w-full object-cover"
                    />
                    <span className="absolute left-2 top-2 rounded-sm bg-umber/85 px-2 py-0.5 font-mono text-[10px] font-medium tabular-nums text-gold-bright">
                      #{project.index}
                    </span>
                  </div>
                  <div className="px-2.5 py-2 border-t border-rule">
                    <p className="truncate text-xs font-medium text-umber">
                      {project.title || `Réalisation #${project.index}`}
                    </p>
                    <p className="text-[10px] font-mono tabular-nums text-stone-light mt-0.5">
                      {Array.isArray(project.subimages)
                        ? `${project.subimages.length} sous-média(s)`
                        : "Couverture"}
                    </p>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </section>

      {/* Delete Media Modal */}
      {deleteTarget && (
        <div className="fixed inset-0 z-[300] flex items-center justify-center p-4">
          <div
            className="absolute inset-0 bg-umber/65 backdrop-blur-xs"
            onClick={closeDeleteInterface}
          />
          <div className="relative w-full max-w-md overflow-hidden rounded-sm border border-rule-strong bg-ivory shadow-2xl p-6 space-y-4">
            <div className="flex items-start gap-3">
              <div className="h-9 w-9 shrink-0 rounded-sm bg-rust-bg border border-rust-border text-rust flex items-center justify-center">
                <Trash2 size={16} />
              </div>
              <div>
                <h2 className="font-display text-2xl font-normal text-umber leading-tight">
                  Supprimer le média
                </h2>
                <p className="mt-1 text-xs leading-relaxed text-stone">
                  Cette action est définitive. Le fichier{" "}
                  <span className="font-medium text-umber break-all">
                    {deleteTarget.name || deleteTarget.originalName || deleteTarget.id}
                  </span>{" "}
                  sera retiré de la bibliothèque.
                </p>
              </div>
            </div>

            <div className="flex justify-end gap-2 pt-3 border-t border-rule">
              <button
                type="button"
                onClick={closeDeleteInterface}
                disabled={isDeleting}
                className="h-9 rounded-sm border border-rule-strong bg-white px-4 text-xs font-medium text-taupe hover:text-umber transition cursor-pointer"
              >
                Annuler
              </button>
              <button
                type="button"
                onClick={handleDelete}
                disabled={isDeleting}
                className="h-9 rounded-sm bg-rust px-4 text-xs font-semibold text-ivory hover:opacity-90 disabled:opacity-50 transition cursor-pointer"
              >
                {isDeleting ? "Suppression..." : "Supprimer"}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Media Library & Gallery Manager Modal */}
      {mediaLibraryOpen && (
        <div className="fixed inset-0 z-[100] flex items-center justify-center p-3 sm:p-5">
          <div
            className="absolute inset-0 bg-umber/65 backdrop-blur-xs"
            onClick={closeMediaLibrary}
          />
          <div className="relative flex h-[92vh] w-full max-w-6xl flex-col overflow-hidden rounded-sm border border-rule-strong bg-ivory shadow-2xl">
            {/* Modal Header */}
            <div className="shrink-0 border-b border-rule px-5 py-4 flex justify-between items-center bg-white">
              <div>
                <h2 className="font-display text-2xl font-normal text-umber leading-tight">
                  {manageLibraryMode
                    ? manageTab === "assign"
                      ? "Lier des sous-médias"
                      : "Supprimer des réalisations"
                    : "Bibliothèque média"}
                </h2>
                <p className="text-xs font-mono tabular-nums text-stone mt-0.5">
                  {filteredMedia.length} média(s) trouvé(s)
                </p>
              </div>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={toggleManageModeInLibrary}
                  className="h-9 px-3.5 rounded-sm border border-rule-strong bg-ivory-soft text-xs font-medium text-umber hover:border-gold hover:text-gold transition cursor-pointer whitespace-nowrap"
                >
                  {manageLibraryMode ? "Mode standard" : "Gérer la galerie"}
                </button>
                <button
                  type="button"
                  onClick={closeMediaLibrary}
                  className="p-2 rounded-sm text-stone hover:text-umber hover:bg-cream transition cursor-pointer"
                  aria-label="Fermer"
                >
                  <X size={18} />
                </button>
              </div>
            </div>

            {/* Manage Tabs */}
            {manageLibraryMode && (
              <div className="flex border-b border-rule bg-ivory-soft px-5 gap-2 overflow-x-auto">
                <button
                  type="button"
                  onClick={() => setManageTab("assign")}
                  className={`py-3 px-3 text-xs font-semibold border-b-2 inline-flex items-center gap-1.5 whitespace-nowrap cursor-pointer transition ${
                    manageTab === "assign"
                      ? "border-gold text-gold"
                      : "border-transparent text-stone hover:text-umber"
                  }`}
                >
                  <PlusCircle size={14} />
                  <span>1. Sélectionner &amp; lier sous-médias</span>
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setManageTab("delete");
                    loadExistingProjects();
                  }}
                  className={`py-3 px-3 text-xs font-semibold border-b-2 inline-flex items-center gap-1.5 whitespace-nowrap cursor-pointer transition ${
                    manageTab === "delete"
                      ? "border-rust text-rust"
                      : "border-transparent text-stone hover:text-umber"
                  }`}
                >
                  <Trash2 size={14} />
                  <span>
                    2. Supprimer des réalisations ({existingProjects.length})
                  </span>
                </button>
              </div>
            )}

            {/* Search & Filter */}
            {(!manageLibraryMode || manageTab === "assign") && (
              <div className="px-5 py-3.5 border-b border-rule bg-white flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3">
                <div className="flex items-center gap-2 rounded-sm border border-rule-strong bg-ivory-soft px-3 h-9 w-full sm:max-w-md focus-within:border-gold focus-within:bg-white transition">
                  <Search size={14} className="text-stone-light shrink-0" />
                  <input
                    type="text"
                    value={mediaSearch}
                    onChange={(e) => setMediaSearch(e.target.value)}
                    placeholder="Rechercher par nom de fichier..."
                    className="w-full bg-transparent text-xs text-umber placeholder:text-stone-light outline-none"
                  />
                  {mediaSearch && (
                    <button
                      type="button"
                      onClick={() => setMediaSearch("")}
                      className="text-stone hover:text-umber cursor-pointer"
                      aria-label="Effacer la recherche"
                    >
                      <X size={13} />
                    </button>
                  )}
                </div>

                <div className="flex items-center gap-1.5 self-start sm:self-auto">
                  {[
                    ["all", "Tous"],
                    ["image", "Images"],
                    ["video", "Vidéos"],
                  ].map(([key, label]) => (
                    <button
                      key={key}
                      type="button"
                      onClick={() => setMediaTypeFilter(key)}
                      className={`px-3 py-1.5 text-xs rounded-sm font-medium transition cursor-pointer ${
                        mediaTypeFilter === key
                          ? "bg-umber text-ivory"
                          : "bg-cream/80 text-taupe hover:bg-sand"
                      }`}
                    >
                      {label}
                    </button>
                  ))}
                </div>
              </div>
            )}

            {/* Assign Index Bar */}
            {manageLibraryMode && manageTab === "assign" && (
              <div className="px-5 py-3 bg-gold-soft/60 border-b border-gold-border flex flex-wrap items-center justify-between gap-3">
                <span className="text-xs text-umber">
                  Sélectionnez les sous-médias puis indiquez le numéro de la réalisation cible :
                </span>
                <input
                  type="number"
                  min="1"
                  value={libraryIndex}
                  onChange={(e) =>
                    setLibraryIndex(e.target.value.replace(/[^0-9]/g, ""))
                  }
                  placeholder="Index (ex: 1)"
                  className="h-8 w-32 rounded-sm border border-gold-border bg-white px-2.5 font-mono text-xs text-center font-semibold text-umber outline-none focus:border-gold tabular-nums"
                />
              </div>
            )}

            {/* Library Body */}
            <div className="min-h-0 flex-1 overflow-y-auto p-5">
              {manageLibraryMode && manageTab === "delete" ? (
                <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5">
                  {existingProjects.map((project) => {
                    const isSelected = selectedDeleteIndices.includes(
                      project.index
                    );
                    return (
                      <div
                        key={project.index}
                        onClick={() =>
                          !isDeletingProjects &&
                          toggleProjectDeleteSelection(project.index)
                        }
                        className={`cursor-pointer overflow-hidden rounded-sm border bg-white p-2 transition ${
                          isSelected
                            ? "border-rust ring-2 ring-rust/20"
                            : "border-rule hover:border-gold-border"
                        }`}
                      >
                        <div className="relative aspect-video bg-cream rounded-sm mb-2 overflow-hidden">
                          <img
                            src={getMediaUrl(project)}
                            alt={project.title || `Réalisation ${project.index}`}
                            referrerPolicy="no-referrer"
                            className="h-full w-full object-cover"
                          />
                          <div className="absolute left-1.5 top-1.5 bg-umber/85 text-gold-bright px-1.5 py-0.5 rounded-sm font-mono text-[10px] font-medium tabular-nums">
                            #{project.index}
                          </div>
                          <div
                            className={`absolute right-1.5 top-1.5 h-5 w-5 rounded-sm border flex items-center justify-center ${
                              isSelected
                                ? "bg-rust text-ivory border-rust"
                                : "bg-white/90 text-transparent border-rule-strong"
                            }`}
                          >
                            <Check size={12} />
                          </div>
                        </div>
                        <p className="truncate text-xs font-medium text-umber">
                          {project.title || `Réalisation #${project.index}`}
                        </p>
                      </div>
                    );
                  })}
                </div>
              ) : (
                <>
                  <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-6">
                    {displayedLibraryMedia.map((item) =>
                      renderMediaCard(item, true)
                    )}
                  </div>

                  {!showAllInLibrary && remainingLibraryCount > 0 && (
                    <div className="mt-6 flex flex-col items-center justify-center gap-2 py-4">
                      <button
                        type="button"
                        onClick={() => setShowAllInLibrary(true)}
                        className="inline-flex h-10 items-center gap-2 rounded-sm bg-umber px-5 text-xs font-semibold text-ivory hover:bg-gold transition cursor-pointer"
                      >
                        <Maximize2 size={14} />
                        <span>
                          Charger tous les médias ({remainingLibraryCount}{" "}
                          restants)
                        </span>
                      </button>
                      <span className="text-[11px] font-mono tabular-nums text-stone-light">
                        Affichage de {displayedLibraryMedia.length} sur{" "}
                        {filteredMedia.length} médias
                      </span>
                    </div>
                  )}
                </>
              )}
            </div>

            {/* Modal Footer */}
            <div className="border-t border-rule px-5 py-3.5 flex justify-between items-center bg-white">
              <div className="flex items-center gap-3">
                <span className="text-xs font-mono tabular-nums text-stone">
                  {manageLibraryMode && manageTab === "assign"
                    ? `${selectedLibraryItems.length} sélectionné(s)`
                    : `${displayedLibraryMedia.length} sur ${filteredMedia.length} média(s)`}
                </span>

                {!manageLibraryMode &&
                  !showAllInLibrary &&
                  remainingLibraryCount > 0 && (
                    <button
                      type="button"
                      onClick={() => setShowAllInLibrary(true)}
                      className="text-xs font-semibold text-gold hover:underline cursor-pointer"
                    >
                      Tout afficher ({filteredMedia.length})
                    </button>
                  )}
              </div>

              {manageLibraryMode && manageTab === "assign" && (
                <button
                  type="button"
                  onClick={handleApplyLibrary}
                  disabled={
                    !selectedLibraryItems.length ||
                    !isLibraryIndexValid ||
                    isApplyingLibrary
                  }
                  className="h-9 rounded-sm bg-umber px-5 text-xs font-semibold text-ivory hover:bg-gold disabled:opacity-45 transition cursor-pointer"
                >
                  {isApplyingLibrary
                    ? "Enregistrement..."
                    : `Associer au projet #${libraryIndex || "?"}`}
                </button>
              )}

              {manageLibraryMode && manageTab === "delete" && (
                <button
                  type="button"
                  onClick={handleBatchDeleteProjects}
                  disabled={
                    !selectedDeleteIndices.length || isDeletingProjects
                  }
                  className="h-9 rounded-sm bg-rust px-5 text-xs font-semibold text-ivory hover:opacity-90 disabled:opacity-45 transition cursor-pointer"
                >
                  {isDeletingProjects
                    ? "Suppression..."
                    : `Supprimer (${selectedDeleteIndices.length})`}
                </button>
              )}
            </div>
          </div>
        </div>
      )}

      {/* Crop & Assignment Modal */}
      {mediaEditor && (
        <div className="fixed inset-0 z-[200] flex items-center justify-center p-2 sm:p-6">
          <div
            className="absolute inset-0 bg-umber/70 backdrop-blur-xs"
            onClick={closeMediaEditor}
          />
          <div className="relative flex max-h-[96vh] w-full max-w-5xl flex-col overflow-hidden rounded-sm border border-rule-strong bg-ivory shadow-2xl p-5 sm:p-6">
            <div className="flex justify-between items-center pb-4 border-b border-rule">
              <div>
                <p className="text-[10px] font-semibold uppercase tracking-[0.18em] text-gold">
                  Placement &amp; cadrage
                </p>
                <h2 className="font-display text-2xl font-normal text-umber leading-tight">
                  {mediaEditor.label}
                </h2>
                <p className="text-xs text-stone mt-0.5">
                  {mediaEditor.type === "video"
                    ? "Cette vidéo sera affichée en plein écran dans cet emplacement."
                    : "Déplacez le cadre doré ou utilisez la poignée en bas à droite pour ajuster la zone visible."}
                </p>
              </div>
              <button
                type="button"
                onClick={closeMediaEditor}
                className="p-2 rounded-sm text-stone hover:text-umber hover:bg-cream transition cursor-pointer"
                aria-label="Fermer"
              >
                <X size={18} />
              </button>
            </div>

            <div className="my-5 flex items-center justify-center rounded-sm border border-rule bg-cream/70 p-4">
              <div className="relative inline-block max-h-[50vh] overflow-hidden rounded-sm bg-umber">
                {mediaEditor.type === "video" ? (
                  <video
                    src={getMediaUrl(mediaEditor.item)}
                    controls
                    autoPlay
                    muted
                    loop
                    className="max-h-[50vh] rounded-sm"
                  />
                ) : (
                  <>
                    <img
                      ref={editorMediaRef}
                      src={getMediaUrl(mediaEditor.item)}
                      alt=""
                      referrerPolicy="no-referrer"
                      className="pointer-events-none max-h-[50vh] object-contain"
                      onLoad={handleEditorMediaLoad}
                    />
                    {renderCrop()}
                  </>
                )}
              </div>
            </div>

            {mediaEditor.slot === "gallery" && (
              <div className="grid gap-3 sm:grid-cols-3 mb-5">
                <div>
                  <label className="block text-[10px] font-semibold uppercase tracking-[0.14em] text-taupe mb-1">
                    Index *
                  </label>
                  <input
                    type="number"
                    min="1"
                    value={galleryIndex}
                    onChange={(e) =>
                      setGalleryIndex(e.target.value.replace(/[^0-9]/g, ""))
                    }
                    placeholder="ex: 1"
                    className="h-10 w-full rounded-sm border border-rule-strong bg-white px-3 font-mono text-xs tabular-nums text-umber outline-none focus:border-gold"
                  />
                </div>
                <div>
                  <label className="block text-[10px] font-semibold uppercase tracking-[0.14em] text-taupe mb-1">
                    Titre (facultatif)
                  </label>
                  <input
                    type="text"
                    value={galleryTitle}
                    onChange={(e) => setGalleryTitle(e.target.value)}
                    placeholder="ex: Ravalement maison de ville"
                    className="h-10 w-full rounded-sm border border-rule-strong bg-white px-3 text-xs text-umber outline-none focus:border-gold"
                  />
                </div>
                <div>
                  <label className="block text-[10px] font-semibold uppercase tracking-[0.14em] text-taupe mb-1">
                    Description (facultative)
                  </label>
                  <input
                    type="text"
                    value={galleryDescription}
                    onChange={(e) => setGalleryDescription(e.target.value)}
                    placeholder="Courte note sur le chantier"
                    className="h-10 w-full rounded-sm border border-rule-strong bg-white px-3 text-xs text-umber outline-none focus:border-gold"
                  />
                </div>
              </div>
            )}

            <div className="flex justify-end gap-2 pt-4 border-t border-rule">
              <button
                type="button"
                onClick={closeMediaEditor}
                className="h-10 rounded-sm border border-rule-strong bg-white px-4 text-xs font-medium text-taupe hover:text-umber transition cursor-pointer"
              >
                Annuler
              </button>
              <button
                type="button"
                onClick={applyMedia}
                disabled={
                  isSavingMedia ||
                  (mediaEditor.slot === "gallery" && !isGalleryIndexValid)
                }
                className="h-10 rounded-sm bg-umber px-6 text-xs font-semibold uppercase tracking-[0.12em] text-ivory hover:bg-gold disabled:opacity-45 transition cursor-pointer"
              >
                {isSavingMedia ? "Enregistrement..." : "Appliquer"}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}