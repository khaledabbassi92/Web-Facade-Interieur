import React, { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { ArrowUpRight, Mail, MapPin, Phone } from "lucide-react";

const SERVICE_LINKS = [
  { label: "Isolation des murs intérieurs", href: "/services#isolation-murs-interieurs" },
  { label: "Isolation thermique (ITI)", href: "/services#isolation-thermique" },
  { label: "Doublage & finitions intérieures", href: "/services#enduits-finitions" },
  { label: "Plafonds et rampants", href: "/services#reparation-supports" },
  { label: "Notre méthode", href: "/services#methode" },
];

const INFO_LINKS = [
  { label: "À propos du studio", href: "/informations#a-propos" },
  { label: "Garanties & décennale", href: "/informations#garanties" },
  { label: "Informations réglementaires", href: "/informations#reglementaire" },
  { label: "Réalisations", href: "/realisations" },
  { label: "Avis clients", href: "/reviews" },
];

export default function Footer() {
  const [textData, setTextData] = useState({
    phone: "",
    email: "",
    address: "",
  });

  useEffect(() => {
    let cancelled = false;
    fetch("/api/text", { cache: "no-store" })
      .then((res) => (res.ok ? res.json() : null))
      .then((result) => {
        if (cancelled || !result?.success || !result.data) return;
        setTextData({
          phone: typeof result.data.phone === "string" ? result.data.phone.trim() : "",
          email: typeof result.data.email === "string" ? result.data.email.trim() : "",
          address: typeof result.data.address === "string" ? result.data.address.trim() : "",
        });
      })
      .catch(() => {});
    return () => {
      cancelled = true;
    };
  }, []);

  const phoneHref = textData.phone ? `tel:${textData.phone.replace(/[^\d+]/g, "")}` : null;
  const mailtoHref = textData.email ? `mailto:${textData.email.trim()}` : null;
  const gmailHref = textData.email
    ? `https://mail.google.com/mail/?view=cm&fs=1&to=${encodeURIComponent(textData.email.trim())}`
    : null;

  return (
    <footer className="bg-umber text-ivory">
      <div className="mx-auto max-w-[1380px] px-5 sm:px-8 lg:px-12">
        {/* Top quiet editorial invitation */}
        <div className="flex flex-col justify-between gap-6 border-b border-ivory/12 py-12 md:flex-row md:items-end lg:py-14">
          <div className="max-w-xl">
            <p className="text-xs font-medium tracking-[0.06em] text-gold-bright">
              Entreprise assurée · Garantie décennale · Île-de-France
            </p>
            <h2 className="mt-3 font-display text-3xl font-bold leading-tight tracking-[-0.025em] text-white sm:text-4xl">
              Besoin d&rsquo;un devis clair pour vos travaux ?
            </h2>
          </div>

          <Link
            to="/contact#coordonnees"
            className="group inline-flex w-fit items-center gap-2.5 rounded-sm bg-gold-bright px-6 py-3 text-sm font-bold text-umber transition-colors hover:bg-white whitespace-nowrap shrink-0"
          >
            <span>Demander un devis gratuit</span>
            <ArrowUpRight size={16} strokeWidth={2.2} className="transition-transform group-hover:-translate-y-0.5 group-hover:translate-x-0.5" />
          </Link>
        </div>

        {/* Main Columns */}
        <div className="grid grid-cols-1 gap-10 py-14 md:grid-cols-2 lg:grid-cols-12 lg:gap-12">
          {/* Brand Column */}
          <div className="lg:col-span-4">
            <Link
              to="/"
              onClick={() => window.scrollTo({ top: 0, behavior: "smooth" })}
              className="inline-flex flex-col leading-none transition-opacity hover:opacity-85"
            >
              <span className="font-display text-4xl font-extrabold tracking-[0.04em] text-ivory">
                MIRA
              </span>
              <span className="mt-1.5 text-[11px] font-semibold uppercase tracking-[0.18em] text-gold-bright">
                Rénovation Intérieure
              </span>
            </Link>
            <p className="mt-5 max-w-sm text-sm leading-7 text-ivory/70">
              Visite technique sur place, devis détaillé poste par poste et suivi direct du chantier jusqu&rsquo;à la réception finale.
            </p>

            {textData.address && (
              <div className="mt-6 flex items-start gap-2.5 text-sm text-ivory/70">
                <MapPin size={15} strokeWidth={1.6} className="mt-1 shrink-0 text-gold-bright" />
                <span className="whitespace-pre-line">{textData.address}</span>
              </div>
            )}
          </div>

          {/* Services Column */}
          <div className="lg:col-span-3">
            <h3 className="text-xs font-semibold tracking-[0.08em] text-gold-bright">
              Prestations
            </h3>
            <ul className="mt-5 space-y-3">
              {SERVICE_LINKS.map((item) => (
                <li key={item.href}>
                  <Link
                    to={item.href}
                    className="text-sm text-ivory/70 transition-colors hover:text-ivory"
                  >
                    {item.label}
                  </Link>
                </li>
              ))}
            </ul>
          </div>

          {/* Navigation Column */}
          <div className="lg:col-span-2">
            <h3 className="text-xs font-semibold tracking-[0.08em] text-gold-bright">
              L&rsquo;entreprise
            </h3>
            <ul className="mt-5 space-y-3">
              {INFO_LINKS.map((item) => (
                <li key={item.href}>
                  <Link
                    to={item.href}
                    onClick={() => window.scrollTo({ top: 0, behavior: "smooth" })}
                    className="text-sm text-ivory/70 transition-colors hover:text-ivory"
                  >
                    {item.label}
                  </Link>
                </li>
              ))}
            </ul>
          </div>

          {/* Contact Column */}
          <div className="lg:col-span-3">
            <h3 className="text-xs font-semibold tracking-[0.08em] text-gold-bright">
              Contact direct
            </h3>
            <div className="mt-5 space-y-3.5">
              {textData.phone && phoneHref && (
                <a
                  href={phoneHref}
                  className="flex items-center gap-3 text-sm text-ivory/85 transition-colors hover:text-gold-bright tabular-nums"
                >
                  <Phone size={15} strokeWidth={1.6} className="shrink-0 text-gold-bright" />
                  <span>{textData.phone}</span>
                </a>
              )}
              {textData.email && mailtoHref && (
                <a
                  href={mailtoHref}
                  className="flex items-center gap-3 text-sm text-ivory/85 transition-colors hover:text-gold-bright break-all"
                >
                  <Mail size={15} strokeWidth={1.6} className="shrink-0 text-gold-bright" />
                  <span>{textData.email}</span>
                </a>
              )}
              {gmailHref && (
                <a
                  href={gmailHref}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="ml-7 inline-block text-xs text-ivory/60 underline underline-offset-4 transition-colors hover:text-gold-bright"
                >
                  Ouvrir dans Gmail
                </a>
              )}
              <div className="pt-2 text-xs leading-relaxed text-ivory/50">
                Lundi – Vendredi : 8h00 – 19h00
                <br />
                Réponse sous 24h ouvrées
              </div>
            </div>
          </div>
        </div>

        {/* Bottom Legal Bar */}
        <div className="flex flex-col gap-3 border-t border-ivory/12 py-6 text-xs text-ivory/50 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
            <span>© 2026 Mira Rénovation Intérieure</span>
            <span aria-hidden="true">·</span>
            <span>RCS Créteil 928 791 672</span>
          </div>
          <div className="flex items-center gap-5">
            <Link to="/informations#reglementaire" className="transition-colors hover:text-ivory">
              Informations légales
            </Link>
            <Link to="/admin/login" className="transition-colors hover:text-ivory">
              Espace admin
            </Link>
          </div>
        </div>
      </div>
    </footer>
  );
}
