import React, { useEffect, useState } from "react";
import {
  ArrowLeft,
  ArrowRight,
  Check,
  Crop,
  FileImage,
  Loader2,
  Play,
  Plus,
  Search,
  Trash2,
  X,
} from "lucide-react";
import { getMediaType, getMediaUrl } from "./mediaHelpers";

export default function ProjectEditModal({
  project,
  allMedia,
  isSaving,
  onClose,
  onSave,
  onDelete,
  onRequestCropCover,
}) {
  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [coverFile, setCoverFile] = useState("");
  const [subimages, setSubimages] = useState([]);
  const [pickerMode, setPickerMode] = useState(null); // null | "cover" | "subimages"
  const [search, setSearch] = useState("");

  useEffect(() => {
    if (!project) return;
    setTitle(project.title || "");
    setDescription(project.description || "");
    setCoverFile(project.file || "");
    setSubimages(Array.isArray(project.subimages) ? [...project.subimages] : []);
    setPickerMode(null);
    setSearch("");
  }, [project]);

  if (!project) return null;

  const filteredMedia = (allMedia || []).filter((item) => {
    const q = search.trim().toLowerCase();
    if (!q) return true;
    return String(item.name || item.id || "").toLowerCase().includes(q);
  });

  const moveSubimage = (idx, direction) => {
    const nextIdx = idx + direction;
    if (nextIdx < 0 || nextIdx >= subimages.length) return;
    setSubimages((prev) => {
      const copy = [...prev];
      const [moved] = copy.splice(idx, 1);
      copy.splice(nextIdx, 0, moved);
      return copy;
    });
  };

  const removeSubimage = (filename) => {
    setSubimages((prev) => prev.filter((f) => f !== filename));
  };

  const toggleSubimageInPicker = (filename) => {
    setSubimages((prev) =>
      prev.includes(filename) ? prev.filter((f) => f !== filename) : [...prev, filename]
    );
  };

  const handleSave = () => {
    if (isSaving) return;
    onSave(project.index, {
      title: title.trim(),
      description: description.trim(),
      file: coverFile || undefined,
      subimages,
    });
  };

  const coverType = getMediaType({ name: coverFile });

  return (
    <div className="fixed inset-0 z-[180] flex items-center justify-center p-2 sm:p-5">
      <div
        className="absolute inset-0 bg-umber/70 backdrop-blur-xs"
        onClick={() => !isSaving && onClose()}
      />
      <div className="relative flex max-h-[94vh] w-full max-w-4xl flex-col overflow-hidden rounded-sm border border-rule-strong bg-ivory shadow-2xl">
        {/* Header */}
        <div className="shrink-0 flex items-start justify-between gap-4 border-b border-rule bg-white px-5 py-4 sm:px-6">
          <div>
            <p className="text-[10px] font-semibold uppercase tracking-[0.18em] text-gold">
              Modifier la réalisation
            </p>
            <h2 className="font-display text-2xl font-normal text-umber leading-tight">
              Projet #{project.index}
              {title.trim() ? ` — ${title.trim()}` : ""}
            </h2>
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

        {/* Body */}
        <div className="min-h-0 flex-1 overflow-y-auto p-5 sm:p-6 space-y-6">
          {pickerMode ? (
            <div className="space-y-4">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div>
                  <h3 className="text-sm font-semibold text-umber">
                    {pickerMode === "cover"
                      ? "Choisir une nouvelle image ou vidéo de couverture"
                      : "Ajouter ou retirer des médias de cette galerie"}
                  </h3>
                  <p className="text-xs text-stone">
                    {pickerMode === "cover"
                      ? "Cliquez sur un média pour remplacer la couverture."
                      : "Les éléments cochés apparaissent dans la galerie du projet."}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => {
                    setPickerMode(null);
                    setSearch("");
                  }}
                  className="self-start sm:self-auto h-9 rounded-sm border border-rule-strong bg-white px-3.5 text-xs font-medium text-umber hover:border-gold hover:text-gold transition cursor-pointer"
                >
                  Terminé
                </button>
              </div>

              <div className="flex items-center gap-2 rounded-sm border border-rule-strong bg-white px-3 h-9 max-w-sm">
                <Search size={14} className="text-stone-light shrink-0" />
                <input
                  type="text"
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  placeholder="Rechercher un fichier..."
                  className="w-full bg-transparent text-xs text-umber outline-none"
                />
              </div>

              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 max-h-[48vh] overflow-y-auto pr-1">
                {filteredMedia.map((item) => {
                  const id = item.id || item.name;
                  const type = getMediaType(item);
                  const isSelected =
                    pickerMode === "cover" ? coverFile === id : subimages.includes(id);

                  return (
                    <button
                      key={id}
                      type="button"
                      onClick={() => {
                        if (pickerMode === "cover") {
                          setCoverFile(id);
                          setPickerMode(null);
                          setSearch("");
                        } else {
                          toggleSubimageInPicker(id);
                        }
                      }}
                      className={`group relative overflow-hidden rounded-sm border text-left transition cursor-pointer ${
                        isSelected
                          ? "border-gold ring-2 ring-gold/25 bg-gold-soft/30"
                          : "border-rule bg-white hover:border-gold-border"
                      }`}
                    >
                      <div className="relative aspect-[16/10] bg-cream overflow-hidden">
                        {type === "video" ? (
                          <div className="relative h-full w-full bg-umber">
                            <video
                              src={getMediaUrl(item)}
                              className="h-full w-full object-cover"
                              muted
                              playsInline
                              preload="metadata"
                            />
                            <div className="absolute inset-0 flex items-center justify-center bg-umber/25">
                              <Play size={16} className="text-gold-bright fill-gold-bright" />
                            </div>
                          </div>
                        ) : (
                          <img
                            src={getMediaUrl(item)}
                            alt=""
                            loading="lazy"
                            className="h-full w-full object-cover"
                          />
                        )}
                        <div
                          className={`absolute right-1.5 top-1.5 flex h-5 w-5 items-center justify-center rounded-sm border ${
                            isSelected
                              ? "border-gold bg-gold text-ivory"
                              : "border-rule-strong bg-white/90 text-transparent"
                          }`}
                        >
                          <Check size={12} />
                        </div>
                      </div>
                      <p className="truncate px-2 py-1.5 text-[10px] text-taupe">{id}</p>
                    </button>
                  );
                })}
              </div>
            </div>
          ) : (
            <>
              {/* Cover + Metadata */}
              <div className="grid gap-6 md:grid-cols-12">
                <div className="md:col-span-5 space-y-3">
                  <label className="block text-[10px] font-semibold uppercase tracking-[0.14em] text-taupe">
                    Couverture (16:10)
                  </label>
                  <div className="relative aspect-[16/10] overflow-hidden rounded-sm border border-rule bg-cream">
                    {coverFile ? (
                      coverType === "video" ? (
                        <video
                          src={getMediaUrl(coverFile)}
                          className="h-full w-full object-cover"
                          muted
                          playsInline
                          controls
                        />
                      ) : (
                        <img
                          src={getMediaUrl(coverFile)}
                          alt={title || `Projet ${project.index}`}
                          className="h-full w-full object-cover"
                        />
                      )
                    ) : (
                      <div className="flex h-full w-full flex-col items-center justify-center text-stone">
                        <FileImage size={24} className="text-gold/60" />
                        <span className="mt-1 text-xs">Aucune couverture</span>
                      </div>
                    )}
                  </div>
                  <div className="flex flex-wrap gap-2">
                    <button
                      type="button"
                      onClick={() => setPickerMode("cover")}
                      className="inline-flex h-8 items-center gap-1.5 rounded-sm border border-rule-strong bg-white px-3 text-xs font-medium text-umber hover:border-gold hover:text-gold transition cursor-pointer"
                    >
                      <span>Changer la photo</span>
                    </button>
                    {coverFile && coverType !== "video" && (
                      <button
                        type="button"
                        onClick={() =>
                          onRequestCropCover({
                            ...project,
                            file: coverFile,
                            title: title.trim(),
                            description: description.trim(),
                            subimages,
                          })
                        }
                        className="inline-flex h-8 items-center gap-1.5 rounded-sm border border-rule-strong bg-white px-3 text-xs font-medium text-umber hover:border-gold hover:text-gold transition cursor-pointer"
                      >
                        <Crop size={13} />
                        <span>Recadrer</span>
                      </button>
                    )}
                  </div>
                </div>

                <div className="md:col-span-7 space-y-4">
                  <div>
                    <label className="block text-[10px] font-semibold uppercase tracking-[0.14em] text-taupe mb-1.5">
                      Titre (facultatif)
                    </label>
                    <input
                      type="text"
                      maxLength={120}
                      value={title}
                      onChange={(e) => setTitle(e.target.value)}
                      placeholder="ex: Isolation & doublage appartement Ivry"
                      className="h-10 w-full rounded-sm border border-rule-strong bg-white px-3 text-sm text-umber outline-none focus:border-gold"
                    />
                  </div>
                  <div>
                    <label className="block text-[10px] font-semibold uppercase tracking-[0.14em] text-taupe mb-1.5">
                      Description (facultative)
                    </label>
                    <textarea
                      rows={4}
                      maxLength={1500}
                      value={description}
                      onChange={(e) => setDescription(e.target.value)}
                      placeholder="Décrivez brièvement les travaux réalisés, les matériaux ou les finitions..."
                      className="w-full rounded-sm border border-rule-strong bg-white px-3 py-2.5 text-sm leading-relaxed text-umber outline-none focus:border-gold resize-y"
                    />
                  </div>
                </div>
              </div>

              {/* Sub-media Manager */}
              <div className="border-t border-rule pt-5 space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <h3 className="text-sm font-semibold text-umber">
                      Photos &amp; vidéos associées ({subimages.length})
                    </h3>
                    <p className="text-xs text-stone">
                      Réorganisez l'ordre ou ajoutez/retirez des médias librement.
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => setPickerMode("subimages")}
                    className="inline-flex h-8 items-center gap-1.5 rounded-sm bg-umber px-3 text-xs font-medium text-ivory hover:bg-gold transition cursor-pointer"
                  >
                    <Plus size={13} />
                    <span>Ajouter / gérer</span>
                  </button>
                </div>

                {subimages.length === 0 ? (
                  <p className="rounded-sm border border-dashed border-rule-strong bg-ivory-soft py-6 text-center text-xs text-stone">
                    Aucun sous-média lié à cette réalisation.
                  </p>
                ) : (
                  <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                    {subimages.map((subFile, idx) => {
                      const type = getMediaType({ name: subFile });
                      return (
                        <div
                          key={subFile}
                          className="overflow-hidden rounded-sm border border-rule bg-white"
                        >
                          <div className="relative aspect-[16/10] bg-cream overflow-hidden">
                            {type === "video" ? (
                              <div className="relative h-full w-full bg-umber">
                                <video
                                  src={getMediaUrl(subFile)}
                                  className="h-full w-full object-cover"
                                  muted
                                  playsInline
                                  preload="metadata"
                                />
                                <div className="absolute inset-0 flex items-center justify-center bg-umber/25">
                                  <Play size={14} className="text-gold-bright fill-gold-bright" />
                                </div>
                              </div>
                            ) : (
                              <img
                                src={getMediaUrl(subFile)}
                                alt=""
                                loading="lazy"
                                className="h-full w-full object-cover"
                              />
                            )}
                            <span className="absolute left-1.5 top-1.5 rounded-sm bg-umber/80 px-1.5 py-0.5 font-mono text-[10px] text-gold-bright">
                              {idx + 1}
                            </span>
                            <button
                              type="button"
                              onClick={() => removeSubimage(subFile)}
                              className="absolute right-1.5 top-1.5 flex h-6 w-6 items-center justify-center rounded-sm bg-umber/80 text-ivory hover:bg-rust transition cursor-pointer"
                              title="Retirer de ce projet"
                              aria-label="Retirer ce média"
                            >
                              <X size={12} />
                            </button>
                          </div>
                          <div className="flex items-center justify-between gap-1 border-t border-rule px-2 py-1.5">
                            <button
                              type="button"
                              onClick={() => moveSubimage(idx, -1)}
                              disabled={idx === 0}
                              className="rounded-sm border border-rule px-1.5 py-0.5 text-taupe hover:border-gold hover:text-gold disabled:opacity-30 cursor-pointer"
                              title="Déplacer avant"
                              aria-label="Déplacer avant"
                            >
                              <ArrowLeft size={12} />
                            </button>
                            <span className="truncate text-[10px] text-stone">{subFile}</span>
                            <button
                              type="button"
                              onClick={() => moveSubimage(idx, 1)}
                              disabled={idx === subimages.length - 1}
                              className="rounded-sm border border-rule px-1.5 py-0.5 text-taupe hover:border-gold hover:text-gold disabled:opacity-30 cursor-pointer"
                              title="Déplacer après"
                              aria-label="Déplacer après"
                            >
                              <ArrowRight size={12} />
                            </button>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>
            </>
          )}
        </div>

        {/* Footer */}
        <div className="shrink-0 flex flex-wrap items-center justify-between gap-3 border-t border-rule bg-white px-5 py-3.5 sm:px-6">
          <button
            type="button"
            onClick={() => onDelete(project)}
            disabled={isSaving}
            className="inline-flex h-9 items-center gap-1.5 rounded-sm border border-rust-border bg-rust-bg px-3.5 text-xs font-medium text-rust hover:opacity-90 disabled:opacity-50 transition cursor-pointer"
          >
            <Trash2 size={13} />
            <span>Supprimer ce projet</span>
          </button>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={onClose}
              disabled={isSaving}
              className="h-9 rounded-sm border border-rule-strong bg-white px-4 text-xs font-medium text-taupe hover:text-umber transition cursor-pointer"
            >
              Annuler
            </button>
            <button
              type="button"
              onClick={handleSave}
              disabled={isSaving || Boolean(pickerMode)}
              className="inline-flex h-9 items-center gap-2 rounded-sm bg-umber px-5 text-xs font-semibold uppercase tracking-[0.12em] text-ivory hover:bg-gold disabled:opacity-45 transition cursor-pointer"
            >
              {isSaving && <Loader2 size={13} className="animate-spin" />}
              <span>{isSaving ? "Enregistrement..." : "Enregistrer"}</span>
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
