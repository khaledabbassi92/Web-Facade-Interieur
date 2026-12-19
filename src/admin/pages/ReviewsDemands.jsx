import { useCallback, useEffect, useState } from "react";
import {
  AlertCircle,
  Calendar,
  Check,
  CheckCircle2,
  Clock,
  Inbox,
  Mail,
  Phone,
  RefreshCw,
  Search,
  Star,
  Trash2,
} from "lucide-react";
import { getAdminHeaders, getAdminToken } from "../../shared/adminApi";

export default function AdminDemandes() {
  const [demandes, setDemandes] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [processingKey, setProcessingKey] = useState(null);
  const [notification, setNotification] = useState(null);

  const [searchQuery, setSearchQuery] = useState("");
  const [ratingFilter, setRatingFilter] = useState("all");
  const [sortBy, setSortBy] = useState("recent");

  const showNotification = (type, text) => {
    setNotification({ type, text });
    setTimeout(() => setNotification(null), 4000);
  };

  const formatDate = (isoString) => {
    if (!isoString) return "—";
    try {
      const date = new Date(isoString);
      return date.toLocaleDateString("fr-FR", {
        year: "numeric",
        month: "long",
        day: "numeric",
      });
    } catch {
      return "—";
    }
  };

  const formatTime = (isoString) => {
    if (!isoString) return "";
    try {
      const date = new Date(isoString);
      return date.toLocaleTimeString("fr-FR", {
        hour: "2-digit",
        minute: "2-digit",
      });
    } catch {
      return "";
    }
  };

  const fetchDemandes = useCallback(async () => {
    try {
      setLoading(true);
      setError(null);

      const token = getAdminToken();
      if (!token) {
        setError("Authentification requise. Veuillez vous reconnecter.");
        setLoading(false);
        return;
      }

      const res = await fetch("/demandeavis", {
        headers: {
          ...getAdminHeaders(),
        },
      });

      if (!res.ok) {
        throw new Error(`Erreur réseau (${res.status})`);
      }

      const data = await res.json();
      setDemandes(Array.isArray(data) ? data : []);
    } catch (err) {
      console.error("Erreur lors de la récupération des demandes d'avis:", err);
      setError("Impossible de contacter le serveur pour charger les demandes.");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchDemandes();
  }, [fetchDemandes]);

  const handleAccept = async (item) => {
    const actionKey = `${item.name}-${item.timeSent || item.description}`;
    try {
      setProcessingKey(actionKey);

      const token = getAdminToken();
      if (!token) {
        showNotification("error", "Authentification requise.");
        return;
      }

      const reviewPayload = {
        name: (item.name || "Client").trim(),
        rating:
          typeof item.rating === "number"
            ? item.rating
            : parseFloat(String(item.rating)) || 5,
        description: (item.description || "").trim(),
      };

      const resReviews = await fetch("/api/reviews", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          ...getAdminHeaders(),
        },
        body: JSON.stringify(reviewPayload),
      });

      if (!resReviews.ok) {
        throw new Error(
          `Impossible d'ajouter l'avis aux avis publiés (${resReviews.status})`
        );
      }

      const resDelete = await fetch("/demandeavis/delete", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          ...getAdminHeaders(),
        },
        body: JSON.stringify({
          name: item.name,
          timeSent: item.timeSent,
        }),
      });

      if (!resDelete.ok) {
        throw new Error(
          `Impossible de retirer la demande de la file d'attente (${resDelete.status})`
        );
      }

      setDemandes((prev) =>
        prev.filter((d) => !(d.name === item.name && d.timeSent === item.timeSent))
      );

      showNotification(
        "success",
        `L'avis de ${item.name || "ce client"} a été approuvé et publié.`
      );
    } catch (err) {
      console.error("Erreur lors de l'approbation:", err);
      showNotification("error", `Erreur : ${err.message}`);
    } finally {
      setProcessingKey(null);
    }
  };

  const handleDelete = async (item) => {
    const actionKey = `${item.name}-${item.timeSent || item.description}`;
    try {
      setProcessingKey(actionKey);

      const token = getAdminToken();
      if (!token) {
        showNotification("error", "Authentification requise.");
        return;
      }

      const res = await fetch("/demandeavis/delete", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          ...getAdminHeaders(),
        },
        body: JSON.stringify({
          name: item.name,
          timeSent: item.timeSent,
        }),
      });

      if (!res.ok) {
        throw new Error(`Erreur ${res.status}`);
      }

      setDemandes((prev) =>
        prev.filter((d) => !(d.name === item.name && d.timeSent === item.timeSent))
      );

      showNotification(
        "success",
        `La demande de ${item.name || "ce client"} a été supprimée.`
      );
    } catch (err) {
      console.error("Erreur lors de la suppression:", err);
      showNotification("error", "Erreur lors de la suppression de la demande.");
    } finally {
      setProcessingKey(null);
    }
  };

  const renderStars = (rating, size = 14) => {
    const safeRating = Math.min(5, Math.max(0, Number(rating) || 0));

    return (
      <div className="flex items-center gap-0.5">
        {[1, 2, 3, 4, 5].map((starIndex) => {
          const fillPercentage = Math.max(
            0,
            Math.min(100, (safeRating - (starIndex - 1)) * 100)
          );

          return (
            <div key={starIndex} className="relative" style={{ width: size, height: size }}>
              <Star
                size={size}
                className="absolute text-sand-deep"
                fill="currentColor"
              />
              <div
                style={{
                  width: `${fillPercentage}%`,
                  overflow: "hidden",
                  height: "100%",
                }}
              >
                <Star
                  size={size}
                  className="text-gold"
                  fill="currentColor"
                />
              </div>
            </div>
          );
        })}
      </div>
    );
  };

  const filteredDemandes = demandes
    .filter((d) => {
      const matchesSearch =
        !searchQuery ||
        d.name?.toLowerCase().includes(searchQuery.toLowerCase()) ||
        d.description?.toLowerCase().includes(searchQuery.toLowerCase()) ||
        d.contact?.toLowerCase().includes(searchQuery.toLowerCase());

      const matchesRating =
        ratingFilter === "all" || Number(d.rating) === Number(ratingFilter);

      return matchesSearch && matchesRating;
    })
    .sort((a, b) => {
      if (sortBy === "recent") {
        return new Date(b.timeSent || 0) - new Date(a.timeSent || 0);
      }
      if (sortBy === "oldest") {
        return new Date(a.timeSent || 0) - new Date(b.timeSent || 0);
      }
      if (sortBy === "rating-high") {
        return Number(b.rating) - Number(a.rating);
      }
      if (sortBy === "rating-low") {
        return Number(a.rating) - Number(b.rating);
      }
      return 0;
    });

  return (
    <div className="space-y-7">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-end sm:justify-between gap-4 border-b border-rule pb-6">
        <div>
          <p className="text-[11px] font-semibold uppercase tracking-[0.2em] text-gold">
            Modération
          </p>
          <h1 className="mt-1.5 font-display text-3xl sm:text-4xl font-normal tracking-tight text-umber">
            Demandes d'avis
          </h1>
          <p className="mt-1 text-sm text-stone">
            Approuvez une demande pour la publier immédiatement ou supprimez-la de la file d'attente.
          </p>
        </div>

        <div className="flex items-center gap-3">
          <span className="font-mono text-xs tabular-nums text-stone">
            {filteredDemandes.length} / {demandes.length} demande{demandes.length > 1 ? "s" : ""}
          </span>
          <button
            type="button"
            onClick={fetchDemandes}
            className="inline-flex h-9 items-center gap-2 rounded-sm border border-rule-strong bg-white px-3.5 text-xs font-medium text-umber hover:border-gold hover:text-gold transition cursor-pointer whitespace-nowrap"
          >
            <RefreshCw size={13} className={loading ? "animate-spin" : ""} />
            <span>Actualiser</span>
          </button>
        </div>
      </div>

      {/* Notification */}
      {notification && (
        <div
          role="status"
          className={`flex items-center gap-2.5 rounded-sm border px-4 py-3 text-xs font-medium ${
            notification.type === "success"
              ? "border-olive-border bg-olive-bg text-olive"
              : "border-rust-border bg-rust-bg text-rust"
          }`}
        >
          {notification.type === "success" ? (
            <CheckCircle2 size={16} className="shrink-0" />
          ) : (
            <AlertCircle size={16} className="shrink-0" />
          )}
          <span>{notification.text}</span>
        </div>
      )}

      {/* Filter Bar */}
      <div className="flex flex-col md:flex-row gap-3 md:items-center md:justify-between">
        <div className="relative flex-1 max-w-lg">
          <Search
            size={15}
            className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-stone-light"
          />
          <input
            type="text"
            placeholder="Rechercher par nom, contact ou message..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="h-10 w-full rounded-sm border border-rule-strong bg-white pl-10 pr-4 text-xs text-umber placeholder:text-stone-light outline-none transition focus:border-gold"
          />
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <select
            value={ratingFilter}
            onChange={(e) => setRatingFilter(e.target.value)}
            aria-label="Filtrer par note"
            className="h-10 rounded-sm border border-rule-strong bg-white px-3 text-xs font-medium text-taupe outline-none focus:border-gold cursor-pointer"
          >
            <option value="all">Toutes les notes</option>
            <option value="5">5 étoiles</option>
            <option value="4">4 étoiles</option>
            <option value="3">3 étoiles</option>
            <option value="2">2 étoiles</option>
            <option value="1">1 étoile</option>
          </select>

          <select
            value={sortBy}
            onChange={(e) => setSortBy(e.target.value)}
            aria-label="Trier les demandes"
            className="h-10 rounded-sm border border-rule-strong bg-white px-3 text-xs font-medium text-taupe outline-none focus:border-gold cursor-pointer"
          >
            <option value="recent">Plus récentes d'abord</option>
            <option value="oldest">Plus anciennes d'abord</option>
            <option value="rating-high">Meilleures notes</option>
            <option value="rating-low">Moins bonnes notes</option>
          </select>
        </div>
      </div>

      {/* Loading */}
      {loading && (
        <div className="grid grid-cols-1 gap-5 md:grid-cols-2 lg:grid-cols-3">
          {[1, 2, 3].map((idx) => (
            <div
              key={idx}
              className="h-60 rounded-sm border border-rule bg-white p-6 animate-pulse flex flex-col justify-between"
            >
              <div className="space-y-3">
                <div className="h-4 w-2/5 rounded-sm bg-cream" />
                <div className="h-3 w-1/3 rounded-sm bg-cream" />
                <div className="h-16 w-full rounded-sm bg-ivory-soft mt-4" />
              </div>
              <div className="h-9 w-full rounded-sm bg-cream" />
            </div>
          ))}
        </div>
      )}

      {/* Error */}
      {!loading && error && (
        <div className="rounded-sm border border-rust-border bg-rust-bg p-8 text-center space-y-3">
          <AlertCircle size={28} className="mx-auto text-rust" />
          <p className="text-sm font-semibold text-rust">{error}</p>
          <p className="text-xs text-taupe max-w-md mx-auto">
            Vérifiez que votre session administrateur est active puis réessayez.
          </p>
          <button
            type="button"
            onClick={fetchDemandes}
            className="mt-2 h-9 px-4 rounded-sm bg-umber text-ivory text-xs font-medium hover:bg-gold transition cursor-pointer"
          >
            Réessayer
          </button>
        </div>
      )}

      {/* Empty */}
      {!loading && !error && filteredDemandes.length === 0 && (
        <div className="rounded-sm border border-rule bg-white p-12 text-center">
          <div className="mx-auto mb-3 flex h-12 w-12 items-center justify-center rounded-sm bg-cream text-gold">
            <Inbox size={22} strokeWidth={1.6} />
          </div>
          <h3 className="font-display text-2xl font-normal text-umber">
            Aucune demande d'avis
          </h3>
          <p className="mt-1.5 text-xs text-stone max-w-sm mx-auto">
            {searchQuery || ratingFilter !== "all"
              ? "Aucun résultat ne correspond à vos filtres actuels. Modifiez ou réinitialisez la recherche."
              : "Toutes les demandes reçues ont déjà été traitées."}
          </p>
        </div>
      )}

      {/* Cards Grid */}
      {!loading && !error && filteredDemandes.length > 0 && (
        <div className="grid grid-cols-1 gap-5 md:grid-cols-2 xl:grid-cols-3">
          {filteredDemandes.map((item, index) => {
            const numRating = Number(item.rating) || 5;
            const dateFormatted = formatDate(item.timeSent);
            const timeFormatted = formatTime(item.timeSent);
            const isProcessing =
              processingKey === `${item.name}-${item.timeSent || item.description}`;

            return (
              <article
                key={`${item.name}-${item.timeSent || index}`}
                className="flex flex-col justify-between rounded-sm border border-rule bg-white p-5 transition hover:border-gold-border"
              >
                <div>
                  <div className="flex items-start justify-between gap-3">
                    <div className="flex items-center gap-3 min-w-0">
                      <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-sm bg-umber font-display text-lg text-gold-bright">
                        {(item.name || "C").charAt(0).toUpperCase()}
                      </div>
                      <div className="min-w-0">
                        <h3 className="truncate text-sm font-semibold text-umber">
                          {item.name || "Client anonyme"}
                        </h3>
                        <div className="mt-0.5 flex flex-wrap items-center gap-1.5 text-[11px] text-stone tabular-nums">
                          <Calendar size={11} className="shrink-0" />
                          <span>{dateFormatted}</span>
                          {timeFormatted && (
                            <>
                              <span aria-hidden="true">·</span>
                              <Clock size={11} className="shrink-0" />
                              <span>{timeFormatted}</span>
                            </>
                          )}
                        </div>
                      </div>
                    </div>

                    <div className="flex items-center gap-1 rounded-sm border border-gold-border bg-gold-soft px-2 py-1 text-xs font-mono font-medium tabular-nums text-umber shrink-0">
                      <Star size={12} className="fill-gold text-gold" />
                      <span>{numRating.toFixed(1)}</span>
                    </div>
                  </div>

                  <div className="mt-3 flex items-center gap-2">
                    {renderStars(numRating, 13)}
                    <span className="text-[11px] font-mono tabular-nums text-stone-light">
                      {numRating}/5
                    </span>
                  </div>

                  {item.contact && (
                    <div className="mt-3 flex items-center gap-2 rounded-sm border border-rule bg-ivory-soft px-3 py-2 text-xs text-taupe">
                      {item.contact.includes("@") ? (
                        <Mail size={13} className="shrink-0 text-gold" />
                      ) : (
                        <Phone size={13} className="shrink-0 text-gold" />
                      )}
                      <span className="truncate">{item.contact}</span>
                    </div>
                  )}

                  <blockquote className="mt-4 rounded-sm border border-rule bg-ivory/60 px-3.5 py-3 text-xs leading-relaxed text-taupe whitespace-pre-line">
                    « {item.description || "Aucun message rédigé."} »
                  </blockquote>
                </div>

                <div className="mt-5 flex items-center gap-2 border-t border-rule pt-4">
                  <button
                    type="button"
                    onClick={() => handleAccept(item)}
                    disabled={isProcessing}
                    className="flex-1 h-9 inline-flex items-center justify-center gap-1.5 rounded-sm bg-umber px-3 text-xs font-medium text-ivory transition hover:bg-gold cursor-pointer disabled:opacity-50"
                    title="Approuver : ajouter aux avis publiés et retirer de la file d'attente"
                  >
                    {isProcessing ? (
                      <RefreshCw size={13} className="animate-spin" />
                    ) : (
                      <Check size={14} />
                    )}
                    <span>Approuver</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => handleDelete(item)}
                    disabled={isProcessing}
                    className="flex-1 h-9 inline-flex items-center justify-center gap-1.5 rounded-sm border border-rule-strong bg-white px-3 text-xs font-medium text-taupe transition hover:border-rust-border hover:bg-rust-bg hover:text-rust cursor-pointer disabled:opacity-50"
                    title="Supprimer la demande d'avis"
                  >
                    <Trash2 size={13} />
                    <span>Supprimer</span>
                  </button>
                </div>
              </article>
            );
          })}
        </div>
      )}
    </div>
  );
}
