import React, { useEffect, useState } from "react";
import { Link, useLocation, useNavigate } from "react-router-dom";
import { motion, useScroll, useSpring } from "motion/react";
import { ArrowUpRight, Menu, Phone, X } from "lucide-react";

const NAV_LINKS = [
  { label: "Accueil", href: "/" },
  { label: "Services", href: "/services" },
  { label: "Réalisations", href: "/realisations" },
  { label: "À propos", href: "/informations" },
  { label: "Avis", href: "/reviews" },
  { label: "Contact", href: "/contact#coordonnees" },
];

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

export default function Navbar() {
  const [isOpen, setIsOpen] = useState(false);
  const [scrolled, setScrolled] = useState(false);
  const [phone, setPhone] = useState("");
  const location = useLocation();
  const navigate = useNavigate();
  const experienceYears = calculateExperience(EXPERIENCE_START_DATE);

  const { scrollYProgress } = useScroll();
  const smoothProgress = useSpring(scrollYProgress, {
    stiffness: 180,
    damping: 30,
    restDelta: 0.001,
  });

  useEffect(() => {
    const onScroll = () => {
      const y = window.scrollY;
      setScrolled((prev) => {
        if (y > 48) return true;
        if (y < 12) return false;
        return prev;
      });
    };
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  useEffect(() => {
    let cancelled = false;
    fetch("/api/text", { cache: "no-store" })
      .then((res) => (res.ok ? res.json() : null))
      .then((result) => {
        const data = result?.data || result;
        if (!cancelled && typeof data?.phone === "string" && data.phone.trim()) {
          setPhone(data.phone.trim());
        }
      })
      .catch(() => {});
    return () => {
      cancelled = true;
    };
  }, []);

  useEffect(() => {
    setIsOpen(false);
  }, [location.pathname, location.hash]);

  const phoneHref = phone ? `tel:${phone.replace(/[^0-9+]/g, "")}` : null;

  const handleLinkClick = (href) => {
    setIsOpen(false);
    if (href.includes("#")) {
      const [pathPart, hashPart] = href.split("#");
      if (location.pathname === pathPart) {
        const target = document.getElementById(hashPart);
        if (target) {
          const top = target.getBoundingClientRect().top + window.scrollY - 88;
          window.scrollTo({ top: Math.max(0, top), behavior: "smooth" });
        }
      }
      return;
    }
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  const handleQuoteClick = (e) => {
    e.preventDefault();
    setIsOpen(false);
    if (location.pathname === "/contact") {
      const target = document.getElementById("coordonnees");
      if (target) {
        const top = target.getBoundingClientRect().top + window.scrollY - 88;
        window.scrollTo({ top: Math.max(0, top), behavior: "smooth" });
        return;
      }
    }
    navigate("/contact#coordonnees");
  };

  return (
    <header
      className={`sticky top-0 z-50 w-full transition-colors duration-200 ${
        scrolled
          ? "border-b border-rule bg-ivory/95 backdrop-blur-md shadow-xs"
          : "border-b border-rule/80 bg-ivory"
      }`}
    >
      {/* Top Announcement Bar — smoothly fades & collapses on scroll */}
      <div
        className={`grid transition-[grid-template-rows,opacity] duration-300 ease-out ${
          scrolled ? "grid-rows-[0fr] opacity-0 pointer-events-none" : "grid-rows-[1fr] opacity-100"
        }`}
        aria-hidden={scrolled}
      >
        <div className="overflow-hidden">
          <div className="border-b border-white/10 bg-umber-soft px-4 py-1.5 text-center text-[11px] font-medium tracking-[0.05em] text-white/85 sm:text-xs">
            <span className="inline-flex flex-wrap items-center justify-center gap-x-2.5 gap-y-0.5">
              <span className="h-1.5 w-1.5 shrink-0 bg-gold-bright" aria-hidden="true" />
              <span>
                <span className="font-semibold tabular-nums text-gold-bright">
                  {experienceYears} ans d&rsquo;expérience
                </span>{" "}
                en isolation, plâtrerie et rénovation intérieure
              </span>
              <span className="hidden text-white/30 sm:inline" aria-hidden="true">·</span>
              <span className="text-white/70">Assurance décennale</span>
            </span>
          </div>
        </div>
      </div>

      {/* Innovative scroll-linked architectural progress hairline */}
      <div className="relative h-[2.5px] w-full bg-cream" aria-hidden="true">
        <motion.div
          className="h-full w-full origin-left bg-gold-bright"
          style={{ scaleX: smoothProgress }}
        />
      </div>

      <div className="mx-auto flex h-[72px] max-w-[1380px] items-center justify-between gap-3 px-4 sm:px-6 lg:gap-8 lg:px-12">
        {/* Zone 1: Brand Wordmark */}
        <Link
          to="/"
          onClick={() => handleLinkClick("/")}
          className="inline-flex items-center gap-2.5 whitespace-nowrap shrink-0 transition-opacity hover:opacity-90 lg:gap-3"
        >
          <span
            className="flex h-9 px-2 items-center justify-center rounded-sm border border-gold-bright/50 bg-umber font-display text-[12px] font-extrabold tracking-[0.06em] text-gold-bright"
            aria-hidden="true"
          >
            MRI
          </span>
          <span className="flex flex-col leading-none">
            <span className="font-display text-[18px] font-extrabold tracking-[0.04em] text-umber lg:text-[20px]">
              MIRA
            </span>
            <span className="mt-0.5 text-[9.5px] font-semibold uppercase tracking-[0.12em] text-gold lg:text-[10px] lg:tracking-[0.14em]">
              Rénovation Intérieure
            </span>
          </span>
        </Link>

        {/* Zone 2: Primary Navigation */}
        <nav
          aria-label="Navigation principale"
          className="hidden items-center gap-3 md:flex lg:gap-7"
        >
          {NAV_LINKS.map((link) => {
            const basePath = link.href.split("#")[0] || "/";
            const isActive = location.pathname === basePath;
            return (
              <Link
                key={link.href}
                to={link.href}
                onClick={() => handleLinkClick(link.href)}
                className={`group relative py-1.5 text-[12.5px] font-medium whitespace-nowrap shrink-0 transition-colors duration-150 lg:text-[13.5px] ${
                  isActive ? "text-umber font-semibold" : "text-stone hover:text-umber"
                }`}
              >
                {link.label}
                {isActive ? (
                  <motion.span
                    layoutId="navbar-active-underline"
                    transition={{ type: "spring", stiffness: 380, damping: 32 }}
                    className="absolute inset-x-0 bottom-0 h-[1.5px] bg-gold-bright"
                  />
                ) : (
                  <span className="absolute inset-x-0 bottom-0 h-[1.5px] origin-left scale-x-0 bg-gold-bright/70 transition-transform duration-200 group-hover:scale-x-100" />
                )}
              </Link>
            );
          })}
        </nav>

        {/* Zone 3: Primary Actions */}
        <div className="flex items-center gap-2 shrink-0 lg:gap-2.5">
          {phone && phoneHref && (
            <a
              href={phoneHref}
              target="_blank"
              rel="noopener noreferrer"
              className="hidden items-center gap-1.5 rounded-sm border border-rule-strong bg-white px-2.5 py-2 font-mono text-[12px] font-semibold tabular-nums text-umber whitespace-nowrap shrink-0 transition-colors duration-200 hover:border-gold hover:text-gold md:inline-flex lg:gap-2 lg:px-4 lg:py-2.5 lg:text-[12.5px]"
            >
              <Phone size={13} strokeWidth={2} className="shrink-0 text-gold lg:h-[14px] lg:w-[14px]" />
              <span>{phone}</span>
            </a>
          )}

          <Link
            to="/contact#coordonnees"
            onClick={handleQuoteClick}
            className="hidden items-center gap-1.5 rounded-sm bg-umber px-3 py-2 text-[12.5px] font-semibold text-ivory whitespace-nowrap shrink-0 transition-all duration-200 hover:bg-gold-bright hover:text-umber md:inline-flex lg:gap-2 lg:px-5 lg:py-2.5 lg:text-[13px]"
          >
            <span>Devis gratuit</span>
            <ArrowUpRight size={14} strokeWidth={2} />
          </Link>

          <button
            type="button"
            onClick={() => setIsOpen((prev) => !prev)}
            aria-label={isOpen ? "Fermer le menu" : "Ouvrir le menu"}
            aria-expanded={isOpen}
            className="flex h-11 w-11 items-center justify-center rounded-sm border border-rule text-umber transition-colors hover:border-gold hover:text-gold md:hidden cursor-pointer"
          >
            {isOpen ? <X size={20} strokeWidth={1.7} /> : <Menu size={20} strokeWidth={1.7} />}
          </button>
        </div>
      </div>

      {/* Mobile Drawer */}
      <div
        className={`overflow-hidden border-t border-rule bg-ivory transition-all duration-250 ease-out md:hidden ${
          isOpen ? "max-h-[560px] opacity-100" : "pointer-events-none max-h-0 border-t-transparent opacity-0"
        }`}
      >
        <div className="mx-auto max-w-[1380px] px-5 py-6">
          <nav aria-label="Menu mobile" className="flex flex-col divide-y divide-rule/80">
            {NAV_LINKS.map((link, index) => {
              const basePath = link.href.split("#")[0] || "/";
              const isActive = location.pathname === basePath;
              return (
                <Link
                  key={link.href}
                  to={link.href}
                  onClick={() => handleLinkClick(link.href)}
                  className="flex items-center justify-between py-3.5 text-base font-medium transition-colors"
                >
                  <span className={isActive ? "text-gold" : "text-umber"}>
                    {link.label}
                  </span>
                  <span className="font-mono text-xs tabular-nums text-stone-light">
                    {String(index + 1).padStart(2, "0")}
                  </span>
                </Link>
              );
            })}
          </nav>

          <div className="mt-6 flex flex-col gap-3">
            <Link
              to="/contact#coordonnees"
              onClick={handleQuoteClick}
              className="flex h-12 w-full items-center justify-center gap-2 rounded-sm bg-umber text-sm font-semibold text-ivory transition-colors hover:bg-gold-bright hover:text-umber"
            >
              <span>Demander un devis gratuit</span>
              <ArrowUpRight size={16} />
            </Link>

            {phone && phoneHref && (
              <a
                href={phoneHref}
                target="_blank"
                rel="noopener noreferrer"
                className="flex h-11 w-full items-center justify-center rounded-sm border border-rule-strong text-sm font-medium text-umber transition-colors hover:border-gold hover:text-gold tabular-nums"
              >
                {phone}
              </a>
            )}
          </div>
        </div>
      </div>
    </header>
  );
}