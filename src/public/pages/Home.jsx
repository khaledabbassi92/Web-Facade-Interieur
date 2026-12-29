import React, { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { motion, AnimatePresence } from "motion/react";
import {
  ArrowRight,
  ArrowUpRight,
  BadgeCheck,
  Building2,
  Check,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Eye,
  EyeOff,
  Hammer,
  HeartHandshake,
  Layers3,
  Mail,
  MapPin,
  Minus,
  Phone,
  Play,
  Plus,
  ShieldCheck,
  Star,
  Wrench,
} from "lucide-react";

import certificat1 from "./certificat1.png";
import certificat2 from "./certificat2.png";
import {
  SlotMedia,
  ProjectGalleryModal,
  extractFacadeCover,
  getCropStyle,
  isVideoUrl,
  normalizeFacades,
  resolveMediaUrl,
} from "../../shared/mediaHelpers";

const API_URL = "";
const EXPERT_NAME = "Mohsen Kasmi";
const EXPERIENCE_START_DATE = new Date(2020, 11, 11);

function calculateExperience(startDate) {
  const today = new Date();
  let years = today.getFullYear() - startDate.getFullYear();
  const anniversary = new Date(
    today.getFullYear(),
    startDate.getMonth(),
    startDate.getDate()
  );
  if (today < anniversary) years -= 1;
  return Math.max(0, years);
}

const SERVICES = [
  {
    id: "isolation-murs-iti",
    num: "01",
    icon: Layers3,
    tag: "Thermique & acoustique",
    title: "Isolation des murs (ITI)",
    idealFor: "Murs froids, logements énergivores ou nuisances sonores depuis l'extérieur.",
    text: "Contrôle d'humidité avant pose, choix d'isolant adapté au bâti (laine minérale, panneau performant ou doublage collé) et traitement continu des ponts thermiques et tableaux de fenêtres.",
    highlights: [
      "Relevé d'humidité et diagnostic des murs",
      "Pose d'isolant + membrane pare-vapeur",
      "Traitement des angles et tableaux de fenêtres",
    ],
  },
  {
    id: "platrerie-cloisons",
    num: "02",
    icon: Building2,
    tag: "Aménagement intérieur",
    title: "Plâtrerie & cloisons",
    idealFor: "Créer une pièce, redistribuer les volumes ou rattraper des murs hors d'équerre.",
    text: "Montage de cloisons acoustiques sur ossature métallique, doublage de murs irréguliers, création de caissons et passage propre des gaines électriques ou ventilation.",
    highlights: [
      "Cloisons de distribution avec isolation phonique",
      "Redressement et doublage de murs anciens",
      "Caissons techniques et passage discret des gaines",
    ],
  },
  {
    id: "plafonds-rampants",
    num: "03",
    icon: Wrench,
    tag: "Combles & toiture",
    title: "Plafonds & rampants",
    idealFor: "Réduire les pertes de chaleur par le haut ou aménager des espaces sous toiture.",
    text: "Pose de plafonds suspendus sur suspentes et fourrures, isolation ajustée des rampants de combles, étanchéité à l'air et installation de trappes d'accès isolées.",
    highlights: [
      "Plafonds suspendus droits (BA13 / acoustique)",
      "Isolation continue des rampants sous toiture",
      "Trappes d'accès isolées et réservation spots",
    ],
  },
  {
    id: "joints-enduits",
    num: "04",
    icon: Hammer,
    tag: "Prêt à peindre",
    title: "Bandes, joints & enduits",
    idealFor: "Obtenir des murs lisses, nets et réguliers avant peinture ou pose de papier peint.",
    text: "Réalisation soignée des bandes à joints (papier et armées sur angles sortants), ratissage complet des surfaces, rebouchage et ponçage contrôlé à la lumière rasante.",
    highlights: [
      "Bandes papier et baguettes d'angles protégés",
      "Enduit de ratissage pour une planéité nette",
      "Ponçage fin, surfaces prêtes à mettre en peinture",
    ],
  },
];

const PROCESS_STEPS = [
  ["01", "Visite & relevé sur place", "Examen des murs, des accès et de vos besoins réels avant toute recommandation technique."],
  ["02", "Devis écrit et détaillé", "Chiffrage poste par poste précisant matériaux, épaisseurs, délais d'intervention et conditions."],
  ["03", "Chantier organisé & propre", "Protection des sols et abords, avancement planifié et suivi quotidien par le même responsable."],
  ["04", "Réception & garanties", "Vérification de chaque surface avec vous, nettoyage final et remise des documents de garantie."],
];

const FAQS = [
  {
    question: "Comment obtenir un devis ?",
    answer:
      "Nous convenons d'une visite gratuite sur place pour évaluer vos murs et vos priorités. Vous recevez ensuite un devis écrit détaillé, sans engagement.",
  },
  {
    question: "Quels travaux prenez-vous en charge de A à Z ?",
    answer:
      "De l'isolation thermique et phonique jusqu'aux cloisons, plafonds, bandes et enduits : vos surfaces sont livrées droites, lisses et prêtes à peindre.",
  },
  {
    question: "Comment se déroule le chantier dans mon logement ?",
    answer:
      "Un calendrier précis est validé avec vous avant le démarrage. Les sols et accès sont protégés et le chantier reste propre et suivi jusqu'à la réception.",
  },
  {
    question: "Quelles garanties couvrent vos réalisations ?",
    answer:
      "Tous nos travaux sont couverts par notre garantie décennale et notre responsabilité civile professionnelle. Nos attestations à jour sont remises avant le démarrage.",
  },
];

function Reveal({ children, delay = 0, className = "" }) {
  return (
    <motion.div
      className={className}
      initial={{ opacity: 0, y: 14 }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true, amount: 0.12 }}
      transition={{ duration: 0.45, delay, ease: [0.16, 1, 0.3, 1] }}
    >
      {children}
    </motion.div>
  );
}

function Eyebrow({ children, light = false }) {
  return (
    <p
      className={`inline-flex items-center gap-2.5 text-[11px] font-semibold uppercase tracking-[0.18em] ${
        light ? "text-gold-bright" : "text-gold"
      }`}
    >
      <span className="h-[2px] w-6 bg-gold-bright" aria-hidden="true" />
      <span>{children}</span>
    </p>
  );
}

