import Link from "next/link";
import { Megaphone, LineChart, Settings, User2 } from "lucide-react";

export default function DashboardLayout({ children }) {
    return (
        <div className="min-h-screen flex relative">
            {/* Background with gradient glow */}
            <div className="fixed inset-0 bg-grid-glow pointer-events-none" />
            
            {/* Sidebar */}
            <aside className="relative z-10 w-64 shrink-0 glass border-r border-white/10 p-6">
                <div className="mb-6">
                    <div className="title-gradient text-2xl font-extrabold tracking-tight">AdOpt</div>
                    <div className="mt-1 text-xs text-white/60">Optimize. Create. Launch.</div>
                </div>
                <nav className="space-y-1">
                    <Link
                        href="/dashboard"
                        className="flex items-center gap-2 rounded-xl px-3 py-2.5 text-sm bg-white/10 text-white font-medium shadow-sm hover:bg-white/15 transition-all"
                    >
                        <Megaphone className="h-4 w-4" />
                        Ads
                    </Link>
                    <Link
                        href="/dashboard/past-metrics"
                        className="flex items-center gap-2 rounded-xl px-3 py-2.5 text-sm text-white/70 hover:bg-white/10 hover:text-white transition-all"
                    >
                        <LineChart className="h-4 w-4" />
                        Past Metrics
                    </Link>
                    <Link
                        href="/dashboard/settings"
                        className="flex items-center gap-2 rounded-xl px-3 py-2.5 text-sm text-white/70 hover:bg-white/10 hover:text-white transition-all"
                    >
                        <Settings className="h-4 w-4" />
                        Settings
                    </Link>
                    <Link
                        href="/dashboard/profile"
                        className="flex items-center gap-2 rounded-xl px-3 py-2.5 text-sm text-white/70 hover:bg-white/10 hover:text-white transition-all"
                    >
                        <User2 className="h-4 w-4" />
                        Profile
                    </Link>
                </nav>
                <div className="mt-6 rounded-xl glass border border-white/10 p-3 text-xs text-white/60">
                    Tip: You can start from Ads and come back to others later.
                </div>
            </aside>
            
            {/* Main content */}
            <main className="relative z-10 flex-1 min-h-screen">{children}</main>
        </div>
    );
}
