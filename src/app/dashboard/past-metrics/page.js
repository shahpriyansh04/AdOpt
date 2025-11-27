"use client";

import { Fragment, useMemo, useState } from "react";
import GlassCard from "@/components/ui/GlassCard";
import Button from "@/components/ui/Button";
import {
    Activity,
    ArrowUpRight,
    BarChart3,
    CalendarRange,
    LineChart,
    Sparkles,
    TrendingUp,
} from "lucide-react";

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
        impressions: 1250000,
        ctr: 6.4,
        conversions: 5400,
        platforms: ["Performance Max", "YouTube", "Discovery"],
        highlights: [
            "Creative refresh every 5 days lifted CTR by 18%",
            "Leveraged audience signals from CRM uploads",
        ],
    },
    {
        id: "CMP-2108",
        name: "Search Ads - GenZ Wearables",
        status: "Paused",
        spend: 540000,
        roas: 3.4,
        cpa: 720,
        date: "Sep 28, 2024",
        impressions: 780000,
        ctr: 4.2,
        conversions: 2150,
        platforms: ["Search", "Performance Max"],
        highlights: [
            "Paused due to supply constraints",
            "Shared budgets across 12 high-intent keyword groups",
        ],
    },
    {
        id: "CMP-2107",
        name: "Display - Awareness Burst",
        status: "Completed",
        spend: 310000,
        roas: 2.9,
        cpa: 960,
        date: "Sep 04, 2024",
        impressions: 2210000,
        ctr: 1.9,
        conversions: 990,
        platforms: ["Display", "YouTube Shorts"],
        highlights: [
            "High VTR on short-form placements",
            "Lowered CPM by 22% using custom affinity",
        ],
    },
    {
        id: "CMP-2106",
        name: "Shopping Ads - Q3 Drop",
        status: "Completed",
        spend: 440000,
        roas: 3.7,
        cpa: 610,
        date: "Aug 18, 2024",
        impressions: 980000,
        ctr: 3.7,
        conversions: 1800,
        platforms: ["Shopping", "Search", "Display Remarketing"],
        highlights: [
            "Merchant feed scored 96/100 health",
            "Top SKU bundle delivered 37% of revenue",
        ],
    },
];

const RANGE_OPTIONS = [
    { label: "Last 30 Days", value: "30" },
    { label: "Quarter to Date", value: "90" },
    { label: "Year to Date", value: "365" },
];

const TREND_SERIES = [
    { label: "May", spend: 2.4, roas: 2.8 },
    { label: "Jun", spend: 2.9, roas: 3.2 },
    { label: "Jul", spend: 3.1, roas: 3.5 },
    { label: "Aug", spend: 3.4, roas: 3.7 },
    { label: "Sep", spend: 3.9, roas: 3.9 },
    { label: "Oct", spend: 4.6, roas: 4.8 },
];

const CHANNEL_SPLIT = [
    { label: "Search", value: 32, color: "from-fuchsia-500 to-pink-500" },
    { label: "Shopping", value: 24, color: "from-cyan-400 to-sky-400" },
    { label: "Performance Max", value: 18, color: "from-indigo-500 to-purple-500" },
    { label: "Video", value: 14, color: "from-emerald-400 to-lime-400" },
    { label: "Display", value: 12, color: "from-amber-400 to-orange-400" },
];

