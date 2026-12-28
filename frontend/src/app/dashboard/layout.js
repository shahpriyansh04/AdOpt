"use client";

import { useState, useEffect } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import Drawer, { DrawerItem, DrawerSeparator } from "@/components/ui/Drawer";
import Button from "@/components/ui/Button";
import Modal from "@/components/ui/Modal";
import Notice from "@/components/ui/Notice";
import { useAuth } from "@/contexts/AuthContext";
import { apiJson } from "@/lib/api";
import { 
  LayoutGrid, 
  Megaphone, 
  LineChart, 
  Settings, 
  LogOut,
  Dna,
  Coins
} from "lucide-react";

const navItems = [
  { href: "/dashboard", icon: LayoutGrid, label: "Home" },
  { href: "/dashboard/campaign", icon: Megaphone, label: "Campaigns" },
  { href: "/dashboard/metrics", icon: LineChart, label: "Metrics" },
  { href: "/dashboard/brand-dna", icon: Dna, label: "Brand DNA" },
  { href: "/dashboard/credits", icon: Coins, label: "Credits" },
];

export default function DashboardLayout({ children }) {
  const pathname = usePathname();
  const router = useRouter();
  const { isAuthenticated, isLoading, logout, user } = useAuth();
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [confirmReset, setConfirmReset] = useState(false);
  const [resetError, setResetError] = useState(null);

  // Protect dashboard routes
  useEffect(() => {
    if (!isLoading && !isAuthenticated) {
      router.push("/auth/login");
    }
  }, [isLoading, isAuthenticated, router]);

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

  // Show loading while checking auth
  if (isLoading) {
    return (
      <div className="min-h-screen bg-[#0f0d15] flex items-center justify-center">
        <div className="text-white/50">Loading...</div>
      </div>
    );
  }

  // Don't render if not authenticated (will redirect)
  if (!isAuthenticated) {
    return (
      <div className="min-h-screen bg-[#0f0d15] flex items-center justify-center">
        <div className="text-white/50">Redirecting to login...</div>
      </div>
    );
  }

  if (isEditorPage) {
    return <>{children}</>;
  }

  return (
    <div className="min-h-screen flex bg-[#0f0d15]">
      {/* Sidebar */}
      <aside className="w-64 shrink-0 border-r border-white/5 bg-[#171520]/50 backdrop-blur-sm flex flex-col">
        <div className="p-6 flex-1">
          {/* Logo */}
          <Link href="/dashboard" className="block mb-8">
            <h1 className="text-2xl font-serif bg-gradient-to-r from-[#e8a87c] to-[#f5c9a8] bg-clip-text text-transparent tracking-tight">AdOpt</h1>
            <p className="text-xs text-white/40 mt-1">Optimize. Create. Launch.</p>
          </Link>

          {/* Navigation */}
          <nav className="space-y-1">
            {navItems.map((item) => {
              const isActive = pathname === item.href || (item.href !== "/dashboard" && pathname.startsWith(item.href));
              const Icon = item.icon;
              
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  className={`flex items-center gap-3 px-4 py-3 rounded-xl text-sm font-medium transition-all ${
                    isActive 
                      ? "bg-white/10 text-white" 
                      : "text-white/60 hover:bg-white/5 hover:text-white"
                  }`}
                >
                  <Icon className="w-4 h-4 flex-shrink-0" />
                  <span>{item.label}</span>
                </Link>
              );
            })}
          </nav>

          {/* Divider */}
          <div className="my-6 h-px bg-white/5" />

          {/* Secondary Nav */}
          <nav className="space-y-1">
            <button
              onClick={() => setSettingsOpen(true)}
              className="w-full flex items-center gap-3 px-4 py-3 rounded-xl text-sm font-medium text-white/60 hover:bg-white/5 hover:text-white transition-all"
            >
              <Settings className="w-4 h-4 flex-shrink-0" />
              <span>Settings</span>
            </button>
            <button
              onClick={handleLogout}
              className="w-full flex items-center gap-3 px-4 py-3 rounded-xl text-sm font-medium text-white/60 hover:bg-white/5 hover:text-red-400 transition-all"
            >
              <LogOut className="w-4 h-4 flex-shrink-0" />
              <span>Logout</span>
            </button>
          </nav>
        </div>

        {/* User Info */}
        <div className="p-6 pt-0">
          {user && (
            <div className="rounded-xl bg-white/5 p-4 border border-white/5">
              <p className="text-xs text-white/70 truncate">
                {user.email}
              </p>
              {user.name && (
                <p className="text-xs text-white/40 mt-1 truncate">
                  {user.name}
                </p>
              )}
            </div>
          )}
        </div>
      </aside>

      {/* Main Content */}
      <main className="flex-1 min-w-0 min-h-screen overflow-auto">
        {children}
      </main>

      {/* Settings Drawer */}
      <Drawer 
        isOpen={settingsOpen} 
        onClose={() => setSettingsOpen(false)}
        title="Settings"
      >
        <div className="space-y-1">
          <DrawerItem onClick={openPage("/dashboard/profile")}>Account</DrawerItem>
          <DrawerItem>Notifications</DrawerItem>
          <DrawerItem onClick={openPage("/dashboard/credits")}>Billing</DrawerItem>
          <DrawerItem onClick={openPage("/dashboard/settings")}>Integrations</DrawerItem>
        </div>
        
        <DrawerSeparator />
        
        <div className="space-y-1">
          <DrawerItem
            className="text-red-400 hover:text-red-300"
            onClick={() => {
              setSettingsOpen(false);
              setConfirmReset(true);
            }}
          >
            Reset Data
          </DrawerItem>
        </div>
        
        <DrawerSeparator />
        
        <div className="space-y-1">
          <DrawerItem className="text-white/40 text-sm">Privacy Policy</DrawerItem>
          <DrawerItem className="text-white/40 text-sm">Terms of Service</DrawerItem>
          <DrawerItem className="text-white/40 text-sm">Help & Support</DrawerItem>
        </div>

        <div className="absolute bottom-6 left-6 right-6">
          <p className="text-xs text-white/30 text-center">AdOpt v1.0.0</p>
        </div>
      </Drawer>

      <Modal isOpen={confirmReset} onClose={() => setConfirmReset(false)} title="Reset all data?">
        <p className="text-sm text-white/60 mb-6">
          Your brand DNA, campaigns and creatives will be deleted. Your account and credits stay. This cannot be undone.
        </p>
        {resetError && <Notice className="mb-4">{resetError}</Notice>}
        <Button className="w-full" onClick={handleReset}>Delete and start over</Button>
      </Modal>
    </div>
  );
}
