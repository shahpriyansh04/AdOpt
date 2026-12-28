"use client";

import { useState, useEffect } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import Drawer, { DrawerItem, DrawerSeparator } from "@/components/ui/Drawer";
import Button from "@/components/ui/Button";
import Modal from "@/components/ui/Modal";
import Notice from "@/components/ui/Notice";
import { useAuth } from "@/contexts/AuthContext";
import { BrandProvider, useBrand } from "@/contexts/BrandContext";
import { apiJson } from "@/lib/api";
import { bandStyle } from "@/lib/brandColor";
import { 
  LayoutGrid, 
  Megaphone, 
  LineChart, 
  Settings, 
  LogOut,
  Dna,
  Coins,
  Menu,
  X
} from "lucide-react";

const navItems = [
  { href: "/dashboard", icon: LayoutGrid, label: "Home" },
  { href: "/dashboard/campaign", icon: Megaphone, label: "Campaigns" },
  { href: "/dashboard/metrics", icon: LineChart, label: "Metrics" },
  { href: "/dashboard/brand-dna", icon: Dna, label: "Brand DNA" },
  { href: "/dashboard/credits", icon: Coins, label: "Credits" },
];

// Pages that already have the new look. The rest render inside `.legacy`.
const REDESIGNED = [/^\/dashboard\/campaign\/[^/]+$/];

const navItemStyle = "w-full flex items-center gap-3 min-h-11 md:min-h-10 px-3 text-[14.5px] font-medium transition-colors";
const navItemIdle = "text-[#465048] hover:bg-hover hover:text-ink";

export default function DashboardLayout({ children }) {
  return (
    <BrandProvider>
      <DashboardShell>{children}</DashboardShell>
    </BrandProvider>
  );
}

