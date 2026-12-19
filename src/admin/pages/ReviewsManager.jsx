import { useEffect, useState } from "react";
import {
  AlertCircle,
  CheckCircle2,
  Loader2,
  Plus,
  Save,
  Star,
  Trash2,
  User,
} from "lucide-react";
import {
  clearAdminSession,
  getAdminHeaders,
  getAdminToken,
  parseJsonResponse,
} from "../../shared/adminApi";

const API_URL = "/api/reviews";

export default function ReviewsManager() {
  const [reviews, setReviews] = useState([]);
  const [form, setForm] = useState({
    name: "",
    rating: "",
    description: "",
    order: "",
  });

  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [savingReview, setSavingReview] = useState({});
  const [deletingReview, setDeletingReview] = useState({});
  const [message, setMessage] = useState("");

  useEffect(() => {
    fetchReviews();
  }, []);

  const normalizeReviews = (reviewsList) => {
    return [...reviewsList]
      .sort((a, b) => Number(a.order || 0) - Number(b.order || 0))
      .map((review, index) => ({
        ...review,
        originalOrder: Number(review.order) || index + 1,
        order: Number(review.order) || index + 1,
        rating: Number.isFinite(Number(review.rating))
          ? Math.min(5, Math.max(0, Number(review.rating)))
          : 0,
        description:
          typeof review.description === "string" ? review.description : "",
      }));
  };

  const fetchReviews = async () => {
    try {
      const response = await fetch(API_URL);
      const data = await parseJsonResponse(response);

      if (response.ok && data.success && Array.isArray(data.reviews)) {
        setReviews(normalizeReviews(data.reviews));
        return;
      }

      if (!response.ok) {
        setMessage(data?.message || "Impossible de charger les avis.");
      }
    } catch (error) {
      console.error("Fetch reviews error:", error);
      setMessage("Impossible de charger les avis.");
    } finally {
      setLoading(false);
    }
  };

  const handleChange = (e) => {
    const { name, value } = e.target;
    setForm((current) => ({ ...current, [name]: value }));
    if (message) setMessage("");
  };

  const handleOrderChange = (index, value) => {
    setReviews((current) => {
      const updated = [...current];
      updated[index] = {
        ...updated[index],
        order: value === "" ? "" : Number(value),
      };
      return updated;
    });
    if (message) setMessage("");
  };

  const handleAddReview = async (e) => {
    e.preventDefault();
    setMessage("");

    const token = getAdminToken();
    if (!token) {
      setMessage("Session administrateur introuvable. Veuillez vous reconnecter.");
      return;
    }

    if (!form.name.trim()) {
      setMessage("Veuillez entrer un nom.");
      return;
    }

    let rating = Number(form.rating);
    if (form.rating === "" || !Number.isFinite(rating)) {
      setMessage("Veuillez entrer une note.");
      return;
    }
    rating = Math.min(5, Math.max(0, rating));

    let order;
    if (form.order !== "") {
      order = Number(form.order);
      if (!Number.isInteger(order) || order < 1) {
        setMessage(
          "La position doit être un nombre entier supérieur ou égal à 1."
        );
        return;
      }
    }

    const review = {
      name: form.name.trim(),
      rating: Number(rating.toFixed(2)),
      description:
        typeof form.description === "string" ? form.description.trim() : "",
    };
    if (order !== undefined) {
      review.order = order;
    }

    try {
      setSaving(true);
      const response = await fetch(API_URL, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          ...getAdminHeaders(),
        },
        body: JSON.stringify(review),
      });

      const data = await parseJsonResponse(response);

      if (response.status === 401) {
        clearAdminSession();
        throw new Error(
          "Session administrateur invalide. Veuillez vous reconnecter."
        );
      }

      if (!response.ok) {
        throw new Error(data?.message || "Impossible d'enregistrer l'avis.");
      }

      await fetchReviews();
      setForm({ name: "", rating: "", description: "", order: "" });
      setMessage("Avis ajouté avec succès.");
    } catch (error) {
      console.error("Add review error:", error);
      setMessage(error.message || "Impossible d'enregistrer l'avis.");
    } finally {
      setSaving(false);
    }
  };

  const handleSaveReview = async (review, index) => {
    setMessage("");

    const token = getAdminToken();
    if (!token) {
      setMessage("Session administrateur introuvable. Veuillez vous reconnecter.");
      return;
    }

    const oldOrder = Number(review.originalOrder);
    const newOrder = Number(review.order);

    if (!Number.isInteger(oldOrder) || oldOrder < 1) {
      setMessage("Position actuelle invalide.");
      return;
    }

    if (!Number.isInteger(newOrder) || newOrder < 1) {
      setMessage(
        `La position de "${review.name}" doit être un nombre entier supérieur ou égal à 1.`
      );
      return;
    }

    if (oldOrder === newOrder) {
      setMessage(`La position de "${review.name}" n'a pas changé.`);
      return;
    }

    try {
      setSavingReview((current) => ({ ...current, [index]: true }));

      const response = await fetch(`${API_URL}/${oldOrder}`, {
        method: "PUT",
        headers: {
          "Content-Type": "application/json",
          ...getAdminHeaders(),
        },
        body: JSON.stringify({ order: newOrder }),
      });

      const data = await parseJsonResponse(response);

      if (response.status === 401) {
        clearAdminSession();
        throw new Error(
          "Session administrateur invalide. Veuillez vous reconnecter."
        );
      }

      if (!response.ok) {
        throw new Error(data?.message || "Impossible de déplacer l'avis.");
      }

      await fetchReviews();
      setMessage(`Position de "${review.name}" enregistrée avec succès.`);
    } catch (error) {
      console.error("Move review error:", error);
      await fetchReviews();
      setMessage(error.message || "Erreur lors du déplacement.");
    } finally {
      setSavingReview((current) => ({ ...current, [index]: false }));
    }
  };

  const handleDelete = async (review, index) => {
    setMessage("");

    const token = getAdminToken();
    if (!token) {
      setMessage("Session administrateur introuvable. Veuillez vous reconnecter.");
      return;
    }

    const order = Number(review.originalOrder);
    if (!Number.isInteger(order) || order < 1) {
      setMessage("Position invalide.");
      return;
    }

    try {
      setDeletingReview((current) => ({ ...current, [index]: true }));

      const response = await fetch(`${API_URL}/${order}`, {
        method: "DELETE",
        headers: {
          ...getAdminHeaders(),
        },
      });

      const data = await parseJsonResponse(response);

      if (response.status === 401) {
        clearAdminSession();
        throw new Error(
          "Session administrateur invalide. Veuillez vous reconnecter."
        );
      }

      if (!response.ok) {
        throw new Error(data?.message || "Impossible de supprimer l'avis.");
      }

      await fetchReviews();
      setMessage("Avis supprimé avec succès.");
    } catch (error) {
      console.error("Delete review error:", error);
      setMessage(error.message || "Erreur lors de la suppression.");
    } finally {
      setDeletingReview((current) => ({ ...current, [index]: false }));
    }
  };

  const renderStars = (rating) => {
    const safeRating = Math.min(5, Math.max(0, Number(rating) || 0));

    return (
      <div className="flex items-center gap-0.5">
        {[1, 2, 3, 4, 5].map((star) => (
          <Star
            key={star}
            size={14}
            className={
              star <= safeRating ? "fill-gold text-gold" : "text-sand-deep"
            }
          />
        ))}
      </div>
    );
  };

  const isSuccessMessage = message.includes("succès");

  return (
    <div className="max-w-5xl space-y-8">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-end sm:justify-between gap-4 border-b border-rule pb-6">
        <div>
          <p className="text-[11px] font-semibold uppercase tracking-[0.2em] text-gold">
            Témoignages publics
          </p>
          <h1 className="mt-1.5 font-display text-3xl sm:text-4xl font-normal tracking-tight text-umber">
            Avis clients
          </h1>
          <p className="mt-1 text-sm text-stone">
            Ajoutez de nouveaux témoignages et ajustez l'ordre d'affichage sur le site.
          </p>
        </div>

        <span className="font-mono text-xs tabular-nums text-stone">
          {reviews.length} avis publié{reviews.length > 1 ? "s" : ""}
        </span>
      </div>

      {/* Add Form */}
      <form
        onSubmit={handleAddReview}
        className="rounded-sm border border-rule bg-white overflow-hidden"
      >
        <div className="flex items-center gap-3 border-b border-rule bg-ivory-soft px-6 py-4">
          <div className="h-9 w-9 rounded-sm bg-cream border border-gold-border/60 text-gold flex items-center justify-center shrink-0">
            <Plus size={17} />
          </div>
          <div>
            <h2 className="font-display text-xl font-normal text-umber leading-tight">
              Ajouter un avis
            </h2>
            <p className="text-xs text-stone">
              L'avis sera immédiatement publié sur la page d'accueil et la page avis.
            </p>
          </div>
        </div>

        <div className="p-6 space-y-5">
          <div className="grid grid-cols-1 md:grid-cols-12 gap-4">
            <div className="md:col-span-6">
              <label className="mb-1.5 block text-[11px] font-semibold uppercase tracking-[0.14em] text-taupe">
                Nom du client
              </label>
              <div className="relative">
                <User
                  size={15}
                  className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-stone-light"
                />
                <input
                  name="name"
                  type="text"
                  value={form.name}
                  onChange={handleChange}
                  placeholder="ex: Laurent M."
                  className="h-10 w-full rounded-sm border border-rule-strong bg-ivory-soft pl-10 pr-3 text-sm text-umber outline-none transition placeholder:text-stone-light/80 focus:border-gold focus:bg-white"
                />
              </div>
            </div>

            <div className="md:col-span-3">
              <label className="mb-1.5 block text-[11px] font-semibold uppercase tracking-[0.14em] text-taupe">
                Note / 5
              </label>
              <div className="relative">
                <Star
                  size={15}
                  className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-gold"
                />
                <input
                  name="rating"
                  type="number"
                  min="0"
                  max="5"
                  step="0.1"
                  value={form.rating}
                  onChange={handleChange}
                  placeholder="5"
                  className="h-10 w-full rounded-sm border border-rule-strong bg-ivory-soft pl-10 pr-3 text-sm tabular-nums text-umber outline-none transition placeholder:text-stone-light/80 focus:border-gold focus:bg-white"
                />
              </div>
            </div>

            <div className="md:col-span-3">
              <label className="mb-1.5 block text-[11px] font-semibold uppercase tracking-[0.14em] text-taupe">
                Position
              </label>
              <input
                name="order"
                type="number"
                min="1"
                step="1"
                value={form.order}
                onChange={handleChange}
                placeholder="À la fin"
                className="h-10 w-full rounded-sm border border-rule-strong bg-ivory-soft px-3 text-sm tabular-nums text-umber outline-none transition placeholder:text-stone-light/80 focus:border-gold focus:bg-white"
              />
            </div>
          </div>

          <div>
            <label className="mb-1.5 block text-[11px] font-semibold uppercase tracking-[0.14em] text-taupe">
              Commentaire
            </label>
            <textarea
              name="description"
              value={form.description}
              onChange={handleChange}
              rows={3}
              placeholder="Écrivez ici le commentaire du client... (facultatif)"
              className="w-full resize-none rounded-sm border border-rule-strong bg-ivory-soft px-3.5 py-2.5 text-sm leading-relaxed text-umber outline-none transition placeholder:text-stone-light/80 focus:border-gold focus:bg-white"
            />
          </div>

          {message && (
            <div
              role="status"
              className={`flex items-center gap-2 rounded-sm border px-3.5 py-2.5 text-xs font-medium ${
                isSuccessMessage
                  ? "border-olive-border bg-olive-bg text-olive"
                  : "border-rust-border bg-rust-bg text-rust"
              }`}
            >
              {isSuccessMessage ? (
                <CheckCircle2 size={15} className="shrink-0" />
              ) : (
                <AlertCircle size={15} className="shrink-0" />
              )}
              <span>{message}</span>
            </div>
          )}

          <div className="flex justify-end pt-1">
            <button
              type="submit"
              disabled={saving}
              className="w-full sm:w-auto h-10 px-6 rounded-sm bg-umber text-ivory text-xs font-semibold uppercase tracking-[0.14em] inline-flex items-center justify-center gap-2 hover:bg-gold disabled:opacity-50 transition cursor-pointer whitespace-nowrap"
            >
              {saving ? (
                <Loader2 size={14} className="animate-spin" />
              ) : (
                <Save size={14} />
              )}
              <span>{saving ? "Enregistrement..." : "Ajouter l'avis"}</span>
            </button>
          </div>
        </div>
      </form>

      {/* Published Reviews List */}
      <section className="space-y-3">
        <div className="flex items-center justify-between">
          <h2 className="font-display text-2xl font-normal text-umber">
            Avis enregistrés
          </h2>
          <span className="font-mono text-xs tabular-nums text-stone-light">
            Ordre croissant
          </span>
        </div>

        {loading ? (
          <div className="flex min-h-[160px] items-center justify-center rounded-sm border border-rule bg-white">
            <Loader2 size={18} className="animate-spin text-gold" />
          </div>
        ) : reviews.length === 0 ? (
          <div className="rounded-sm border border-rule bg-white p-10 text-center">
            <p className="font-display text-xl text-umber">Aucun avis publié</p>
            <p className="mt-1 text-xs text-stone">
              Ajoutez un avis ci-dessus ou approuvez une demande depuis l'onglet Modération.
            </p>
          </div>
        ) : (
          <div className="rounded-sm border border-rule bg-white divide-y divide-rule">
            {reviews.map((review, index) => (
              <div
                key={
                  review.id || `${review.name}-${review.originalOrder}-${index}`
                }
                className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 p-5 hover:bg-ivory-soft/70 transition"
              >
                <div className="min-w-0 flex-1 space-y-1.5">
                  <div className="flex flex-wrap items-center gap-2.5">
                    <span className="font-mono text-[11px] tabular-nums text-gold font-medium">
                      {String(review.originalOrder).padStart(2, "0")}
                    </span>
                    <span className="font-semibold text-sm text-umber">
                      {review.name}
                    </span>
                    {renderStars(review.rating)}
                    <span className="font-mono text-xs tabular-nums text-stone-light">
                      {Math.min(5, Math.max(0, Number(review.rating) || 0))}/5
                    </span>
                  </div>

                  {review.description ? (
                    <p className="text-xs sm:text-sm leading-relaxed text-taupe">
                      {review.description}
                    </p>
                  ) : (
                    <p className="text-xs italic text-stone-light">
                      Aucun commentaire
                    </p>
                  )}
                </div>

                <div className="flex items-end gap-2 shrink-0">
                  <div className="flex flex-col">
                    <label className="text-[10px] uppercase tracking-[0.12em] text-stone mb-1">
                      Position
                    </label>
                    <input
                      type="number"
                      min="1"
                      step="1"
                      value={review.order}
                      onChange={(e) => handleOrderChange(index, e.target.value)}
                      className="w-16 h-9 px-2 rounded-sm border border-rule-strong bg-white outline-none font-mono text-xs text-center tabular-nums text-umber focus:border-gold"
                    />
                  </div>

                  <button
                    type="button"
                    onClick={() => handleSaveReview(review, index)}
                    disabled={savingReview[index]}
                    className="h-9 px-3.5 rounded-sm bg-umber text-ivory text-xs font-medium inline-flex items-center justify-center gap-1.5 hover:bg-gold disabled:opacity-50 transition cursor-pointer whitespace-nowrap"
                    title="Enregistrer cette position"
                  >
                    {savingReview[index] ? (
                      <Loader2 size={13} className="animate-spin" />
                    ) : (
                      <Save size={13} />
                    )}
                    <span>{savingReview[index] ? "..." : "Déplacer"}</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => handleDelete(review, index)}
                    disabled={deletingReview[index]}
                    className="h-9 w-9 rounded-sm border border-rule text-stone hover:text-rust hover:border-rust-border hover:bg-rust-bg disabled:opacity-50 transition flex items-center justify-center cursor-pointer"
                    title="Supprimer cet avis"
                    aria-label={`Supprimer l'avis de ${review.name}`}
                  >
                    {deletingReview[index] ? (
                      <Loader2 size={14} className="animate-spin" />
                    ) : (
                      <Trash2 size={14} />
                    )}
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </section>
    </div>
  );
}