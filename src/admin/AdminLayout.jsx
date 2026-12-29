import { useEffect, useState } from "react";
import { Outlet, useLocation, useNavigate } from "react-router-dom";
import {
  ChevronDown,
  ExternalLink,
  FileEdit,
  FileText,
  Inbox,
  LayoutDashboard,
  LogOut,
  Menu,
  PanelLeftClose,
  PanelLeftOpen,
  Star,
  X,
} from "lucide-react";
import {
  clearAdminSession,
  getAdminHeaders,
  getAdminToken,
  getAdminUser,
  hasAdminSession,
  parseJsonResponse,
  setAdminSession,
} from "../shared/adminApi";

const NAVIGATION = [
  {
    name: "Tableau de bord",
    shortLabel: "Aperçu",
    path: "/admin/dashboard",
    icon: LayoutDashboard,
  },
  {
    name: "Médias & projets",
    shortLabel: "Éditeur dynamique",
    path: "/admin/editeur-dynamique",
    icon: FileEdit,
  },
  {
    name: "Coordonnées",
    shortLabel: "Éditeur statique",
    path: "/admin/editeur-statique",
    icon: FileText,
  },
  {
    name: "Demandes d'avis",
    shortLabel: "Modération",
    path: "/admin/demandes-avis",
    icon: Inbox,
  },
  {
    name: "Avis publiés",
    shortLabel: "Témoignages",
    path: "/admin/avis",
    icon: Star,
  },
];

