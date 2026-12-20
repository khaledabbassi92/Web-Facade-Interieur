import React, { useCallback, useEffect, useRef, useState } from "react";
import { motion, AnimatePresence } from "motion/react";
import {
  ChevronLeft,
  ChevronRight,
  Film,
  Image as ImageIcon,
  Maximize,
  Minimize,
  Pause,
  Play,
  Volume2,
  VolumeX,
  X,
} from "lucide-react";

const API_URL = "";

export function isVideoUrl(value) {
  if (!value) return false;
  const str = String(
    typeof value === "object"
      ? value.url || value.file || value.src || value.path || ""
      : value
  )
    .trim()
    .toLowerCase();

  return (
    /\.(mp4|webm|mov|m4v|ogv|ogg|avi|mkv)(\?|$)/.test(str) ||
    str.includes("video/")
  );
}

export function resolveMediaUrl(value) {
  if (!value) return "";
  let candidate = value;

  if (typeof value === "object" && value !== null) {
    candidate =
      value.url ||
      value.cover ||
      value.coverUrl ||
      value.cover_url ||
      value.facade_cover ||
      value.file ||
      value.src ||
      value.path ||
      value.image ||
      value.imageUrl ||
      "";
  }

  const raw = String(candidate || "").trim();
  if (!raw || raw === "[object Object]") return "";

  if (
    raw.startsWith("http://") ||
    raw.startsWith("https://") ||
    raw.startsWith("data:") ||
    raw.startsWith("blob:")
  ) {
    return raw;
  }

  if (raw.startsWith("/")) {
    return API_URL ? `${API_URL}${raw}` : raw;
  }

  const endpoint = `/api/media/file/${encodeURIComponent(raw)}`;
  return API_URL ? `${API_URL}${endpoint}` : endpoint;
}

export function extractFacadeCover(facade) {
  if (!facade) return "";

  const direct =
    facade.cover ||
    facade.coverUrl ||
    facade.cover_url ||
    facade.facade_cover ||
    facade.facadeCover ||
    facade.file ||
    facade.url ||
    facade.image ||
    facade.src;

  const resolved = resolveMediaUrl(direct);
  if (resolved) return resolved;

  for (const collection of [facade.images, facade.photos, facade.files]) {
    if (Array.isArray(collection) && collection.length > 0) {
      const next = resolveMediaUrl(collection[0]);
      if (next) return next;
    }
  }

  return "";
}

export function getCropStyle(item) {
  if (!item) {
    return {
      position: "absolute",
      inset: 0,
      width: "100%",
      height: "100%",
      objectFit: "cover",
      objectPosition: "center",
    };
  }

  const x = Number(item.x ?? 50);
  const y = Number(item.y ?? 50);
  const zoom = Number(item.zoom ?? 1);
  const width = Number(item.width);
  const height = Number(item.height);
  const offsetX = Number(item.offsetX ?? 0);
  const offsetY = Number(item.offsetY ?? 0);

  if (
    Number.isFinite(width) &&
    width > 0 &&
    width < 100 &&
    Number.isFinite(height) &&
    height > 0 &&
    height < 100
  ) {
    const leftCrop = x - width / 2;
    const topCrop = y - height / 2;

    return {
      position: "absolute",
      left: `${-(leftCrop / width) * 100}%`,
      top: `${-(topCrop / height) * 100}%`,
      width: `${(100 / width) * 100}%`,
      height: `${(100 / height) * 100}%`,
      maxWidth: "none",
      maxHeight: "none",
      objectFit: "fill",
      display: "block",
    };
  }

  const posX = Math.min(100, Math.max(0, x + offsetX));
  const posY = Math.min(100, Math.max(0, y + offsetY));

  return {
    position: "absolute",
    inset: 0,
    width: "100%",
    height: "100%",
    objectFit: "cover",
    objectPosition: `${posX}% ${posY}%`,
    transform: zoom > 1 ? `scale(${zoom})` : undefined,
    transformOrigin: `${posX}% ${posY}%`,
  };
}

export function normalizeFacades(data) {
  if (!data) return [];
  if (Array.isArray(data)) return data;
  if (Array.isArray(data?.facades)) return data.facades;
  if (Array.isArray(data?.gallery?.facade)) return data.gallery.facade;
  if (Array.isArray(data?.gallery?.facades)) return data.gallery.facades;
  if (data?.facade && typeof data.facade === "object") {
    return Array.isArray(data.facade) ? data.facade : [data.facade];
  }
  if (typeof data === "object" && (data.file || data.url || data.cover || data.image)) {
    return [data];
  }
  return [];
}

