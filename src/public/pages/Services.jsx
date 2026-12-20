import React, { useEffect } from "react";
import { Link } from "react-router-dom";
import {
  ArrowRight,
  ArrowUpRight,
  Building2,
  CheckCircle2,
  Hammer,
  Layers3,
  Paintbrush,
  ShieldCheck,
  ThermometerSun,
  Wrench,
} from "lucide-react";

const SERVICES = [
  {
    id: "isolation-murs-interieurs",
    num: "01",
    shortLabel: "Murs intérieurs",
    icon: Building2,
    title: "Isolation des murs intérieurs",
    intro:
      "Améliorez le confort de vos pièces grâce à une isolation des murs adaptée à la nature du support et à la configuration du logement.",
    description:
      "Nous évaluons la nature des murs, les contraintes du logement et les besoins thermiques avant de poser une isolation intérieure adaptée et un doublage soigné.",
    points: [
      "Étude de la nature et de l'état des murs",
      "Choix d'un isolant adapté au projet",
      "Pose de l'ossature ou du système de doublage",
      "Préparation des surfaces et finitions intérieures",
    ],
  },
  {
    id: "isolation-thermique",
    num: "02",
    shortLabel: "Isolation ITI",
    icon: Layers3,
    title: "Isolation thermique par l'intérieur (ITI)",
    intro:
      "Améliorez le confort thermique de votre logement grâce à une isolation intérieure conçue selon ses caractéristiques.",
    description:
      "L'ITI améliore le confort thermique du logement en ajoutant une couche isolante côté intérieur. Le choix du système tient compte de la performance recherchée, de l'humidité et de la surface habitable disponible.",
    points: [
      "Réduction des déperditions thermiques des parois traitées",
      "Amélioration du confort en hiver comme en été",
      "Choix des matériaux selon les contraintes du logement",
      "Étude de l'impact sur la surface habitable",
    ],
  },
  {
    id: "enduits-finitions",
    num: "03",
    shortLabel: "Doublage & finitions",
    icon: Hammer,
    title: "Doublage & finitions intérieures",
    intro:
      "Améliorez le confort de vos pièces avec des doublages et des finitions intérieures soignés, adaptés à votre logement.",
    description:
      "Nous réalisons les finitions des parois isolées afin d'obtenir des surfaces régulières, propres et prêtes à recevoir la décoration souhaitée.",
    points: [
      "Pose de plaques de plâtre et de doublages",
      "Préparation des joints et des surfaces",
      "Finitions régulières et soignées",
      "Surfaces prêtes à recevoir leur décoration",
    ],
  },
  {
    id: "reparation-supports",
    num: "04",
    shortLabel: "Plafonds & rampants",
    icon: Wrench,
    title: "Isolation des plafonds et rampants",
    intro:
      "Améliorez l'équilibre thermique de vos pièces en traitant les plafonds et rampants selon la configuration des lieux.",
    description:
      "Nous examinons la configuration des plafonds et des rampants, les accès disponibles et les contraintes techniques avant de définir la méthode de pose et l'isolant adaptés.",
    points: [
      "Vérification de la structure et des supports",
      "Choix d'un isolant adapté aux combles et rampants",
      "Pose soignée autour des éléments techniques",
      "Préparation des finitions intérieures",
    ],
  },
];

const BENEFITS = [
  {
    num: "01",
    icon: ThermometerSun,
    title: "Confort thermique durable",
    text: "Une isolation dimensionnée selon vos murs réduit les pertes de chaleur et améliore la température réelle dans chaque pièce.",
  },
  {
    num: "02",
    icon: Paintbrush,
    title: "Finitions prêtes à l'usage",
    text: "Des alignements droits, des joints réguliers et des supports préparés avec soin pour faciliter la suite de vos travaux.",
  },
  {
    num: "03",
    icon: ShieldCheck,
    title: "Matériaux adaptés & garantis",
    text: "Chaque système est choisi selon la nature exacte du support et couvert par la garantie décennale pendant 10 ans.",
  },
];

const PROCESS = [
  {
    number: "01",
    title: "Visite & relevé technique",
    text: "Nous contrôlons l'état des murs, relevons les dimensions et validons vos priorités directement sur place.",
  },
  {
    number: "02",
    title: "Devis détaillé poste par poste",
    text: "Vous recevez un chiffrage écrit précisant matériaux, épaisseurs, délais et modalités avant tout engagement.",
  },
  {
    number: "03",
    title: "Chantier & propreté",
    text: "Nous protégeons les zones de passage, organisons les interventions et limitons la gêne pendant toute la durée des travaux.",
  },
  {
    number: "04",
    title: "Réception & garanties",
    text: "Nous faisons le tour complet du travail accompli ensemble. Vous bénéficiez de notre garantie décennale.",
  },
];

