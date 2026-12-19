import React, { useEffect, useState } from "react";
import {
  AlertCircle,
  CheckCircle2,
  Loader2,
  Mail,
  MapPin,
  Phone,
  Save,
} from "lucide-react";
import {
  clearAdminSession,
  getAdminHeaders,
  getAdminToken,
  parseJsonResponse,
} from "../../shared/adminApi";

const API_URL = "/api/text";

export default function CompanyInfoEditor() {
  const [phone, setPhone] = useState("");
  const [email, setEmail] = useState("");
  const [address, setAddress] = useState("");

  const [saved, setSaved] = useState(false);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    const loadCompanyInfo = async () => {
      try {
        setLoading(true);
        setError("");

        const response = await fetch(API_URL);
        const result = await parseJsonResponse(response);

        if (!response.ok || !result.success) {
          throw new Error(
            result.message || "Impossible de récupérer les informations."
          );
        }

        setPhone(result.data?.phone || "");
        setEmail(result.data?.email || "");
        setAddress(result.data?.address || "");
      } catch (err) {
        console.error("Company info load error:", err);
        setError(
          err.message || "Impossible de charger les informations de l'entreprise."
        );
      } finally {
        setLoading(false);
      }
    };

    loadCompanyInfo();
  }, []);

  const handleSave = async (e) => {
    if (e) e.preventDefault();
    try {
      setError("");
      setSaved(false);

      const token = getAdminToken();
      if (!token) {
        setError("Session administrateur introuvable. Veuillez vous reconnecter.");
        return;
      }

      setSaving(true);

      const response = await fetch(API_URL, {
        method: "PUT",
        headers: {
          "Content-Type": "application/json",
          ...getAdminHeaders(),
        },
        body: JSON.stringify({
          phone,
          email,
          address,
        }),
      });

      const result = await parseJsonResponse(response);

      if (response.status === 401) {
        clearAdminSession();
        throw new Error(
          "Session administrateur invalide. Veuillez vous reconnecter."
        );
      }

      if (!response.ok || !result.success) {
        throw new Error(
          result.message || "Impossible de mettre à jour les informations."
        );
      }

      setPhone(result.data?.phone || "");
      setEmail(result.data?.email || "");
      setAddress(result.data?.address || "");
      setSaved(true);

      setTimeout(() => {
        setSaved(false);
      }, 3000);
    } catch (err) {
      console.error("Company info save error:", err);
      setError(err.message || "Impossible de mettre à jour les informations.");
    } finally {
      setSaving(false);
    }
  };

  if (loading) {
    return (
      <div className="flex min-h-[320px] items-center justify-center rounded-sm border border-rule bg-white">
        <div className="flex items-center gap-2.5 text-sm text-stone">
          <Loader2 size={17} className="animate-spin text-gold" />
          <span>Chargement des coordonnées...</span>
        </div>
      </div>
    );
  }

  return (
    <div className="max-w-5xl space-y-8">
      {/* Header */}
      <div className="border-b border-rule pb-6">
        <p className="text-[11px] font-semibold uppercase tracking-[0.2em] text-gold">
          Contenu du site
        </p>
        <h1 className="mt-1.5 font-display text-3xl sm:text-4xl font-normal tracking-tight text-umber">
          Informations de l'entreprise
        </h1>
        <p className="mt-1 max-w-2xl text-sm text-stone">
          Modifiez les coordonnées affichées dans l'en-tête mobile, le pied de page
          et la page contact.
        </p>
      </div>

      {/* Form Grid */}
      <div className="grid lg:grid-cols-12 gap-6 items-start">
        <form
          onSubmit={handleSave}
          className="lg:col-span-7 rounded-sm border border-rule bg-white overflow-hidden"
        >
          <div className="border-b border-rule px-6 py-4 bg-ivory-soft">
            <h2 className="font-display text-2xl font-normal text-umber">
              Coordonnées officielles
            </h2>
            <p className="mt-0.5 text-xs text-stone">
              Toute modification est immédiatement visible sur le site public.
            </p>
          </div>

          <div className="space-y-5 p-6">
            <div>
              <label
                htmlFor="phone"
                className="mb-2 block text-[11px] font-semibold uppercase tracking-[0.14em] text-taupe"
              >
                Téléphone
              </label>
              <div className="relative">
                <Phone
                  size={16}
                  strokeWidth={1.7}
                  className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-stone-light"
                />
                <input
                  id="phone"
                  type="tel"
                  value={phone}
                  onChange={(e) => {
                    setPhone(e.target.value);
                    if (saved) setSaved(false);
                  }}
                  placeholder="01 84 20 05 17"
                  className="h-11 w-full rounded-sm border border-rule-strong bg-ivory-soft pl-10 pr-4 text-sm text-umber outline-none transition placeholder:text-stone-light/80 focus:border-gold focus:bg-white tabular-nums"
                />
              </div>
              <p className="mt-1.5 text-xs text-stone-light">
                Numéro affiché sur le site et utilisé pour les liens d'appel.
              </p>
            </div>

            <div>
              <label
                htmlFor="email"
                className="mb-2 block text-[11px] font-semibold uppercase tracking-[0.14em] text-taupe"
              >
                Adresse e-mail
              </label>
              <div className="relative">
                <Mail
                  size={16}
                  strokeWidth={1.7}
                  className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-stone-light"
                />
                <input
                  id="email"
                  type="email"
                  value={email}
                  onChange={(e) => {
                    setEmail(e.target.value);
                    if (saved) setSaved(false);
                  }}
                  placeholder="contact@entreprise.fr"
                  className="h-11 w-full rounded-sm border border-rule-strong bg-ivory-soft pl-10 pr-4 text-sm text-umber outline-none transition placeholder:text-stone-light/80 focus:border-gold focus:bg-white"
                />
              </div>
              <p className="mt-1.5 text-xs text-stone-light">
                Adresse utilisée pour les demandes de devis et de contact.
              </p>
            </div>

            <div>
              <label
                htmlFor="address"
                className="mb-2 block text-[11px] font-semibold uppercase tracking-[0.14em] text-taupe"
              >
                Adresse postale
              </label>
              <div className="relative">
                <MapPin
                  size={16}
                  strokeWidth={1.7}
                  className="pointer-events-none absolute left-3.5 top-3.5 text-stone-light"
                />
                <textarea
                  id="address"
                  value={address}
                  onChange={(e) => {
                    setAddress(e.target.value);
                    if (saved) setSaved(false);
                  }}
                  placeholder="31 Rue Michelet, 94200 Ivry-sur-Seine"
                  rows={3}
                  className="w-full resize-none rounded-sm border border-rule-strong bg-ivory-soft py-3 pl-10 pr-4 text-sm leading-relaxed text-umber outline-none transition placeholder:text-stone-light/80 focus:border-gold focus:bg-white"
                />
              </div>
              <p className="mt-1.5 text-xs text-stone-light">
                Adresse affichée dans la rubrique contact et les mentions du pied de page.
              </p>
            </div>
          </div>

          <div className="flex flex-col gap-3 border-t border-rule bg-ivory-soft px-6 py-4 sm:flex-row sm:items-center sm:justify-between">
            <div className="min-h-5">
              {saved && (
                <div className="inline-flex items-center gap-2 text-xs font-medium text-olive">
                  <CheckCircle2 size={15} />
                  <span>Modifications enregistrées</span>
                </div>
              )}
              {error && (
                <div className="inline-flex items-center gap-2 text-xs font-medium text-rust">
                  <AlertCircle size={15} className="shrink-0" />
                  <span>{error}</span>
                </div>
              )}
            </div>

            <button
              type="submit"
              disabled={saving}
              className="inline-flex h-10 items-center justify-center gap-2 rounded-sm bg-umber px-6 text-xs font-semibold uppercase tracking-[0.14em] text-ivory transition hover:bg-gold disabled:cursor-not-allowed disabled:opacity-55 cursor-pointer whitespace-nowrap"
            >
              {saving ? (
                <Loader2 size={14} className="animate-spin" />
              ) : (
                <Save size={14} />
              )}
              <span>{saving ? "Enregistrement..." : "Enregistrer"}</span>
            </button>
          </div>
        </form>

        {/* Live Preview */}
        <aside className="lg:col-span-5 rounded-sm border border-rule bg-cream/60 p-6 space-y-5">
          <div>
            <p className="text-[10px] font-semibold uppercase tracking-[0.2em] text-gold">
              Aperçu public
            </p>
            <h2 className="mt-1 font-display text-2xl font-normal text-umber">
              Coordonnées affichées
            </h2>
          </div>

          <dl className="divide-y divide-rule-strong/50">
            <div className="py-4 first:pt-1">
              <dt className="flex items-center gap-2 text-[11px] font-semibold uppercase tracking-[0.14em] text-stone">
                <Phone size={13} className="text-gold" />
                <span>Téléphone</span>
              </dt>
              <dd className="mt-1.5 font-display text-xl text-umber tabular-nums break-words">
                {phone || "—"}
              </dd>
            </div>

            <div className="py-4">
              <dt className="flex items-center gap-2 text-[11px] font-semibold uppercase tracking-[0.14em] text-stone">
                <Mail size={13} className="text-gold" />
                <span>E-mail</span>
              </dt>
              <dd className="mt-1.5 text-sm font-medium text-umber break-words">
                {email || "—"}
              </dd>
            </div>

            <div className="py-4 last:pb-1">
              <dt className="flex items-center gap-2 text-[11px] font-semibold uppercase tracking-[0.14em] text-stone">
                <MapPin size={13} className="text-gold" />
                <span>Adresse</span>
              </dt>
              <dd className="mt-1.5 text-sm leading-relaxed text-umber whitespace-pre-line break-words">
                {address || "—"}
              </dd>
            </div>
          </dl>
        </aside>
      </div>
    </div>
  );
}