export default function PastMetricsPage() {
    const [range, setRange] = useState("90");
    const [expandedId, setExpandedId] = useState(null);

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

                <div className="grid gap-6 lg:grid-cols-2">
                    <GlassCard className="p-6 space-y-6">
                        <div className="flex items-center justify-between">
                            <div>
                                <h2 className="text-lg font-semibold text-white">ROAS vs Spend</h2>
                                <p className="text-sm text-white/60">Quarterly progression across channels.</p>
                            </div>
                            <LineChart className="h-5 w-5 text-white/60" />
                        </div>
                        <TrendChart data={TREND_SERIES} />
                    </GlassCard>

                    <GlassCard className="p-6 space-y-6">
                        <div className="flex items-center justify-between">
                            <div>
                                <h2 className="text-lg font-semibold text-white">Channel Split</h2>
                                <p className="text-sm text-white/60">Share of optimized spend.</p>
                            </div>
                            <Sparkles className="h-5 w-5 text-white/60" />
                        </div>
                        <ChannelBars data={CHANNEL_SPLIT} />
                    </GlassCard>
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
                                {filteredCampaigns.map((campaign) => {
                                    const isExpanded = expandedId === campaign.id;
                                    return (
                                        <Fragment key={campaign.id}>
                                            <tr
                                                className="border-t border-white/5 cursor-pointer transition hover:bg-white/5"
                                                onClick={() => setExpandedId(isExpanded ? null : campaign.id)}
                                                role="button"
                                                tabIndex={0}
                                            >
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
                                            {isExpanded && (
                                                <tr className="border-t border-white/5 bg-white/5">
                                                    <td colSpan={6} className="px-6 py-5">
                                                        <CampaignDetail data={campaign} />
                                                    </td>
                                                </tr>
                                            )}
                                        </Fragment>
                                    );
                                })}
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

function TrendChart({ data }) {
    const maxSpend = Math.max(...data.map((d) => d.spend));
    const maxRoas = Math.max(...data.map((d) => d.roas));
    const chartWidth = 500;
    const chartHeight = 200;
    const padding = 24;

    const spendPoints = data
        .map((point, index) => {
            const x = padding + (index / (data.length - 1)) * (chartWidth - padding * 2);
            const y = chartHeight - padding - (point.spend / maxSpend) * (chartHeight - padding * 2);
            return `${x},${y}`;
        })
        .join(" ");

    const roasPoints = data
        .map((point, index) => {
            const x = padding + (index / (data.length - 1)) * (chartWidth - padding * 2);
            const y = chartHeight - padding - (point.roas / maxRoas) * (chartHeight - padding * 2);
            return `${x},${y}`;
        })
        .join(" ");

    return (
        <div className="w-full">
            <svg viewBox={`0 0 ${chartWidth} ${chartHeight}`} className="w-full">
                <polyline
                    fill="none"
                    stroke="url(#spendGradient)"
                    strokeWidth="3"
                    points={spendPoints}
                    strokeLinecap="round"
                />
                <polyline
                    fill="none"
                    stroke="url(#roasGradient)"
                    strokeWidth="3"
                    points={roasPoints}
                    strokeLinecap="round"
                    opacity={0.8}
                />
                <defs>
                    <linearGradient id="spendGradient" x1="0%" y1="0%" x2="100%" y2="0%">
                        <stop offset="0%" stopColor="#f472b6" />
                        <stop offset="100%" stopColor="#c084fc" />
                    </linearGradient>
                    <linearGradient id="roasGradient" x1="0%" y1="0%" x2="100%" y2="0%">
                        <stop offset="0%" stopColor="#22d3ee" />
                        <stop offset="100%" stopColor="#34d399" />
                    </linearGradient>
                </defs>
            </svg>
            <div className="mt-4 flex items-center gap-4 text-xs text-white/60">
                <span className="flex items-center gap-1">
                    <span className="h-1.5 w-6 rounded-full bg-gradient-to-r from-pink-400 to-purple-400" />
                    Spend (₹M)
                </span>
                <span className="flex items-center gap-1">
                    <span className="h-1.5 w-6 rounded-full bg-gradient-to-r from-cyan-400 to-emerald-400" />
                    ROAS (x)
                </span>
            </div>
        </div>
    );
}

function ChannelBars({ data }) {
    return (
        <div className="space-y-4">
            {data.map((channel) => (
                <div key={channel.label}>
                    <div className="mb-1 flex items-center justify-between text-xs text-white/60">
                        <span>{channel.label}</span>
                        <span>{channel.value}%</span>
                    </div>
                    <div className="relative h-2 rounded-full bg-white/10">
                        <div
                            className={`absolute inset-y-0 rounded-full bg-gradient-to-r ${channel.color}`}
                            style={{ width: `${channel.value}%` }}
                        />
                    </div>
                </div>
            ))}
        </div>
    );
}

function CampaignDetail({ data }) {
    return (
        <div className="grid gap-5 md:grid-cols-3">
            <div>
                <p className="text-xs uppercase tracking-wide text-white/50">Impressions</p>
                <p className="text-2xl font-semibold text-white mt-1">
                    {data.impressions.toLocaleString()}
                </p>
            </div>
            <div>
                <p className="text-xs uppercase tracking-wide text-white/50">CTR</p>
                <p className="text-2xl font-semibold text-white mt-1">{data.ctr}%</p>
            </div>
            <div>
                <p className="text-xs uppercase tracking-wide text-white/50">Conversions</p>
                <p className="text-2xl font-semibold text-white mt-1">{data.conversions.toLocaleString()}</p>
            </div>
            <div className="md:col-span-1">
                <p className="text-xs uppercase tracking-wide text-white/50">Channels</p>
                <div className="mt-2 flex flex-wrap gap-2">
                    {data.platforms.map((platform) => (
                        <span
                            key={platform}
                            className="rounded-full border border-white/10 bg-white/5 px-3 py-1 text-xs text-white/80"
                        >
                            {platform}
                        </span>
                    ))}
                </div>
            </div>
            <div className="md:col-span-2">
                <p className="text-xs uppercase tracking-wide text-white/50">Insights</p>
                <ul className="mt-2 space-y-2 text-sm text-white/80">
                    {data.highlights.map((item) => (
                        <li key={item} className="rounded-xl bg-black/20 px-3 py-2">
                            {item}
                        </li>
                    ))}
                </ul>
            </div>
        </div>
    );
}