export default function AdminLayout() {
  const navigate = useNavigate();
  const location = useLocation();

  const [sidebarOpen, setSidebarOpen] = useState(true);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [profileOpen, setProfileOpen] = useState(false);
  const [parisTime, setParisTime] = useState("");
  const [authStatus, setAuthStatus] = useState(() =>
    hasAdminSession() ? "authenticated" : "checking"
  );
  const [adminName, setAdminName] = useState(() => getAdminUser() || "Administrateur");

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
        if (cancelled) return;
        if (res.ok && data?.success) {
          const verifiedName = data.name || getAdminUser() || "Administrateur";
          setAdminSession(getAdminToken(), verifiedName, true);
          setAdminName(verifiedName);
          setAuthStatus("authenticated");
        } else {
          clearAdminSession();
          setAuthStatus("unauthenticated");
          navigate("/admin/login", { replace: true });
        }
      })
      .catch(() => {
        if (cancelled) return;
        if (hasAdminSession()) {
          setAuthStatus("authenticated");
        } else {
          clearAdminSession();
          setAuthStatus("unauthenticated");
          navigate("/admin/login", { replace: true });
        }
      });

    return () => {
      cancelled = true;
    };
  }, [navigate]);

  useEffect(() => {
    const updateTime = () => {
      setParisTime(
        new Intl.DateTimeFormat("fr-FR", {
          timeZone: "Europe/Paris",
          hour: "2-digit",
          minute: "2-digit",
          second: "2-digit",
          hour12: false,
        }).format(new Date())
      );
    };

    updateTime();
    const interval = setInterval(updateTime, 1000);
    return () => clearInterval(interval);
  }, []);

  const handleLogout = async () => {
    const headers = getAdminHeaders();
    try {
      await fetch("/api/admin/logout", {
        method: "POST",
        headers,
        credentials: "same-origin",
      });
    } catch {
      // Proceed to clear local session even if server is unreachable
    }
    clearAdminSession();
    setMobileMenuOpen(false);
    setProfileOpen(false);
    navigate("/admin/login", { replace: true });
  };

  const isActive = (path) => location.pathname.startsWith(path);

  const currentNav =
    NAVIGATION.find((item) => isActive(item.path)) || NAVIGATION[0];

  const handleNavigation = (path) => {
    setMobileMenuOpen(false);
    setProfileOpen(false);
    navigate(path);
  };

  const adminInitial = adminName.trim().charAt(0).toUpperCase() || "A";

  if (authStatus === "checking") {
    return (
      <div className="min-h-screen bg-ivory text-umber flex items-center justify-center p-6">
        <div className="flex items-center gap-3 text-xs font-medium tracking-[0.12em] uppercase text-stone">
          <span className="h-4 w-4 rounded-full border-2 border-gold border-t-transparent animate-spin" />
          <span>Vérification de la session...</span>
        </div>
      </div>
    );
  }

  if (authStatus !== "authenticated") {
    return null;
  }

  return (
    <div className="min-h-screen bg-ivory text-umber flex">
      {/* Desktop Sidebar */}
      <aside
        className={`hidden lg:flex ${
          sidebarOpen ? "w-64" : "w-[74px]"
        } flex-col bg-umber text-ivory border-r border-umber-muted transition-all duration-200 shrink-0 sticky top-0 h-screen`}
      >
        {/* Brand */}
        <div
          className={`h-[72px] flex items-center border-b border-ivory/10 ${
            sidebarOpen ? "px-5 justify-between" : "px-3 justify-center"
          }`}
        >
          <button
            type="button"
            onClick={() =>
              sidebarOpen ? navigate("/admin/dashboard") : setSidebarOpen(true)
            }
            title={!sidebarOpen ? "Ouvrir le menu" : "Tableau de bord"}
            className={`flex items-center gap-3 min-w-0 cursor-pointer ${
              sidebarOpen ? "" : "justify-center"
            }`}
          >
            <div className="h-9 w-9 shrink-0 rounded-sm border border-gold-bright/40 bg-gold-bright/15 flex items-center justify-center">
              <span className="font-display text-[11px] font-extrabold tracking-[0.04em] text-gold-bright">
                MRI
              </span>
            </div>

            {sidebarOpen && (
              <div className="text-left min-w-0">
                <div className="font-display text-lg leading-none tracking-[0.06em] text-ivory truncate">
                  MIRA
                </div>
                <div className="mt-1 text-[9.5px] font-semibold uppercase tracking-[0.12em] text-gold-bright/90 truncate">
                  Rénovation Intérieure
                </div>
              </div>
            )}
          </button>

          {sidebarOpen && (
            <button
              type="button"
              onClick={() => setSidebarOpen(false)}
              className="p-1.5 rounded-sm text-ivory/50 hover:text-ivory hover:bg-ivory/10 transition cursor-pointer shrink-0"
              aria-label="Réduire le menu"
            >
              <PanelLeftClose size={17} />
            </button>
          )}
        </div>

        {!sidebarOpen && (
          <div className="flex justify-center pt-3">
            <button
              type="button"
              onClick={() => setSidebarOpen(true)}
              className="p-2 rounded-sm text-ivory/55 hover:text-gold-bright hover:bg-ivory/10 transition cursor-pointer"
              aria-label="Ouvrir le menu"
              title="Ouvrir le menu"
            >
              <PanelLeftOpen size={17} />
            </button>
          </div>
        )}

        {/* Navigation */}
        <nav className="flex-1 px-3 py-5 space-y-1 overflow-y-auto">
          {sidebarOpen && (
            <p className="px-3 pb-2 text-[10px] font-medium uppercase tracking-[0.18em] text-ivory/40">
              Contenu &amp; suivi
            </p>
          )}
          {NAVIGATION.map((item) => {
            const Icon = item.icon;
            const active = isActive(item.path);

            return (
              <button
                key={item.path}
                type="button"
                onClick={() => handleNavigation(item.path)}
                title={!sidebarOpen ? item.name : undefined}
                className={`w-full flex items-center gap-3 ${
                  sidebarOpen ? "px-3" : "justify-center"
                } h-10 rounded-sm text-[13px] transition-colors cursor-pointer whitespace-nowrap ${
                  active
                    ? "bg-gold/20 text-gold-bright font-medium border border-gold-bright/30"
                    : "text-ivory/70 hover:text-ivory hover:bg-ivory/[0.06] border border-transparent"
                }`}
              >
                <Icon
                  size={17}
                  strokeWidth={active ? 2 : 1.6}
                  className="shrink-0"
                />
                {sidebarOpen && <span className="truncate">{item.name}</span>}
              </button>
            );
          })}
        </nav>

        {/* Footer Actions */}
        <div className="p-3 border-t border-ivory/10 space-y-1.5">
          <button
            type="button"
            onClick={() => navigate("/")}
            title={!sidebarOpen ? "Voir le site" : undefined}
            className={`w-full flex items-center gap-3 ${
              sidebarOpen ? "px-3" : "justify-center"
            } h-10 rounded-sm text-[13px] text-ivory/75 border border-ivory/15 hover:border-gold-bright/50 hover:text-gold-bright transition cursor-pointer whitespace-nowrap`}
          >
            <ExternalLink size={16} className="shrink-0" />
            {sidebarOpen && <span>Voir le site</span>}
          </button>

          <button
            type="button"
            onClick={handleLogout}
            title={!sidebarOpen ? "Déconnexion" : undefined}
            className={`w-full flex items-center gap-3 ${
              sidebarOpen ? "px-3" : "justify-center"
            } h-10 rounded-sm text-[13px] text-ivory/65 hover:text-ivory hover:bg-rust/85 transition cursor-pointer whitespace-nowrap`}
          >
            <LogOut size={16} className="shrink-0" />
            {sidebarOpen && <span>Déconnexion</span>}
          </button>
        </div>
      </aside>

      {/* Mobile Drawer */}
      {mobileMenuOpen && (
        <div className="fixed inset-0 z-50 lg:hidden">
          <div
            className="absolute inset-0 bg-umber/60 backdrop-blur-xs"
            onClick={() => setMobileMenuOpen(false)}
          />
          <aside className="absolute left-0 top-0 bottom-0 w-[min(18rem,85vw)] bg-umber text-ivory border-r border-umber-muted flex flex-col">
            <div className="h-[72px] px-5 flex items-center justify-between border-b border-ivory/10 shrink-0">
              <button
                type="button"
                onClick={() => handleNavigation("/admin/dashboard")}
                className="flex items-center gap-3 cursor-pointer"
              >
                <div className="h-9 w-9 shrink-0 rounded-sm border border-gold-bright/40 bg-gold-bright/15 flex items-center justify-center">
                  <span className="font-display text-[11px] font-extrabold tracking-[0.04em] text-gold-bright">
                    MRI
                  </span>
                </div>
                <div className="text-left">
                  <div className="font-display text-lg leading-none tracking-[0.06em] text-ivory">
                    MIRA
                  </div>
                  <div className="mt-1 text-[9.5px] font-semibold uppercase tracking-[0.12em] text-gold-bright/90">
                    Rénovation Intérieure
                  </div>
                </div>
              </button>

              <button
                type="button"
                onClick={() => setMobileMenuOpen(false)}
                className="p-2 rounded-sm text-ivory/65 hover:text-ivory hover:bg-ivory/10 transition cursor-pointer"
                aria-label="Fermer le menu"
              >
                <X size={19} />
              </button>
            </div>

            <nav className="flex-1 p-3 space-y-1 overflow-y-auto">
              {NAVIGATION.map((item) => {
                const Icon = item.icon;
                const active = isActive(item.path);

                return (
                  <button
                    key={item.path}
                    type="button"
                    onClick={() => handleNavigation(item.path)}
                    className={`w-full h-11 px-3 flex items-center gap-3 rounded-sm text-sm transition cursor-pointer ${
                      active
                        ? "bg-gold/20 text-gold-bright font-medium border border-gold-bright/30"
                        : "text-ivory/75 hover:bg-ivory/[0.06] hover:text-ivory border border-transparent"
                    }`}
                  >
                    <Icon size={17} strokeWidth={active ? 2 : 1.6} />
                    <span className="truncate">{item.name}</span>
                  </button>
                );
              })}
            </nav>

            <div className="p-3 border-t border-ivory/10 space-y-2 shrink-0">
              <button
                type="button"
                onClick={() => handleNavigation("/")}
                className="w-full h-11 px-3 flex items-center gap-3 rounded-sm text-sm text-ivory/80 border border-ivory/15 hover:border-gold-bright/50 hover:text-gold-bright transition cursor-pointer"
              >
                <ExternalLink size={16} />
                <span>Voir le site</span>
              </button>
              <button
                type="button"
                onClick={handleLogout}
                className="w-full h-11 px-3 flex items-center gap-3 rounded-sm text-sm text-ivory/75 hover:bg-rust hover:text-ivory transition cursor-pointer"
              >
                <LogOut size={16} />
                <span>Déconnexion</span>
              </button>
            </div>
          </aside>
        </div>
      )}

      {/* Main Content Area */}
      <div className="flex-1 min-w-0 flex flex-col">
        {/* Top Bar */}
        <header className="sticky top-0 z-30 h-[72px] bg-ivory/95 backdrop-blur-sm border-b border-rule flex items-center justify-between px-4 sm:px-6 lg:px-8 shrink-0">
          <div className="flex items-center gap-3 min-w-0">
            <button
              type="button"
              onClick={() => setMobileMenuOpen(true)}
              className="lg:hidden p-2 rounded-sm border border-rule text-taupe hover:text-umber hover:bg-cream transition cursor-pointer"
              aria-label="Ouvrir le menu"
            >
              <Menu size={19} />
            </button>

            <div className="min-w-0">
              <div className="text-[10px] font-medium uppercase tracking-[0.18em] text-stone truncate">
                Administration · {currentNav.shortLabel}
              </div>
              <div className="font-display text-xl sm:text-2xl leading-tight text-umber truncate">
                {currentNav.name}
              </div>
            </div>
          </div>

          <div className="flex items-center gap-3 sm:gap-4 shrink-0">
            <div className="hidden sm:flex items-baseline gap-2 px-3 py-1.5 rounded-sm border border-rule bg-ivory-soft">
              <span className="text-[10px] uppercase tracking-[0.14em] text-stone">
                Paris
              </span>
              <span className="font-mono text-xs font-medium tabular-nums text-umber">
                {parisTime || "--:--:--"}
              </span>
            </div>

            <div className="relative">
              <button
                type="button"
                onClick={() => setProfileOpen((current) => !current)}
                className="flex items-center gap-2.5 px-2 py-1.5 rounded-sm border border-transparent hover:border-rule hover:bg-cream/60 transition cursor-pointer"
              >
                <div className="h-8 w-8 shrink-0 rounded-sm bg-umber text-gold-bright font-display text-base flex items-center justify-center">
                  {adminInitial}
                </div>
                <div className="hidden md:block text-left leading-tight">
                  <div className="text-xs font-semibold text-umber max-w-[140px] truncate">
                    {adminName}
                  </div>
                  <div className="text-[10px] text-stone">Mira Rénovation Intérieure</div>
                </div>
                <ChevronDown size={14} className="hidden sm:block text-stone" />
              </button>

              {profileOpen && (
                <>
                  <div
                    className="fixed inset-0 z-40"
                    onClick={() => setProfileOpen(false)}
                  />
                  <div className="absolute right-0 top-12 z-50 w-52 rounded-sm border border-rule bg-white shadow-lg p-1.5">
                    <div className="px-3 py-2 border-b border-rule mb-1">
                      <p className="text-xs font-semibold text-umber truncate">
                        {adminName}
                      </p>
                      <p className="text-[11px] text-stone">Compte administrateur</p>
                    </div>
                    <button
                      type="button"
                      onClick={() => {
                        setProfileOpen(false);
                        navigate("/");
                      }}
                      className="w-full flex items-center gap-2.5 px-3 py-2 rounded-sm text-xs text-taupe hover:bg-cream hover:text-umber transition cursor-pointer"
                    >
                      <ExternalLink size={14} />
                      <span>Voir le site public</span>
                    </button>
                    <button
                      type="button"
                      onClick={handleLogout}
                      className="w-full flex items-center gap-2.5 px-3 py-2 rounded-sm text-xs font-medium text-rust hover:bg-rust-bg transition cursor-pointer mt-0.5"
                    >
                      <LogOut size={14} />
                      <span>Déconnexion</span>
                    </button>
                  </div>
                </>
              )}
            </div>
          </div>
        </header>

        {/* Page Content */}
        <main className="flex-1 bg-ivory">
          <div className="w-full max-w-[1440px] mx-auto px-4 py-6 sm:px-6 sm:py-8 lg:px-10 lg:py-9">
            <Outlet />
          </div>
        </main>
      </div>
    </div>
  );
}