export function SlotMedia({
  src,
  alt = "Mira Rénov",
  style,
  className = "",
  priority = false,
}) {
  const [loaded, setLoaded] = useState(priority);
  const [hasError, setHasError] = useState(false);
  const imgRef = useRef(null);
  const isVideo = isVideoUrl(src);

  useEffect(() => {
    setHasError(false);
    if (priority) {
      setLoaded(true);
      return;
    }
    setLoaded(false);
    if (!isVideo && imgRef.current && imgRef.current.complete && imgRef.current.naturalWidth > 0) {
      setLoaded(true);
    }
  }, [src, isVideo, priority]);

  if (!src) {
    return null;
  }

  if (hasError) {
    if (priority) {
      return <div style={style} className={`${className} bg-umber`} />;
    }
    return (
      <div
        style={style}
        className={`${className} flex items-center justify-center bg-cream text-stone`}
      >
        <div className="flex flex-col items-center gap-2 p-6 text-center">
          {isVideo ? (
            <Film size={24} strokeWidth={1.3} className="text-gold/60" />
          ) : (
            <ImageIcon size={24} strokeWidth={1.3} className="text-gold/60" />
          )}
          <span className="font-display text-sm italic text-stone">{alt}</span>
        </div>
      </div>
    );
  }

  if (isVideo) {
    return (
      <video
        src={src}
        style={style}
        autoPlay
        loop
        muted
        playsInline
        controlsList="nodownload nofullscreen noremoteplayback"
        disablePictureInPicture
        onContextMenu={(e) => e.preventDefault()}
        onDragStart={(e) => e.preventDefault()}
        className={`${className} object-cover transition-opacity duration-500 ease-out`}
        onLoadedData={() => setLoaded(true)}
        onError={() => setHasError(true)}
      />
    );
  }

  return (
    <img
      ref={imgRef}
      src={src}
      alt={alt}
      referrerPolicy="no-referrer"
      style={style}
      loading={priority ? "eager" : "lazy"}
      decoding={priority ? "sync" : "async"}
      fetchPriority={priority ? "high" : undefined}
      onContextMenu={(e) => e.preventDefault()}
      onDragStart={(e) => e.preventDefault()}
      className={
        priority
          ? className
          : `${className} transition-opacity duration-500 ease-out ${
              loaded ? "opacity-100" : "opacity-90"
            }`
      }
      onLoad={() => setLoaded(true)}
      onError={() => setHasError(true)}
    />
  );
}

const videoTimeCache = new Map();

