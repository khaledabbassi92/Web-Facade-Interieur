import React, { useCallback, useEffect, useMemo, useRef, useState } from "react";
import {
  AlertCircle,
  ArrowLeft,
  ArrowRight,
  Check,
  CheckCircle2,
  Crop,
  Edit3,
  FileImage,
  Film,
  Image as ImageIcon,
  Loader2,
  Maximize2,
  MoreVertical,
  Play,
  Plus,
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
import CropEditorModal from "../components/CropEditorModal";
import ProjectEditModal from "../components/ProjectEditModal";
import {
  ALLOWED_ACCEPT,
  API_URL,
  GALLERY_ASPECT_RATIO,
  GALLERY_RATIO_LABEL,
  HOMEPAGE_SLOTS,
  MAX_UPLOAD_FILES,
  MAX_UPLOAD_SIZE_BYTES,
  buildMediaUsageMap,
  getMediaType,
  getMediaUrl,
  isAllowedUploadFile,
} from "../components/mediaHelpers";

const SLOTS_CACHE_KEY = "mira_interieur_slots_v1";

function clearHomepageSlotsCache() {
  if (typeof window !== "undefined") {
    try {
      localStorage.removeItem(SLOTS_CACHE_KEY);
    } catch {
      // Ignore storage errors
    }
  }
}

export default function DynamicEditor() {
  const fileInputRef = useRef(null);
  const selectedFilesRef = useRef([]);

  // Server state
  const [media, setMedia] = useState([]);
  const [homepageSlots, setHomepageSlots] = useState({
    banner: null,
    introduction: null,
    finale: null,
  });
  const [projects, setProjects] = useState([]);
  const [isLoadingMedia, setIsLoadingMedia] = useState(true);
  const [isLoadingSlots, setIsLoadingSlots] = useState(true);
  const [isLoadingProjects, setIsLoadingProjects] = useState(true);

  // Upload state
  const [selectedFiles, setSelectedFiles] = useState([]);
  const [isUploading, setIsUploading] = useState(false);
  const [dragActive, setDragActive] = useState(false);

  // UI feedback
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");
  const [openMenu, setOpenMenu] = useState(null); // { key, item, left, top?, bottom?, openUpward }
  const [failedMedia, setFailedMedia] = useState(() => new Set());

  // Library modal state
  const [libraryOpen, setLibraryOpen] = useState(false);
  const [libraryPurpose, setLibraryPurpose] = useState("browse"); // "browse" | "pick_slot" | "pick_new_project" | "bulk_delete"
  const [libraryTargetSlot, setLibraryTargetSlot] = useState(null);
  const [librarySearch, setLibrarySearch] = useState("");
  const [libraryFilter, setLibraryFilter] = useState("all"); // "all" | "image" | "video" | "used" | "unused"
  const [showAllInLibrary, setShowAllInLibrary] = useState(false);
  const [selectedMediaIds, setSelectedMediaIds] = useState([]);

  // Editor & confirmation modals
  const [cropEditor, setCropEditor] = useState(null);
  const [isSavingCrop, setIsSavingCrop] = useState(false);
  const [editingProject, setEditingProject] = useState(null);
  const [isSavingProject, setIsSavingProject] = useState(false);
  const [isReordering, setIsReordering] = useState(false);
  const [deleteMediaTargets, setDeleteMediaTargets] = useState(null); // array of media items
  const [deleteProjectTarget, setDeleteProjectTarget] = useState(null);
  const [clearSlotTarget, setClearSlotTarget] = useState(null);
  const [isDeleting, setIsDeleting] = useState(false);

  const usageMap = useMemo(
    () => buildMediaUsageMap(homepageSlots, projects),
    [homepageSlots, projects]
  );

  const requireToken = () => {
    const token = getAdminToken();
    if (!token) {
      setError("Session administrateur introuvable. Veuillez vous reconnecter.");
      return false;
    }
    return true;
  };

  const handleAuthError = (response) => {
    if (response.status === 401) {
      clearAdminSession();
      throw new Error("Session administrateur expirée. Veuillez vous reconnecter.");
    }
  };

  const loadMedia = useCallback(async () => {
    setIsLoadingMedia(true);
    try {
      const response = await fetch(`${API_URL}/api/media`, { cache: "no-store" });
      const data = await parseJsonResponse(response);
      if (response.ok && data.success && Array.isArray(data.media)) {
        setMedia(data.media);
      } else if (!response.ok) {
        setError(data?.message || "Impossible de charger la médiathèque.");
      }
    } catch {
      setError("Erreur de chargement des médias.");
    } finally {
      setIsLoadingMedia(false);
    }
  }, []);

  const loadSlots = useCallback(async () => {
    setIsLoadingSlots(true);
    try {
      const response = await fetch(`${API_URL}/api/media/homepage-slots`, {
        cache: "no-store",
      });
      const data = await parseJsonResponse(response);
      if (response.ok && data.success && data.slots) {
        setHomepageSlots({
          banner: data.slots.banner || null,
          introduction: data.slots.introduction || null,
          finale: data.slots.finale || null,
        });
      }
    } catch {
      // Keep current slots on transient error
    } finally {
      setIsLoadingSlots(false);
    }
  }, []);

  const loadProjects = useCallback(async () => {
    setIsLoadingProjects(true);
    try {
      const response = await fetch(`${API_URL}/api/media/gallery/facade`, {
        cache: "no-store",
      });
      const data = await parseJsonResponse(response);
      const list = Array.isArray(data.facades) ? data.facades : [];
      setProjects([...list].sort((a, b) => (Number(a.index) || 0) - (Number(b.index) || 0)));
    } catch {
      // Keep current projects on transient error
    } finally {
      setIsLoadingProjects(false);
    }
  }, []);

  const refreshAll = useCallback(async () => {
    setError("");
    setOpenMenu(null);
    setFailedMedia(new Set());
    await Promise.all([loadMedia(), loadSlots(), loadProjects()]);
  }, [loadMedia, loadSlots, loadProjects]);

  useEffect(() => {
    refreshAll();
  }, [refreshAll]);

  useEffect(() => {
    selectedFilesRef.current = selectedFiles;
  }, [selectedFiles]);

  useEffect(() => {
    return () => {
      selectedFilesRef.current.forEach((item) => URL.revokeObjectURL(item.preview));
    };
  }, []);

  useEffect(() => {
    if (!openMenu) return;
    const closeOnScroll = (e) => {
      if (e.target?.closest?.('[role="menu"]')) return;
      setOpenMenu(null);
    };
    const close = () => setOpenMenu(null);
    const onKeyDown = (e) => {
      if (e.key === "Escape") setOpenMenu(null);
    };
    window.addEventListener("scroll", closeOnScroll, true);
    window.addEventListener("resize", close);
    window.addEventListener("keydown", onKeyDown);
    return () => {
      window.removeEventListener("scroll", closeOnScroll, true);
      window.removeEventListener("resize", close);
      window.removeEventListener("keydown", onKeyDown);
    };
  }, [openMenu]);

  const markMediaFailed = (url) => {
    if (!url) return;
    setFailedMedia((prev) => {
      if (prev.has(url)) return prev;
      const next = new Set(prev);
      next.add(url);
      return next;
    });
  };

  // ============================================================
  // UPLOAD
  // ============================================================
  const handleFiles = (fileList) => {
    const incoming = Array.from(fileList || []);
    if (!incoming.length) return;

    const rejected = [];
    const accepted = [];

    for (const file of incoming) {
      if (!isAllowedUploadFile(file)) {
        rejected.push(`${file.name} (format non autorisé)`);
      } else if (file.size > MAX_UPLOAD_SIZE_BYTES) {
        rejected.push(`${file.name} (> 25 Mo)`);
      } else {
        accepted.push(file);
      }
    }

    if (rejected.length > 0) {
      setError(`Fichier(s) ignoré(s) : ${rejected.slice(0, 3).join(", ")}.`);
    } else {
      setError("");
    }

    if (!accepted.length) return;
    setSuccess("");

    const remainingSlots = Math.max(0, MAX_UPLOAD_FILES - selectedFilesRef.current.length);
    const toAdd = accepted.slice(0, remainingSlots);
    if (accepted.length > remainingSlots) {
      setError(`Maximum ${MAX_UPLOAD_FILES} fichiers par envoi.`);
    }
    if (!toAdd.length) return;

    setSelectedFiles((prev) => [
      ...prev,
      ...toAdd.map((file) => ({
        id: `${file.name}-${file.size}-${Date.now()}-${Math.random()}`,
        file,
        preview: URL.createObjectURL(file),
        type: String(file.type || "").startsWith("video/") ? "video" : "image",
      })),
    ]);
  };

  const removeSelectedFile = (id) => {
    setSelectedFiles((prev) => {
      const item = prev.find((f) => f.id === id);
      if (item) URL.revokeObjectURL(item.preview);
      return prev.filter((f) => f.id !== id);
    });
  };

  const handleUpload = async () => {
    if (!selectedFiles.length || isUploading || !requireToken()) return;

    setError("");
    setSuccess("");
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
      handleAuthError(response);
      if (!response.ok || !data.success) {
        throw new Error(data?.message || `Erreur HTTP ${response.status}`);
      }

      selectedFiles.forEach((item) => URL.revokeObjectURL(item.preview));
      setSelectedFiles([]);
      setSuccess(`${data.media?.length || 0} média(s) importé(s) avec succès.`);
      await loadMedia();
    } catch (err) {
      setError(err.message || "Impossible d'importer les médias.");
    } finally {
      setIsUploading(false);
    }
  };

  // ============================================================
  // LIBRARY MODAL
  // ============================================================
  const openLibrary = (purpose = "browse", slotKey = null) => {
    setOpenMenu(null);
    setLibraryPurpose(purpose);
    setLibraryTargetSlot(slotKey);
    setLibrarySearch("");
    setLibraryFilter("all");
    setShowAllInLibrary(false);
    setSelectedMediaIds([]);
    setLibraryOpen(true);
  };

  const closeLibrary = () => {
    if (isDeleting) return;
    setOpenMenu(null);
    setLibraryOpen(false);
    setLibraryPurpose("browse");
    setLibraryTargetSlot(null);
    setSelectedMediaIds([]);
  };

  // ============================================================
  // HOMEPAGE SLOTS & CROP EDITOR
  // ============================================================
  const openSlotCropEditor = (item, slotKey, initialCrop = null) => {
    const slotMeta = HOMEPAGE_SLOTS[slotKey];
    if (!slotMeta || !item) return;
    setOpenMenu(null);
    setError("");
    setSuccess("");
    const fileId = item.id || item.file || item.name;
    setCropEditor({
      item: { ...item, id: fileId },
      slot: slotKey,
      label: slotMeta.label,
      endpoint: slotMeta.endpoint,
      ratio: slotMeta.ratio,
      ratioLabel: slotMeta.ratioLabel,
      type: getMediaType({ ...item, name: fileId }),
      initialCrop,
    });
  };

  const openNewProjectCropEditor = (item) => {
    setOpenMenu(null);
    setError("");
    setSuccess("");
    const fileId = item.id || item.file || item.name;
    const nextIndex =
      projects.reduce((max, p) => Math.max(max, Number(p.index) || 0), 0) + 1;
    setCropEditor({
      item: { ...item, id: fileId },
      slot: "gallery",
      label: "Nouvelle réalisation",
      endpoint: "/api/media/gallery/facade",
      ratio: GALLERY_ASPECT_RATIO,
      ratioLabel: GALLERY_RATIO_LABEL,
      type: getMediaType({ ...item, name: fileId }),
      initialIndex: nextIndex,
      initialTitle: "",
      initialDescription: "",
      initialCrop: null,
    });
  };

  const openCoverRecropForProject = (project) => {
    setEditingProject(null);
    const fileId = project.file;
    setCropEditor({
      item: { id: fileId, name: fileId, url: getMediaUrl(fileId) },
      slot: "gallery",
      label: `Recadrer la réalisation #${project.index}`,
      endpoint: `/api/media/gallery/${project.index}`,
      ratio: GALLERY_ASPECT_RATIO,
      ratioLabel: GALLERY_RATIO_LABEL,
      type: getMediaType({ name: fileId }),
      isPatchExistingProject: true,
      hideMetaFields: true,
      initialIndex: project.index,
      initialTitle: project.title || "",
      initialDescription: project.description || "",
      initialSubimages: Array.isArray(project.subimages) ? [...project.subimages] : undefined,
      initialCrop: {
        x: project.x,
        y: project.y,
        width: project.width,
        height: project.height,
      },
    });
  };

  const handleSaveCropEditor = async (payload) => {
    if (!cropEditor || !requireToken()) return;

    setError("");
    setSuccess("");
    setIsSavingCrop(true);

    try {
      if (cropEditor.isPatchExistingProject) {
        const patchBody = {
          file: payload.file,
          x: payload.x,
          y: payload.y,
          width: payload.width,
          height: payload.height,
          zoom: payload.zoom,
          offsetX: payload.offsetX,
          offsetY: payload.offsetY,
          title: cropEditor.initialTitle,
          description: cropEditor.initialDescription,
        };
        if (Array.isArray(cropEditor.initialSubimages)) {
          patchBody.subimages = cropEditor.initialSubimages;
        }
        const response = await fetch(
          `${API_URL}/api/media/gallery/${cropEditor.initialIndex}`,
          {
            method: "PATCH",
            headers: { "Content-Type": "application/json", ...getAdminHeaders() },
            body: JSON.stringify(patchBody),
          }
        );
        const data = await parseJsonResponse(response);
        handleAuthError(response);
        if (!response.ok || !data.success) {
          throw new Error(data?.message || "Impossible de mettre à jour le cadrage.");
        }
        setSuccess(`Cadrage de la réalisation #${cropEditor.initialIndex} mis à jour.`);
        setCropEditor(null);
        await loadProjects();
        return;
      }

      if (cropEditor.slot === "gallery") {
        const response = await fetch(`${API_URL}/api/media/gallery/facade`, {
          method: "PUT",
          headers: { "Content-Type": "application/json", ...getAdminHeaders() },
          body: JSON.stringify({
            ...payload,
            index: payload.index,
            title: payload.title || "",
            description: payload.description || "",
          }),
        });
        const data = await parseJsonResponse(response);
        handleAuthError(response);
        if (!response.ok || !data.success) {
          throw new Error(data?.message || "Impossible d'enregistrer la réalisation.");
        }
        setSuccess(`Réalisation #${payload.index} enregistrée.`);
        setCropEditor(null);
        setLibraryOpen(false);
        await loadProjects();
        return;
      }

      // Homepage slot
      const response = await fetch(`${API_URL}${cropEditor.endpoint}`, {
        method: "PUT",
        headers: { "Content-Type": "application/json", ...getAdminHeaders() },
        body: JSON.stringify(payload),
      });
      const data = await parseJsonResponse(response);
      handleAuthError(response);
      if (!response.ok || !data.success) {
        throw new Error(data?.message || "Impossible d'enregistrer l'emplacement.");
      }
      clearHomepageSlotsCache();
      setSuccess(`Emplacement « ${cropEditor.label} » mis à jour.`);
      setCropEditor(null);
      setLibraryOpen(false);
      await loadSlots();
    } catch (err) {
      setError(err.message || "Erreur lors de l'enregistrement.");
    } finally {
      setIsSavingCrop(false);
    }
  };

  const handleConfirmClearSlot = async () => {
    if (!clearSlotTarget || isDeleting || !requireToken()) return;
    setError("");
    setSuccess("");
    setIsDeleting(true);

    try {
      const response = await fetch(
        `${API_URL}/api/media/homepage-slots/${clearSlotTarget}`,
        {
          method: "DELETE",
          headers: { ...getAdminHeaders() },
        }
      );
      const data = await parseJsonResponse(response);
      handleAuthError(response);
      if (!response.ok || !data.success) {
        throw new Error(data?.message || "Impossible de vider l'emplacement.");
      }
      clearHomepageSlotsCache();
      setSuccess(`Emplacement « ${HOMEPAGE_SLOTS[clearSlotTarget]?.label || clearSlotTarget} » retiré.`);
      setClearSlotTarget(null);
      await loadSlots();
    } catch (err) {
      setError(err.message || "Erreur lors du retrait de l'emplacement.");
    } finally {
      setIsDeleting(false);
    }
  };

  // ============================================================
  // PROJECTS CRUD (EDIT, REORDER, DELETE)
  // ============================================================
  const handleSaveProjectEdit = async (projectIndex, patchBody) => {
    if (!requireToken()) return;
    setError("");
    setSuccess("");
    setIsSavingProject(true);

    try {
      const response = await fetch(`${API_URL}/api/media/gallery/${projectIndex}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json", ...getAdminHeaders() },
        body: JSON.stringify(patchBody),
      });
      const data = await parseJsonResponse(response);
      handleAuthError(response);
      if (!response.ok || !data.success) {
        throw new Error(data?.message || "Impossible de modifier la réalisation.");
      }
      setSuccess(`Réalisation #${projectIndex} mise à jour.`);
      setEditingProject(null);
      await loadProjects();
    } catch (err) {
      setError(err.message || "Erreur lors de la modification.");
    } finally {
      setIsSavingProject(false);
    }
  };

  const handleMoveProject = async (idx, direction) => {
    const nextIdx = idx + direction;
    if (isReordering || nextIdx < 0 || nextIdx >= projects.length || !requireToken()) {
      return;
    }

    const reordered = [...projects];
    const [moved] = reordered.splice(idx, 1);
    reordered.splice(nextIdx, 0, moved);
    const order = reordered.map((p) => Number(p.index));

    setIsReordering(true);
    setError("");
    setSuccess("");

    try {
      const response = await fetch(`${API_URL}/api/media/gallery/order`, {
        method: "PUT",
        headers: { "Content-Type": "application/json", ...getAdminHeaders() },
        body: JSON.stringify({ order }),
      });
      const data = await parseJsonResponse(response);
      handleAuthError(response);
      if (!response.ok || !data.success) {
        throw new Error(data?.message || "Impossible de réorganiser les réalisations.");
      }
      setSuccess("Ordre des réalisations mis à jour.");
      await loadProjects();
    } catch (err) {
      setError(err.message || "Erreur lors de la réorganisation.");
    } finally {
      setIsReordering(false);
    }
  };

  const handleConfirmDeleteProject = async () => {
    if (!deleteProjectTarget || isDeleting || !requireToken()) return;
    setError("");
    setSuccess("");
    setIsDeleting(true);

    try {
      const response = await fetch(
        `${API_URL}/api/media/gallery/${deleteProjectTarget.index}`,
        {
          method: "DELETE",
          headers: { ...getAdminHeaders() },
        }
      );
      const data = await parseJsonResponse(response);
      handleAuthError(response);
      if (!response.ok || !data.success) {
        throw new Error(data?.message || "Impossible de supprimer la réalisation.");
      }
      setSuccess(`Réalisation #${deleteProjectTarget.index} supprimée.`);
      setDeleteProjectTarget(null);
      setEditingProject(null);
      await loadProjects();
    } catch (err) {
      setError(err.message || "Erreur lors de la suppression.");
    } finally {
      setIsDeleting(false);
    }
  };

  // ============================================================
  // RAW MEDIA DELETE (SINGLE & BULK WITH USAGE WARNING)
  // ============================================================
  const handleConfirmDeleteMedia = async () => {
    if (!deleteMediaTargets?.length || isDeleting || !requireToken()) return;
    setError("");
    setSuccess("");
    setIsDeleting(true);

    try {
      const ids = deleteMediaTargets.map((m) => m.id || m.name);
      if (ids.length === 1) {
        const response = await fetch(`${API_URL}/api/media/${encodeURIComponent(ids[0])}`, {
          method: "DELETE",
          headers: { ...getAdminHeaders() },
        });
        const data = await parseJsonResponse(response);
        handleAuthError(response);
        if (!response.ok || !data.success) {
          throw new Error(data?.message || "Impossible de supprimer le média.");
        }
        setSuccess("Média supprimé et références nettoyées.");
      } else {
        const response = await fetch(`${API_URL}/api/media/batch-delete`, {
          method: "POST",
          headers: { "Content-Type": "application/json", ...getAdminHeaders() },
          body: JSON.stringify({ ids }),
        });
        const data = await parseJsonResponse(response);
        handleAuthError(response);
        if (!response.ok || !data.success) {
          throw new Error(data?.message || "Impossible de supprimer les médias.");
        }
        setSuccess(data.message || `${ids.length} média(s) supprimé(s).`);
      }

      clearHomepageSlotsCache();
      setDeleteMediaTargets(null);
      setSelectedMediaIds([]);
      await Promise.all([loadMedia(), loadSlots(), loadProjects()]);
    } catch (err) {
      setError(err.message || "Erreur lors de la suppression.");
    } finally {
      setIsDeleting(false);
    }
  };

  // ============================================================
  // FILTERED MEDIA & COUNTS
  // ============================================================
  const unusedCount = useMemo(
    () => media.filter((item) => !(usageMap.get(item.id || item.name)?.length)).length,
    [media, usageMap]
  );

  const filteredMedia = useMemo(() => {
    const q = librarySearch.trim().toLowerCase();
    return media.filter((item) => {
      const name = String(item.name || item.id || "").toLowerCase();
      if (q && !name.includes(q)) return false;

      const type = getMediaType(item);
      const refs = usageMap.get(item.id || item.name) || [];

      if (libraryFilter === "image") return type === "image";
      if (libraryFilter === "video") return type === "video";
      if (libraryFilter === "used") return refs.length > 0;
      if (libraryFilter === "unused") return refs.length === 0;
      return true;
    });
  }, [media, librarySearch, libraryFilter, usageMap]);

  const INITIAL_LIBRARY_LIMIT = 24;
  const displayedLibraryMedia = showAllInLibrary
    ? filteredMedia
    : filteredMedia.slice(0, INITIAL_LIBRARY_LIMIT);
  const remainingLibraryCount = Math.max(filteredMedia.length - INITIAL_LIBRARY_LIMIT, 0);

  const previewMedia = media.slice(0, 4);
  const remainingMedia = Math.max(media.length - 4, 0);

  const toggleSelectMediaId = (id) => {
    setSelectedMediaIds((prev) =>
      prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]
    );
  };

  const renderMediaPreview = (item) => {
    const type = getMediaType(item);
    const url = getMediaUrl(item);
    if (!url || failedMedia.has(url)) {
      return (
        <div className="flex h-full w-full flex-col items-center justify-center gap-1 bg-cream text-stone">
          <FileImage size={20} className="text-stone-light" />
          <span className="text-[10px]">Aperçu indisponible</span>
        </div>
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
            onError={() => markMediaFailed(url)}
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
      <img
        src={url}
        alt={item.name || "Média"}
        referrerPolicy="no-referrer"
        className="block h-full w-full object-cover"
        loading="lazy"
        onError={() => markMediaFailed(url)}
      />
    );
  };

  const toggleActionMenu = (e, item, menuKey) => {
    e.stopPropagation();
    if (openMenu?.key === menuKey) {
      setOpenMenu(null);
      return;
    }
    const rect = e.currentTarget.getBoundingClientRect();
    const menuWidth = 224; // w-56
    const estimatedHeight = 230;
    const padding = 12;

    let left = rect.right - menuWidth;
    if (left < padding) left = padding;
    if (left + menuWidth > window.innerWidth - padding) {
      left = Math.max(padding, window.innerWidth - menuWidth - padding);
    }

    const spaceBelow = window.innerHeight - rect.bottom - padding;
    const openUpward = spaceBelow < estimatedHeight && rect.top > spaceBelow;

    setOpenMenu(
      openUpward
        ? {
            key: menuKey,
            item,
            left,
            bottom: Math.max(padding, window.innerHeight - rect.top + 6),
            openUpward: true,
          }
        : {
            key: menuKey,
            item,
            left,
            top: Math.min(window.innerHeight - padding, rect.bottom + 6),
            openUpward: false,
          }
    );
  };

  const renderFloatingActionMenu = () => {
    if (!openMenu) return null;
    const { item, left, top, bottom, openUpward } = openMenu;
    const isVideo = getMediaType(item) === "video";
    return (
      <>
        <div
          className="fixed inset-0 z-[240]"
          onClick={(e) => {
            e.stopPropagation();
            setOpenMenu(null);
          }}
        />
        <div
          role="menu"
          style={openUpward ? { left, bottom } : { left, top }}
          className="fixed z-[250] w-56 max-h-[calc(100vh-24px)] overflow-y-auto rounded-sm border border-rule-strong bg-white py-1 shadow-2xl"
          onClick={(e) => e.stopPropagation()}
        >
          <div className="flex items-center justify-between border-b border-rule px-3 py-1.5 text-[10px] font-semibold uppercase tracking-[0.14em] text-stone">
            <span>Page d&apos;accueil</span>
            {isVideo && <span className="text-gold">Vidéo</span>}
          </div>
          {Object.values(HOMEPAGE_SLOTS).map((slotMeta) => (
            <button
              key={slotMeta.key}
              type="button"
              role="menuitem"
              onClick={() => openSlotCropEditor(item, slotMeta.key)}
              className="flex w-full items-center justify-between px-3 py-2 text-left text-xs font-medium text-umber transition hover:bg-cream hover:text-gold cursor-pointer"
            >
              <span>{slotMeta.label}</span>
              <span className="font-mono text-[10px] text-stone-light">
                {isVideo ? "Plein écran" : slotMeta.ratioLabel}
              </span>
            </button>
          ))}
          <div className="border-t border-rule my-1" />
          <button
            type="button"
            role="menuitem"
            onClick={() => openNewProjectCropEditor(item)}
            className="flex w-full items-center justify-between px-3 py-2 text-left text-xs font-medium text-umber transition hover:bg-cream hover:text-gold cursor-pointer"
          >
            <span>Galerie Réalisations</span>
            <span className="font-mono text-[10px] text-stone-light">
              {isVideo ? "Vidéo" : GALLERY_RATIO_LABEL}
            </span>
          </button>
        </div>
      </>
    );
  };

  const renderMediaCard = (item, inModal = false) => {
    const id = item.id || item.name;
    const menuKey = inModal ? `modal:${id}` : `preview:${id}`;
    const type = getMediaType(item);
    const refs = usageMap.get(id) || [];
    const isPickMode =
      inModal && (libraryPurpose === "pick_slot" || libraryPurpose === "pick_new_project");
    const isBulkDelete = inModal && libraryPurpose === "bulk_delete";
    const isSelected = isBulkDelete && selectedMediaIds.includes(id);

    return (
      <article
        key={id}
        onClick={
          isPickMode
            ? () => {
                if (libraryPurpose === "pick_slot" && libraryTargetSlot) {
                  openSlotCropEditor(item, libraryTargetSlot);
                } else if (libraryPurpose === "pick_new_project") {
                  openNewProjectCropEditor(item);
                }
              }
            : isBulkDelete
              ? () => toggleSelectMediaId(id)
              : undefined
        }
        className={`group relative rounded-sm border bg-white transition ${
          isSelected
            ? "border-rust ring-2 ring-rust/20"
            : isPickMode
              ? "border-rule hover:border-gold cursor-pointer"
              : "border-rule hover:border-gold-border"
        } ${isBulkDelete ? "cursor-pointer" : ""} ${openMenu?.key === menuKey ? "z-30" : "z-10"}`}
      >
        <div className="relative aspect-[16/10] overflow-hidden rounded-t-sm bg-cream">
          {renderMediaPreview(item)}

          {/* Usage badge */}
          <div className="absolute left-2 top-2 z-10 flex flex-wrap gap-1 max-w-[75%]">
            {refs.length > 0 ? (
              refs.slice(0, 2).map((refLabel) => (
                <span
                  key={refLabel}
                  className="rounded-sm bg-umber/85 px-1.5 py-0.5 text-[9.5px] font-semibold tracking-wide text-gold-bright backdrop-blur-xs"
                >
                  {refLabel}
                </span>
              ))
            ) : (
              <span className="rounded-sm bg-white/88 px-1.5 py-0.5 text-[9.5px] font-medium text-stone backdrop-blur-xs">
                Inutilisé
              </span>
            )}
            {refs.length > 2 && (
              <span className="rounded-sm bg-umber/85 px-1.5 py-0.5 text-[9.5px] font-semibold text-ivory">
                +{refs.length - 2}
              </span>
            )}
          </div>

          {isBulkDelete && (
            <div
              className={`absolute right-2 top-2 z-20 flex h-6 w-6 items-center justify-center rounded-sm border ${
                isSelected
                  ? "border-rust bg-rust text-ivory"
                  : "border-ivory/90 bg-white/90 text-transparent"
              }`}
            >
              <Check size={13} />
            </div>
          )}

          {!isPickMode && !isBulkDelete && (
            <>
              <button
                type="button"
                onClick={(e) => {
                  e.stopPropagation();
                  setOpenMenu(null);
                  setDeleteMediaTargets([item]);
                }}
                className="absolute bottom-2 left-2 z-20 flex h-7 w-7 items-center justify-center rounded-sm bg-umber/80 text-ivory transition hover:bg-rust cursor-pointer"
                title="Supprimer ce média"
                aria-label="Supprimer ce média"
              >
                <Trash2 size={13} />
              </button>

              <button
                type="button"
                onClick={(e) => toggleActionMenu(e, item, menuKey)}
                aria-haspopup="menu"
                aria-expanded={openMenu?.key === menuKey}
                className={`absolute right-2 top-2 z-20 flex h-7 w-7 items-center justify-center rounded-sm border transition cursor-pointer ${
                  openMenu?.key === menuKey
                    ? "border-gold bg-white text-gold shadow-sm"
                    : "border-rule/60 bg-ivory/92 text-umber hover:bg-white hover:text-gold"
                }`}
                title="Assigner ce média"
                aria-label="Options du média"
              >
                <MoreVertical size={14} />
              </button>
            </>
          )}
        </div>

        <div className="flex min-w-0 items-center gap-2 border-t border-rule px-2.5 py-2">
          {type === "video" ? (
            <Film size={12} className="shrink-0 text-gold" />
          ) : (
            <FileImage size={12} className="shrink-0 text-stone-light" />
          )}
          <span className="truncate text-[11px] text-taupe">{item.name || id}</span>
        </div>
      </article>
    );
  };

  // Collect all affected references for delete confirmation modal
  const deleteMediaWarnings = useMemo(() => {
    if (!deleteMediaTargets?.length) return [];
    const warnings = [];
    deleteMediaTargets.forEach((m) => {
      const refs = usageMap.get(m.id || m.name) || [];
      refs.forEach((r) => {
        if (!warnings.includes(r)) warnings.push(r);
      });
    });
    return warnings;
  }, [deleteMediaTargets, usageMap]);

  return (
    <div className="space-y-8">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-end sm:justify-between gap-4 border-b border-rule pb-6">
        <div>
          <p className="text-[11px] font-semibold uppercase tracking-[0.2em] text-gold">
            Médiathèque &amp; galerie
          </p>
          <h1 className="mt-1.5 font-display text-3xl sm:text-4xl font-normal tracking-tight text-umber">
            Médias &amp; réalisations
          </h1>
          <p className="mt-1 text-sm text-stone">
            Gérez les emplacements de l&apos;accueil, vos projets publiés et l&apos;ensemble de vos fichiers.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => openLibrary("pick_new_project")}
            className="inline-flex h-9 items-center gap-1.5 rounded-sm bg-umber px-3.5 text-xs font-medium text-ivory hover:bg-gold transition cursor-pointer whitespace-nowrap"
          >
            <Plus size={14} />
            <span>Nouvelle réalisation</span>
          </button>
          <button
            type="button"
            onClick={refreshAll}
            disabled={isLoadingMedia || isLoadingSlots || isLoadingProjects}
            className="inline-flex h-9 items-center gap-1.5 rounded-sm border border-rule-strong bg-white px-3.5 text-xs font-medium text-umber hover:border-gold hover:text-gold transition cursor-pointer whitespace-nowrap disabled:opacity-50"
          >
            <RefreshCw
              size={13}
              className={isLoadingMedia || isLoadingSlots || isLoadingProjects ? "animate-spin" : ""}
            />
            <span>Actualiser</span>
          </button>
        </div>
      </div>

      {/* Feedback Alerts */}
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
            className="hover:opacity-75 cursor-pointer"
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
            className="hover:opacity-75 cursor-pointer"
            aria-label="Fermer la notification"
          >
            <X size={15} />
          </button>
        </div>
      )}

      {/* 1. HOMEPAGE SLOTS (LIVE STRIP) */}
      <section className="rounded-sm border border-rule bg-white overflow-hidden">
        <div className="flex items-center justify-between border-b border-rule bg-ivory-soft px-6 py-4">
          <div>
            <h2 className="font-display text-2xl font-normal text-umber leading-tight">
              Emplacements d&apos;accueil
            </h2>
            <p className="mt-0.5 text-xs text-stone">
              Visualisez, changez, recadrez ou retirez les visuels principaux du site.
            </p>
          </div>
        </div>

        <div className="grid gap-4 p-6 md:grid-cols-3">
          {Object.values(HOMEPAGE_SLOTS).map((slotMeta) => {
            const slot = homepageSlots[slotMeta.key];
            const hasFile = Boolean(slot?.file);
            const type = hasFile ? getMediaType({ name: slot.file }) : null;

            return (
              <div
                key={slotMeta.key}
                className="flex flex-col overflow-hidden rounded-sm border border-rule bg-ivory/40"
              >
                <div className="relative aspect-[2/1] bg-cream overflow-hidden">
                  {isLoadingSlots ? (
                    <div className="flex h-full items-center justify-center">
                      <Loader2 size={18} className="animate-spin text-gold" />
                    </div>
                  ) : hasFile ? (
                    (() => {
                      const slotUrl = getMediaUrl(slot.url || slot.file);
                      if (!slotUrl || failedMedia.has(slotUrl)) {
                        return (
                          <div className="flex h-full flex-col items-center justify-center text-stone gap-1">
                            <FileImage size={20} className="text-stone-light" />
                            <span className="text-[11px]">Aperçu indisponible</span>
                          </div>
                        );
                      }
                      return type === "video" ? (
                        <video
                          src={slotUrl}
                          className="h-full w-full object-cover"
                          muted
                          playsInline
                          preload="metadata"
                          onError={() => markMediaFailed(slotUrl)}
                        />
                      ) : (
                        <img
                          src={slotUrl}
                          alt={slotMeta.label}
                          className="h-full w-full object-cover"
                          onError={() => markMediaFailed(slotUrl)}
                        />
                      );
                    })()
                  ) : (
                    <div className="flex h-full flex-col items-center justify-center text-stone gap-1">
                      <ImageIcon size={20} className="text-stone-light" />
                      <span className="text-[11px]">Visuel par défaut</span>
                    </div>
                  )}
                  <span className="absolute left-2 top-2 rounded-sm bg-umber/85 px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wider text-gold-bright">
                    {slotMeta.label}
                  </span>
                </div>

                <div className="flex flex-1 flex-col justify-between gap-3 border-t border-rule p-3.5 bg-white">
                  <div>
                    <p className="text-xs font-medium text-umber">{slotMeta.description}</p>
                    <p className="mt-0.5 truncate font-mono text-[10px] text-stone-light">
                      {hasFile ? slot.file : "Aucun fichier assigné"}
                    </p>
                  </div>

                  <div className="flex flex-wrap gap-1.5">
                    <button
                      type="button"
                      onClick={() => openLibrary("pick_slot", slotMeta.key)}
                      className="inline-flex h-8 items-center gap-1 rounded-sm bg-umber px-2.5 text-[11px] font-medium text-ivory hover:bg-gold transition cursor-pointer"
                    >
                      <span>{hasFile ? "Changer" : "Choisir"}</span>
                    </button>
                    {hasFile && type !== "video" && (
                      <button
                        type="button"
                        onClick={() =>
                          openSlotCropEditor(
                            { id: slot.file, name: slot.file, url: slot.url },
                            slotMeta.key,
                            {
                              x: slot.x,
                              y: slot.y,
                              width: slot.width,
                              height: slot.height,
                            }
                          )
                        }
                        className="inline-flex h-8 items-center gap-1 rounded-sm border border-rule-strong bg-white px-2.5 text-[11px] font-medium text-umber hover:border-gold hover:text-gold transition cursor-pointer"
                      >
                        <Crop size={12} />
                        <span>Recadrer</span>
                      </button>
                    )}
                    {hasFile && (
                      <button
                        type="button"
                        onClick={() => setClearSlotTarget(slotMeta.key)}
                        className="inline-flex h-8 items-center gap-1 rounded-sm border border-rule-strong bg-white px-2.5 text-[11px] font-medium text-taupe hover:border-rust-border hover:bg-rust-bg hover:text-rust transition cursor-pointer"
                        title="Retirer cet emplacement"
                      >
                        <Trash2 size={12} />
                        <span>Retirer</span>
                      </button>
                    )}
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      </section>

      {/* 2. PUBLISHED PROJECTS (FULL CRUD) */}
      <section className="rounded-sm border border-rule bg-white overflow-hidden">
        <div className="flex flex-col gap-3 border-b border-rule bg-ivory-soft px-6 py-4 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <h2 className="font-display text-2xl font-normal text-umber leading-tight">
              Réalisations en ligne
            </h2>
            <p className="mt-0.5 text-xs text-stone font-mono tabular-nums">
              {projects.length} projet(s) publié(s) · format {GALLERY_RATIO_LABEL} · cliquez pour modifier
            </p>
          </div>
          <button
            type="button"
            onClick={() => openLibrary("pick_new_project")}
            className="self-start sm:self-auto inline-flex h-9 items-center gap-1.5 rounded-sm border border-rule-strong bg-white px-3.5 text-xs font-medium text-umber hover:border-gold hover:text-gold transition cursor-pointer"
          >
            <Plus size={14} />
            <span>Ajouter une réalisation</span>
          </button>
        </div>

        <div className="p-6">
          {isLoadingProjects ? (
            <div className="flex min-h-[120px] items-center justify-center">
              <Loader2 size={20} className="animate-spin text-gold" />
            </div>
          ) : projects.length === 0 ? (
            <div className="rounded-sm border border-dashed border-rule-strong bg-ivory/50 py-10 text-center">
              <p className="text-sm text-stone">Aucune réalisation publiée pour le moment.</p>
              <button
                type="button"
                onClick={() => openLibrary("pick_new_project")}
                className="mt-3 inline-flex h-9 items-center gap-1.5 rounded-sm bg-umber px-4 text-xs font-medium text-ivory hover:bg-gold transition cursor-pointer"
              >
                <Plus size={14} />
                <span>Créer la première réalisation</span>
              </button>
            </div>
          ) : (
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
              {projects.map((project, idx) => {
                const hasCover = Boolean(project.file);
                const coverType = hasCover ? getMediaType({ name: project.file }) : null;
                const subCount = Array.isArray(project.subimages) ? project.subimages.length : 0;

                return (
                  <div
                    key={project.index}
                    className="group flex flex-col overflow-hidden rounded-sm border border-rule bg-white transition hover:border-gold-border"
                  >
                    <button
                      type="button"
                      onClick={() => setEditingProject(project)}
                      className="relative aspect-[16/10] w-full bg-cream overflow-hidden text-left cursor-pointer"
                    >
                      {hasCover ? (
                        (() => {
                          const coverUrl = getMediaUrl(project);
                          if (!coverUrl || failedMedia.has(coverUrl)) {
                            return (
                              <div className="flex h-full w-full flex-col items-center justify-center text-stone">
                                <FileImage size={22} className="text-gold/60" />
                                <span className="mt-1 text-[11px]">Aperçu indisponible</span>
                              </div>
                            );
                          }
                          return coverType === "video" ? (
                            <div className="relative h-full w-full bg-umber">
                              <video
                                src={coverUrl}
                                className="h-full w-full object-cover"
                                muted
                                playsInline
                                preload="metadata"
                                onError={() => markMediaFailed(coverUrl)}
                              />
                              <div className="absolute inset-0 flex items-center justify-center bg-umber/25">
                                <Play size={16} className="text-gold-bright fill-gold-bright" />
                              </div>
                            </div>
                          ) : (
                            <img
                              src={coverUrl}
                              alt={project.title || `Réalisation ${project.index}`}
                              referrerPolicy="no-referrer"
                              className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-[1.03]"
                              onError={() => markMediaFailed(coverUrl)}
                            />
                          );
                        })()
                      ) : (
                        <div className="flex h-full w-full flex-col items-center justify-center text-stone">
                          <FileImage size={22} className="text-gold/60" />
                          <span className="mt-1 text-[11px]">Couverture manquante</span>
                        </div>
                      )}
                      <span className="absolute left-2 top-2 rounded-sm bg-umber/85 px-2 py-0.5 font-mono text-[10px] font-semibold tabular-nums text-gold-bright">
                        #{project.index}
                      </span>
                    </button>

                    <div className="flex flex-1 flex-col justify-between gap-3 border-t border-rule p-3">
                      <div className="min-w-0">
                        <p className="truncate text-xs font-semibold text-umber">
                          {project.title || `Réalisation #${project.index}`}
                        </p>
                        <p className="mt-0.5 truncate text-[11px] text-stone">
                          {project.description || "Aucune description"}
                        </p>
                        <p className="mt-1 font-mono text-[10px] text-stone-light tabular-nums">
                          {subCount} média(s) associé(s)
                        </p>
                      </div>

                      <div className="flex items-center justify-between gap-1.5 border-t border-rule pt-2.5">
                        <div className="flex items-center gap-1">
                          <button
                            type="button"
                            onClick={() => handleMoveProject(idx, -1)}
                            disabled={idx === 0 || isReordering}
                            className="flex h-7 w-7 items-center justify-center rounded-sm border border-rule text-taupe hover:border-gold hover:text-gold disabled:opacity-30 cursor-pointer"
                            title="Déplacer avant"
                            aria-label="Déplacer avant"
                          >
                            <ArrowLeft size={12} />
                          </button>
                          <button
                            type="button"
                            onClick={() => handleMoveProject(idx, 1)}
                            disabled={idx === projects.length - 1 || isReordering}
                            className="flex h-7 w-7 items-center justify-center rounded-sm border border-rule text-taupe hover:border-gold hover:text-gold disabled:opacity-30 cursor-pointer"
                            title="Déplacer après"
                            aria-label="Déplacer après"
                          >
                            <ArrowRight size={12} />
                          </button>
                        </div>

                        <div className="flex items-center gap-1">
                          <button
                            type="button"
                            onClick={() => setEditingProject(project)}
                            className="inline-flex h-7 items-center gap-1 rounded-sm bg-umber px-2.5 text-[11px] font-medium text-ivory hover:bg-gold transition cursor-pointer"
                          >
                            <Edit3 size={11} />
                            <span>Modifier</span>
                          </button>
                          <button
                            type="button"
                            onClick={() => setDeleteProjectTarget(project)}
                            className="flex h-7 w-7 items-center justify-center rounded-sm border border-rule text-taupe hover:border-rust-border hover:bg-rust-bg hover:text-rust transition cursor-pointer"
                            title="Supprimer cette réalisation"
                            aria-label="Supprimer cette réalisation"
                          >
                            <Trash2 size={12} />
                          </button>
                        </div>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </section>

      {/* 3. UPLOAD ZONE */}
      <section className="rounded-sm border border-rule bg-white overflow-hidden">
        <div className="flex items-center justify-between border-b border-rule bg-ivory-soft px-6 py-4">
          <div>
            <h2 className="font-display text-2xl font-normal text-umber leading-tight">
              Importer des médias
            </h2>
            <p className="mt-0.5 text-xs text-stone">
              JPG, PNG, WEBP, AVIF, GIF, MP4, WEBM, MOV · max 25 Mo/fichier · max 15 fichiers
            </p>
          </div>
          <div className="flex items-center gap-2 text-stone-light">
            <ImageIcon size={16} />
            <Video size={16} />
          </div>
        </div>

        <div className="p-6">
          <div
            onDragOver={(e) => {
              e.preventDefault();
              setDragActive(true);
            }}
            onDragLeave={(e) => {
              e.preventDefault();
              setDragActive(false);
            }}
            onDrop={(e) => {
              e.preventDefault();
              setDragActive(false);
              if (e.dataTransfer.files) handleFiles(e.dataTransfer.files);
            }}
            onClick={() => fileInputRef.current?.click()}
            className={`cursor-pointer rounded-sm border border-dashed px-6 py-7 text-center transition ${
              dragActive
                ? "border-gold bg-gold-soft/50"
                : "border-rule-strong bg-ivory/60 hover:border-gold hover:bg-cream/40"
            }`}
          >
            <div className="mx-auto flex h-10 w-10 items-center justify-center rounded-sm border border-rule bg-white text-gold">
              <Upload size={17} strokeWidth={1.7} />
            </div>
            <p className="mt-3 text-sm font-medium text-umber">Déposez vos fichiers ici</p>
            <p className="mt-0.5 text-xs text-stone">
              ou cliquez pour sélectionner vos images et vidéos
            </p>
            <input
              ref={fileInputRef}
              type="file"
              multiple
              accept={ALLOWED_ACCEPT}
              onChange={(e) => {
                if (e.target.files) handleFiles(e.target.files);
                e.target.value = "";
              }}
              className="hidden"
            />
          </div>

          {selectedFiles.length > 0 && (
            <div className="mt-5 space-y-4">
              <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-5">
                {selectedFiles.map((item) => (
                  <div
                    key={item.id}
                    className="relative overflow-hidden rounded-sm border border-rule bg-white"
                  >
                    <div className="aspect-[16/10] bg-cream">
                      {item.type === "video" ? (
                        <video
                          src={item.preview}
                          className="h-full w-full object-cover"
                          muted
                          controls
                        />
                      ) : (
                        <img
                          src={item.preview}
                          alt={item.file.name}
                          className="h-full w-full object-cover"
                        />
                      )}
                    </div>
                    <button
                      type="button"
                      onClick={() => removeSelectedFile(item.id)}
                      className="absolute right-1.5 top-1.5 flex h-6 w-6 items-center justify-center rounded-sm bg-umber/80 text-ivory hover:bg-rust cursor-pointer"
                      aria-label="Retirer ce fichier"
                    >
                      <X size={12} />
                    </button>
                    <div className="border-t border-rule px-2 py-1.5">
                      <span className="block truncate text-[10px] text-taupe">
                        {item.file.name}
                      </span>
                    </div>
                  </div>
                ))}
              </div>

              <div className="flex items-center justify-between border-t border-rule pt-3">
                <span className="font-mono text-xs text-stone tabular-nums">
                  {selectedFiles.length} fichier(s) prêt(s)
                </span>
                <button
                  type="button"
                  onClick={handleUpload}
                  disabled={isUploading}
                  className="inline-flex h-10 items-center gap-2 rounded-sm bg-umber px-5 text-xs font-semibold uppercase tracking-[0.12em] text-ivory hover:bg-gold disabled:opacity-50 transition cursor-pointer"
                >
                  {isUploading ? (
                    <Loader2 size={14} className="animate-spin" />
                  ) : (
                    <Upload size={14} />
                  )}
                  <span>{isUploading ? "Importation..." : "Importer la sélection"}</span>
                </button>
              </div>
            </div>
          )}
        </div>
      </section>

      {/* 4. MEDIA LIBRARY PREVIEW */}
      <section className="rounded-sm border border-rule bg-white overflow-hidden">
        <div className="flex flex-col gap-3 border-b border-rule bg-ivory-soft px-6 py-4 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <h2 className="font-display text-2xl font-normal text-umber leading-tight">
              Médiathèque
            </h2>
            <p className="mt-0.5 text-xs text-stone font-mono tabular-nums">
              {media.length} fichier(s) · {unusedCount} inutilisé(s)
            </p>
          </div>
          {media.length > 0 && (
            <div className="flex flex-wrap gap-2">
              <button
                type="button"
                onClick={() => openLibrary("bulk_delete")}
                className="inline-flex h-9 items-center gap-1.5 rounded-sm border border-rule-strong bg-white px-3.5 text-xs font-medium text-taupe hover:border-rust-border hover:bg-rust-bg hover:text-rust transition cursor-pointer"
              >
                <Trash2 size={13} />
                <span>Nettoyer / multi-supprimer</span>
              </button>
              <button
                type="button"
                onClick={() => openLibrary("browse")}
                className="inline-flex h-9 items-center gap-1.5 rounded-sm border border-rule-strong bg-white px-3.5 text-xs font-medium text-umber hover:border-gold hover:text-gold transition cursor-pointer"
              >
                <Maximize2 size={13} />
                <span>Tout ouvrir</span>
              </button>
            </div>
          )}
        </div>

        <div className="p-6">
          {isLoadingMedia ? (
            <div className="flex min-h-[160px] flex-col items-center justify-center gap-2 text-stone">
              <Loader2 size={20} className="animate-spin text-gold" />
              <span className="text-xs">Chargement de la médiathèque...</span>
            </div>
          ) : media.length === 0 ? (
            <p className="py-10 text-center text-sm text-stone">
              Aucun média disponible. Importez vos photos ou vidéos ci-dessus.
            </p>
          ) : (
            <>
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
                {previewMedia.map((item) => renderMediaCard(item, false))}
              </div>
              {remainingMedia > 0 && (
                <div className="mt-6 flex justify-center">
                  <button
                    type="button"
                    onClick={() => openLibrary("browse")}
                    className="inline-flex h-10 items-center gap-2 rounded-sm border border-rule-strong bg-ivory-soft px-5 text-xs font-medium text-umber hover:border-gold hover:bg-cream hover:text-gold transition cursor-pointer"
                  >
                    <Maximize2 size={14} />
                    <span>Voir les {remainingMedia} autre(s) média(s)</span>
                  </button>
                </div>
              )}
            </>
          )}
        </div>
      </section>

      {/* ============================================================
          MODALS
      ============================================================ */}

      {/* Full Media Library Modal */}
      {libraryOpen && (
        <div className="fixed inset-0 z-[120] flex items-center justify-center p-3 sm:p-5">
          <div
            className="absolute inset-0 bg-umber/65 backdrop-blur-xs"
            onClick={closeLibrary}
          />
          <div className="relative flex h-[92vh] w-full max-w-6xl flex-col overflow-hidden rounded-sm border border-rule-strong bg-ivory shadow-2xl">
            <div className="shrink-0 flex items-center justify-between gap-4 border-b border-rule bg-white px-5 py-4">
              <div>
                <h2 className="font-display text-2xl font-normal text-umber leading-tight">
                  {libraryPurpose === "pick_slot" && libraryTargetSlot
                    ? `Choisir un visuel — ${HOMEPAGE_SLOTS[libraryTargetSlot]?.label}`
                    : libraryPurpose === "pick_new_project"
                      ? "Choisir la couverture d'une nouvelle réalisation"
                      : libraryPurpose === "bulk_delete"
                        ? "Supprimer plusieurs médias"
                        : "Bibliothèque média"}
                </h2>
                <p className="mt-0.5 font-mono text-xs tabular-nums text-stone">
                  {filteredMedia.length} média(s) · {unusedCount} inutilisé(s)
                </p>
              </div>
              <div className="flex items-center gap-2">
                {libraryPurpose === "browse" && (
                  <button
                    type="button"
                    onClick={() => {
                      setLibraryPurpose("bulk_delete");
                      setSelectedMediaIds([]);
                    }}
                    className="h-9 rounded-sm border border-rule-strong bg-ivory-soft px-3 text-xs font-medium text-taupe hover:border-rust-border hover:bg-rust-bg hover:text-rust transition cursor-pointer"
                  >
                    Multi-supprimer
                  </button>
                )}
                {libraryPurpose === "bulk_delete" && (
                  <button
                    type="button"
                    onClick={() => {
                      setLibraryPurpose("browse");
                      setSelectedMediaIds([]);
                    }}
                    className="h-9 rounded-sm border border-rule-strong bg-ivory-soft px-3 text-xs font-medium text-umber hover:border-gold transition cursor-pointer"
                  >
                    Mode normal
                  </button>
                )}
                <button
                  type="button"
                  onClick={closeLibrary}
                  className="p-2 rounded-sm text-stone hover:text-umber hover:bg-cream transition cursor-pointer"
                  aria-label="Fermer"
                >
                  <X size={18} />
                </button>
              </div>
            </div>

            {/* Search & Filter Pills */}
            <div className="shrink-0 flex flex-col gap-3 border-b border-rule bg-white px-5 py-3.5 sm:flex-row sm:items-center sm:justify-between">
              <div className="flex h-9 w-full items-center gap-2 rounded-sm border border-rule-strong bg-ivory-soft px-3 sm:max-w-md focus-within:border-gold focus-within:bg-white">
                <Search size={14} className="shrink-0 text-stone-light" />
                <input
                  type="text"
                  value={librarySearch}
                  onChange={(e) => setLibrarySearch(e.target.value)}
                  placeholder="Rechercher par nom de fichier..."
                  className="w-full bg-transparent text-xs text-umber outline-none"
                />
                {librarySearch && (
                  <button
                    type="button"
                    onClick={() => setLibrarySearch("")}
                    className="text-stone hover:text-umber cursor-pointer"
                    aria-label="Effacer"
                  >
                    <X size={13} />
                  </button>
                )}
              </div>

              <div className="flex flex-wrap items-center gap-1.5">
                {[
                  ["all", "Tous"],
                  ["image", "Images"],
                  ["video", "Vidéos"],
                  ["used", "Utilisés"],
                  ["unused", "Inutilisés"],
                ].map(([key, label]) => (
                  <button
                    key={key}
                    type="button"
                    onClick={() => setLibraryFilter(key)}
                    className={`rounded-sm px-2.5 py-1.5 text-xs font-medium transition cursor-pointer ${
                      libraryFilter === key
                        ? "bg-umber text-ivory"
                        : "bg-cream/80 text-taupe hover:bg-sand"
                    }`}
                  >
                    {label}
                  </button>
                ))}
              </div>
            </div>

            {/* Grid */}
            <div className="min-h-0 flex-1 overflow-y-auto p-5">
              {displayedLibraryMedia.length === 0 ? (
                <p className="py-12 text-center text-sm text-stone">
                  Aucun média ne correspond à ce filtre.
                </p>
              ) : (
                <>
                  <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5">
                    {displayedLibraryMedia.map((item) => renderMediaCard(item, true))}
                  </div>
                  {!showAllInLibrary && remainingLibraryCount > 0 && (
                    <div className="mt-6 flex justify-center">
                      <button
                        type="button"
                        onClick={() => setShowAllInLibrary(true)}
                        className="inline-flex h-9 items-center gap-2 rounded-sm bg-umber px-4 text-xs font-medium text-ivory hover:bg-gold transition cursor-pointer"
                      >
                        <Maximize2 size={13} />
                        <span>Afficher les {remainingLibraryCount} restant(s)</span>
                      </button>
                    </div>
                  )}
                </>
              )}
            </div>

            {/* Footer */}
            <div className="shrink-0 flex flex-wrap items-center justify-between gap-3 border-t border-rule bg-white px-5 py-3.5">
              <div className="flex items-center gap-3">
                <span className="font-mono text-xs tabular-nums text-stone">
                  {libraryPurpose === "bulk_delete"
                    ? `${selectedMediaIds.length} sélectionné(s)`
                    : `${displayedLibraryMedia.length} sur ${filteredMedia.length} média(s)`}
                </span>
                {libraryPurpose === "bulk_delete" && unusedCount > 0 && (
                  <button
                    type="button"
                    onClick={() => {
                      const unusedIds = media
                        .filter((m) => !(usageMap.get(m.id || m.name)?.length))
                        .map((m) => m.id || m.name);
                      setSelectedMediaIds(unusedIds);
                    }}
                    className="text-xs font-medium text-gold hover:underline cursor-pointer"
                  >
                    Sélectionner tous les inutilisés ({unusedCount})
                  </button>
                )}
              </div>

              {libraryPurpose === "bulk_delete" && (
                <button
                  type="button"
                  disabled={!selectedMediaIds.length}
                  onClick={() => {
                    const targets = media.filter((m) =>
                      selectedMediaIds.includes(m.id || m.name)
                    );
                    if (targets.length) setDeleteMediaTargets(targets);
                  }}
                  className="inline-flex h-9 items-center gap-1.5 rounded-sm bg-rust px-4 text-xs font-semibold text-ivory hover:opacity-90 disabled:opacity-45 transition cursor-pointer"
                >
                  <Trash2 size={13} />
                  <span>Supprimer ({selectedMediaIds.length})</span>
                </button>
              )}
            </div>
          </div>
        </div>
      )}

      {/* Crop & Assignment Modal */}
      <CropEditorModal
        editor={cropEditor}
        isSaving={isSavingCrop}
        onClose={() => setCropEditor(null)}
        onSave={handleSaveCropEditor}
      />

      {/* Project Edit Modal */}
      <ProjectEditModal
        project={editingProject}
        allMedia={media}
        isSaving={isSavingProject}
        onClose={() => setEditingProject(null)}
        onSave={handleSaveProjectEdit}
        onDelete={(proj) => setDeleteProjectTarget(proj)}
        onRequestCropCover={openCoverRecropForProject}
      />

      {/* Clear Homepage Slot Confirm */}
      {clearSlotTarget && (
        <div className="fixed inset-0 z-[300] flex items-center justify-center p-4">
          <div
            className="absolute inset-0 bg-umber/65 backdrop-blur-xs"
            onClick={() => !isDeleting && setClearSlotTarget(null)}
          />
          <div className="relative w-full max-w-md rounded-sm border border-rule-strong bg-ivory p-6 shadow-2xl space-y-4">
            <h3 className="font-display text-2xl font-normal text-umber">
              Retirer « {HOMEPAGE_SLOTS[clearSlotTarget]?.label} » ?
            </h3>
            <p className="text-xs leading-relaxed text-stone">
              L&apos;emplacement reviendra à son visuel par défaut. Le fichier restera disponible dans votre médiathèque.
            </p>
            <div className="flex justify-end gap-2 border-t border-rule pt-3">
              <button
                type="button"
                onClick={() => setClearSlotTarget(null)}
                disabled={isDeleting}
                className="h-9 rounded-sm border border-rule-strong bg-white px-4 text-xs font-medium text-taupe hover:text-umber cursor-pointer"
              >
                Annuler
              </button>
              <button
                type="button"
                onClick={handleConfirmClearSlot}
                disabled={isDeleting}
                className="h-9 rounded-sm bg-rust px-4 text-xs font-semibold text-ivory hover:opacity-90 disabled:opacity-50 cursor-pointer"
              >
                {isDeleting ? "Retrait..." : "Retirer"}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Delete Project Confirm */}
      {deleteProjectTarget && (
        <div className="fixed inset-0 z-[310] flex items-center justify-center p-4">
          <div
            className="absolute inset-0 bg-umber/65 backdrop-blur-xs"
            onClick={() => !isDeleting && setDeleteProjectTarget(null)}
          />
          <div className="relative w-full max-w-md rounded-sm border border-rule-strong bg-ivory p-6 shadow-2xl space-y-4">
            <h3 className="font-display text-2xl font-normal text-umber">
              Supprimer la réalisation #{deleteProjectTarget.index} ?
            </h3>
            <p className="text-xs leading-relaxed text-stone">
              Cette fiche projet sera retirée de la galerie publique. Les fichiers images/vidéos resteront conservés dans la médiathèque.
            </p>
            <div className="flex justify-end gap-2 border-t border-rule pt-3">
              <button
                type="button"
                onClick={() => setDeleteProjectTarget(null)}
                disabled={isDeleting}
                className="h-9 rounded-sm border border-rule-strong bg-white px-4 text-xs font-medium text-taupe hover:text-umber cursor-pointer"
              >
                Annuler
              </button>
              <button
                type="button"
                onClick={handleConfirmDeleteProject}
                disabled={isDeleting}
                className="h-9 rounded-sm bg-rust px-4 text-xs font-semibold text-ivory hover:opacity-90 disabled:opacity-50 cursor-pointer"
              >
                {isDeleting ? "Suppression..." : "Supprimer"}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Delete Raw Media Confirm (With Usage Warnings!) */}
      {deleteMediaTargets && (
        <div className="fixed inset-0 z-[320] flex items-center justify-center p-4">
          <div
            className="absolute inset-0 bg-umber/65 backdrop-blur-xs"
            onClick={() => !isDeleting && setDeleteMediaTargets(null)}
          />
          <div className="relative w-full max-w-md rounded-sm border border-rule-strong bg-ivory p-6 shadow-2xl space-y-4">
            <div className="flex items-start gap-3">
              <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-sm border border-rust-border bg-rust-bg text-rust">
                <Trash2 size={16} />
              </div>
              <div>
                <h3 className="font-display text-2xl font-normal text-umber leading-tight">
                  {deleteMediaTargets.length === 1
                    ? "Supprimer ce média ?"
                    : `Supprimer ${deleteMediaTargets.length} médias ?`}
                </h3>
                <p className="mt-1 text-xs leading-relaxed text-stone">
                  Cette suppression est définitive sur le serveur.
                </p>
              </div>
            </div>

            {deleteMediaWarnings.length > 0 && (
              <div className="rounded-sm border border-rust-border bg-rust-bg px-3.5 py-2.5 text-xs text-rust">
                <p className="font-semibold">Attention : fichier(s) actuellement utilisé(s) dans :</p>
                <p className="mt-1">{deleteMediaWarnings.join(" · ")}</p>
                <p className="mt-1 text-[11px] opacity-90">
                  Ces emplacements seront automatiquement nettoyés après suppression.
                </p>
              </div>
            )}

            <div className="flex justify-end gap-2 border-t border-rule pt-3">
              <button
                type="button"
                onClick={() => setDeleteMediaTargets(null)}
                disabled={isDeleting}
                className="h-9 rounded-sm border border-rule-strong bg-white px-4 text-xs font-medium text-taupe hover:text-umber cursor-pointer"
              >
                Annuler
              </button>
              <button
                type="button"
                onClick={handleConfirmDeleteMedia}
                disabled={isDeleting}
                className="h-9 rounded-sm bg-rust px-4 text-xs font-semibold text-ivory hover:opacity-90 disabled:opacity-50 cursor-pointer"
              >
                {isDeleting ? "Suppression..." : "Supprimer définitivement"}
              </button>
            </div>
          </div>
        </div>
      )}
      {/* Floating Media Action Menu (rendered outside overflow-hidden cards/modals) */}
      {renderFloatingActionMenu()}
    </div>
  );
}