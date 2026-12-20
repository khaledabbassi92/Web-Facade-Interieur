import React, { useEffect, useState } from "react";
import { AnimatePresence, motion } from "motion/react";
import {
  ArrowUpRight,
  ChevronDown,
  ChevronUp,
  Eye,
  EyeOff,
  LayoutGrid,
  List,
  Play,
} from "lucide-react";
import {
  ProjectGalleryModal,
  SlotMedia,
  extractFacadeCover,
  getCropStyle,
  isVideoUrl,
  normalizeFacades,
  resolveMediaUrl,
} from "../../shared/mediaHelpers";

const API_URL = "";

export default function Realisations() {
  const [projects, setProjects] = useState([]);
  const [selected, setSelected] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [showAll, setShowAll] = useState(false);
  const [viewMode, setViewMode] = useState("grid");
  const [hiddenTextCards, setHiddenTextCards] = useState({});

  const toggleCardText = (index, e) => {
    if (e) e.stopPropagation();
    setHiddenTextCards((prev) => ({ ...prev, [index]: !prev[index] }));
  };

  useEffect(() => {
    let cancelled = false;
    setLoading(true);
    setError(null);

    fetch(`${API_URL}/api/media/gallery/facade`, { cache: "no-store" })
      .then((res) => {
        if (!res.ok) throw new Error(`HTTP ${res.status}`);
        return res.json();
      })
      .then((data) => {
        if (cancelled) return;
        const formatted = normalizeFacades(data)
          .map((facade, index) => {
            const projectIndex =
              facade?.index != null && !Number.isNaN(Number(facade.index))
                ? Number(facade.index)
                : index + 1;
            const cover = extractFacadeCover(facade);
            const subimages = Array.isArray(facade.subimages)
              ? facade.subimages.map(resolveMediaUrl).filter(Boolean)
              : [];

            return {
              ...facade,
              id: facade.id || `facade-${projectIndex}`,
              index: projectIndex,
              cover,
              file: cover,
              url: cover,
              x: facade.x != null ? Number(facade.x) : 50,
              y: facade.y != null ? Number(facade.y) : 50,
              width: Number(facade.width) || undefined,
              height: Number(facade.height) || undefined,
              zoom: Number(facade.zoom) || 1,
              offsetX: Number(facade.offsetX) || 0,
              offsetY: Number(facade.offsetY) || 0,
              title: typeof facade.title === "string" ? facade.title.trim() : "",
              description:
                typeof facade.description === "string" ? facade.description.trim() : "",
              subimages: subimages.length ? subimages : cover ? [cover] : [],
            };
          })
          .filter((item) => item.cover || item.file)
          .sort((a, b) => a.index - b.index);

        setProjects(formatted);
      })
      .catch(() => {
        if (!cancelled) {
          setError("Impossible de charger les réalisations depuis le serveur.");
        }
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });

    return () => {
      cancelled = true;
    };
  }, []);

  const visibleProjects = showAll ? projects : projects.slice(0, 8);

  return (
    <div className="overflow-x-hidden bg-ivory text-umber">
      {/* Header */}
      <section className="border-b border-rule bg-ivory px-5 pb-12 pt-14 sm:px-8 sm:pb-16 sm:pt-20 lg:px-12">
        <div className="mx-auto max-w-[1380px]">
          <p className="text-xs font-medium tracking-[0.08em] text-gold">
            Réalisations
          </p>

          <div className="mt-4 flex flex-col justify-between gap-6 lg:flex-row lg:items-end">
            <h1 className="font-display text-[clamp(2.5rem,5vw,4.5rem)] font-normal leading-[1.03] tracking-[-0.02em] text-umber">
              Nos chantiers livrés,{" "}
              <span className="italic text-gold">photos à l&rsquo;appui.</span>
            </h1>

            <div className="flex flex-wrap items-center justify-between gap-6 lg:justify-end">
              {!loading && !error && (
                <p className="text-xs text-stone tabular-nums">
                  {projects.length} {projects.length > 1 ? "projets" : "projet"}
                </p>
              )}

              <div className="flex items-center rounded-sm border border-rule bg-cream p-1">
                <button
                  type="button"
                  onClick={() => setViewMode("grid")}
                  className={`inline-flex items-center gap-1.5 rounded-sm px-3 py-1.5 text-xs font-medium transition-colors cursor-pointer ${
                    viewMode === "grid"
                      ? "bg-white text-umber shadow-xs"
                      : "text-stone hover:text-umber"
                  }`}
                >
                  <LayoutGrid size={13} />
                  <span>Galerie</span>
                </button>
                <button
                  type="button"
                  onClick={() => setViewMode("index")}
                  className={`inline-flex items-center gap-1.5 rounded-sm px-3 py-1.5 text-xs font-medium transition-colors cursor-pointer ${
                    viewMode === "index"
                      ? "bg-white text-umber shadow-xs"
                      : "text-stone hover:text-umber"
                  }`}
                >
                  <List size={13} />
                  <span>Index</span>
                </button>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Gallery */}
      <section className="bg-white px-5 py-14 sm:px-8 sm:py-20 lg:px-12">
        <div className="mx-auto max-w-[1380px]">
          {loading && (
            <div className="grid gap-6 md:grid-cols-2">
              {[1, 2, 3, 4].map((i) => (
                <div key={i} className="aspect-[4/3] animate-pulse rounded-sm bg-cream" />
              ))}
            </div>
          )}

          {!loading && error && (
            <div className="rounded-sm border border-rule bg-ivory p-10 text-center">
              <p className="text-sm font-medium text-umber">{error}</p>
              <p className="mt-1.5 text-xs text-stone">
                Vérifiez la connexion au serveur puis rechargez la page.
              </p>
            </div>
          )}

          {!loading && !error && projects.length === 0 && (
            <div className="rounded-sm border border-dashed border-rule-strong bg-ivory p-12 text-center">
              <p className="text-sm font-medium text-umber">Aucune réalisation enregistrée.</p>
            </div>
          )}

          {!loading && !error && visibleProjects.length > 0 && viewMode === "grid" && (
            <div className="grid gap-6 md:grid-cols-12 lg:gap-8">
              {visibleProjects.map((project, index) => {
                const image = project.cover || project.file || project.url;
                const video = isVideoUrl(image);
                const titleText = (project.title || "").trim();
                const descText = (project.description || "").trim();
                const hasContent = Boolean(titleText || descText);
                const isTextHidden = Boolean(hiddenTextCards[index]);

                // Alternating asymmetric editorial spans (7/5, 5/7)
                const rowPos = index % 4;
                const colSpan =
                  rowPos === 0 || rowPos === 3 ? "md:col-span-7" : "md:col-span-5";

                return (
                  <article
                    key={project.id || index}
                    onClick={() => setSelected(project)}
                    className={`${colSpan} group relative aspect-[4/3] cursor-pointer overflow-hidden rounded-sm border border-rule bg-sand`}
                  >
                    <SlotMedia
                      src={image}
                      alt={titleText || `Réalisation ${project.index}`}
                      style={getCropStyle(project)}
                      className="transition-transform duration-700 ease-out group-hover:scale-[1.03]"
                    />

                    <div
                      className={`pointer-events-none absolute inset-0 bg-gradient-to-t from-umber/80 via-umber/15 to-transparent transition-opacity duration-200 ${
                        isTextHidden
                          ? "opacity-15 group-hover:opacity-35"
                          : "opacity-65 group-hover:opacity-85"
                      }`}
                    />

                    {video && (
                      <div className="absolute right-4 top-4 z-20 flex h-9 w-9 items-center justify-center rounded-sm border border-ivory/30 bg-umber/65 text-ivory">
                        <Play size={13} className="translate-x-0.5 fill-ivory" />
                      </div>
                    )}

                    {hasContent && (
                      <button
                        type="button"
                        onClick={(e) => toggleCardText(index, e)}
                        className="absolute left-4 top-4 z-30 flex h-8 w-8 items-center justify-center rounded-sm border border-ivory/30 bg-umber/55 text-ivory transition hover:bg-umber/85 cursor-pointer"
                        title={isTextHidden ? "Afficher les textes" : "Masquer les textes"}
                        aria-label={isTextHidden ? "Afficher les textes" : "Masquer les textes"}
                      >
                        {isTextHidden ? <Eye size={13} /> : <EyeOff size={13} />}
                      </button>
                    )}

                    <div className="absolute inset-x-0 bottom-0 z-20 flex items-end justify-between gap-4 p-5 text-ivory sm:p-6">
                      <div className="min-w-0 max-w-[80%]">
                        <AnimatePresence>
                          {hasContent && !isTextHidden && (
                            <motion.div
                              initial={{ opacity: 0, y: 4 }}
                              animate={{ opacity: 1, y: 0 }}
                              exit={{ opacity: 0, y: 4 }}
                              transition={{ duration: 0.16 }}
                            >
                              {titleText && (
                                <h2 className="font-display text-xl font-normal leading-snug sm:text-2xl">
                                  {titleText}
                                </h2>
                              )}
                              {descText && (
                                <p className="mt-1 line-clamp-2 text-xs leading-relaxed text-ivory/80">
                                  {descText}
                                </p>
                              )}
                            </motion.div>
                          )}
                        </AnimatePresence>
                        {!hasContent && (
                          <div className="flex items-center gap-2 text-xs text-ivory/85">
                            <span className="font-mono tabular-nums">
                              Projet {String(project.index).padStart(2, "0")}
                            </span>
                            {project.subimages?.length > 1 && (
                              <>
                                <span aria-hidden="true">·</span>
                                <span className="tabular-nums">
                                  {project.subimages.length} médias
                                </span>
                              </>
                            )}
                          </div>
                        )}
                      </div>

                      <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-sm border border-ivory/30 bg-umber/45 text-ivory transition-colors group-hover:border-gold-bright group-hover:bg-gold">
                        <ArrowUpRight size={15} />
                      </span>
                    </div>
                  </article>
                );
              })}
            </div>
          )}

          {!loading && !error && visibleProjects.length > 0 && viewMode === "index" && (
            <div className="divide-y divide-rule border-y border-rule">
              {visibleProjects.map((project, index) => {
                const image = project.cover || project.file || project.url;
                return (
                  <button
                    key={project.id || index}
                    type="button"
                    onClick={() => setSelected(project)}
                    className="group grid w-full grid-cols-12 items-center gap-4 py-5 text-left transition-colors hover:bg-ivory-soft sm:px-3 cursor-pointer"
                  >
                    <span className="col-span-2 font-mono text-xs tabular-nums text-gold sm:col-span-1">
                      {String(project.index).padStart(2, "0")}
                    </span>
                    <div className="col-span-3 sm:col-span-2">
                      <div className="relative aspect-[16/10] w-24 overflow-hidden rounded-sm border border-rule bg-sand sm:w-28">
                        <SlotMedia
                          src={image}
                          alt={project.title || `Projet ${project.index}`}
                          className="h-full w-full object-cover"
                        />
                      </div>
                    </div>
                    <div className="col-span-5 sm:col-span-6">
                      <h2 className="font-display text-xl text-umber group-hover:text-gold sm:text-2xl">
                        {project.title || `Réalisation ${String(project.index).padStart(2, "0")}`}
                      </h2>
                      {project.description && (
                        <p className="mt-1 line-clamp-1 text-xs text-stone">{project.description}</p>
                      )}
                    </div>
                    <div className="col-span-2 flex items-center justify-end gap-3 text-xs text-stone sm:col-span-3">
                      <span className="hidden tabular-nums sm:inline">
                        {project.subimages?.length || 1} média{(project.subimages?.length || 1) > 1 ? "s" : ""}
                      </span>
                      <ArrowUpRight size={16} className="text-gold transition-transform group-hover:-translate-y-0.5 group-hover:translate-x-0.5" />
                    </div>
                  </button>
                );
              })}
            </div>
          )}

          {!loading && !error && projects.length > 8 && (
            <div className="mt-12 flex justify-center">
              <button
                type="button"
                onClick={() => setShowAll((prev) => !prev)}
                className="inline-flex items-center gap-2 rounded-sm border border-rule-strong bg-ivory px-6 py-3 text-xs font-medium text-umber transition-colors hover:border-gold hover:text-gold cursor-pointer"
              >
                {showAll ? (
                  <>
                    <span>Afficher moins</span>
                    <ChevronUp size={15} />
                  </>
                ) : (
                  <>
                    <span>Voir toutes les réalisations ({projects.length})</span>
                    <ChevronDown size={15} />
                  </>
                )}
              </button>
            </div>
          )}
        </div>
      </section>

      <AnimatePresence>
        {selected && (
          <ProjectGalleryModal project={selected} onClose={() => setSelected(null)} />
        )}
      </AnimatePresence>
    </div>
  );
}