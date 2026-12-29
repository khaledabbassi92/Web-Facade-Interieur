import React, { useEffect, useState } from "react";
import { Link, useLocation } from "react-router-dom";
import { AnimatePresence, motion } from "motion/react";
import {
  ArrowUpRight,
  Check,
  Clock,
  Copy,
  Mail,
  MapPin,
  Phone,
  ShieldCheck,
} from "lucide-react";

const ROW_ANIM = {
  hidden: { opacity: 0, y: 14 },
  visible: (i) => ({
    opacity: 1,
    y: 0,
    transition: { duration: 0.4, delay: 0.08 + i * 0.08, ease: [0.16, 1, 0.3, 1] },
  }),
};

export default function Contact() {
  const location = useLocation();
  const [textData, setTextData] = useState({
    phone: "",
    email: "",
    address: "",
  });
  const [copiedField, setCopiedField] = useState(null);
  const [emailFeedback, setEmailFeedback] = useState(false);
  const [highlighted, setHighlighted] = useState(false);

  useEffect(() => {
    fetch("/api/text")
      .then((res) => (res.ok ? res.json() : null))
      .then((result) => {
        if (result?.success && result.data) {
          setTextData({
            phone: result.data.phone || "",
            email: result.data.email || "",
            address: result.data.address || "",
          });
        }
      })
      .catch(() => {});
  }, []);

  // Gentle arrival highlight when jumping directly to #coordonnees
  useEffect(() => {
    if (location.hash === "#coordonnees") {
      setHighlighted(true);
      const timer = window.setTimeout(() => setHighlighted(false), 1600);
      return () => window.clearTimeout(timer);
    }
  }, [location.hash, location.key]);

  const fallbackCopy = (text) => {
    try {
      const textarea = document.createElement("textarea");
      textarea.value = text;
      textarea.setAttribute("readonly", "");
      textarea.style.position = "fixed";
      textarea.style.opacity = "0";
      document.body.appendChild(textarea);
      textarea.select();
      const ok = document.execCommand("copy");
      document.body.removeChild(textarea);
      return ok;
    } catch {
      return false;
    }
  };

  const copyValue = (field, value) => {
    if (!value) return;
    const markCopied = () => {
      setCopiedField(field);
      window.setTimeout(() => setCopiedField(null), 2000);
    };
    if (navigator.clipboard?.writeText) {
      navigator.clipboard
        .writeText(value)
        .then(markCopied)
        .catch(() => {
          if (fallbackCopy(value)) markCopied();
        });
    } else if (fallbackCopy(value)) {
      markCopied();
    }
  };

  const handleEmailClick = (e) => {
    if (e) e.preventDefault();
    if (!textData.email) return;
    copyValue("email", textData.email.trim());
    setEmailFeedback(true);
  };

  const cleanEmail = textData.email.trim();
  const phoneHref = textData.phone ? `tel:${textData.phone.replace(/[^\d+]/g, "")}` : null;
  const emailSubject = encodeURIComponent("Demande de devis - Mira Rénovation Intérieure");
  const mailtoHref = cleanEmail ? `mailto:${cleanEmail}?subject=${emailSubject}` : null;
  const gmailHref = cleanEmail
    ? `https://mail.google.com/mail/?view=cm&fs=1&to=${encodeURIComponent(cleanEmail)}&su=${emailSubject}`
    : null;
  const outlookHref = cleanEmail
    ? `https://outlook.live.com/mail/0/deeplink/compose?to=${encodeURIComponent(cleanEmail)}&subject=${emailSubject}`
    : null;

  return (
    <div className="overflow-x-hidden bg-ivory text-umber">
      {/* Header */}
      <section className="border-b border-rule bg-ivory-soft px-5 pb-14 pt-12 sm:px-8 sm:pb-16 sm:pt-16 lg:px-12">
        <div className="mx-auto max-w-[1380px]">
          <p className="inline-flex items-center gap-2.5 text-[11px] font-semibold uppercase tracking-[0.18em] text-gold">
            <span className="h-[2px] w-6 bg-gold-bright" aria-hidden="true" />
            Contact &amp; devis
          </p>
          <h1 className="mt-4 max-w-3xl font-display text-[clamp(2.4rem,5.2vw,4.4rem)] font-bold leading-[1.03] tracking-[-0.03em] text-umber">
            Contactez-nous pour{" "}
            <span className="text-gold">votre devis gratuit.</span>
          </h1>
          <p className="mt-5 max-w-2xl text-[15.5px] leading-relaxed text-taupe">
            Appelez-nous ou écrivez-nous directement pour planifier une visite technique sur place et recevoir un devis écrit détaillé sous 48h ouvrées après relevé.
          </p>
        </div>
      </section>

      {/* Main Contact Split — Direct Anchor Target */}
      <section
        id="coordonnees"
        className="scroll-mt-24 bg-white px-5 py-16 sm:px-8 sm:py-20 lg:px-12 lg:py-24"
      >
        <div className="mx-auto grid max-w-[1380px] gap-12 lg:grid-cols-12 lg:gap-16">
          {/* Contact Ledger */}
          <div
            className={`divide-y divide-rule border-y transition-colors duration-700 lg:col-span-7 ${
              highlighted ? "border-gold-bright" : "border-rule"
            }`}
          >
            {/* Phone */}
            <motion.div
              custom={0}
              initial="hidden"
              animate="visible"
              variants={ROW_ANIM}
              className="group flex flex-col justify-between gap-4 py-8 transition-colors sm:flex-row sm:items-center sm:px-3 hover:bg-ivory-soft/60"
            >
              <div className="flex items-start gap-4">
                <span className="mt-1 flex h-10 w-10 shrink-0 items-center justify-center rounded-sm bg-gold-soft text-gold transition-colors group-hover:bg-gold-bright group-hover:text-umber">
                  <Phone size={18} strokeWidth={1.8} />
                </span>
                <div>
                  <p className="text-[11px] font-semibold uppercase tracking-[0.14em] text-stone">
                    Ligne directe
                  </p>
                  {phoneHref ? (
                    <a
                      href={phoneHref}
                      className="mt-1.5 block font-display text-3xl font-bold tabular-nums tracking-[-0.02em] text-umber transition-colors hover:text-gold"
                    >
                      {textData.phone}
                    </a>
                  ) : (
                    <p className="mt-1.5 font-display text-3xl font-bold text-umber">—</p>
                  )}
                  <p className="mt-1 text-xs text-stone">Lundi – Vendredi : 8h00 – 19h00</p>
                </div>
              </div>

              {textData.phone && (
                <button
                  type="button"
                  onClick={() => copyValue("phone", textData.phone)}
                  className={`inline-flex h-9 w-fit min-w-[96px] items-center justify-center gap-1.5 rounded-sm border px-3.5 text-xs font-semibold transition-all cursor-pointer ${
                    copiedField === "phone"
                      ? "border-gold-bright bg-gold-soft text-umber"
                      : "border-rule-strong bg-white text-taupe hover:border-umber hover:text-umber"
                  }`}
                >
                  <AnimatePresence mode="wait" initial={false}>
                    <motion.span
                      key={copiedField === "phone" ? "copied" : "copy"}
                      initial={{ opacity: 0, y: 4 }}
                      animate={{ opacity: 1, y: 0 }}
                      exit={{ opacity: 0, y: -4 }}
                      transition={{ duration: 0.14 }}
                      className="inline-flex items-center gap-1.5"
                    >
                      {copiedField === "phone" ? (
                        <>
                          <Check size={13} strokeWidth={2.4} className="text-gold" />
                          <span>Copié</span>
                        </>
                      ) : (
                        <>
                          <Copy size={13} />
                          <span>Copier</span>
                        </>
                      )}
                    </motion.span>
                  </AnimatePresence>
                </button>
              )}
            </motion.div>

            {/* Email */}
            <motion.div
              custom={1}
              initial="hidden"
              animate="visible"
              variants={ROW_ANIM}
              className="group flex flex-col justify-between gap-4 py-8 transition-colors sm:flex-row sm:items-center sm:px-3 hover:bg-ivory-soft/60"
            >
              <div className="flex min-w-0 items-start gap-4">
                <span className="mt-1 flex h-10 w-10 shrink-0 items-center justify-center rounded-sm bg-gold-soft text-gold transition-colors group-hover:bg-gold-bright group-hover:text-umber">
                  <Mail size={18} strokeWidth={1.8} />
                </span>
                <div className="min-w-0">
                  <p className="text-[11px] font-semibold uppercase tracking-[0.14em] text-stone">
                    Courrier électronique
                  </p>
                  {cleanEmail ? (
                    <button
                      type="button"
                      onClick={handleEmailClick}
                      className="mt-1.5 block break-all text-left font-display text-2xl font-bold tracking-[-0.02em] text-umber transition-colors hover:text-gold sm:text-3xl cursor-pointer"
                    >
                      {textData.email}
                    </button>
                  ) : (
                    <p className="mt-1.5 font-display text-3xl font-bold text-umber">—</p>
                  )}
                  <p className="mt-1 text-xs text-stone">Réponse sous 24h ouvrées</p>
                </div>
              </div>

              {textData.email && (
                <button
                  type="button"
                  onClick={() => copyValue("email", textData.email)}
                  className={`inline-flex h-9 w-fit min-w-[96px] shrink-0 items-center justify-center gap-1.5 rounded-sm border px-3.5 text-xs font-semibold transition-all cursor-pointer ${
                    copiedField === "email"
                      ? "border-gold-bright bg-gold-soft text-umber"
                      : "border-rule-strong bg-white text-taupe hover:border-umber hover:text-umber"
                  }`}
                >
                  <AnimatePresence mode="wait" initial={false}>
                    <motion.span
                      key={copiedField === "email" ? "copied" : "copy"}
                      initial={{ opacity: 0, y: 4 }}
                      animate={{ opacity: 1, y: 0 }}
                      exit={{ opacity: 0, y: -4 }}
                      transition={{ duration: 0.14 }}
                      className="inline-flex items-center gap-1.5"
                    >
                      {copiedField === "email" ? (
                        <>
                          <Check size={13} strokeWidth={2.4} className="text-gold" />
                          <span>Copié</span>
                        </>
                      ) : (
                        <>
                          <Copy size={13} />
                          <span>Copier</span>
                        </>
                      )}
                    </motion.span>
                  </AnimatePresence>
                </button>
              )}
            </motion.div>

            {/* Address */}
            <motion.div
              custom={2}
              initial="hidden"
              animate="visible"
              variants={ROW_ANIM}
              className="group flex flex-col justify-between gap-4 py-8 transition-colors sm:flex-row sm:items-center sm:px-3 hover:bg-ivory-soft/60"
            >
              <div className="flex items-start gap-4">
                <span className="mt-1 flex h-10 w-10 shrink-0 items-center justify-center rounded-sm bg-gold-soft text-gold transition-colors group-hover:bg-gold-bright group-hover:text-umber">
                  <MapPin size={18} strokeWidth={1.8} />
                </span>
                <div>
                  <p className="text-[11px] font-semibold uppercase tracking-[0.14em] text-stone">
                    Siège social
                  </p>
                  <p className="mt-1.5 whitespace-pre-line font-display text-2xl font-bold tracking-[-0.02em] text-umber sm:text-3xl">
                    {textData.address || "—"}
                  </p>
                  <p className="mt-1 text-xs text-stone">Intervention en Île-de-France</p>
                </div>
              </div>

              {textData.address && (
                <button
                  type="button"
                  onClick={() => copyValue("address", textData.address)}
                  className={`inline-flex h-9 w-fit min-w-[96px] shrink-0 items-center justify-center gap-1.5 rounded-sm border px-3.5 text-xs font-semibold transition-all cursor-pointer ${
                    copiedField === "address"
                      ? "border-gold-bright bg-gold-soft text-umber"
                      : "border-rule-strong bg-white text-taupe hover:border-umber hover:text-umber"
                  }`}
                >
                  <AnimatePresence mode="wait" initial={false}>
                    <motion.span
                      key={copiedField === "address" ? "copied" : "copy"}
                      initial={{ opacity: 0, y: 4 }}
                      animate={{ opacity: 1, y: 0 }}
                      exit={{ opacity: 0, y: -4 }}
                      transition={{ duration: 0.14 }}
                      className="inline-flex items-center gap-1.5"
                    >
                      {copiedField === "address" ? (
                        <>
                          <Check size={13} strokeWidth={2.4} className="text-gold" />
                          <span>Copié</span>
                        </>
                      ) : (
                        <>
                          <Copy size={13} />
                          <span>Copier</span>
                        </>
                      )}
                    </motion.span>
                  </AnimatePresence>
                </button>
              )}
            </motion.div>
          </div>

          {/* Right Summary Card */}
          <motion.div
            initial={{ opacity: 0, y: 16 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.45, delay: 0.16, ease: [0.16, 1, 0.3, 1] }}
            className="lg:col-span-5"
          >
            <div className="rounded-sm border border-rule bg-cream/75 p-7 shadow-card sm:p-9">
              <p className="inline-flex items-center gap-2 text-[11px] font-semibold uppercase tracking-[0.16em] text-gold">
                <span className="h-[2px] w-5 bg-gold-bright" aria-hidden="true" />
                Accompagnement de proximité
              </p>
              <h2 className="mt-3 font-display text-3xl font-bold leading-tight tracking-[-0.02em] text-umber">
                Visite sur place &amp; devis sans engagement.
              </h2>
              <p className="mt-4 text-sm leading-relaxed text-taupe">
                Nous contrôlons les supports existants, prenons les mesures nécessaires et vous remettons un devis précis détaillant matériaux, étapes et délais.
              </p>

              <div className="mt-7 space-y-3 border-t border-rule-strong/60 pt-6 text-xs font-medium text-umber">
                <div className="flex items-center gap-2.5">
                  <Clock size={14} className="shrink-0 text-gold" />
                  <span>Disponibilité : Lun – Ven, 8h00 – 19h00</span>
                </div>
                <div className="flex items-center gap-2.5">
                  <ShieldCheck size={14} className="shrink-0 text-gold" />
                  <span>Travaux couverts par garantie décennale</span>
                </div>
              </div>

              <div className="mt-8 flex flex-col gap-3">
                {phoneHref && (
                  <a
                    href={phoneHref}
                    className="inline-flex h-12 items-center justify-center gap-2 rounded-sm bg-umber text-sm font-semibold text-ivory transition-colors hover:bg-gold-bright hover:text-umber"
                  >
                    <span>Appeler directement</span>
                    <ArrowUpRight size={15} />
                  </a>
                )}
                {mailtoHref && (
                  <div>
                    <button
                      type="button"
                      onClick={() => {
                        if (!emailFeedback) copyValue("email", cleanEmail);
                        setEmailFeedback((prev) => !prev);
                      }}
                      aria-expanded={emailFeedback}
                      className="inline-flex h-11 w-full items-center justify-center gap-2 rounded-sm border border-rule-strong bg-white text-sm font-semibold text-umber transition-colors hover:border-gold hover:text-gold cursor-pointer"
                    >
                      <Mail size={15} strokeWidth={1.9} />
                      <span>Envoyer un e-mail</span>
                    </button>
                    <AnimatePresence>
                      {emailFeedback && (
                        <motion.div
                          initial={{ opacity: 0, y: -4 }}
                          animate={{ opacity: 1, y: 0 }}
                          exit={{ opacity: 0, y: -4 }}
                          transition={{ duration: 0.18 }}
                          className="mt-2.5 rounded-sm border border-gold-border bg-ivory p-3.5 text-xs text-taupe"
                        >
                          <p className="flex items-center justify-between gap-2">
                            <span className="truncate font-semibold text-umber">{cleanEmail}</span>
                            <span className="inline-flex shrink-0 items-center gap-1 font-medium text-gold">
                              <Check size={12} strokeWidth={2.5} />
                              <span>Copiée</span>
                            </span>
                          </p>
                          <div className="mt-3 grid grid-cols-2 gap-2">
                            {gmailHref && (
                              <a
                                href={gmailHref}
                                target="_blank"
                                rel="noopener noreferrer"
                                className="inline-flex h-9 items-center justify-center gap-1 rounded-sm bg-umber px-2.5 text-[11.5px] font-semibold text-ivory transition-colors hover:bg-gold-bright hover:text-umber"
                              >
                                <span>Gmail</span>
                                <ArrowUpRight size={12} />
                              </a>
                            )}
                            {outlookHref && (
                              <a
                                href={outlookHref}
                                target="_blank"
                                rel="noopener noreferrer"
                                className="inline-flex h-9 items-center justify-center gap-1 rounded-sm border border-rule-strong bg-white px-2.5 text-[11.5px] font-semibold text-umber transition-colors hover:border-gold hover:text-gold"
                              >
                                <span>Outlook</span>
                                <ArrowUpRight size={12} />
                              </a>
                            )}
                          </div>
                          <a
                            href={mailtoHref}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="mt-2 inline-flex h-8 w-full items-center justify-center gap-1 rounded-sm border border-rule bg-ivory-soft text-[11.5px] font-medium text-stone transition-colors hover:border-gold hover:text-umber"
                          >
                            <span>Ouvrir l&rsquo;application e-mail</span>
                            <ArrowUpRight size={12} />
                          </a>
                        </motion.div>
                      )}
                    </AnimatePresence>
                  </div>
                )}
                <Link
                  to="/reviews"
                  className="pt-2 text-center text-xs font-medium text-stone underline underline-offset-4 transition-colors hover:text-gold"
                >
                  Vous souhaitez laisser un avis client ?
                </Link>
              </div>
            </div>
          </motion.div>
        </div>
      </section>
    </div>
  );
}