"use client";

import { useMemo, useState } from "react";
import GlassCard from "@/components/ui/GlassCard";
import Button from "@/components/ui/Button";
import { Activity, ArrowUpRight, BarChart3, CalendarRange, TrendingUp } from "lucide-react";

const SUMMARY_METRICS = [
    {
        label: "Total Ad Spend",
        value: "₹4.8M",
        change: "+12.4%",
        icon: BarChart3,
    },
    {
        label: "Average ROAS",
        value: "4.1x",
        change: "+0.6x",
        icon: TrendingUp,
    },
    {
        label: "Leads Generated",
        value: "32,450",
        change: "+18.2%",
        icon: Activity,
    },
];

const CAMPAIGN_HISTORY = [
    {
        id: "CMP-2109",
        name: "Holiday Performance Max",
        status: "Completed",
        spend: 820000,
        roas: 4.8,
        cpa: 480,
        date: "Oct 12, 2024",
    },
    {
        id: "CMP-2108",
        name: "Search Ads - GenZ Wearables",
        status: "Paused",
        spend: 540000,
        roas: 3.4,
        cpa: 720,
        date: "Sep 28, 2024",
    },
    {
        id: "CMP-2107",
        name: "Display - Awareness Burst",
        status: "Completed",
        spend: 310000,
        roas: 2.9,
        cpa: 960,
        date: "Sep 04, 2024",
    },
    {
        id: "CMP-2106",
        name: "Shopping Ads - Q3 Drop",
        status: "Completed",
        spend: 440000,
        roas: 3.7,
        cpa: 610,
        date: "Aug 18, 2024",
    },
];

const RANGE_OPTIONS = [
    { label: "Last 30 Days", value: "30" },
    { label: "Quarter to Date", value: "90" },
    { label: "Year to Date", value: "365" },
];