export function FriendlyVideoPlayer({ src, className = "" }) {
  const containerRef = useRef(null);
  const videoRef = useRef(null);
  const [isPlaying, setIsPlaying] = useState(true);
  const [isMuted, setIsMuted] = useState(false);
  const [isFullscreen, setIsFullscreen] = useState(false);
  const [progress, setProgress] = useState(0);
  const [duration, setDuration] = useState(0);
  const [currentTime, setCurrentTime] = useState(0);
  const [showControls, setShowControls] = useState(false);
  const controlsTimeoutRef = useRef(null);

  useEffect(() => {
    const onFsChange = () => setIsFullscreen(Boolean(document.fullscreenElement));
    document.addEventListener("fullscreenchange", onFsChange);
    document.addEventListener("webkitfullscreenchange", onFsChange);
    return () => {
      document.removeEventListener("fullscreenchange", onFsChange);
      document.removeEventListener("webkitfullscreenchange", onFsChange);
    };
  }, []);

  useEffect(() => {
    const video = videoRef.current;
    if (!video) return;

    const savedTime = videoTimeCache.get(src) || 0;
    if (savedTime && Number.isFinite(savedTime)) {
      video.currentTime = savedTime;
    }

    const onTimeUpdate = () => {
      if (!video) return;
      setCurrentTime(video.currentTime);
      videoTimeCache.set(src, video.currentTime);
      if (video.duration) setProgress((video.currentTime / video.duration) * 100);
    };

    const onLoadedMetadata = () => {
      if (!video) return;
      setDuration(video.duration || 0);
      const cached = videoTimeCache.get(src);
      if (cached && Number.isFinite(cached)) video.currentTime = cached;
      video.play().then(() => setIsPlaying(true)).catch(() => setIsPlaying(false));
    };

    video.addEventListener("timeupdate", onTimeUpdate);
    video.addEventListener("loadedmetadata", onLoadedMetadata);
    return () => {
      video.removeEventListener("timeupdate", onTimeUpdate);
      video.removeEventListener("loadedmetadata", onLoadedMetadata);
      if (video) videoTimeCache.set(src, video.currentTime);
    };
  }, [src]);

  const togglePlay = (e) => {
    if (e) e.stopPropagation();
    const video = videoRef.current;
    if (!video) return;
    if (video.paused) {
      video.play();
      setIsPlaying(true);
    } else {
      video.pause();
      setIsPlaying(false);
      setShowControls(true);
    }
  };

  const toggleMute = (e) => {
    if (e) e.stopPropagation();
    const video = videoRef.current;
    if (!video) return;
    video.muted = !video.muted;
    setIsMuted(video.muted);
  };

  const handleSeek = (e) => {
    e.stopPropagation();
    const video = videoRef.current;
    if (!video || !duration) return;
    const rect = e.currentTarget.getBoundingClientRect();
    const pos = Math.max(0, Math.min(1, (e.clientX - rect.left) / rect.width));
    const seekTime = pos * duration;
    video.currentTime = seekTime;
    setCurrentTime(seekTime);
    videoTimeCache.set(src, seekTime);
  };

  const toggleFullscreen = (e) => {
    if (e) e.stopPropagation();
    const container = containerRef.current;
    if (!container) return;
    if (document.fullscreenElement) {
      document.exitFullscreen?.();
    } else if (container.requestFullscreen) {
      container.requestFullscreen();
    } else if (container.webkitRequestFullscreen) {
      container.webkitRequestFullscreen();
    }
  };

  const handleMouseMove = () => {
    setShowControls(true);
    if (controlsTimeoutRef.current) clearTimeout(controlsTimeoutRef.current);
    controlsTimeoutRef.current = setTimeout(() => {
      if (isPlaying) setShowControls(false);
    }, 1800);
  };

  const formatTime = (secs) => {
    if (!secs || Number.isNaN(secs)) return "0:00";
    const m = Math.floor(secs / 60);
    const s = Math.floor(secs % 60);
    return `${m}:${s < 10 ? "0" : ""}${s}`;
  };

  return (
    <div
      ref={containerRef}
      className={`relative flex items-center justify-center overflow-hidden bg-umber select-none ${
        isFullscreen ? "h-screen w-screen" : "rounded-sm"
      } ${className}`}
      onMouseMove={handleMouseMove}
      onMouseEnter={handleMouseMove}
      onMouseLeave={() => {
        if (controlsTimeoutRef.current) clearTimeout(controlsTimeoutRef.current);
        if (isPlaying) setShowControls(false);
      }}
      onContextMenu={(e) => e.preventDefault()}
      onDoubleClick={toggleFullscreen}
      onClick={togglePlay}
    >
      <video
        ref={videoRef}
        src={src}
        playsInline
        controlsList="nodownload nofullscreen noremoteplayback"
        disablePictureInPicture
        onContextMenu={(e) => e.preventDefault()}
        onDragStart={(e) => e.preventDefault()}
        className={
          isFullscreen
            ? "h-full w-full max-h-screen max-w-screen object-contain"
            : "max-h-[62vh] sm:max-h-[72vh] max-w-[94vw] sm:max-w-[80vw] object-contain"
        }
      />

      {!isPlaying && (
        <div className="pointer-events-none absolute inset-0 flex items-center justify-center bg-umber/35">
          <div className="flex h-14 w-14 items-center justify-center rounded-full bg-gold text-ivory shadow-lg">
            <Play size={22} className="ml-0.5 fill-ivory" />
          </div>
        </div>
      )}

      <div
        onClick={(e) => e.stopPropagation()}
        onMouseEnter={() => {
          if (controlsTimeoutRef.current) clearTimeout(controlsTimeoutRef.current);
          setShowControls(true);
        }}
        className={`absolute bottom-3 left-3 right-3 z-30 mx-auto flex max-w-4xl flex-col gap-2 rounded-sm bg-umber/85 px-4 py-2.5 backdrop-blur-sm transition-all duration-200 ${
          showControls || !isPlaying ? "translate-y-0 opacity-100" : "pointer-events-none translate-y-2 opacity-0"
        }`}
      >
        <div
          onClick={handleSeek}
          className="relative h-1.5 w-full cursor-pointer overflow-hidden rounded-sm bg-ivory/25"
        >
          <div
            className="h-full bg-gold-bright transition-all duration-75"
            style={{ width: `${progress}%` }}
          />
        </div>

        <div className="flex items-center justify-between text-xs text-ivory">
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={togglePlay}
              className="p-1 transition hover:text-gold-bright cursor-pointer"
              aria-label={isPlaying ? "Pause" : "Lecture"}
            >
              {isPlaying ? <Pause size={15} /> : <Play size={15} className="fill-ivory" />}
            </button>

            <button
              type="button"
              onClick={toggleMute}
              className="p-1 transition hover:text-gold-bright cursor-pointer"
              aria-label={isMuted ? "Activer le son" : "Couper le son"}
            >
              {isMuted ? <VolumeX size={15} /> : <Volume2 size={15} />}
            </button>

            <span className="font-mono text-[11px] tabular-nums text-ivory/75">
              {formatTime(currentTime)} / {formatTime(duration)}
            </span>
          </div>

          <button
            type="button"
            onClick={toggleFullscreen}
            className="p-1 transition hover:text-gold-bright cursor-pointer"
            aria-label={isFullscreen ? "Quitter le plein écran" : "Plein écran"}
          >
            {isFullscreen ? <Minimize size={14} /> : <Maximize size={14} />}
          </button>
        </div>
      </div>
    </div>
  );
}

