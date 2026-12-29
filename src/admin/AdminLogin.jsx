import React, { useEffect, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import {
  AlertCircle,
  ArrowLeft,
  ArrowRight,
  Loader2,
  Lock,
  ShieldCheck,
  User,
} from "lucide-react";
import { getAdminHeaders, parseJsonResponse, setAdminSession } from "../shared/adminApi";

export default function AdminLogin({ onLoginSuccess }) {
  const navigate = useNavigate();

  const [name, setName] = useState("");
  const [password, setPassword] = useState("");
  const [errorMessage, setErrorMessage] = useState("");
  const [isLoading, setIsLoading] = useState(false);

  useEffect(() => {
    let cancelled = false;
    fetch("/api/admin/verify", {
      method: "GET",
      headers: getAdminHeaders(),
      credentials: "same-origin",
      cache: "no-store",
    })
      .then(async (res) => {
        const data = await parseJsonResponse(res);
        if (!cancelled && res.ok && data?.success) {
          setAdminSession(null, data.name || "Administrateur", true);
          navigate("/admin/dashboard", { replace: true });
        }
      })
      .catch(() => {
        // Stay on login form on transient network errors
      });
    return () => {
      cancelled = true;
    };
  }, [navigate]);

  const handleSubmit = async (e) => {
    e.preventDefault();

    const formData = new FormData(e.currentTarget);
    const cleanName = String(formData.get("username") || name || "").trim();
    const cleanPassword = String(formData.get("password") || password || "").trim();

    if (!cleanName || !cleanPassword) {
      setErrorMessage("Veuillez renseigner votre identifiant et votre mot de passe.");
      return;
    }

    setIsLoading(true);
    setErrorMessage("");

    try {
      const response = await fetch("/api/admin/login", {
        method: "POST",
        credentials: "same-origin",
        headers: {
          "Content-Type": "application/json",
          "X-Requested-With": "XMLHttpRequest",
        },
        body: JSON.stringify({
          name: cleanName,
          password: cleanPassword,
        }),
      });

      const data = await parseJsonResponse(response);

      if (response.ok && data.success) {
        setAdminSession(data.token || null, data.name || cleanName, true);

        if (onLoginSuccess) {
          onLoginSuccess(data.token, data.name);
        }

        navigate("/admin/dashboard", { replace: true });
      } else {
        setErrorMessage(data.message || "Identifiants administrateur incorrects.");
      }
    } catch (error) {
      console.error("Erreur de connexion:", error);
      setErrorMessage("Impossible de contacter le serveur. Veuillez réessayer.");
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-ivory text-umber grid lg:grid-cols-12">
      {/* Left Editorial Brand Panel */}
      <aside className="hidden lg:flex lg:col-span-5 xl:col-span-6 relative flex-col justify-between bg-umber text-ivory p-12 xl:p-16 overflow-hidden">
        <div
          className="absolute inset-0 opacity-[0.06] pointer-events-none"
          style={{
            backgroundImage:
              "linear-gradient(to right, #E6AB12 1px, transparent 1px), linear-gradient(to bottom, #E6AB12 1px, transparent 1px)",
            backgroundSize: "56px 56px",
          }}
        />
        <div className="relative z-10 flex items-center justify-between">
          <Link to="/" className="group inline-flex items-baseline gap-2.5">
            <span className="font-display text-3xl font-medium tracking-[0.08em] text-ivory">
              MIRA
            </span>
            <span className="text-[11px] font-medium uppercase tracking-[0.18em] text-gold-bright">
              Rénovation Intérieure
            </span>
          </Link>
          <span className="font-mono text-[11px] uppercase tracking-[0.18em] text-ivory/50">
            Ivry-sur-Seine
          </span>
        </div>

        <div className="relative z-10 max-w-md space-y-6">
          <div className="h-px w-12 bg-gold-bright/70" />
          <h2 className="font-display text-4xl xl:text-5xl font-normal leading-[1.08] tracking-tight text-ivory">
            Atelier de gestion éditoriale et de suivi.
          </h2>
          <p className="text-sm leading-relaxed text-ivory/65">
            Pilotez les réalisations, les visuels de la page d'accueil, vos
            coordonnées de contact et la modération des avis clients depuis un
            espace unifié.
          </p>
        </div>

        <div className="relative z-10 flex items-center gap-6 border-t border-ivory/10 pt-6 text-[11px] uppercase tracking-[0.16em] text-ivory/45">
          <span>Façades &amp; Intérieurs</span>
          <span aria-hidden="true" className="text-gold-bright/50">·</span>
          <span>RGE Qualibat</span>
          <span aria-hidden="true" className="text-gold-bright/50">·</span>
          <span>Île-de-France</span>
        </div>
      </aside>

      {/* Right Login Surface */}
      <main className="lg:col-span-7 xl:col-span-6 flex flex-col justify-between p-6 sm:p-10 lg:p-14 bg-ivory">
        <div className="flex items-center justify-between">
          <Link
            to="/"
            className="inline-flex items-center gap-2 text-xs font-medium text-stone hover:text-umber transition"
          >
            <ArrowLeft size={14} />
            <span>Retour au site</span>
          </Link>
          <span className="lg:hidden font-display text-xl font-medium tracking-[0.08em] text-umber">
            MIRA <span className="text-[10px] font-sans uppercase tracking-[0.14em] text-gold">Rénovation Intérieure</span>
          </span>
        </div>

        <div className="mx-auto w-full max-w-md py-10">
          <div className="mb-8 space-y-2">
            <p className="text-[11px] font-semibold uppercase tracking-[0.2em] text-gold">
              Administration
            </p>
            <h1 className="font-display text-4xl font-normal tracking-tight text-umber">
              Espace administrateur
            </h1>
            <p className="text-sm text-stone">
              Identifiez-vous pour gérer les contenus et les avis clients.
            </p>
          </div>

          <div className="rounded-sm border border-rule bg-white p-7 sm:p-8 shadow-sm">
            <form onSubmit={handleSubmit} className="space-y-5">
              <div>
                <label
                  htmlFor="admin-username"
                  className="block text-[11px] font-semibold uppercase tracking-[0.14em] text-taupe mb-2"
                >
                  Identifiant
                </label>
                <div className="relative">
                  <User
                    size={16}
                    className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-stone-light"
                  />
                  <input
                    id="admin-username"
                    name="username"
                    type="text"
                    value={name}
                    onChange={(e) => {
                      setName(e.target.value);
                      if (errorMessage) setErrorMessage("");
                    }}
                    placeholder="Votre identifiant"
                    disabled={isLoading}
                    autoComplete="username"
                    autoFocus
                    className="h-11 w-full rounded-sm border border-rule-strong bg-ivory-soft pl-10 pr-4 text-sm text-umber placeholder:text-stone-light/80 outline-none transition focus:border-gold focus:bg-white"
                  />
                </div>
              </div>

              <div>
                <label
                  htmlFor="admin-password"
                  className="block text-[11px] font-semibold uppercase tracking-[0.14em] text-taupe mb-2"
                >
                  Mot de passe
                </label>
                <div className="relative">
                  <Lock
                    size={16}
                    className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-stone-light"
                  />
                  <input
                    id="admin-password"
                    name="password"
                    type="password"
                    value={password}
                    onChange={(e) => {
                      setPassword(e.target.value);
                      if (errorMessage) setErrorMessage("");
                    }}
                    placeholder="••••••••••••"
                    disabled={isLoading}
                    autoComplete="current-password"
                    className="h-11 w-full rounded-sm border border-rule-strong bg-ivory-soft pl-10 pr-4 text-sm text-umber placeholder:text-stone-light/80 outline-none transition focus:border-gold focus:bg-white"
                  />
                </div>
              </div>

              {errorMessage && (
                <div
                  role="alert"
                  className="flex items-start gap-2.5 rounded-sm border border-rust-border bg-rust-bg px-3.5 py-3 text-xs font-medium text-rust"
                >
                  <AlertCircle size={15} className="shrink-0 mt-0.5" />
                  <span>{errorMessage}</span>
                </div>
              )}

              <button
                type="submit"
                disabled={isLoading}
                className="h-11 w-full rounded-sm bg-umber text-ivory text-xs font-semibold uppercase tracking-[0.14em] flex items-center justify-center gap-2 transition hover:bg-gold disabled:opacity-45 disabled:cursor-not-allowed cursor-pointer mt-1"
              >
                {isLoading ? (
                  <>
                    <Loader2 size={15} className="animate-spin" />
                    <span>Vérification...</span>
                  </>
                ) : (
                  <>
                    <span>Se connecter</span>
                    <ArrowRight size={15} />
                  </>
                )}
              </button>
            </form>

            <div className="mt-6 pt-5 border-t border-rule flex items-center gap-2 text-xs text-stone">
              <ShieldCheck size={14} className="text-gold shrink-0" />
              <span>Accès réservé à l'administration Mira Rénovation Intérieure</span>
            </div>
          </div>
        </div>

        <p className="text-[11px] text-stone-light text-center lg:text-left">
          © {new Date().getFullYear()} Mira Rénovation Intérieure · Console de gestion
        </p>
      </main>
    </div>
  );
}