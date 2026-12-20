import {
  BrowserRouter as Router,
  Routes,
  Route,
  Navigate,
  useLocation,
} from "react-router-dom";
import { useEffect } from "react";
import { AnimatePresence, motion } from "motion/react";

// Public
import Navbar from "./public/components/Navbar";
import Footer from "./public/components/Footer";
import Home from "./public/pages/Home";
import Services from "./public/pages/Services";
import Realisations from "./public/pages/Realisations";
import Informations from "./public/pages/Informations";
import Contact from "./public/pages/Contact";
import Reviews from "./public/pages/Reviews";

// Admin
import AdminLayout from "./admin/AdminLayout";
import AdminLogin from "./admin/AdminLogin";
import Dashboard from "./admin/pages/Dashboard";
import DynamicEditor from "./admin/pages/DynamicEditor";
import StaticEditor from "./admin/pages/StaticEditor";
import ReviewsManager from "./admin/pages/ReviewsManager";
import ReviewsDemands from "./admin/pages/ReviewsDemands";

function SEO({ title }) {
  useEffect(() => {
    document.title = title;
  }, [title]);
  return null;
}

function ScrollManager() {
  const { pathname, hash, key } = useLocation();

  useEffect(() => {
    if (hash) {
      const targetId = hash.replace(/^#/, "");
      let attempts = 0;
      const tryScroll = () => {
        const el = document.getElementById(targetId);
        if (el) {
          const offset = 88;
          const top = el.getBoundingClientRect().top + window.scrollY - offset;
          window.scrollTo({ top: Math.max(0, top), behavior: "smooth" });
          return;
        }
        attempts += 1;
        if (attempts < 10) {
          timer = window.setTimeout(tryScroll, 50);
        }
      };
      let timer = window.setTimeout(tryScroll, 60);
      return () => window.clearTimeout(timer);
    }

    window.scrollTo({ top: 0, behavior: "auto" });
  }, [pathname, hash, key]);

  return null;
}

function PageTransition({ children }) {
  return (
    <motion.div
      initial={{ opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, y: -6 }}
      transition={{ duration: 0.24, ease: [0.16, 1, 0.3, 1] }}
    >
      {children}
    </motion.div>
  );
}

function Layout() {
  const location = useLocation();
  const isAdmin = location.pathname.toLowerCase().startsWith("/admin");

  return (
    <div className="flex min-h-screen flex-col bg-ivory text-umber selection:bg-gold-bright selection:text-umber">
      <ScrollManager />
      {!isAdmin && <Navbar />}

      <main className="flex-grow">
        {isAdmin ? (
          <Routes location={location}>
            {/* ADMIN LOGIN */}
            <Route
              path="/admin/login"
              element={
                <>
                  <SEO title="Connexion administration | Mira Rénovation Extérieure" />
                  <AdminLogin />
                </>
              }
            />

            {/* ADMIN APPLICATION */}
            <Route path="/admin" element={<AdminLayout />}>
              <Route index element={<Navigate to="/admin/dashboard" replace />} />
              <Route
                path="dashboard"
                element={
                  <>
                    <SEO title="Tableau de bord | Mira Rénovation Extérieure Admin" />
                    <Dashboard />
                  </>
                }
              />
              <Route
                path="editeur-dynamique"
                element={
                  <>
                    <SEO title="Médiathèque & projets | Mira Rénovation Extérieure Admin" />
                    <DynamicEditor />
                  </>
                }
              />
              <Route
                path="editeur-statique"
                element={
                  <>
                    <SEO title="Coordonnées | Mira Rénovation Extérieure Admin" />
                    <StaticEditor />
                  </>
                }
              />
              <Route
                path="avis"
                element={
                  <>
                    <SEO title="Avis publiés | Mira Rénovation Extérieure Admin" />
                    <ReviewsManager />
                  </>
                }
              />
              <Route
                path="demandes-avis"
                element={
                  <>
                    <SEO title="Demandes d'avis | Mira Rénovation Extérieure Admin" />
                    <ReviewsDemands />
                  </>
                }
              />
            </Route>
          </Routes>
        ) : (
          <AnimatePresence mode="wait" initial={false}>
            <Routes location={location} key={location.pathname}>
              {/* PUBLIC */}
              <Route
                path="/"
                element={
                  <PageTransition>
                    <SEO title="Mira Rénovation Extérieure | Devis, travaux & isolation" />
                    <Home />
                  </PageTransition>
                }
              />
              <Route
                path="/services"
                element={
                  <PageTransition>
                    <SEO title="Prestations & savoir-faire | Mira Rénovation Extérieure" />
                    <Services />
                  </PageTransition>
                }
              />
              <Route
                path="/realisations"
                element={
                  <PageTransition>
                    <SEO title="Réalisations de chantiers | Mira Rénovation Extérieure" />
                    <Realisations />
                  </PageTransition>
                }
              />
              <Route
                path="/informations"
                element={
                  <PageTransition>
                    <SEO title="Entreprise, garanties & informations | Mira Rénovation Extérieure" />
                    <Informations />
                  </PageTransition>
                }
              />
              <Route
                path="/contact"
                element={
                  <PageTransition>
                    <SEO title="Contact & devis gratuit | Mira Rénovation Extérieure" />
                    <Contact />
                  </PageTransition>
                }
              />
              <Route
                path="/reviews"
                element={
                  <PageTransition>
                    <SEO title="Avis clients vérifiés | Mira Rénovation Extérieure" />
                    <Reviews />
                  </PageTransition>
                }
              />

              {/* FALLBACK */}
              <Route path="*" element={<Navigate to="/" replace />} />
            </Routes>
          </AnimatePresence>
        )}
      </main>

      {!isAdmin && <Footer />}
    </div>
  );
}

export default function App() {
  return (
    <Router>
      <Layout />
    </Router>
  );
}