export function ProjectGalleryModal({ project, onClose }) {
  const [currentIndex, setCurrentIndex] = useState(0);
  const [images, setImages] = useState([]);
  const [loading, setLoading] = useState(false);
  const [hideDetails, setHideDetails] = useState(false);

  useEffect(() => {
    const previous = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.body.style.overflow = previous;
    };
  }, []);

  const cover = extractFacadeCover(project);

  useEffect(() => {
    let cancelled = false;
    const rawSubimages = Array.isArray(project?.subimages)
      ? project.subimages.map(resolveMediaUrl).filter(Boolean)
      : [];

    const combinedInitial = [];
    if (cover) combinedInitial.push(cover);
    rawSubimages.forEach((item) => {
      if (item !== cover) combinedInitial.push(item);
    });

    if (combinedInitial.length > 0) {
      setImages(combinedInitial);
      return;
    }

    async function loadImages() {
      try {
        setLoading(true);
        const response = await fetch(`${API_URL}/api/media/gallery/subimages`, { cache: "no-store" });
        if (!response.ok) return;
        const data = await response.json();
        if (cancelled) return;

        if (
          data?.success &&
          Array.isArray(data.subimages) &&
          (data.facadeIndex == null || data.facadeIndex === project?.index)
        ) {
          const urls = data.subimages
            .map((item) => resolveMediaUrl(item?.url || item?.file || item))
            .filter(Boolean);
          const fullList = [];
          if (cover) fullList.push(cover);
          urls.forEach((u) => {
            if (u !== cover) fullList.push(u);
          });
          if (fullList.length > 0) setImages(fullList);
        }
      } catch (err) {
        console.error("Erreur chargement galerie:", err);
      } finally {
        if (!cancelled) setLoading(false);
      }
    }

    loadImages();
    return () => {
      cancelled = true;
    };
  }, [project, cover]);

  const gallery = images.length > 0 ? images : cover ? [cover] : [];

  const next = useCallback(() => {
    if (gallery.length < 2) return;
    setCurrentIndex((prev) => (prev === gallery.length - 1 ? 0 : prev + 1));
  }, [gallery.length]);

  const previous = useCallback(() => {
    if (gallery.length < 2) return;
    setCurrentIndex((prev) => (prev === 0 ? gallery.length - 1 : prev - 1));
  }, [gallery.length]);

  useEffect(() => {
    const onKeyDown = (event) => {
      if (document.fullscreenElement) return;
      if (event.key === "Escape") onClose();
      if (event.key === "ArrowRight") next();
      if (event.key === "ArrowLeft") previous();
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [next, previous, onClose]);

  const active = gallery[currentIndex] || cover;
  const isCurrentVideo = isVideoUrl(active);
  const title = (project?.title || "").trim();
  const description = (project?.description || "").trim();
  const hasAnyText = Boolean(title || description);

  return (
    <motion.div
      className="fixed inset-0 z-[100] flex flex-col items-center justify-center bg-umber/92 p-3 sm:p-6 lg:p-8 backdrop-blur-sm"
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      transition={{ duration: 0.2 }}
      onClick={onClose}
    >
      {/* Top counter + Close */}
      <div
        className="fixed inset-x-4 top-4 sm:inset-x-8 sm:top-6 z-50 flex items-center justify-between"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="font-mono text-xs tabular-nums text-ivory/75">
          {gallery.length > 0 ? `${String(currentIndex + 1).padStart(2, "0")} / ${String(gallery.length).padStart(2, "0")}` : ""}
          {project?.index ? <span className="ml-3 text-ivory/45">Projet {String(project.index).padStart(2, "0")}</span> : null}
        </div>

        <button
          type="button"
          onClick={onClose}
          className="flex h-10 w-10 items-center justify-center rounded-sm border border-ivory/25 bg-umber/60 text-ivory transition hover:border-gold-bright hover:text-gold-bright cursor-pointer"
          aria-label="Fermer"
        >
          <X size={18} />
        </button>
      </div>

      {/* Navigation arrows */}
      {gallery.length > 1 && (
        <>
          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              previous();
            }}
            className="fixed left-3 sm:left-6 top-1/2 z-50 flex h-11 w-11 -translate-y-1/2 items-center justify-center rounded-sm border border-ivory/25 bg-umber/70 text-ivory transition hover:border-gold-bright hover:bg-gold cursor-pointer"
            aria-label="Média précédent"
          >
            <ChevronLeft size={20} />
          </button>

          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              next();
            }}
            className="fixed right-3 sm:right-6 top-1/2 z-50 flex h-11 w-11 -translate-y-1/2 items-center justify-center rounded-sm border border-ivory/25 bg-umber/70 text-ivory transition hover:border-gold-bright hover:bg-gold cursor-pointer"
            aria-label="Média suivant"
          >
            <ChevronRight size={20} />
          </button>
        </>
      )}

      {/* Stage */}
      <div
        className="relative z-10 flex max-h-[86vh] max-w-[94vw] sm:max-w-[84vw] flex-col items-center"
        onClick={(e) => e.stopPropagation()}
      >
        {loading ? (
          <div className="h-9 w-9 animate-spin rounded-full border-2 border-gold-bright/40 border-t-gold-bright" />
        ) : active ? (
          <div
            className="relative flex cursor-pointer items-center justify-center"
            onClick={() => hasAnyText && setHideDetails((prev) => !prev)}
            title={hasAnyText ? "Cliquez pour afficher ou masquer la légende" : undefined}
          >
            {isCurrentVideo ? (
              <FriendlyVideoPlayer key={active} src={active} />
            ) : (
              <motion.img
                key={active}
                src={active}
                alt={title || "Réalisation Mira Rénov"}
                referrerPolicy="no-referrer"
                onContextMenu={(e) => e.preventDefault()}
                onDragStart={(e) => e.preventDefault()}
                className="max-h-[62vh] sm:max-h-[72vh] max-w-[92vw] sm:max-w-[78vw] rounded-sm object-contain shadow-2xl select-none"
                initial={{ opacity: 0, scale: 0.985 }}
                animate={{ opacity: 1, scale: 1 }}
                transition={{ duration: 0.2 }}
              />
            )}
          </div>
        ) : (
          <p className="text-sm text-ivory/60">Aucun média disponible.</p>
        )}

        <AnimatePresence>
          {hasAnyText && !hideDetails && (
            <motion.div
              initial={{ opacity: 0, y: 6 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -6 }}
              transition={{ duration: 0.18 }}
              onClick={() => setHideDetails(true)}
              className="mt-4 max-w-xl cursor-pointer rounded-sm border border-ivory/15 bg-umber/80 px-5 py-3 text-center text-ivory"
            >
              {title && <h3 className="font-display text-lg font-medium text-ivory">{title}</h3>}
              {description && <p className="mt-1 text-xs leading-relaxed text-ivory/75">{description}</p>}
            </motion.div>
          )}
        </AnimatePresence>

        {gallery.length > 1 && (
          <div className="mt-4 flex max-w-[90vw] sm:max-w-[76vw] gap-2 overflow-x-auto pb-1">
            {gallery.map((itemUrl, idx) => {
              const itemIsVideo = isVideoUrl(itemUrl);
              return (
                <button
                  key={`${itemUrl}-${idx}`}
                  type="button"
                  onClick={() => setCurrentIndex(idx)}
                  className={`relative h-11 w-16 shrink-0 overflow-hidden rounded-sm border transition cursor-pointer ${
                    currentIndex === idx
                      ? "border-gold-bright opacity-100"
                      : "border-transparent opacity-45 hover:opacity-85"
                  }`}
                  aria-label={`Afficher le média ${idx + 1}`}
                >
                  {itemIsVideo ? (
                    <div className="relative flex h-full w-full items-center justify-center bg-umber">
                      <video src={itemUrl} muted className="h-full w-full object-cover" />
                      <Play size={12} className="absolute fill-ivory text-ivory" />
                    </div>
                  ) : (
                    <img src={itemUrl} alt="" referrerPolicy="no-referrer" className="h-full w-full object-cover" />
                  )}
                </button>
              );
            })}
          </div>
        )}
      </div>
    </motion.div>
  );
}
