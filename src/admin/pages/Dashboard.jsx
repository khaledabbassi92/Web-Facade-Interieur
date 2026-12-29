import React, { useCallback, useEffect, useState } from "react";
import { Link } from "react-router-dom";
import {
  ArrowUpRight,
  Calendar,
  Clock,
  Eye,
  FileEdit,
  FileText,
  Globe,
  Image as ImageIcon,
  Inbox,
  RefreshCw,
  Star,
} from "lucide-react";
import { getAdminHeaders, hasAdminSession, parseJsonResponse } from "../../shared/adminApi";

export default function Dashboard() {
  const [views, setViews] = useState({
    today: 0,
    yesterday: 0,
    last30Days: 0,
    overall: 0,
  });
  const [currentDate, setCurrentDate] = useState("");
  const [overview, setOverview] = useState({
    mediaCount: null,
    projectsCount: null,
    reviewsCount: null,
    pendingDemandsCount: null,
  });
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);

  const loadData = useCallback(async (isManual = false) => {
    if (isManual) setRefreshing(true);

    try {
      const viewsReq = fetch("/api/views").then((res) =>
        res.ok ? parseJsonResponse(res) : null
      );
      const mediaReq = fetch("/api/media").then((res) =>
        res.ok ? parseJsonResponse(res) : null
      );
      const projectsReq = fetch("/api/media/gallery/facade").then((res) =>
        res.ok ? parseJsonResponse(res) : null
      );
      const reviewsReq = fetch("/api/reviews").then((res) =>
        res.ok ? parseJsonResponse(res) : null
      );
      const headers = getAdminHeaders();
      const demandsReq = hasAdminSession()
        ? fetch("/demandeavis", { headers, credentials: "same-origin" }).then((res) =>
            res.ok ? parseJsonResponse(res) : null
          )
        : Promise.resolve(null);

      const [viewsData, mediaData, projectsData, reviewsData, demandsData] =
        await Promise.all([viewsReq, mediaReq, projectsReq, reviewsReq, demandsReq]);

      if (viewsData) {
        const v = viewsData.views || viewsData;
        setViews({
          today: Number(v.today || 0),
          yesterday: Number(v.yesterday || 0),
          last30Days: Number(v.last30Days || 0),
          overall: Number(v.overall || 0),
        });
        if (viewsData.currentDate) setCurrentDate(String(viewsData.currentDate));
      }

      const mediaList = Array.isArray(mediaData?.media)
        ? mediaData.media
        : Array.isArray(mediaData)
        ? mediaData
        : null;

      const projectsList = Array.isArray(projectsData?.facades)
        ? projectsData.facades
        : null;

      const reviewsList = Array.isArray(reviewsData?.reviews)
        ? reviewsData.reviews
        : null;

      const demandsList = Array.isArray(demandsData) ? demandsData : null;

      setOverview({
        mediaCount: mediaList ? mediaList.length : null,
        projectsCount: projectsList ? projectsList.length : null,
        reviewsCount: reviewsList ? reviewsList.length : null,
        pendingDemandsCount: demandsList ? demandsList.length : null,
      });
    } catch (err) {
      console.error("Erreur lors du chargement du tableau de bord :", err);
    } finally {
      setLoading(false);
      if (isManual) setRefreshing(false);
    }
  }, []);

  useEffect(() => {
    loadData();
  }, [loadData]);

  const stats = [
    {
      label: "Aujourd'hui",
      value: views.today,
      icon: Eye,
      description: "Visites du jour enregistrées",
    },
    {
      label: "Hier",
      value: views.yesterday,
      icon: Clock,
      description: "Total de la journée précédente",
    },
    {
      label: "30 derniers jours",
      value: views.last30Days,
      icon: Calendar,
      description: "Cumul sur le mois glissant",
    },
    {
      label: "Total cumulé",
      value: views.overall,
      icon: Globe,
      description: "Ensemble des visites du site",
    },
  ];

  const maxBar = Math.max(views.overall, views.last30Days, views.today, views.yesterday, 1);

  const quickActions = [
    {
      title: "Médias & réalisations",
      description: "Importer des photos ou vidéos, cadrer les emplacements de l'accueil et gérer la galerie.",
      to: "/admin/editeur-dynamique",
      icon: FileEdit,
      metric:
        overview.projectsCount !== null
          ? `${overview.projectsCount} projet${overview.projectsCount > 1 ? "s" : ""} · ${
              overview.mediaCount ?? "—"
            } média${(overview.mediaCount ?? 0) > 1 ? "s" : ""}`
          : "Ouvrir l'éditeur",
    },
    {
      title: "Demandes d'avis",
      description: "Consulter les avis envoyés depuis le site, approuver pour publication ou supprimer.",
      to: "/admin/demandes-avis",
      icon: Inbox,
      metric:
        overview.pendingDemandsCount !== null
          ? `${overview.pendingDemandsCount} en attente`
          : "Modération",
      highlight: (overview.pendingDemandsCount ?? 0) > 0,
    },
    {
      title: "Avis publiés",
      description: "Ajouter un témoignage client, ajuster l'ordre d'affichage ou retirer un avis.",
      to: "/admin/avis",
      icon: Star,
      metric:
        overview.reviewsCount !== null
          ? `${overview.reviewsCount} publié${overview.reviewsCount > 1 ? "s" : ""}`
          : "Gérer les avis",
    },
    {
      title: "Coordonnées de l'entreprise",
      description: "Mettre à jour le téléphone, l'adresse e-mail et l'adresse postale affichés partout.",
      to: "/admin/editeur-statique",
      icon: FileText,
      metric: "Contact public",
    },
  ];

  return (
    <div className="space-y-8">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-end sm:justify-between gap-4 border-b border-rule pb-6">
        <div>
          <p className="text-[11px] font-semibold uppercase tracking-[0.2em] text-gold">
            Vue d'ensemble
          </p>
          <h1 className="mt-1.5 font-display text-3xl sm:text-4xl font-normal tracking-tight text-umber">
            Fréquentation &amp; activité
          </h1>
          <p className="mt-1 text-sm text-stone">
            Suivez les visites du site et accédez rapidement aux sections éditoriales.
            {currentDate ? (
              <span className="ml-2 font-mono text-xs text-stone-light tabular-nums">
                · {currentDate}
              </span>
            ) : null}
          </p>
        </div>

        <button
          type="button"
          onClick={() => loadData(true)}
          disabled={refreshing}
          className="self-start sm:self-auto inline-flex items-center gap-2 h-10 px-4 rounded-sm border border-rule-strong bg-white text-xs font-medium text-umber hover:border-gold hover:text-gold transition cursor-pointer whitespace-nowrap disabled:opacity-60"
        >
          <RefreshCw size={14} className={refreshing ? "animate-spin" : ""} />
          <span>Actualiser</span>
        </button>
      </div>

      {/* KPI Band */}
      <section aria-label="Indicateurs de fréquentation" className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 border border-rule rounded-sm bg-white divide-y sm:divide-y-0 sm:grid-flow-row overflow-hidden">
        {stats.map(({ label, value, icon: Icon, description }, idx) => {
          const widthPct = views.overall > 0 ? Math.max(4, Math.round((value / maxBar) * 100)) : 0;
          return (
            <div
              key={label}
              className={`p-6 flex flex-col justify-between ${
                idx > 0 ? "xl:border-l border-rule" : ""
              } ${idx === 1 ? "sm:border-l sm:border-rule" : ""} ${
                idx === 2 ? "sm:border-t xl:border-t-0 border-rule" : ""
              } ${idx === 3 ? "sm:border-t sm:border-l xl:border-t-0 border-rule" : ""}`}
            >
              <div>
                <div className="flex items-center justify-between">
                  <span className="text-[11px] font-semibold uppercase tracking-[0.14em] text-stone">
                    {label}
                  </span>
                  <Icon size={16} strokeWidth={1.6} className="text-gold shrink-0" />
                </div>

                <p className="mt-4 font-display text-5xl font-normal tabular-nums text-umber leading-none">
                  {loading ? "—" : value.toLocaleString("fr-FR")}
                </p>

                <div className="mt-4 h-[2px] w-full bg-cream overflow-hidden">
                  <div
                    className="h-full bg-gold transition-all duration-500"
                    style={{ width: loading ? "0%" : `${widthPct}%` }}
                  />
                </div>
              </div>

              <p className="mt-3 text-xs text-stone-light">{description}</p>
            </div>
          );
        })}
      </section>

      {/* Editorial Ledger */}
      <section className="grid lg:grid-cols-12 gap-6 items-start">
        <div className="lg:col-span-8 rounded-sm border border-rule bg-white">
          <div className="flex items-center justify-between border-b border-rule px-6 py-4">
            <div>
              <h2 className="font-display text-2xl font-normal text-umber">
                Gestion des contenus
              </h2>
              <p className="text-xs text-stone mt-0.5">
                Accès direct aux outils de mise à jour du site public.
              </p>
            </div>
            <ImageIcon size={18} strokeWidth={1.5} className="text-stone-light hidden sm:block" />
          </div>

          <div className="divide-y divide-rule">
            {quickActions.map(({ title, description, to, icon: Icon, metric, highlight }) => (
              <Link
                key={to}
                to={to}
                className="group flex items-start sm:items-center justify-between gap-4 px-6 py-5 hover:bg-ivory-soft transition"
              >
                <div className="flex items-start gap-4 min-w-0">
                  <div className="mt-0.5 h-10 w-10 shrink-0 rounded-sm border border-rule bg-cream/60 text-gold flex items-center justify-center group-hover:bg-gold group-hover:text-ivory group-hover:border-gold transition">
                    <Icon size={17} strokeWidth={1.7} />
                  </div>
                  <div className="min-w-0">
                    <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1">
                      <h3 className="text-sm font-semibold text-umber group-hover:text-gold transition">
                        {title}
                      </h3>
                      <span
                        className={`text-[11px] font-mono tabular-nums ${
                          highlight ? "text-ochre-warn font-medium" : "text-stone-light"
                        }`}
                      >
                        · {metric}
                      </span>
                    </div>
                    <p className="mt-1 text-xs leading-relaxed text-stone max-w-xl">
                      {description}
                    </p>
                  </div>
                </div>

                <ArrowUpRight
                  size={17}
                  className="shrink-0 text-stone-light group-hover:text-gold group-hover:translate-x-0.5 group-hover:-translate-y-0.5 transition"
                />
              </Link>
            ))}
          </div>
        </div>

        {/* Summary Sidebar Card */}
        <div className="lg:col-span-4 rounded-sm border border-rule bg-cream/60 p-6 space-y-5">
          <div>
            <p className="text-[10px] font-semibold uppercase tracking-[0.2em] text-gold">
              Synthèse du catalogue
            </p>
            <h2 className="mt-1 font-display text-2xl font-normal text-umber">
              État actuel
            </h2>
          </div>

          <dl className="divide-y divide-rule-strong/50 text-sm">
            <div className="flex items-center justify-between py-3">
              <dt className="text-taupe">Réalisations publiées</dt>
              <dd className="font-mono font-medium tabular-nums text-umber">
                {loading || overview.projectsCount === null ? "—" : overview.projectsCount}
              </dd>
            </div>
            <div className="flex items-center justify-between py-3">
              <dt className="text-taupe">Fichiers médiathèque</dt>
              <dd className="font-mono font-medium tabular-nums text-umber">
                {loading || overview.mediaCount === null ? "—" : overview.mediaCount}
              </dd>
            </div>
            <div className="flex items-center justify-between py-3">
              <dt className="text-taupe">Avis clients en ligne</dt>
              <dd className="font-mono font-medium tabular-nums text-umber">
                {loading || overview.reviewsCount === null ? "—" : overview.reviewsCount}
              </dd>
            </div>
            <div className="flex items-center justify-between py-3">
              <dt className="text-taupe">Demandes en attente</dt>
              <dd
                className={`font-mono font-medium tabular-nums ${
                  (overview.pendingDemandsCount ?? 0) > 0 ? "text-ochre-warn" : "text-umber"
                }`}
              >
                {loading || overview.pendingDemandsCount === null
                  ? "—"
                  : overview.pendingDemandsCount}
              </dd>
            </div>
          </dl>

          <Link
            to="/admin/editeur-dynamique"
            className="w-full h-10 rounded-sm bg-umber text-ivory text-xs font-semibold uppercase tracking-[0.14em] inline-flex items-center justify-center gap-2 hover:bg-gold transition"
          >
            <span>Importer un média</span>
            <ArrowUpRight size={14} />
          </Link>
        </div>
      </section>
    </div>
  );
}