export default function Home() {
  const [openFaq, setOpenFaq] = useState(0);
  const [activeServiceIdx, setActiveServiceIdx] = useState(0);
  const [selectedProject, setSelectedProject] = useState(null);
  const [hiddenTextCards, setHiddenTextCards] = useState({});
  const [currentCertIndex, setCurrentCertIndex] = useState(0);

  const experienceYears = calculateExperience(EXPERIENCE_START_DATE);

  const [companyInfo, setCompanyInfo] = useState({
    phone: "",
    email: "",
    address: "",
  });

  const SLOTS_CACHE_KEY = "mira_interieur_slots_v1";
  const DEFAULT_SLOTS = {
    banner: null,
    introduction: null,
    finale: null,
  };
  const DEFAULT_CROPS = {
    banner: { x: 50, y: 50, zoom: 1 },
    introduction: { x: 50, y: 50, zoom: 1 },
    finale: { x: 50, y: 50, zoom: 1 },
  };

  const [cachedSlots] = useState(() => {
    try {
      const raw = localStorage.getItem(SLOTS_CACHE_KEY);
      if (raw) return JSON.parse(raw);
    } catch {}
    return null;
  });

  const [slotImages, setSlotImages] = useState(() => cachedSlots?.images || DEFAULT_SLOTS);
  const [slotCrops, setSlotCrops] = useState(() => cachedSlots?.crops || DEFAULT_CROPS);

  const [facades, setFacades] = useState([]);
  const [facadesLoading, setFacadesLoading] = useState(true);
  const [facadesError, setFacadesError] = useState(null);

  const [reviews, setReviews] = useState([]);
  const [reviewsLoading, setReviewsLoading] = useState(true);
  const [reviewsError, setReviewsError] = useState(null);

  useEffect(() => {
    if (!sessionStorage.getItem("mira_visited_session")) {
      sessionStorage.setItem("mira_visited_session", "true");
      fetch(`${API_URL}/api/views`, { method: "POST" }).catch(() => {});
    }
  }, []);

  useEffect(() => {
    let cancelled = false;
    fetch(`${API_URL}/api/text`, { cache: "no-store" })
      .then((res) => (res.ok ? res.json() : null))
      .then((result) => {
        if (cancelled || !result) return;
        const data = result?.data || result || {};
        setCompanyInfo({
          phone: typeof data.phone === "string" ? data.phone.trim() : "",
          email: typeof data.email === "string" ? data.email.trim() : "",
          address: typeof data.address === "string" ? data.address.trim() : "",
        });
      })
      .catch(() => {});
    return () => {
      cancelled = true;
    };
  }, []);

  useEffect(() => {
    let cancelled = false;
    fetch(`${API_URL}/api/media/homepage-slots`, { cache: "no-store" })
      .then((res) => (res.ok ? res.json() : null))
      .then((data) => {
        if (cancelled || !data) return;
        const slots = data?.slots || data || {};
        const nextImages = {};
        const nextCrops = {};

        ["banner", "introduction", "finale"].forEach((slotName) => {
          const slot = slots[slotName];
          let serverImage = null;
          if (slot && typeof slot === "object") {
            serverImage =
              resolveMediaUrl(slot.url) ||
              resolveMediaUrl(slot.file) ||
              resolveMediaUrl(slot.image) ||
              null;
          } else if (typeof slot === "string") {
            serverImage = resolveMediaUrl(slot);
          }
          if (serverImage) nextImages[slotName] = serverImage;

          nextCrops[slotName] = {
            x: slot?.x !== undefined ? Number(slot.x) : 50,
            y: slot?.y !== undefined ? Number(slot.y) : 50,
            zoom: slot?.zoom !== undefined ? Number(slot.zoom) : 1,
            width: slot?.width ? Number(slot.width) : undefined,
            height: slot?.height ? Number(slot.height) : undefined,
            offsetX: slot?.offsetX ? Number(slot.offsetX) : 0,
            offsetY: slot?.offsetY ? Number(slot.offsetY) : 0,
          };
        });

        const mergedImages = { ...DEFAULT_SLOTS, ...nextImages };
        const mergedCrops = { ...DEFAULT_CROPS, ...nextCrops };
        setSlotImages((prev) =>
          JSON.stringify(prev) === JSON.stringify(mergedImages) ? prev : mergedImages
        );
        setSlotCrops((prev) =>
          JSON.stringify(prev) === JSON.stringify(mergedCrops) ? prev : mergedCrops
        );
        try {
          localStorage.setItem(
            SLOTS_CACHE_KEY,
            JSON.stringify({ images: mergedImages, crops: mergedCrops })
          );
        } catch {}
      })
      .catch(() => {});
    return () => {
      cancelled = true;
    };
  }, []);

  useEffect(() => {
    let cancelled = false;
    setFacadesLoading(true);
    setFacadesError(null);

    fetch(`${API_URL}/api/media/gallery/facade`, { cache: "no-store" })
      .then((res) => {
        if (!res.ok) throw new Error(`HTTP ${res.status}`);
        return res.json();
      })
      .then((data) => {
        if (cancelled) return;
        const processed = normalizeFacades(data)
          .map((facade, position) => {
            const indexNumber =
              facade?.index != null && !Number.isNaN(Number(facade.index))
                ? Number(facade.index)
                : position + 1;
            const coverUrl = extractFacadeCover(facade);
            return {
              ...facade,
              index: indexNumber,
              cover: coverUrl,
              file: coverUrl,
              url: coverUrl,
              x: facade?.x !== undefined ? Number(facade.x) : 50,
              y: facade?.y !== undefined ? Number(facade.y) : 50,
              width: Number(facade?.width) || undefined,
              height: Number(facade?.height) || undefined,
              zoom: Number(facade?.zoom) || 1,
              offsetX: Number(facade?.offsetX) || 0,
              offsetY: Number(facade?.offsetY) || 0,
              title: typeof facade?.title === "string" ? facade.title.trim() : "",
              description:
                typeof facade?.description === "string" ? facade.description.trim() : "",
              subimages: Array.isArray(facade?.subimages) ? facade.subimages : [],
            };
          })
          .filter((item) => Boolean(item.cover || item.file))
          .sort((a, b) => a.index - b.index)
          .slice(0, 4);

        setFacades(processed);
      })
      .catch(() => {
        if (!cancelled) {
          setFacades([]);
          setFacadesError("Impossible de charger les réalisations.");
        }
      })
      .finally(() => {
        if (!cancelled) setFacadesLoading(false);
      });

    return () => {
      cancelled = true;
    };
  }, []);

  useEffect(() => {
    let cancelled = false;
    setReviewsLoading(true);
    setReviewsError(null);

    fetch(`${API_URL}/api/reviews`, { cache: "no-store" })
      .then((res) => {
        if (!res.ok) throw new Error(`HTTP ${res.status}`);
        return res.json();
      })
      .then((result) => {
        if (cancelled) return;
        const list = Array.isArray(result)
          ? result
          : Array.isArray(result?.reviews)
            ? result.reviews
            : Array.isArray(result?.data)
              ? result.data
              : [];
        setReviews(list);
      })
      .catch(() => {
        if (!cancelled) {
          setReviews([]);
          setReviewsError("Les avis ne sont pas disponibles pour le moment.");
        }
      })
      .finally(() => {
        if (!cancelled) setReviewsLoading(false);
      });

    return () => {
      cancelled = true;
    };
  }, []);

  const phoneHref = companyInfo.phone
    ? `tel:${companyInfo.phone.replace(/[^\d+]/g, "")}`
    : null;

  const reviewAverage =
    reviews.length > 0
      ? reviews.reduce(
          (sum, r) => sum + Math.min(5, Math.max(0, Number(r?.rating) || 0)),
          0
        ) / reviews.length
      : 0;

  const certificats = [certificat1, certificat2];
  const currentCert = certificats[currentCertIndex] || certificat1;
  const activeService = SERVICES[activeServiceIdx] || SERVICES[0];

  const toggleCardText = (index, e) => {
    if (e) e.stopPropagation();
    setHiddenTextCards((prev) => ({ ...prev, [index]: !prev[index] }));
  };

  return (
    <div className="overflow-x-hidden bg-ivory text-umber">
      {/* ======================================================
          1. FULL-BLEED TOP BANNER — Calm, Authoritative & Clear
      ====================================================== */}
      <section className="relative w-full overflow-hidden bg-umber">
        <div className="relative flex min-h-[540px] flex-col justify-end sm:min-h-[600px] lg:min-h-[660px]">
          <SlotMedia
            src={slotImages.banner}
            alt="Intérieur rénové par Mira Rénov"
            style={getCropStyle(slotCrops.banner)}
            className="h-full w-full object-cover"
            priority
          />

          <div className="pointer-events-none absolute inset-0 bg-gradient-to-r from-umber/90 via-umber/60 to-umber/18" />
          <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-umber/88 via-umber/15 to-umber/20" />

          <div className="relative z-10 mx-auto grid w-full max-w-[1380px] items-end gap-8 px-5 pb-12 pt-24 sm:px-8 sm:pb-16 lg:grid-cols-12 lg:gap-12 lg:px-12 lg:pb-20">
            <motion.div
              initial={{ opacity: 0, y: 16 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.5, ease: [0.16, 1, 0.3, 1] }}
              className="lg:col-span-8"
            >
              <Eyebrow light>Mira Rénovation Intérieure · Île-de-France</Eyebrow>

              <h1 className="mt-5 font-display text-[clamp(2.35rem,5.2vw,4.5rem)] font-bold leading-[1.03] tracking-[-0.03em] text-white">
                Isolation &amp; plâtrerie,
                <span className="mt-1 block text-gold-bright">
                  posées dans les règles de l&rsquo;art.
                </span>
              </h1>

              <p className="mt-5 max-w-xl text-base leading-relaxed text-white/85 sm:text-[17px]">
                Murs isolés, cloisons droites et surfaces prêtes à peindre. Chaque projet démarre par une visite technique sur place et un devis clair, poste par poste.
              </p>

              <ul className="mt-6 flex flex-wrap items-center gap-x-6 gap-y-2.5 text-xs font-medium text-white/90 sm:text-[13px]">
                {[
                  "Visite & devis gratuits",
                  "Garantie décennale",
                  "Chantier protégé & suivi",
                ].map((item) => (
                  <li key={item} className="inline-flex items-center gap-2">
                    <Check size={14} strokeWidth={2.5} className="shrink-0 text-gold-bright" />
                    <span>{item}</span>
                  </li>
                ))}
              </ul>

              <div className="mt-8 flex flex-wrap items-center gap-3.5">
                <Link
                  to="/contact#coordonnees"
                  className="group inline-flex h-12 items-center gap-2.5 rounded-sm bg-gold-bright px-6 text-sm font-semibold text-umber transition-colors hover:bg-white whitespace-nowrap"
                >
                  <span>Demander un devis gratuit</span>
                  <ArrowUpRight
                    size={16}
                    strokeWidth={2}
                    className="transition-transform group-hover:-translate-y-0.5 group-hover:translate-x-0.5"
                  />
                </Link>

                <Link
                  to="/realisations"
                  className="group inline-flex h-12 items-center gap-2.5 rounded-sm border border-white/30 bg-white/[0.06] px-5 text-sm font-medium text-white backdrop-blur-xs transition-colors hover:border-gold-bright hover:text-gold-bright whitespace-nowrap"
                >
                  <span>Voir nos réalisations</span>
                  <ArrowRight
                    size={15}
                    className="transition-transform group-hover:translate-x-1"
                  />
                </Link>
              </div>
            </motion.div>

            {/* Direct Contact & Guarantees Card */}
            <motion.aside
              initial={{ opacity: 0, y: 16 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.5, delay: 0.1, ease: [0.16, 1, 0.3, 1] }}
              className="lg:col-span-4"
            >
              <div className="overflow-hidden rounded-sm border border-white/15 bg-umber/80 text-white backdrop-blur-md">
                <div className="flex items-center justify-between border-b border-white/12 bg-white/[0.04] px-6 py-3">
                  <span className="font-mono text-[11px] font-medium uppercase tracking-[0.14em] text-gold-bright">
                    Contact direct
                  </span>
                  <span className="text-[11px] text-white/65">
                    Visite &amp; devis gratuits
                  </span>
                </div>

                <div className="p-6">
                  <p className="font-display text-xl font-bold leading-tight text-white">
                    {EXPERT_NAME}
                  </p>
                  <p className="mt-1 text-xs text-white/65">
                    Dirigeant · Suivi de chantier
                  </p>

                  {companyInfo.phone && phoneHref && (
                    <a
                      href={phoneHref}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="mt-5 flex w-full items-center justify-between gap-3 rounded-sm border border-gold-bright/45 bg-gold-bright/10 px-4 py-2.5 text-sm font-semibold text-gold-bright transition-colors hover:border-gold-bright hover:bg-gold-bright hover:text-umber"
                    >
                      <span className="inline-flex items-center gap-2 font-mono tabular-nums">
                        <Phone size={15} strokeWidth={2} />
                        <span>{companyInfo.phone}</span>
                      </span>
                      <ArrowUpRight size={15} />
                    </a>
                  )}

                  <dl className="mt-5 grid grid-cols-2 gap-4 border-t border-white/12 pt-4 text-xs">
                    <div>
                      <dt className="text-[10px] uppercase tracking-[0.14em] text-white/50">
                        Assurances
                      </dt>
                      <dd className="mt-1 font-semibold text-white">
                        Décennale &amp; RC Pro
                      </dd>
                    </div>
                    <div className="border-l border-white/12 pl-4">
                      <dt className="text-[10px] uppercase tracking-[0.14em] text-white/50">
                        Secteur
                      </dt>
                      <dd className="mt-1 font-semibold text-white">
                        Île-de-France
                      </dd>
                    </div>
                  </dl>
                </div>
              </div>
            </motion.aside>
          </div>
        </div>
      </section>

      {/* ======================================================
          2. QUIET REASSURANCE STRIP — Soft Warm Cream
      ====================================================== */}
      <section className="border-b border-rule bg-ivory-soft">
        <div className="mx-auto grid max-w-[1380px] grid-cols-1 divide-y divide-rule sm:grid-cols-2 sm:divide-y-0 lg:grid-cols-4 lg:divide-x">
          {[
            { icon: ShieldCheck, title: "Chantier protégé", text: "Sols, accès et propreté maintenus chaque jour" },
            { icon: BadgeCheck, title: "Assurance décennale", text: "Attestations officielles vérifiables avant travaux" },
            { icon: CheckCircle2, title: "Devis détaillé", text: "Postes, matériaux et délais précisés par écrit" },
            { icon: HeartHandshake, title: "Suivi direct", text: "Un responsable dédié du diagnostic à la livraison" },
          ].map(({ icon: Icon, title, text }) => (
            <div key={title} className="flex items-start gap-3.5 px-5 py-6 sm:px-7 lg:py-7">
              <Icon size={18} strokeWidth={1.7} className="mt-0.5 shrink-0 text-gold" />
              <div>
                <h2 className="font-display text-sm font-semibold text-umber">
                  {title}
                </h2>
                <p className="mt-1 text-xs leading-relaxed text-stone">{text}</p>
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* ======================================================
          3. RÉALISATIONS — Gallery-First Asymmetric Showcase
      ====================================================== */}
      <section id="realisations" className="bg-ivory px-5 py-20 sm:px-8 sm:py-24 lg:px-12 lg:py-28">
        <div className="mx-auto max-w-[1380px]">
          <div className="flex flex-col justify-between gap-6 border-b border-rule pb-8 md:flex-row md:items-end">
            <div>
              <Eyebrow>Réalisations choisies</Eyebrow>
              <h2 className="mt-3 font-display text-3xl font-bold leading-[1.08] tracking-[-0.025em] text-umber sm:text-5xl">
                Des chantiers qui parlent d&rsquo;eux-mêmes.
              </h2>
            </div>

            <Link
              to="/realisations"
              className="group inline-flex w-fit items-center gap-2 border-b border-umber pb-1 text-sm font-semibold text-umber transition-colors hover:border-gold hover:text-gold whitespace-nowrap shrink-0"
            >
              <span>Explorer toute la galerie</span>
              <ArrowRight size={15} className="transition-transform group-hover:translate-x-1" />
            </Link>
          </div>

          {facadesLoading && (
            <div className="mt-12 grid gap-6 lg:grid-cols-12">
              <div className="aspect-[16/10] animate-pulse rounded-sm bg-cream lg:col-span-7" />
              <div className="aspect-[4/3] animate-pulse rounded-sm bg-cream lg:col-span-5" />
            </div>
          )}

          {!facadesLoading && facadesError && (
            <div className="mt-12 rounded-sm border border-rule bg-ivory-soft p-10 text-center">
              <p className="text-sm font-medium text-umber">{facadesError}</p>
            </div>
          )}

          {!facadesLoading && !facadesError && facades.length === 0 && (
            <div className="mt-12 rounded-sm border border-dashed border-rule-strong bg-ivory-soft p-12 text-center">
              <p className="text-sm font-semibold text-umber">Aucune réalisation disponible.</p>
              <p className="mt-1 text-xs text-stone">
                Ajoutez vos projets depuis l&rsquo;espace d&rsquo;administration.
              </p>
            </div>
          )}

          {!facadesLoading && !facadesError && facades.length > 0 && (
            <div className="mt-12 grid grid-cols-1 gap-6 md:grid-cols-2 lg:gap-7">
              {facades.map((facade, index) => {
                const coverSrc = facade.cover || facade.file || facade.url;
                const isVideo = isVideoUrl(coverSrc);
                const titleText = (facade.title || "").trim();
                const descText = (facade.description || "").trim();
                const hasContent = Boolean(titleText || descText);
                const isTextHidden = Boolean(hiddenTextCards[index]);

                return (
                  <Reveal
                    key={`facade-${facade.id || facade.index}-${index}`}
                    delay={index * 0.05}
                    className="aspect-[16/10]"
                  >
                    <article
                      onClick={() => setSelectedProject(facade)}
                      className="group relative h-full w-full cursor-pointer overflow-hidden rounded-sm border border-rule bg-cream transition-shadow duration-300 hover:shadow-editorial"
                    >
                      <SlotMedia
                        src={coverSrc}
                        alt={titleText || `Réalisation ${facade.index}`}
                        style={getCropStyle(facade)}
                        className="transition-transform duration-700 ease-out group-hover:scale-[1.03]"
                      />

                      <div
                        className={`pointer-events-none absolute inset-0 bg-gradient-to-t from-umber/82 via-umber/15 to-transparent transition-opacity duration-200 ${
                          !hasContent || isTextHidden
                            ? "opacity-0 group-hover:opacity-30"
                            : "opacity-70 group-hover:opacity-88"
                        }`}
                      />

                      {isVideo && (
                        <div className="absolute right-4 top-4 z-20 flex h-9 w-9 items-center justify-center rounded-sm border border-white/25 bg-umber/70 text-gold-bright backdrop-blur-xs">
                          <Play size={13} className="translate-x-0.5 fill-gold-bright" />
                        </div>
                      )}

                      {hasContent && (
                        <button
                          type="button"
                          onClick={(e) => toggleCardText(index, e)}
                          className="absolute left-4 top-4 z-30 flex h-8 w-8 items-center justify-center rounded-sm border border-white/25 bg-umber/55 text-white transition hover:bg-umber/85 cursor-pointer"
                          title={isTextHidden ? "Afficher la légende" : "Masquer la légende"}
                          aria-label={isTextHidden ? "Afficher la légende" : "Masquer la légende"}
                        >
                          {isTextHidden ? <Eye size={13} /> : <EyeOff size={13} />}
                        </button>
                      )}

                      <div className="absolute inset-x-0 bottom-0 z-20 flex items-end justify-between gap-4 p-5 text-white sm:p-7">
                        <div className="min-w-0 max-w-[82%]">
                          <AnimatePresence>
                            {hasContent && !isTextHidden && (
                              <motion.div
                                initial={{ opacity: 0, y: 4 }}
                                animate={{ opacity: 1, y: 0 }}
                                exit={{ opacity: 0, y: 4 }}
                                transition={{ duration: 0.16 }}
                              >
                                {titleText && (
                                  <h3 className="font-display text-xl font-semibold leading-snug text-white sm:text-2xl">
                                    {titleText}
                                  </h3>
                                )}
                                {descText && (
                                  <p className="mt-1 line-clamp-2 text-xs leading-relaxed text-white/80">
                                    {descText}
                                  </p>
                                )}
                              </motion.div>
                            )}
                          </AnimatePresence>
                        </div>

                        <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-sm border border-white/30 bg-umber/45 text-white backdrop-blur-xs transition-colors group-hover:border-gold-bright group-hover:bg-gold-bright group-hover:text-umber">
                          <ArrowUpRight size={16} strokeWidth={1.9} />
                        </span>
                      </div>
                    </article>
                  </Reveal>
                );
              })}
            </div>
          )}
        </div>
      </section>

      {/* ======================================================
          4. SERVICES — Interactive Cards + Practical Detail Panel
      ====================================================== */}
      <section id="services" className="border-y border-rule bg-ivory-soft px-5 py-20 sm:px-8 sm:py-24 lg:px-12 lg:py-28">
        <div className="mx-auto max-w-[1380px]">
          <div className="flex flex-col justify-between gap-6 md:flex-row md:items-end">
            <div>
              <Eyebrow>Nos savoir-faire</Eyebrow>
              <h2 className="mt-3 font-display text-3xl font-bold leading-[1.08] tracking-[-0.025em] text-umber sm:text-5xl">
                Sélectionnez un poste pour voir notre approche.
              </h2>
            </div>

            <Link
              to="/services"
              className="group inline-flex w-fit items-center gap-2 border-b border-umber pb-1 text-sm font-semibold text-umber transition-colors hover:border-gold hover:text-gold whitespace-nowrap"
            >
              <span>Toutes les prestations</span>
              <ArrowRight size={15} className="transition-transform group-hover:translate-x-1" />
            </Link>
          </div>

          {/* 4 Clickable Selector Cards */}
          <div
            className="mt-12 grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4"
            role="tablist"
            aria-label="Nos prestations"
          >
            {SERVICES.map((service, index) => {
              const Icon = service.icon;
              const isSelected = activeServiceIdx === index;
              return (
                <button
                  key={service.id}
                  type="button"
                  role="tab"
                  aria-selected={isSelected}
                  onClick={() => setActiveServiceIdx(index)}
                  className={`group relative flex h-full flex-col justify-between overflow-hidden rounded-sm border p-5 text-left transition-all duration-200 cursor-pointer sm:p-6 ${
                    isSelected
                      ? "border-umber bg-umber text-white shadow-card"
                      : "border-rule bg-white text-umber hover:border-gold-border hover:bg-cream/35"
                  }`}
                >
                  <span
                    className={`absolute inset-x-0 bottom-0 h-[3px] transition-opacity duration-200 ${
                      isSelected ? "bg-gold-bright opacity-100" : "bg-gold-border opacity-0 group-hover:opacity-60"
                    }`}
                    aria-hidden="true"
                  />

                  <div className="flex w-full items-center justify-between gap-3">
                    <span
                      className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-sm border transition-colors ${
                        isSelected
                          ? "border-white/15 bg-white/10 text-gold-bright"
                          : "border-rule bg-ivory-soft text-gold group-hover:border-gold-border"
                      }`}
                    >
                      <Icon size={17} strokeWidth={1.7} />
                    </span>
                    <span
                      className={`font-mono text-xs tabular-nums ${
                        isSelected ? "font-semibold text-gold-bright" : "text-stone-light"
                      }`}
                    >
                      {service.num}
                    </span>
                  </div>

                  <div className="mt-5">
                    <p
                      className={`text-[11px] uppercase tracking-[0.12em] ${
                        isSelected ? "text-white/65" : "text-stone"
                      }`}
                    >
                      {service.tag}
                    </p>
                    <h3
                      className={`mt-1 font-display text-lg font-bold leading-snug sm:text-xl ${
                        isSelected ? "text-white" : "text-umber"
                      }`}
                    >
                      {service.title}
                    </h3>
                  </div>
                </button>
              );
            })}
          </div>

          {/* Decoupled Full-Width Practical Detail Panel */}
          <div className="mt-4 overflow-hidden rounded-sm border border-rule bg-white shadow-card">
            <AnimatePresence mode="wait">
              <motion.div
                key={activeService.id}
                initial={{ opacity: 0, y: 6 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -6 }}
                transition={{ duration: 0.2 }}
                className="grid lg:grid-cols-12"
              >
                {/* Left: Clear Explanation + Actions */}
                <div className="flex flex-col justify-between p-7 sm:p-9 lg:col-span-7 lg:p-10">
                  <div>
                    <p className="font-mono text-xs font-medium tracking-[0.06em] text-gold">
                      {activeService.num} · {activeService.tag}
                    </p>
                    <h3 className="mt-2.5 font-display text-2xl font-bold tracking-[-0.02em] text-umber sm:text-3xl">
                      {activeService.title}
                    </h3>
                    <p className="mt-3.5 max-w-2xl text-[15px] leading-relaxed text-taupe">
                      {activeService.text}
                    </p>
                  </div>

                  <div className="mt-8 flex flex-wrap items-center gap-4 border-t border-rule pt-6">
                    <Link
                      to="/contact#coordonnees"
                      className="inline-flex h-11 items-center gap-2 rounded-sm bg-umber px-5 text-sm font-semibold text-ivory transition-colors hover:bg-gold-bright hover:text-umber"
                    >
                      <span>Demander un devis</span>
                      <ArrowUpRight size={15} />
                    </Link>
                    <Link
                      to={`/services#${activeService.id}`}
                      className="group inline-flex items-center gap-2 px-1 text-sm font-semibold text-umber transition-colors hover:text-gold"
                    >
                      <span>Voir le détail technique</span>
                      <ArrowRight size={15} className="transition-transform group-hover:translate-x-1" />
                    </Link>
                  </div>
                </div>

                {/* Right: Concrete Deliverables + Practical Use Case */}
                <div className="flex flex-col justify-between border-t border-rule bg-ivory-soft/75 p-7 sm:p-9 lg:col-span-5 lg:border-l lg:border-t-0 lg:p-10">
                  <div>
                    <p className="text-[11px] font-semibold uppercase tracking-[0.14em] text-stone">
                      Ce qui est inclus
                    </p>
                    <ul className="mt-4 divide-y divide-rule border-y border-rule">
                      {activeService.highlights.map((item) => (
                        <li
                          key={item}
                          className="flex items-start gap-3 py-3 text-sm font-medium text-umber"
                        >
                          <Check size={15} strokeWidth={2.3} className="mt-0.5 shrink-0 text-gold" />
                          <span>{item}</span>
                        </li>
                      ))}
                    </ul>
                  </div>

                  <div className="mt-6 rounded-sm border border-rule bg-white px-4 py-3.5">
                    <p className="text-[11px] font-semibold uppercase tracking-[0.12em] text-gold">
                      Idéal quand
                    </p>
                    <p className="mt-1 text-xs leading-relaxed text-taupe">
                      {activeService.idealFor}
                    </p>
                  </div>
                </div>
              </motion.div>
            </AnimatePresence>
          </div>
        </div>
      </section>

      {/* ======================================================
          4B. INTRODUCTION SHOWCASE — Standalone Trust Feature
      ====================================================== */}
      <section className="bg-ivory px-5 py-20 sm:px-8 sm:py-24 lg:px-12 lg:py-28">
        <div className="mx-auto grid max-w-[1380px] items-center gap-10 lg:grid-cols-12 lg:gap-14">
          <Reveal className="lg:col-span-7">
            <figure className="overflow-hidden rounded-sm border border-rule bg-white shadow-editorial">
              <div className="relative aspect-[16/9] w-full overflow-hidden bg-cream sm:aspect-[2/1]">
                <SlotMedia
                  src={slotImages.introduction}
                  alt="Chantier réalisé par Mira Rénovation Intérieure"
                  style={getCropStyle(slotCrops.introduction)}
                  className="h-full w-full object-cover"
                />
                <div
                  className="pointer-events-none absolute inset-0 bg-gradient-to-t from-umber/82 via-umber/25 to-transparent"
                  aria-hidden="true"
                />
                <div className="absolute inset-x-0 bottom-0 p-5 text-white sm:p-7">
                  <p className="font-mono text-[11px] font-medium uppercase tracking-[0.14em] text-gold-bright">
                    Qualité &amp; suivi
                  </p>
                  <p className="mt-1 font-display text-xl font-bold leading-snug tracking-[-0.015em] text-white sm:text-2xl">
                    Des finitions soignées, pensées pour durer.
                  </p>
                  <p className="mt-1 max-w-md text-xs leading-relaxed text-white/80 sm:text-sm">
                    Travail propre et matériaux adaptés à chaque chantier.
                  </p>
                </div>
              </div>
            </figure>
          </Reveal>

          <Reveal delay={0.08} className="lg:col-span-5">
            <Eyebrow>Sur le terrain</Eyebrow>
            <h2 className="mt-3 font-display text-3xl font-bold leading-[1.1] tracking-[-0.025em] text-umber sm:text-4xl">
              Des engagements concrets avant le premier coup de main.
            </h2>
            <p className="mt-4 text-[15px] leading-relaxed text-taupe">
              Pour que vous sachiez exactement à quoi vous attendre, chaque intervention suit les mêmes règles de clarté, de protection et de suivi.
            </p>

            <ul className="mt-7 divide-y divide-rule border-y border-rule">
              {[
                {
                  icon: CheckCircle2,
                  title: "Devis écrit avant démarrage",
                  text: "Matériaux, épaisseurs et délais indiqués poste par poste.",
                },
                {
                  icon: ShieldCheck,
                  title: "Protection et propreté",
                  text: "Sols et accès protégés, chantier rangé en fin de journée.",
                },
                {
                  icon: BadgeCheck,
                  title: "Garantie décennale vérifiable",
                  text: "Attestations d'assurance disponibles avant toute intervention.",
                },
              ].map(({ icon: Icon, title, text }) => (
                <li key={title} className="flex items-start gap-3.5 py-4">
                  <Icon size={17} strokeWidth={1.8} className="mt-0.5 shrink-0 text-gold" />
                  <div>
                    <p className="font-display text-sm font-semibold text-umber">{title}</p>
                    <p className="mt-0.5 text-xs leading-relaxed text-stone">{text}</p>
                  </div>
                </li>
              ))}
            </ul>

            <div className="mt-7 flex flex-wrap items-center gap-5">
              <Link
                to="/informations"
                className="group inline-flex items-center gap-2 border-b border-umber pb-1 text-sm font-semibold text-umber transition-colors hover:border-gold hover:text-gold"
              >
                <span>Consulter nos garanties</span>
                <ArrowRight size={15} className="transition-transform group-hover:translate-x-1" />
              </Link>
              <Link
                to="/contact#coordonnees"
                className="inline-flex h-10 items-center gap-2 rounded-sm border border-rule-strong bg-white px-4 text-xs font-semibold text-umber transition-colors hover:border-gold hover:text-gold"
              >
                <span>Planifier une visite</span>
                <ArrowUpRight size={14} />
              </Link>
            </div>
          </Reveal>
        </div>
      </section>

      {/* ======================================================
          5. DARK OBSIDIAN CHAPTER: METHOD + MUSEUM CERT FRAME
      ====================================================== */}
      <section className="bg-umber px-5 py-20 text-white sm:px-8 sm:py-24 lg:px-12 lg:py-28">
        <div className="mx-auto grid max-w-[1380px] items-center gap-12 lg:grid-cols-12 lg:gap-16">
          <div className="lg:col-span-6">
            <Eyebrow light>Notre méthode</Eyebrow>
            <h2 className="mt-3 font-display text-3xl font-bold leading-[1.08] tracking-[-0.025em] text-white sm:text-5xl">
              Une méthode claire, du relevé technique à la réception.
            </h2>
            <p className="mt-4 max-w-lg text-[15px] leading-relaxed text-white/75">
              Chaque intervention est pilotée directement par{" "}
              <span className="font-semibold text-white">{EXPERT_NAME}</span>, avec{" "}
              {experienceYears} ans d&rsquo;expérience terrain en isolation, doublage et rénovation.
            </p>

            <ol className="mt-10 divide-y divide-white/12 border-y border-white/12">
              {PROCESS_STEPS.map(([number, title, text]) => (
                <li key={number} className="flex items-start gap-6 py-5">
                  <span className="pt-1 font-mono text-xs font-medium tabular-nums text-gold-bright">
                    {number}
                  </span>
                  <div>
                    <h3 className="font-display text-xl font-semibold text-white">
                      {title}
                    </h3>
                    <p className="mt-1 text-sm leading-relaxed text-white/68">
                      {text}
                    </p>
                  </div>
                </li>
              ))}
            </ol>

            <div className="mt-8">
              <Link
                to="/informations"
                className="group inline-flex items-center gap-2 border-b border-gold-bright/60 pb-1 text-sm font-medium text-gold-bright transition-colors hover:border-white hover:text-white"
              >
                <span>Consulter nos garanties et informations légales</span>
                <ArrowRight size={15} className="transition-transform group-hover:translate-x-1" />
              </Link>
            </div>
          </div>

          {/* Museum-framed Official Certificates */}
          <Reveal className="lg:col-span-6" delay={0.08}>
            <div
              id="certification"
              className="rounded-sm bg-ivory p-6 text-umber shadow-editorial sm:p-8"
            >
              <div className="flex items-center justify-between border-b border-rule pb-4">
                <div>
                  <p className="text-[11px] font-semibold uppercase tracking-[0.16em] text-gold">
                    Qualifications officielles
                  </p>
                  <p className="mt-0.5 text-xs text-stone">
                    Attestations vérifiables de l&rsquo;entreprise
                  </p>
                </div>
                <span className="font-mono text-xs tabular-nums text-stone">
                  0{currentCertIndex + 1} / 0{certificats.length}
                </span>
              </div>

              <div className="relative my-6 overflow-hidden rounded-sm border border-rule bg-white p-2">
                <img
                  src={currentCert}
                  alt="Certificat officiel Mira Rénov"
                  referrerPolicy="no-referrer"
                  loading="lazy"
                  className="block max-h-[410px] w-full object-contain"
                  onContextMenu={(e) => e.preventDefault()}
                  onDragStart={(e) => e.preventDefault()}
                />

                <button
                  type="button"
                  onClick={() => setCurrentCertIndex((p) => (p === 0 ? 1 : 0))}
                  aria-label="Volet précédent"
                  className="absolute left-3 top-1/2 flex h-9 w-9 -translate-y-1/2 items-center justify-center rounded-sm border border-rule bg-ivory/95 text-umber transition hover:border-gold hover:text-gold cursor-pointer"
                >
                  <ChevronLeft size={16} />
                </button>

                <button
                  type="button"
                  onClick={() => setCurrentCertIndex((p) => (p === 1 ? 0 : 1))}
                  aria-label="Volet suivant"
                  className="absolute right-3 top-1/2 flex h-9 w-9 -translate-y-1/2 items-center justify-center rounded-sm border border-rule bg-ivory/95 text-umber transition hover:border-gold hover:text-gold cursor-pointer"
                >
                  <ChevronRight size={16} />
                </button>
              </div>

              <div className="flex flex-wrap items-center justify-between gap-3 text-xs">
                <span className="inline-flex items-center gap-2 text-stone">
                  <ShieldCheck size={14} className="text-gold" />
                  Document authentifié
                </span>
                <a
                  href={currentCert}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1.5 font-semibold text-umber transition-colors hover:text-gold"
                >
                  <span>Ouvrir le certificat</span>
                  <ArrowUpRight size={13} />
                </a>
              </div>
            </div>
          </Reveal>
        </div>
      </section>

      {/* ======================================================
          6. REVIEWS + OPEN-HAIRLINE FAQ
      ====================================================== */}
      <section className="border-b border-rule bg-cream/65 px-5 py-20 sm:px-8 sm:py-24 lg:px-12 lg:py-28">
        <div className="mx-auto grid max-w-[1380px] gap-14 lg:grid-cols-12 lg:gap-16">
          {/* Reviews */}
          <div className="lg:col-span-6">
            <div className="flex flex-wrap items-end justify-between gap-4 border-b border-rule-strong/70 pb-6">
              <div>
                <Eyebrow>Témoignages</Eyebrow>
                <h2 className="mt-3 font-display text-3xl font-bold tracking-[-0.025em] text-umber sm:text-4xl">
                  Avis de nos clients.
                </h2>
              </div>

              {!reviewsLoading && !reviewsError && reviews.length > 0 && (
                <div className="flex items-baseline gap-1.5">
                  <span className="font-display text-3xl font-bold tabular-nums text-umber">
                    {reviewAverage.toFixed(1)}
                  </span>
                  <span className="text-xs text-stone">
                    / 5 · {reviews.length} avis
                  </span>
                </div>
              )}
            </div>

            {reviewsLoading && (
              <div className="mt-6 space-y-4">
                {[1, 2].map((n) => (
                  <div key={n} className="h-32 animate-pulse rounded-sm bg-sand/60" />
                ))}
              </div>
            )}

            {!reviewsLoading && reviewsError && (
              <div className="mt-6 rounded-sm border border-rule bg-white p-6 text-sm text-taupe">
                {reviewsError}
              </div>
            )}

            {!reviewsLoading && !reviewsError && reviews.length === 0 && (
              <div className="mt-8 rounded-sm border border-rule bg-white p-8 shadow-card">
                <p className="font-display text-2xl font-semibold text-umber">
                  Partagez votre avis sur notre intervention.
                </p>
                <p className="mt-2.5 text-sm leading-relaxed text-stone">
                  Vous nous avez récemment confié vos travaux ? Votre retour concret aide nos futurs clients à évaluer la qualité de notre suivi.
                </p>
                <Link
                  to="/reviews"
                  className="mt-6 inline-flex h-11 items-center gap-2 rounded-sm bg-umber px-5 text-sm font-semibold text-ivory transition-colors hover:bg-gold-bright hover:text-umber"
                >
                  <span>Laisser un avis</span>
                  <ArrowUpRight size={15} />
                </Link>
              </div>
            )}

            {!reviewsLoading && !reviewsError && reviews.length > 0 && (
              <div className="mt-6 divide-y divide-rule-strong/60 border-b border-rule-strong/60">
                {reviews.slice(0, 3).map((review, index) => {
                  const safeRating = Math.min(5, Math.max(0, Number(review.rating) || 0));
                  return (
                    <article key={review.id || `${review.name}-${index}`} className="py-6">
                      <div className="flex items-center justify-between text-xs">
                        <div className="flex items-center gap-0.5">
                          {[1, 2, 3, 4, 5].map((star) => (
                            <Star
                              key={star}
                              size={13}
                              className={
                                star <= safeRating ? "fill-gold-bright text-gold-bright" : "text-sand-deep"
                              }
                            />
                          ))}
                        </div>
                        <span className="font-mono tabular-nums text-stone">
                          {safeRating.toFixed(1)}/5
                        </span>
                      </div>
                      <p className="mt-3 text-[15px] leading-relaxed text-umber">
                        &ldquo;{review.description || review.text || review.comment || ""}&rdquo;
                      </p>
                      <p className="mt-3 text-xs font-semibold text-stone">
                        {review.name || "Client vérifié"}
                      </p>
                    </article>
                  );
                })}

                <div className="pt-5">
                  <Link
                    to="/reviews"
                    className="group inline-flex items-center gap-2 text-sm font-semibold text-umber transition-colors hover:text-gold"
                  >
                    <span>Lire tous les avis ({reviews.length})</span>
                    <ArrowRight size={15} className="transition-transform group-hover:translate-x-1" />
                  </Link>
                </div>
              </div>
            )}
          </div>

          {/* Open Hairline FAQ */}
          <div className="lg:col-span-6">
            <div className="border-b border-rule-strong/70 pb-6">
              <Eyebrow>Questions fréquentes</Eyebrow>
              <h2 className="mt-3 font-display text-3xl font-bold tracking-[-0.025em] text-umber sm:text-4xl">
                Des réponses claires à vos questions.
              </h2>
            </div>

            <div className="divide-y divide-rule-strong/60 border-b border-rule-strong/60">
              {FAQS.map((faq, index) => {
                const isOpen = openFaq === index;
                return (
                  <div key={faq.question}>
                    <button
                      type="button"
                      onClick={() => setOpenFaq(isOpen ? null : index)}
                      aria-expanded={isOpen}
                      className="flex w-full items-center justify-between gap-6 py-5 text-left cursor-pointer"
                    >
                      <span className="font-display text-lg font-semibold text-umber sm:text-xl">
                        {faq.question}
                      </span>
                      <span className="shrink-0 text-gold">
                        {isOpen ? <Minus size={18} strokeWidth={1.9} /> : <Plus size={18} strokeWidth={1.9} />}
                      </span>
                    </button>

                    <AnimatePresence initial={false}>
                      {isOpen && (
                        <motion.div
                          initial={{ height: 0, opacity: 0 }}
                          animate={{ height: "auto", opacity: 1 }}
                          exit={{ height: 0, opacity: 0 }}
                          transition={{ duration: 0.2, ease: [0.16, 1, 0.3, 1] }}
                          className="overflow-hidden"
                        >
                          <p className="pb-5 pr-8 text-sm leading-relaxed text-taupe">
                            {faq.answer}
                          </p>
                        </motion.div>
                      )}
                    </AnimatePresence>
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      </section>

      {/* ======================================================
          7. FINALE — Calm Full-Bleed Closing Banner
      ====================================================== */}
      <section id="contact" className="relative min-h-[460px] overflow-hidden bg-umber sm:min-h-[520px]">
        <SlotMedia
          src={slotImages.finale}
          alt="Espace intérieur rénové"
          style={getCropStyle(slotCrops.finale)}
          className="h-full w-full object-cover"
        />
        <div className="pointer-events-none absolute inset-0 bg-gradient-to-r from-umber/92 via-umber/70 to-umber/40" />

        <div className="relative mx-auto flex min-h-[460px] max-w-[1380px] items-center px-5 py-20 sm:min-h-[520px] sm:px-8 lg:px-12">
          <div className="max-w-2xl text-white">
            <Eyebrow light>Parlons de votre projet</Eyebrow>
            <h2 className="mt-4 font-display text-4xl font-bold leading-[1.04] tracking-[-0.03em] sm:text-5xl lg:text-6xl">
              Planifiez une visite technique pour obtenir votre devis.
            </h2>
            <p className="mt-5 max-w-lg text-[15px] leading-relaxed text-white/80">
              Présentez-nous votre chantier : nous nous déplaçons pour vérifier les supports, conseiller la solution adaptée et remettre un devis écrit détaillé.
            </p>

            <div className="mt-9 flex flex-wrap items-center gap-4">
              <Link
                to="/contact#coordonnees"
                className="inline-flex h-12 items-center gap-2.5 rounded-sm bg-gold-bright px-6 text-sm font-semibold text-umber transition-colors hover:bg-white whitespace-nowrap"
              >
                <span>Demander un devis gratuit</span>
                <ArrowUpRight size={16} strokeWidth={2} />
              </Link>

              {companyInfo.phone && phoneHref && (
                <a
                  href={phoneHref}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex h-12 items-center gap-2.5 rounded-sm border border-white/35 px-6 text-sm font-medium text-white transition-colors hover:border-gold-bright hover:text-gold-bright tabular-nums whitespace-nowrap"
                >
                  <Phone size={15} />
                  <span>{companyInfo.phone}</span>
                </a>
              )}
            </div>

            {(companyInfo.email || companyInfo.address) && (
              <div className="mt-8 flex flex-wrap items-center gap-x-6 gap-y-2 text-xs text-white/72">
                {companyInfo.email && (
                  <a
                    href={`mailto:${companyInfo.email.trim()}`}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-2 hover:text-gold-bright transition-colors"
                  >
                    <Mail size={14} className="text-gold-bright" />
                    <span>{companyInfo.email}</span>
                  </a>
                )}
                {companyInfo.address && (
                  <span className="inline-flex items-center gap-2">
                    <MapPin size={14} className="text-gold-bright" />
                    <span>{companyInfo.address}</span>
                  </span>
                )}
              </div>
            )}
          </div>
        </div>
      </section>

      <AnimatePresence>
        {selectedProject && (
          <ProjectGalleryModal
            project={selectedProject}
            onClose={() => setSelectedProject(null)}
          />
        )}
      </AnimatePresence>
    </div>
  );
}
