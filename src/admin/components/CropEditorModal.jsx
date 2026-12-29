import React, { useEffect, useRef, useState } from "react";
import { Loader2, Move, X } from "lucide-react";
import {
  GALLERY_ASPECT_RATIO,
  buildCropPayload,
  clampCrop,
  getMediaUrl,
} from "./mediaHelpers";

export default function CropEditorModal({
  editor,
  isSaving,
  onClose,
  onSave,
}) {
  const mediaRef = useRef(null);
  const isVideo = editor?.type === "video";
  const isGallery = editor?.slot === "gallery";
  const aspectRatio = editor?.ratio || (isGallery ? GALLERY_ASPECT_RATIO : 2);

  const [crop, setCrop] = useState({
    x: 50,
    y: 50,
    width: isVideo ? 100 : isGallery ? 70 : 70,
    height: isVideo ? 100 : isGallery ? 43.75 : 35,
  });
  const [isDragging, setIsDragging] = useState(false);
  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [indexValue, setIndexValue] = useState("");

  useEffect(() => {
    if (!editor) return;
    const init = editor.initialCrop || {};
    const hasCustomCrop =
      Number.isFinite(Number(init.x)) &&
      Number.isFinite(Number(init.y)) &&
      Number.isFinite(Number(init.width)) &&
      Number(init.width) > 0;

    setCrop(
      isVideo
        ? { x: 50, y: 50, width: 100, height: 100 }
        : hasCustomCrop
          ? {
              x: Number(init.x),
              y: Number(init.y),
              width: Number(init.width),
              height: Number(init.height) || Number(init.width) / aspectRatio,
            }
          : {
              x: 50,
              y: 50,
              width: 70,
              height: 70 / aspectRatio,
            }
    );

    setTitle(editor.initialTitle || "");
    setDescription(editor.initialDescription || "");
    setIndexValue(
      editor.initialIndex !== undefined && editor.initialIndex !== null
        ? String(editor.initialIndex)
        : ""
    );
  }, [editor, isVideo, aspectRatio]);

  if (!editor) return null;

  const handleMediaLoad = () => {
    if (isVideo) return;
    const el = mediaRef.current;
    if (!el) return;
    const rect = el.getBoundingClientRect();
    const width = rect.width || el.naturalWidth || 800;
    const height = rect.height || el.naturalHeight || 500;
    setCrop((prev) =>
      clampCrop(prev.x, prev.y, prev.width || 70, width, height, aspectRatio)
    );
  };

  const handleCropPointerDown = (event) => {
    if (event.target.closest("[data-crop-resize]")) return;
    event.preventDefault();
    event.stopPropagation();
    const container = event.currentTarget.parentElement;
    if (!container) return;

    const rect = container.getBoundingClientRect();
    const startPointerX = event.clientX;
    const startPointerY = event.clientY;
    const startX = crop.x;
    const startY = crop.y;
    const halfWidth = crop.width / 2;
    const halfHeight = crop.height / 2;

    setIsDragging(true);

    const handlePointerMove = (moveEvent) => {
      const deltaX = ((moveEvent.clientX - startPointerX) / rect.width) * 100;
      const deltaY = ((moveEvent.clientY - startPointerY) / rect.height) * 100;
      const newX = Math.max(halfWidth, Math.min(100 - halfWidth, startX + deltaX));
      const newY = Math.max(halfHeight, Math.min(100 - halfHeight, startY + deltaY));
      setCrop((prev) => ({
        ...prev,
        x: Number(newX.toFixed(4)),
        y: Number(newY.toFixed(4)),
      }));
    };

    const handlePointerUp = () => {
      setIsDragging(false);
      window.removeEventListener("pointermove", handlePointerMove);
      window.removeEventListener("pointerup", handlePointerUp);
      window.removeEventListener("pointercancel", handlePointerUp);
    };

    window.addEventListener("pointermove", handlePointerMove);
    window.addEventListener("pointerup", handlePointerUp);
    window.addEventListener("pointercancel", handlePointerUp);
  };

  const handleResizePointerDown = (event) => {
    event.preventDefault();
    event.stopPropagation();
    const container = event.currentTarget.parentElement?.parentElement;
    if (!container) return;

    const rect = container.getBoundingClientRect();
    const startX = event.clientX;
    const startY = event.clientY;
    const startWidth = crop.width;
    const anchorX = crop.x;
    const anchorY = crop.y;

    const handlePointerMove = (moveEvent) => {
      const deltaX = moveEvent.clientX - startX;
      const deltaY = moveEvent.clientY - startY;
      const delta = Math.abs(deltaX) > Math.abs(deltaY) ? deltaX : deltaY;
      const deltaPercent = (delta / rect.width) * 100;
      setCrop(
        clampCrop(
          anchorX,
          anchorY,
          startWidth + deltaPercent,
          rect.width,
          rect.height,
          aspectRatio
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

  const parsedIndex = Number(indexValue.trim());
  const isIndexValid = !isGallery || (Number.isInteger(parsedIndex) && parsedIndex >= 1);

  const handleSubmit = () => {
    if (isSaving || !isIndexValid) return;
    const fileId = editor.item?.id || editor.item?.file || editor.item?.name;
    const payload = buildCropPayload(fileId, crop, isVideo);
    onSave({
      ...payload,
      index: isGallery ? parsedIndex : undefined,
      title: isGallery ? title.trim() : undefined,
      description: isGallery ? description.trim() : undefined,
    });
  };

  return (
    <div className="fixed inset-0 z-[220] flex items-center justify-center p-2 sm:p-6">
      <div
        className="absolute inset-0 bg-umber/70 backdrop-blur-xs"
        onClick={() => !isSaving && onClose()}
      />
      <div className="relative flex max-h-[96vh] w-full max-w-5xl flex-col overflow-hidden rounded-sm border border-rule-strong bg-ivory shadow-2xl p-5 sm:p-6">
        <div className="flex justify-between items-start gap-4 pb-4 border-b border-rule">
          <div>
            <p className="text-[10px] font-semibold uppercase tracking-[0.18em] text-gold">
              Placement &amp; cadrage · {editor.ratioLabel || (isGallery ? "16:10" : "2:1")}
            </p>
            <h2 className="font-display text-2xl font-normal text-umber leading-tight">
              {editor.label}
            </h2>
            <p className="text-xs text-stone mt-0.5">
              {isVideo
                ? "Cette vidéo sera affichée en plein écran dans cet emplacement."
                : "Déplacez le cadre doré ou tirez la poignée en bas à droite pour ajuster la zone visible."}
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            disabled={isSaving}
            className="p-2 rounded-sm text-stone hover:text-umber hover:bg-cream transition cursor-pointer"
            aria-label="Fermer"
          >
            <X size={18} />
          </button>
        </div>

        <div className="my-5 flex items-center justify-center rounded-sm border border-rule bg-cream/70 p-3 sm:p-4 overflow-hidden">
          <div className="relative inline-block max-h-[50vh] overflow-hidden rounded-sm bg-umber select-none">
            {isVideo ? (
              <video
                src={getMediaUrl(editor.item)}
                controls
                autoPlay
                muted
                loop
                className="max-h-[50vh] rounded-sm"
              />
            ) : (
              <>
                <img
                  ref={mediaRef}
                  src={getMediaUrl(editor.item)}
                  alt=""
                  referrerPolicy="no-referrer"
                  className="pointer-events-none block max-h-[50vh] max-w-full object-contain"
                  onLoad={handleMediaLoad}
                />
                <div
                  className="absolute border-2 border-gold-bright bg-transparent ring-2 ring-umber/60"
                  style={{
                    left: `${crop.x}%`,
                    top: `${crop.y}%`,
                    width: `${crop.width}%`,
                    height: `${crop.height}%`,
                    transform: "translate(-50%, -50%)",
                    cursor: isDragging ? "grabbing" : "grab",
                    touchAction: "none",
                    userSelect: "none",
                    WebkitUserSelect: "none",
                  }}
                  onPointerDown={handleCropPointerDown}
                >
                  <div className="pointer-events-none absolute inset-0 flex items-center justify-center">
                    <div className="flex h-9 w-9 items-center justify-center rounded-sm border border-gold-border bg-ivory/95 text-umber shadow-md">
                      <Move size={15} className="text-gold" />
                    </div>
                  </div>
                  <div className="pointer-events-none absolute left-0 right-0 top-1/3 h-px bg-gold-bright/45" />
                  <div className="pointer-events-none absolute left-0 right-0 top-2/3 h-px bg-gold-bright/45" />
                  <div className="pointer-events-none absolute bottom-0 left-1/3 top-0 w-px bg-gold-bright/45" />
                  <div className="pointer-events-none absolute bottom-0 left-2/3 top-0 w-px bg-gold-bright/45" />
                  <div
                    data-crop-resize
                    onPointerDown={handleResizePointerDown}
                    className="absolute -bottom-3 -right-3 flex h-7 w-7 cursor-se-resize items-center justify-center rounded-sm border-2 border-ivory bg-gold shadow-md transition-transform hover:scale-110"
                    style={{ touchAction: "none", userSelect: "none" }}
                    aria-label="Redimensionner le cadre"
                  >
                    <div className="h-2 w-2 rounded-full bg-ivory" />
                  </div>
                </div>
              </>
            )}
          </div>
        </div>

        {isGallery && !editor.hideMetaFields && (
          <div className="grid gap-3 sm:grid-cols-3 mb-5">
            <div>
              <label className="block text-[10px] font-semibold uppercase tracking-[0.14em] text-taupe mb-1">
                Position (#) *
              </label>
              <input
                type="number"
                min="1"
                value={indexValue}
                onChange={(e) => setIndexValue(e.target.value.replace(/[^0-9]/g, ""))}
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
                maxLength={120}
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder="ex: Isolation & plâtrerie salon"
                className="h-10 w-full rounded-sm border border-rule-strong bg-white px-3 text-xs text-umber outline-none focus:border-gold"
              />
            </div>
            <div>
              <label className="block text-[10px] font-semibold uppercase tracking-[0.14em] text-taupe mb-1">
                Description (facultative)
              </label>
              <input
                type="text"
                maxLength={1500}
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                placeholder="Courte note sur le chantier"
                className="h-10 w-full rounded-sm border border-rule-strong bg-white px-3 text-xs text-umber outline-none focus:border-gold"
              />
            </div>
          </div>
        )}

        <div className="flex justify-end gap-2 pt-4 border-t border-rule">
          <button
            type="button"
            onClick={onClose}
            disabled={isSaving}
            className="h-10 rounded-sm border border-rule-strong bg-white px-4 text-xs font-medium text-taupe hover:text-umber transition cursor-pointer"
          >
            Annuler
          </button>
          <button
            type="button"
            onClick={handleSubmit}
            disabled={isSaving || !isIndexValid}
            className="inline-flex h-10 items-center gap-2 rounded-sm bg-umber px-6 text-xs font-semibold uppercase tracking-[0.12em] text-ivory hover:bg-gold disabled:opacity-45 transition cursor-pointer"
          >
            {isSaving && <Loader2 size={14} className="animate-spin" />}
            <span>{isSaving ? "Enregistrement..." : "Enregistrer"}</span>
          </button>
        </div>
      </div>
    </div>
  );
}