function DashboardShell({ children }) {
  const pathname = usePathname();
  const router = useRouter();
  const { isAuthenticated, isLoading, logout, user } = useAuth();
  const { colors } = useBrand();
  const [navOpen, setNavOpen] = useState(false);
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [confirmReset, setConfirmReset] = useState(false);
  const [resetError, setResetError] = useState(null);

  // Protect dashboard routes
  useEffect(() => {
    if (!isLoading && !isAuthenticated) {
      router.push("/auth/login");
    }
  }, [isLoading, isAuthenticated, router]);

  // Below the md breakpoint the navigation opens from a button
  useEffect(() => {
    if (!navOpen) return;
    const onKeyDown = (e) => e.key === "Escape" && setNavOpen(false);
    document.addEventListener("keydown", onKeyDown);
    return () => document.removeEventListener("keydown", onKeyDown);
  }, [navOpen]);

  const openPage = (href) => () => {
    setSettingsOpen(false);
    router.push(href);
  };

  const handleReset = async () => {
    setResetError(null);
    try {
      await apiJson("/api/auth/me/data", { method: "DELETE" });
      localStorage.removeItem("scrapeJobId");
      setConfirmReset(false);
      router.push("/onboarding");
    } catch (err) {
      setResetError(err.message);
    }
  };

  const handleLogout = () => {
    logout();
    router.push("/auth/login");
  };

  // Check if we're on the editor page (full screen, no sidebar)
  const isEditorPage = pathname.includes("/editor/");

  // Loading while checking auth, then the redirect to login
  if (isLoading || !isAuthenticated) {
    return (
      <div role="status" className="min-h-screen flex items-center justify-center text-ink-soft">
        {isLoading ? "Loading..." : "Redirecting to login..."}
      </div>
    );
  }

  if (isEditorPage) {
    return <div className="legacy">{children}</div>;
  }

  const isRedesigned = REDESIGNED.some((route) => route.test(pathname));

  return (
    <div className="min-h-screen md:flex" style={bandStyle(colors)}>
      {/* Sidebar, a top bar with a menu on phones */}
      <aside className="sticky top-0 z-30 md:z-10 shrink-0 md:w-60 md:h-dvh flex flex-col bg-rail">
        <div className="flex items-center justify-between px-5 md:px-8 py-3 md:pt-7 md:pb-0">
          <Link href="/dashboard" onClick={() => setNavOpen(false)} className="block">
            <span className="block text-[27px] leading-none font-medium tracking-[-0.035em]">AdOpt</span>
            <span className="block text-xs text-ink-soft mt-1.5">Optimize. Create. Launch.</span>
          </Link>
          <button
            type="button"
            onClick={() => setNavOpen(!navOpen)}
            aria-expanded={navOpen}
            aria-controls="dashboard-nav"
            className="md:hidden inline-flex items-center gap-2 min-h-11 -mr-3 px-3 text-[14.5px] font-medium hover:bg-hover"
          >
            {navOpen ? <X className="w-5 h-5" strokeWidth={1.6} /> : <Menu className="w-5 h-5" strokeWidth={1.6} />}
            Menu
          </button>
        </div>

        <div
          id="dashboard-nav"
          className={`${navOpen ? "flex" : "hidden"} md:flex absolute md:static top-full inset-x-0 max-h-[calc(100dvh-4.25rem)] md:max-h-none flex-1 min-h-0 flex-col overflow-y-auto bg-rail px-2 md:px-5 pt-1 md:pt-[30px] pb-5 md:pb-6 shadow-[0_24px_40px_rgba(30,36,31,0.18)] md:shadow-none`}
        >
          <nav aria-label="Main" className="grid gap-[3px]">
            {navItems.map((item) => {
              const isActive = pathname === item.href || (item.href !== "/dashboard" && pathname.startsWith(item.href));
              const Icon = item.icon;
              
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  onClick={() => setNavOpen(false)}
                  aria-current={isActive ? "page" : undefined}
                  className={`${navItemStyle} ${isActive ? "bg-band-tint text-band-ink font-semibold" : navItemIdle}`}
                >
                  <Icon className="w-[18px] h-[18px] shrink-0" strokeWidth={1.6} />
                  <span>{item.label}</span>
                </Link>
              );
            })}
          </nav>

          <div className="mx-3 my-3 md:my-5 h-px shrink-0 bg-line" />

          <div className="grid gap-[3px]">
            <button
              onClick={() => {
                setNavOpen(false);
                setSettingsOpen(true);
              }}
              className={`${navItemStyle} ${navItemIdle}`}
            >
              <Settings className="w-[18px] h-[18px] shrink-0" strokeWidth={1.6} />
              <span>Settings</span>
            </button>
            <button onClick={handleLogout} className={`${navItemStyle} ${navItemIdle}`}>
              <LogOut className="w-[18px] h-[18px] shrink-0" strokeWidth={1.6} />
              <span>Logout</span>
            </button>
          </div>

          {user && (
            <div className="mt-auto px-3 pt-5 text-[13px]">
              <p className="font-medium truncate" title={user.email}>{user.email}</p>
              {user.name && <p className="text-xs text-ink-soft mt-0.5 truncate">{user.name}</p>}
            </div>
          )}
        </div>
      </aside>

      <main className={`flex-1 min-w-0 min-h-screen ${isRedesigned ? "" : "legacy"}`}>
        {children}
      </main>

      {/* Settings Drawer */}
      <Drawer 
        isOpen={settingsOpen} 
        onClose={() => setSettingsOpen(false)}
        title="Settings"
        footer="AdOpt v1.0.0"
      >
        <DrawerItem onClick={openPage("/dashboard/profile")}>Account</DrawerItem>
        <DrawerItem>Notifications</DrawerItem>
        <DrawerItem onClick={openPage("/dashboard/credits")}>Billing</DrawerItem>
        <DrawerItem onClick={openPage("/dashboard/settings")}>Integrations</DrawerItem>
        
        <DrawerSeparator />
        
        <DrawerItem
          tone="danger"
          onClick={() => {
            setSettingsOpen(false);
            setConfirmReset(true);
          }}
        >
          Reset Data
        </DrawerItem>
        
        <DrawerSeparator />
        
        <DrawerItem tone="quiet">Privacy Policy</DrawerItem>
        <DrawerItem tone="quiet">Terms of Service</DrawerItem>
        <DrawerItem tone="quiet">Help & Support</DrawerItem>
      </Drawer>

      <Modal isOpen={confirmReset} onClose={() => setConfirmReset(false)} title="Reset all data?">
        <p className="text-ink-soft mb-6">
          Your brand DNA, campaigns and creatives will be deleted. Your account and credits stay. This cannot be undone.
        </p>
        {resetError && <Notice className="mb-4">{resetError}</Notice>}
        <Button className="w-full" onClick={handleReset}>Delete and start over</Button>
      </Modal>
    </div>
  );
}
