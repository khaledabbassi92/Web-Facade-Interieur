import React, { useEffect, useMemo, useState } from "react";
import { MessageSquarePlus, Star, X } from "lucide-react";

const API_URL = "";

function StarRow({ value, size = 14 }) {
  const safe = Math.min(5, Math.max(0, Number(value) || 0));
  return (
    <div className="flex items-center gap-0.5">
      {[1, 2, 3, 4, 5].map((star) => {
        const fill = Math.min(100, Math.max(0, (safe - (star - 1)) * 100));
        return (
          <div key={star} className="relative shrink-0" style={{ width: size, height: size }}>
            <Star size={size} strokeWidth={1.6} className="absolute inset-0 text-sand-deep" />
            <div className="absolute inset-0 overflow-hidden" style={{ width: `${fill}%` }}>
              <Star size={size} strokeWidth={1.6} className="fill-gold text-gold" />
            </div>
          </div>
        );
      })}
    </div>
  );
}

export default function Reviews() {
  const [reviews, setReviews] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  const [isOpen, setIsOpen] = useState(false);
  const [name, setName] = useState("");
  const [contact, setContact] = useState("");
  const [rating, setRating] = useState("5.0");
  const [description, setDescription] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [statusMessage, setStatusMessage] = useState(null);
  const [statusType, setStatusType] = useState("success");

  const handleSubmit = async (e) => {
    e.preventDefault();
    setSubmitting(true);
    setStatusMessage(null);

    const payload = {
      name: name.trim(),
      contact: contact.trim(),
      description: description.trim(),
      rating: parseFloat(rating) || 5,
      timeSent: new Date().toISOString(),
    };

    try {
      const response = await fetch(`${API_URL}/demandeavis`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });

      if (!response.ok) {
        throw new Error(`HTTP ${response.status}`);
      }

      setStatusType("success");
      setStatusMessage("Votre avis a bien été transmis pour validation.");

      setTimeout(() => {
        setIsOpen(false);
        setName("");
        setContact("");
        setRating("5.0");
        setDescription("");
        setStatusMessage(null);
      }, 1500);
    } catch {
      setStatusType("error");
      setStatusMessage("Erreur lors de l'envoi de l'avis. Veuillez réessayer.");
    } finally {
      setSubmitting(false);
    }
  };

  useEffect(() => {
    let cancelled = false;
    setLoading(true);
    setError(null);

    fetch(`${API_URL}/api/reviews`, { cache: "no-store" })
      .then((res) => {
        if (!res.ok) throw new Error(`HTTP ${res.status}`);
        return res.json();
      })
      .then((result) => {
        if (cancelled) return;
        const data = Array.isArray(result)
          ? result
          : Array.isArray(result?.reviews)
            ? result.reviews
            : [];
        setReviews(data);
      })
      .catch(() => {
        if (!cancelled) {
          setReviews([]);
          setError("Les avis ne sont pas disponibles pour le moment.");
        }
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });

    return () => {
      cancelled = true;
    };
  }, []);

  const overallRating = useMemo(() => {
    const valid = reviews
      .map((r) => Number(r.rating))
      .filter((r) => Number.isFinite(r))
      .map((r) => Math.min(5, Math.max(0, r)));
    if (valid.length === 0) return 0;
    return valid.reduce((sum, r) => sum + r, 0) / valid.length;
  }, [reviews]);

  return (
    <div className="overflow-x-hidden bg-ivory text-umber">
      {/* Header */}
      <section className="border-b border-rule bg-ivory px-5 pb-14 pt-14 sm:px-8 sm:pb-16 sm:pt-20 lg:px-12">
        <div className="mx-auto max-w-[1380px]">
          <p className="text-xs font-medium tracking-[0.08em] text-gold">
            Avis clients
          </p>
          <div className="mt-4 flex flex-col justify-between gap-8 lg:flex-row lg:items-end">
            <div className="max-w-2xl">
              <h1 className="font-display text-[clamp(2.5rem,5vw,4.5rem)] font-normal leading-[1.03] tracking-[-0.02em] text-umber">
                Le confort au quotidien,{" "}
                <span className="italic text-gold">raconté par nos clients.</span>
              </h1>
              <p className="mt-5 text-[15px] leading-7 text-taupe">
                Des retours authentiques de propriétaires qui nous ont confié leurs espaces, de la première visite aux finitions.
              </p>
            </div>

            <div className="flex flex-wrap items-end gap-8">
              {!loading && !error && reviews.length > 0 && (
                <div className="border-l border-rule-strong pl-6">
                  <div className="flex items-baseline gap-1.5">
                    <span className="font-display text-5xl font-normal tabular-nums text-umber">
                      {overallRating.toFixed(1)}
                    </span>
                    <span className="text-sm text-stone">/ 5</span>
                  </div>
                  <div className="mt-1.5 flex items-center gap-2">
                    <StarRow value={overallRating} size={13} />
                    <span className="text-xs text-stone tabular-nums">{reviews.length} avis</span>
                  </div>
                </div>
              )}

              <button
                type="button"
                onClick={() => setIsOpen(true)}
                className="inline-flex h-12 items-center gap-2 rounded-sm bg-umber px-6 text-sm font-medium text-ivory transition-colors hover:bg-gold cursor-pointer whitespace-nowrap"
              >
                <MessageSquarePlus size={16} strokeWidth={1.7} />
                <span>Laisser un avis</span>
              </button>
            </div>
          </div>
        </div>
      </section>

      {/* Reviews Grid */}
      <section className="bg-white px-5 py-16 sm:px-8 sm:py-20 lg:px-12">
        <div className="mx-auto max-w-[1380px]">
          {loading && (
            <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
              {[1, 2, 3].map((item) => (
                <div key={item} className="h-56 animate-pulse rounded-sm bg-cream" />
              ))}
            </div>
          )}

          {!loading && error && (
            <div className="rounded-sm border border-rule bg-ivory p-10 text-center">
              <p className="text-sm font-medium text-umber">Impossible de charger les avis.</p>
              <p className="mt-1.5 text-xs text-stone">{error}</p>
            </div>
          )}

          {!loading && !error && reviews.length === 0 && (
            <div className="rounded-sm border border-dashed border-rule-strong bg-ivory p-14 text-center">
              <p className="font-display text-2xl text-umber">Aucun avis publié pour le moment.</p>
              <p className="mt-2 text-sm text-stone">
                Soyez le premier à partager votre expérience avec Mira Rénov.
              </p>
              <button
                type="button"
                onClick={() => setIsOpen(true)}
                className="mt-6 inline-flex h-11 items-center gap-2 rounded-sm bg-umber px-5 text-sm font-medium text-ivory transition-colors hover:bg-gold cursor-pointer"
              >
                <MessageSquarePlus size={15} />
                <span>Écrire un avis</span>
              </button>
            </div>
          )}

          {!loading && !error && reviews.length > 0 && (
            <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
              {reviews.map((review, index) => {
                const safeRating = Math.min(5, Math.max(0, Number(review.rating) || 0));
                return (
                  <article
                    key={review.id || `${review.name}-${index}`}
                    className="flex flex-col justify-between rounded-sm border border-rule bg-ivory p-7 transition-colors hover:border-gold-border"
                  >
                    <div>
                      <div className="flex items-center justify-between border-b border-rule pb-4">
                        <StarRow value={safeRating} size={13} />
                        <span className="font-mono text-xs tabular-nums text-stone">
                          {safeRating.toFixed(1)} / 5
                        </span>
                      </div>

                      <p className="mt-5 text-[15px] leading-7 text-taupe break-words">
                        &ldquo;{review.description || ""}&rdquo;
                      </p>
                    </div>

                    <div className="mt-7 flex items-center justify-between pt-4 text-xs">
                      <span className="font-semibold text-umber">{review.name || "Client"}</span>
                      <span className="text-stone">Client vérifié</span>
                    </div>
                  </article>
                );
              })}
            </div>
          )}
        </div>
      </section>

      {/* Submission Modal */}
      {isOpen && (
        <div
          className="fixed inset-0 z-[100] flex items-center justify-center bg-umber/65 p-4 backdrop-blur-xs"
          onClick={() => setIsOpen(false)}
        >
          <div
            className="relative max-h-[92vh] w-full max-w-lg overflow-y-auto rounded-sm border border-rule bg-ivory p-6 shadow-2xl sm:p-8"
            onClick={(e) => e.stopPropagation()}
          >
            <button
              type="button"
              onClick={() => setIsOpen(false)}
              aria-label="Fermer"
              className="absolute right-4 top-4 flex h-9 w-9 items-center justify-center rounded-sm text-stone transition-colors hover:bg-cream hover:text-umber cursor-pointer"
            >
              <X size={18} />
            </button>

            <p className="text-xs font-medium tracking-[0.08em] text-gold">
              Votre retour
            </p>
            <h2 className="mt-2 font-display text-3xl font-normal text-umber">
              Laisser un avis
            </h2>
            <p className="mt-1.5 text-xs text-stone">
              Votre témoignage sera transmis à notre équipe avant publication.
            </p>

            <form onSubmit={handleSubmit} className="mt-6 space-y-4">
              <div>
                <label className="mb-1.5 block text-xs font-medium text-umber">Nom</label>
                <input
                  type="text"
                  required
                  placeholder="Votre nom"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  className="h-11 w-full rounded-sm border border-rule-strong bg-white px-3.5 text-sm text-umber outline-none transition placeholder:text-stone-light focus:border-gold"
                />
              </div>

              <div>
                <label className="mb-1.5 block text-xs font-medium text-umber">
                  E-mail ou téléphone
                </label>
                <input
                  type="text"
                  required
                  placeholder="Pour vérification uniquement"
                  value={contact}
                  onChange={(e) => setContact(e.target.value)}
                  className="h-11 w-full rounded-sm border border-rule-strong bg-white px-3.5 text-sm text-umber outline-none transition placeholder:text-stone-light focus:border-gold"
                />
              </div>

              <div>
                <label className="mb-1.5 block text-xs font-medium text-umber">
                  Note sur 5
                </label>
                <div className="flex items-center gap-3">
                  <input
                    type="number"
                    min="0"
                    max="5"
                    step="0.1"
                    required
                    value={rating}
                    onChange={(e) => setRating(e.target.value)}
                    className="h-11 w-28 rounded-sm border border-rule-strong bg-white px-3.5 text-sm tabular-nums text-umber outline-none transition focus:border-gold"
                  />
                  <StarRow value={rating} size={18} />
                </div>
              </div>

              <div>
                <label className="mb-1.5 block text-xs font-medium text-umber">
                  Votre commentaire
                </label>
                <textarea
                  required
                  rows={4}
                  placeholder="Décrivez votre expérience avec Mira Rénov..."
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  className="w-full resize-none rounded-sm border border-rule-strong bg-white p-3.5 text-sm text-umber outline-none transition placeholder:text-stone-light focus:border-gold"
                />
              </div>

              {statusMessage && (
                <div
                  className={`rounded-sm border px-4 py-3 text-xs font-medium ${
                    statusType === "success"
                      ? "border-olive-border bg-olive-bg text-olive"
                      : "border-rust-border bg-rust-bg text-rust"
                  }`}
                >
                  {statusMessage}
                </div>
              )}

              <button
                type="submit"
                disabled={submitting}
                className="h-12 w-full rounded-sm bg-umber text-sm font-medium text-ivory transition-colors hover:bg-gold disabled:opacity-50 cursor-pointer"
              >
                {submitting ? "Envoi en cours..." : "Envoyer mon avis"}
              </button>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}