export default function PastMetricsPage() {
    const [range, setRange] = useState("90");

    const filteredCampaigns = useMemo(() => {
        if (range === "30") {
            return CAMPAIGN_HISTORY.slice(0, 2);
        }
        if (range === "90") {
            return CAMPAIGN_HISTORY;
        }
        return [
            ...CAMPAIGN_HISTORY,
            {
                id: "CMP-2102",
                name: "Always-on Remarketing",
                status: "Completed",
                spend: 670000,
                roas: 4.4,
                cpa: 530,
                date: "Jun 10, 2024",
            },
            {
                id: "CMP-2101",
                name: "App Installs Sprint",
                status: "Completed",
                spend: 390000,
                roas: 2.6,
                cpa: 840,
                date: "May 22, 2024",
            },
        ];
    }, [range]);

    return (
        <div className="relative min-h-[100dvh] bg-grid-glow px-6 py-10">
            <div className="pointer-events-none absolute inset-0 opacity-40">
                <div className="absolute -top-20 -left-20 h-[30rem] w-[30rem] rounded-full bg-gradient-to-tr from-cyan-400/20 via-indigo-500/20 to-fuchsia-500/20 blur-3xl" />
                <div className="absolute -bottom-20 -right-20 h-[26rem] w-[26rem] rounded-full bg-gradient-to-tr from-fuchsia-500/20 via-indigo-500/20 to-cyan-400/20 blur-3xl" />
            </div>

            <div className="relative z-10 mx-auto max-w-6xl space-y-8">
                <header className="flex flex-col gap-4 md:flex-row md:items-center md:justify-between">
                    <div>
                        <h1 className="title-gradient text-3xl font-semibold tracking-tight">Past Metrics</h1>
                        <p className="mt-1 text-sm text-white/60">Review previous campaign performance and insights.</p>
                    </div>
                    <Button className="w-full md:w-auto">
                        <span>Export Report</span>
                        <ArrowUpRight className="h-4 w-4" />
                    </Button>
                </header>

                <div className="grid gap-4 md:grid-cols-3">
                    {SUMMARY_METRICS.map((metric) => (
                        <GlassCard key={metric.label} className="p-5">
                            <div className="flex items-start justify-between">
                                <div>
                                    <p className="text-xs uppercase tracking-wide text-white/50">{metric.label}</p>
                                    <p className="mt-2 text-2xl font-semibold text-white">{metric.value}</p>
                                </div>
                                <metric.icon className="h-5 w-5 text-white/60" />
                            </div>
                            <div className="mt-4 inline-flex items-center gap-1 text-xs font-medium text-emerald-300">
                                <ArrowUpRight className="h-3.5 w-3.5" />
                                {metric.change} vs prev period
                            </div>
                        </GlassCard>
                    ))}
                </div>

                <GlassCard className="p-6">
                    <div className="flex flex-col gap-4 md:flex-row md:items-center md:justify-between">
                        <div>
                            <h2 className="text-lg font-semibold text-white">Campaign History</h2>
                            <p className="text-sm text-white/60">Performance snapshot of recent runs.</p>
                        </div>
                        <div className="flex items-center gap-3">
                            <CalendarRange className="h-4 w-4 text-white/60" />
                            <select
                                value={range}
                                onChange={(e) => setRange(e.target.value)}
                                className="input bg-white/5 text-sm"
                            >
                                {RANGE_OPTIONS.map((opt) => (
                                    <option key={opt.value} value={opt.value}>
                                        {opt.label}
                                    </option>
                                ))}
                            </select>
                        </div>
                    </div>

                    <div className="mt-6 overflow-x-auto rounded-2xl border border-white/10 bg-white/5">
                        <table className="min-w-full text-left text-sm text-white/80">
                            <thead className="text-xs uppercase text-white/50">
                                <tr>
                                    <th className="px-6 py-4">Campaign</th>
                                    <th className="px-6 py-4">Status</th>
                                    <th className="px-6 py-4">Spend</th>
                                    <th className="px-6 py-4">ROAS</th>
                                    <th className="px-6 py-4">CPA</th>
                                    <th className="px-6 py-4">Date</th>
                                </tr>
                            </thead>
                            <tbody>
                                {filteredCampaigns.map((campaign) => (
                                    <tr key={campaign.id} className="border-t border-white/5">
                                        <td className="px-6 py-4">
                                            <div className="font-medium text-white">{campaign.name}</div>
                                            <div className="text-xs text-white/50">{campaign.id}</div>
                                        </td>
                                        <td className="px-6 py-4">
                                            <span
                                                className={`rounded-full px-2.5 py-1 text-xs font-medium ${campaign.status === "Completed"
                                                    ? "bg-emerald-500/10 text-emerald-200"
                                                    : "bg-amber-500/10 text-amber-200"
                                                    }`}
                                            >
                                                {campaign.status}
                                            </span>
                                        </td>
                                        <td className="px-6 py-4 font-medium text-white">
                                            ₹{campaign.spend.toLocaleString()}
                                        </td>
                                        <td className="px-6 py-4">{campaign.roas.toFixed(1)}x</td>
                                        <td className="px-6 py-4">₹{campaign.cpa.toLocaleString()}</td>
                                        <td className="px-6 py-4 text-white/60">{campaign.date}</td>
                                    </tr>
                                ))}
                            </tbody>
                        </table>
                    </div>
                </GlassCard>

                <GlassCard className="p-6">
                    <div className="flex items-center justify-between">
                        <div>
                            <h2 className="text-lg font-semibold text-white">Metric Trends</h2>
                            <p className="text-sm text-white/60">High-level progression of ROAS vs spend.</p>
                        </div>
                        <span className="text-xs uppercase tracking-wide text-white/50">Synthetic Preview</span>
                    </div>

                    <div className="mt-6 space-y-5">
                        {filteredCampaigns.map((campaign) => (
                            <div key={campaign.id}>
                                <div className="mb-1 flex items-center justify-between text-xs text-white/60">
                                    <span>{campaign.name}</span>
                                    <span>{campaign.roas.toFixed(1)}x ROAS</span>
                                </div>
                                <div className="relative h-2 rounded-full bg-white/10">
                                    <div
                                        className="absolute inset-y-0 rounded-full bg-gradient-to-r from-fuchsia-500 to-cyan-400"
                                        style={{ width: `${campaign.roas * 20}%` }}
                                    />
                                </div>
                            </div>
                        ))}
                    </div>
                </GlassCard>
            </div>
        </div>
    );
}


