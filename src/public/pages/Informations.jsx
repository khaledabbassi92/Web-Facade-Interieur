import React, { useEffect } from "react";
import { Link } from "react-router-dom";
import { ArrowUpRight, Award, FileText, ShieldCheck, Users } from "lucide-react";

const PILLARS = [
  {
    num: "01",
    icon: ShieldCheck,
    title: "Garantie décennale",
    text: "Tous nos chantiers sont couverts par une assurance décennale officielle, vous offrant une protection juridique complète pendant 10 ans.",
  },
  {
    num: "02",
    icon: Award,
    title: "Certifications & expérience",
    text: "Notre pratique de terrain nous permet d'identifier les contraintes des supports et de sélectionner des solutions cohérentes avec chaque intérieur.",
  },
  {
    num: "03",
    icon: Users,
    title: "Équipe qualifiée",
    text: "Nos interventions privilégient la préparation minutieuse, la rigueur de pose et la constance des finitions.",
  },
];

const REGULATORY_ROWS = [
  { label: "Raison sociale", value: "Mira Rénov (SAS)" },
  { label: "Activité", value: "Isolation intérieure, doublage et finitions" },
  { label: "Immatriculation", value: "RCS Créteil 928 791 672" },
  { label: "Zone d'intervention", value: "Île-de-France et départements limitrophes" },
  { label: "Assurances", value: "Responsabilité civile professionnelle & garantie décennale à jour" },
];

export default function Informations() {
  useEffect(() => {
    const scrollToHash = () => {
      const hash = window.location.hash;
      if (!hash) return;
      const target = document.getElementById(hash.replace("#", ""));
      if (target) {
        setTimeout(() => {
          target.scrollIntoView({ behavior: "smooth", block: "start" });
        }, 120);
      }
    };
    scrollToHash();
    window.addEventListener("hashchange", scrollToHash);
    return () => window.removeEventListener("hashchange", scrollToHash);
  }, []);

  return (
    <div className="overflow-x-hidden bg-ivory text-umber">
      {/* Hero / About */}
      <section id="a-propos" className="scroll-mt-24 border-b border-rule bg-ivory px-5 pb-16 pt-14 sm:px-8 sm:pb-24 sm:pt-20 lg:px-12">
        <div className="mx-auto grid max-w-[1380px] gap-12 lg:grid-cols-12 lg:items-end">
          <div className="lg:col-span-8">
            <p className="text-xs font-medium tracking-[0.08em] text-gold">
              À propos de Mira Rénov
            </p>
            <h1 className="mt-4 font-display text-[clamp(2.5rem,5.2vw,4.8rem)] font-normal leading-[1.03] tracking-[-0.02em] text-umber">
              Le confort commence par{" "}
              <span className="italic text-gold">
                une lecture juste de vos espaces.
              </span>
            </h1>
            <p className="mt-6 max-w-2xl text-[15.5px] leading-8 text-taupe">
              Nous abordons l&rsquo;isolation intérieure comme un travail d&rsquo;équilibre : améliorer la performance thermique, respecter les volumes existants et livrer des surfaces qui s&rsquo;intègrent naturellement à votre lieu de vie.
            </p>
          </div>

          <div className="border-t border-rule pt-6 text-xs text-stone lg:col-span-4 lg:border-l lg:border-t-0 lg:pl-8 lg:pt-0">
            <dl className="space-y-4">
              <div>
                <dt className="text-stone-light">Implantation</dt>
                <dd className="mt-0.5 font-medium text-umber">Ivry-sur-Seine, Île-de-France</dd>
              </div>
              <div>
                <dt className="text-stone-light">Spécialité</dt>
                <dd className="mt-0.5 font-medium text-umber">Isolation thermique intérieure (ITI)</dd>
              </div>
              <div>
                <dt className="text-stone-light">Couverture</dt>
                <dd className="mt-0.5 font-medium text-umber">Garantie décennale officielle</dd>
              </div>
            </dl>
          </div>
        </div>
      </section>

      {/* Guarantees */}
      <section id="garanties" className="scroll-mt-24 bg-white px-5 py-20 sm:px-8 sm:py-24 lg:px-12">
        <div className="mx-auto max-w-[1380px]">
          <p className="text-xs font-medium tracking-[0.08em] text-gold">
            Nos garanties
          </p>
          <h2 className="mt-3 max-w-2xl font-display text-3xl font-normal text-umber sm:text-5xl">
            Une exigence constante, à chaque étape du chantier.
          </h2>

          <div className="mt-14 grid grid-cols-1 divide-y divide-rule border-y border-rule lg:grid-cols-3 lg:divide-x lg:divide-y-0">
            {PILLARS.map(({ num, icon: Icon, title, text }) => (
              <div key={title} className="py-9 lg:px-9 lg:first:pl-0 lg:last:pr-0">
                <div className="flex items-center justify-between">
                  <Icon size={21} strokeWidth={1.4} className="text-gold" />
                  <span className="font-mono text-xs tabular-nums text-stone">{num}</span>
                </div>
                <h3 className="mt-7 font-display text-2xl font-normal text-umber">
                  {title}
                </h3>
                <p className="mt-3 text-sm leading-7 text-taupe">{text}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Regulatory Ledger */}
      <section id="reglementaire" className="scroll-mt-24 border-t border-rule bg-cream px-5 py-20 sm:px-8 sm:py-24 lg:px-12">
        <div className="mx-auto grid max-w-[1380px] gap-12 lg:grid-cols-12 lg:items-start">
          <div className="lg:col-span-7">
            <p className="text-xs font-medium tracking-[0.08em] text-gold">
              Transparence administrative
            </p>
            <h2 className="mt-3 font-display text-3xl font-normal text-umber sm:text-4xl">
              Informations réglementaires
            </h2>

            <dl className="mt-8 divide-y divide-rule-strong/60 border-y border-rule-strong/60">
              {REGULATORY_ROWS.map((row) => (
                <div key={row.label} className="grid gap-2 py-4 sm:grid-cols-3">
                  <dt className="text-xs font-medium text-stone">{row.label}</dt>
                  <dd className="text-sm font-medium text-umber sm:col-span-2">{row.value}</dd>
                </div>
              ))}
            </dl>
          </div>

          <div className="rounded-sm border border-rule bg-white p-7 sm:p-9 lg:col-span-5">
            <FileText size={22} strokeWidth={1.4} className="text-gold" />
            <h3 className="mt-5 font-display text-2xl font-normal text-umber">
              Besoin d&rsquo;un document officiel ?
            </h3>
            <p className="mt-3 text-sm leading-7 text-taupe">
              Attestation d&rsquo;assurance décennale, extrait KBIS ou justificatif pour un dossier de copropriété : notre secrétariat vous transmet les pièces nécessaires rapidement.
            </p>
            <Link
              to="/contact#coordonnees"
              className="mt-7 inline-flex h-11 items-center gap-2 rounded-sm bg-umber px-6 text-sm font-medium text-ivory transition-colors hover:bg-gold"
            >
              <span>Demander un document</span>
              <ArrowUpRight size={15} />
            </Link>
          </div>
        </div>
      </section>
    </div>
  );
}