export default function Services() {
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

  const jumpTo = (id) => {
    const target = document.getElementById(id);
    if (target) target.scrollIntoView({ behavior: "smooth", block: "start" });
  };

  return (
    <div className="overflow-x-hidden bg-ivory text-umber">
      {/* Header */}
      <section className="border-b border-rule bg-ivory px-5 pb-16 pt-14 sm:px-8 sm:pb-20 sm:pt-20 lg:px-12 lg:pt-24">
        <div className="mx-auto max-w-[1380px]">
          <p className="text-xs font-medium tracking-[0.08em] text-gold">
            Nos services
          </p>
          <div className="mt-4 grid gap-8 lg:grid-cols-12 lg:items-end">
            <h1 className="font-display text-[clamp(2.6rem,5.4vw,4.8rem)] font-normal leading-[1.02] tracking-[-0.02em] text-umber lg:col-span-7">
              Isoler avec justesse,{" "}
              <span className="italic text-gold">finir en harmonie.</span>
            </h1>
            <p className="text-[15px] leading-7 text-taupe lg:col-span-5">
              De l&rsquo;étude des parois aux derniers détails, nous réunissons isolation, doublage et finitions dans une approche cohérente, adaptée à votre logement et à vos usages.
            </p>
          </div>

          {/* Interactive Anchor Bar */}
          <div className="mt-12 flex flex-wrap gap-2 border-t border-rule pt-6">
            {SERVICES.map((s) => (
              <button
                key={s.id}
                type="button"
                onClick={() => jumpTo(s.id)}
                className="inline-flex items-center gap-2 rounded-sm border border-rule bg-white px-4 py-2 text-xs font-medium text-umber transition-colors hover:border-gold hover:bg-gold-soft hover:text-gold cursor-pointer whitespace-nowrap"
              >
                <span className="font-mono text-[11px] tabular-nums text-gold">{s.num}</span>
                <span>{s.shortLabel}</span>
              </button>
            ))}
            <button
              type="button"
              onClick={() => jumpTo("methode")}
              className="inline-flex items-center gap-2 rounded-sm border border-rule bg-cream px-4 py-2 text-xs font-medium text-taupe transition-colors hover:border-gold hover:text-umber cursor-pointer whitespace-nowrap"
            >
              <span>Notre méthode</span>
            </button>
          </div>
        </div>
      </section>

      {/* Engagement Strip */}
      <section className="bg-white px-5 py-16 sm:px-8 sm:py-20 lg:px-12">
        <div className="mx-auto grid max-w-[1380px] gap-8 lg:grid-cols-12">
          <div className="lg:col-span-4">
            <p className="text-xs font-medium tracking-[0.08em] text-gold">
              Notre engagement
            </p>
          </div>
          <div className="lg:col-span-8">
            <h2 className="font-display text-3xl font-normal leading-tight text-umber sm:text-4xl">
              Une méthode précise. Un résultat qui se ressent chaque jour.
            </h2>
            <p className="mt-5 text-[15px] leading-7 text-taupe">
              Chaque intérieur a ses particularités : hauteur sous plafond, circulation, humidité, ouvertures, réseaux et lumière naturelle. Nous étudions ces éléments avant de définir une solution qui améliore le confort sans alourdir l&rsquo;équilibre de la pièce.
            </p>
          </div>
        </div>
      </section>

      {/* Detailed Dossier Rows */}
      <section id="prestations" className="border-y border-rule bg-ivory-soft px-5 py-16 sm:px-8 sm:py-24 lg:px-12">
        <div className="mx-auto max-w-[1380px]">
          <div className="mb-12">
            <p className="text-xs font-medium tracking-[0.08em] text-gold">
              Détail des prestations
            </p>
            <h2 className="mt-3 font-display text-3xl font-normal text-umber sm:text-5xl">
              Des solutions dédiées à vos espaces.
            </h2>
          </div>

          <div className="divide-y divide-rule border-y border-rule">
            {SERVICES.map((service) => {
              const Icon = service.icon;
              return (
                <article
                  key={service.id}
                  id={service.id}
                  className="scroll-mt-24 grid gap-8 py-12 lg:grid-cols-12 lg:gap-12 lg:py-16"
                >
                  <div className="lg:col-span-1">
                    <span className="font-display text-3xl font-normal tabular-nums text-gold">
                      {service.num}
                    </span>
                  </div>

                  <div className="lg:col-span-4">
                    <Icon size={22} strokeWidth={1.4} className="text-gold" />
                    <h3 className="mt-4 font-display text-3xl font-normal leading-snug text-umber">
                      {service.title}
                    </h3>
                    <p className="mt-3 text-sm leading-6 text-taupe">
                      {service.intro}
                    </p>
                  </div>

                  <div className="lg:col-span-7">
                    <p className="text-[15px] leading-7 text-taupe">
                      {service.description}
                    </p>

                    <div className="mt-7 grid gap-x-6 gap-y-3 sm:grid-cols-2">
                      {service.points.map((point) => (
                        <div key={point} className="flex items-start gap-2.5 text-sm text-umber">
                          <CheckCircle2 size={15} strokeWidth={1.7} className="mt-1 shrink-0 text-gold" />
                          <span>{point}</span>
                        </div>
                      ))}
                    </div>

                    <Link
                      to="/contact#coordonnees"
                      className="group mt-8 inline-flex items-center gap-2 border-b border-umber pb-1 text-xs font-semibold tracking-[0.06em] text-umber transition-colors hover:border-gold hover:text-gold"
                    >
                      <span>Discuter de ce service</span>
                      <ArrowRight size={14} className="transition-transform group-hover:translate-x-1" />
                    </Link>
                  </div>
                </article>
              );
            })}
          </div>
        </div>
      </section>

      {/* Benefits Band */}
      <section id="avantages" className="bg-cream px-5 py-20 sm:px-8 sm:py-24 lg:px-12">
        <div className="mx-auto max-w-[1380px]">
          <div className="grid gap-8 lg:grid-cols-12 lg:items-end">
            <div className="lg:col-span-6">
              <p className="text-xs font-medium tracking-[0.08em] text-gold">
                Les bénéfices
              </p>
              <h2 className="mt-3 font-display text-3xl font-normal text-umber sm:text-5xl">
                Rénover vos murs dans chaque détail.
              </h2>
            </div>
            <p className="text-sm leading-7 text-taupe lg:col-span-6">
              L&rsquo;isolation ne suffit pas seule : la qualité des raccords, le traitement des points singuliers et la netteté des finitions font la différence au quotidien.
            </p>
          </div>

          <div className="mt-12 grid grid-cols-1 divide-y divide-rule-strong/60 border-y border-rule-strong/60 md:grid-cols-3 md:divide-x md:divide-y-0">
            {BENEFITS.map(({ num, icon: Icon, title, text }) => (
              <div key={title} className="py-8 md:px-8 md:first:pl-0 md:last:pr-0">
                <div className="flex items-center justify-between">
                  <Icon size={20} strokeWidth={1.4} className="text-gold" />
                  <span className="font-mono text-xs tabular-nums text-stone">{num}</span>
                </div>
                <h3 className="mt-6 font-display text-2xl font-normal text-umber">
                  {title}
                </h3>
                <p className="mt-3 text-sm leading-6 text-taupe">{text}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Process Dark Band */}
      <section id="methode" className="scroll-mt-20 bg-umber px-5 py-20 text-ivory sm:px-8 sm:py-24 lg:px-12">
        <div className="mx-auto max-w-[1380px]">
          <p className="text-xs font-medium tracking-[0.08em] text-gold-bright">
            Notre méthode
          </p>
          <h2 className="mt-3 max-w-3xl font-display text-3xl font-normal text-ivory sm:text-5xl">
            Un accompagnement sur mesure, du premier échange à la finition.
          </h2>

          <div className="mt-14 grid grid-cols-1 divide-y divide-ivory/12 border-y border-ivory/12 sm:grid-cols-2 sm:divide-y-0 lg:grid-cols-4 lg:divide-x">
            {PROCESS.map((step) => (
              <div key={step.number} className="p-6 sm:p-8 lg:py-10">
                <span className="font-mono text-xs tabular-nums text-gold-bright">
                  {step.number}.
                </span>
                <h3 className="mt-6 font-display text-2xl font-normal text-ivory">
                  {step.title}
                </h3>
                <p className="mt-3 text-sm leading-6 text-ivory/65">{step.text}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Closing CTA */}
      <section className="bg-ivory px-5 py-20 sm:px-8 lg:px-12">
        <div className="mx-auto flex max-w-[1380px] flex-col gap-6 lg:flex-row lg:items-end lg:justify-between">
          <div className="max-w-2xl">
            <p className="text-xs font-medium tracking-[0.08em] text-gold">
              Parlons de vous
            </p>
            <h2 className="mt-3 font-display text-3xl font-normal leading-tight text-umber sm:text-5xl">
              Prêt à améliorer le confort thermique de votre intérieur ?
            </h2>
          </div>
          <Link
            to="/contact#coordonnees"
            className="inline-flex h-12 w-fit items-center gap-2.5 rounded-sm bg-umber px-7 text-sm font-medium text-ivory transition-colors hover:bg-gold whitespace-nowrap shrink-0"
          >
            <span>Nous contacter</span>
            <ArrowUpRight size={16} />
          </Link>
        </div>
      </section>
    </div>
  );
}