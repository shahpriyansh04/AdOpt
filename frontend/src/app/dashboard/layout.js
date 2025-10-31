import Link from "next/link";
import { Megaphone, LineChart, Settings, User2 } from "lucide-react";

export default function DashboardLayout({ children }) {
    return (
        <div className="min-h-screen flex bg-[radial-gradient(1200px_600px_at_80%_-10%,oklch(0.97_0_0),transparent)] dark:bg-[radial-gradient(1200px_600px_at_80%_-10%,oklch(0.2_0_0),transparent)]">
            <aside className="w-64 shrink-0 border-r border-sidebar-border p-6 bg-sidebar/80 backdrop-blur">
                <div className="mb-6">
                    <div className="text-2xl font-extrabold tracking-tight">AdOpt</div>
                    <div className="mt-1 text-xs text-muted-foreground">Optimize. Create. Launch.</div>
                </div>
                <nav className="space-y-1">
                    <Link
                        href="/dashboard"
                        className="flex items-center gap-2 rounded-md px-3 py-2 text-sm bg-sidebar-accent text-sidebar-accent-foreground shadow-sm"
                    >
                        <Megaphone className="h-4 w-4" />
                        Ads
                    </Link>
                    <Link
                        href="/dashboard/past-metrics"
                        className="flex items-center gap-2 rounded-md px-3 py-2 text-sm text-muted-foreground hover:bg-secondary hover:text-foreground"
                    >
                        <LineChart className="h-4 w-4" />
                        Past Metrics
                    </Link>
                    <Link
                        href="/dashboard/settings"
                        className="flex items-center gap-2 rounded-md px-3 py-2 text-sm text-muted-foreground hover:bg-secondary hover:text-foreground"
                    >
                        <Settings className="h-4 w-4" />
                        Settings
                    </Link>
                    <Link
                        href="/dashboard/profile"
                        className="flex items-center gap-2 rounded-md px-3 py-2 text-sm text-muted-foreground hover:bg-secondary hover:text-foreground"
                    >
                        <User2 className="h-4 w-4" />
                        Profile
                    </Link>
                </nav>
                <div className="mt-6 rounded-md border bg-card p-3 text-xs text-muted-foreground">
                    Tip: You can start from Ads and come back to others later.
                </div>
            </aside>
            <main className="flex-1 p-8">{children}</main>
        </div>
    );
}


