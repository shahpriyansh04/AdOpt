"use client";

import { useState, useEffect } from "react";
import { TrendingUp, TrendingDown, Minus } from "lucide-react";
import Pill from "@/components/ui/Pill";
import DemoBadge from "@/components/ui/DemoBadge";
import Notice from "@/components/ui/Notice";
import { apiJson } from "@/lib/api";
import { compact, money, percent, sampleMetrics, withExamples } from "@/lib/sampleMetrics";

export default function MetricsPage() {
  const [campaigns, setCampaigns] = useState(null);
  const [error, setError] = useState(null);

  useEffect(() => {
    apiJson("/api/v1/campaigns")
      .then((data) => setCampaigns(data.campaigns))
      .catch((err) => setError(err.message));
  }, []);

  const totals = sampleMetrics(campaigns ? withExamples(campaigns) : []);
  const metrics = [
    { label: "Total Impressions", value: compact(totals.impressions), change: "+12.5%", trend: "up" },
    { label: "Click-through Rate", value: percent(totals.ctr), change: "+0.8%", trend: "up" },
    { label: "Conversions", value: totals.conversions.toLocaleString("en-US"), change: "-2.1%", trend: "down" },
    { label: "Cost per Click", value: money(totals.cpc, 2), change: "0%", trend: "neutral" },
    { label: "Return on Ad Spend", value: `${totals.roas.toFixed(1)}x`, change: "+0.4x", trend: "up" },
    { label: "Total Spend", value: money(totals.spend), change: "+5.2%", trend: "up" },
  ];

  return (
    <div className="min-h-screen bg-[#0f0d15] py-12 px-6">
      <div className="max-w-6xl mx-auto">
        {/* Header */}
        <div className="mb-10">
          <h1 className="text-3xl font-serif text-[#faf6f1] mb-2">Performance Metrics</h1>
          <p className="text-sm text-white/50">Track your campaign performance across all channels.</p>
          <p className="mt-4 text-xs text-white/50">
            <DemoBadge className="mr-2">Sample data</DemoBadge>
            No ad account is connected. These numbers show what results for your campaigns could look like here.
          </p>
          {error && <Notice className="mt-4">{error}</Notice>}
        </div>

        {/* Metrics Grid */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4 mb-10">
          {metrics.map((metric, index) => (
            <div 
              key={metric.label}
              className="bg-[#1c1924] rounded-3xl p-6 opacity-0 animate-fade-in"
              style={{ animationDelay: `${0.1 * index}s`, animationFillMode: "forwards" }}
            >
              <div className="flex flex-col h-full">
                <span className="text-xs font-medium uppercase tracking-[0.08em] text-white/50 mb-3">{metric.label}</span>
                <div className="flex items-end justify-between mt-auto">
                  <span className="text-3xl font-light text-white">{metric.value}</span>
                  <div className={`flex items-center gap-1.5 text-sm ${
                    metric.trend === "up" ? "text-[#e8a87c]" : 
                    metric.trend === "down" ? "text-red-400" : "text-white/50"
                  }`}>
                    {metric.trend === "up" && <TrendingUp className="w-4 h-4" />}
                    {metric.trend === "down" && <TrendingDown className="w-4 h-4" />}
                    {metric.trend === "neutral" && <Minus className="w-4 h-4" />}
                    <span>{metric.change}</span>
                  </div>
                </div>
              </div>
            </div>
          ))}
        </div>

        {/* Campaigns Table */}
        <div 
          className="bg-[#1c1924] rounded-3xl p-6 opacity-0 animate-fade-in"
          style={{ animationDelay: "0.6s", animationFillMode: "forwards" }}
        >
          <h2 className="text-lg font-medium text-white mb-6">Campaign Performance</h2>
          
          <div className="overflow-x-auto">
            <table className="w-full">
              <thead>
                <tr className="border-b border-white/10">
                  <th className="text-left text-xs font-medium uppercase tracking-[0.08em] text-white/50 py-3 pr-4">Campaign</th>
                  <th className="text-left text-xs font-medium uppercase tracking-[0.08em] text-white/50 py-3 px-4">Status</th>
                  <th className="text-right text-xs font-medium uppercase tracking-[0.08em] text-white/50 py-3 px-4">Impressions</th>
                  <th className="text-right text-xs font-medium uppercase tracking-[0.08em] text-white/50 py-3 px-4">CTR</th>
                  <th className="text-right text-xs font-medium uppercase tracking-[0.08em] text-white/50 py-3 pl-4">Spend</th>
                </tr>
              </thead>
              <tbody>
                {totals.rows.map((campaign) => (
                  <tr 
                    key={campaign.id} 
                    className="border-b border-white/5 hover:bg-white/5 transition-colors"
                  >
                    <td className="py-4 pr-4 text-white font-medium">{campaign.name}</td>
                    <td className="py-4 px-4">
                      <Pill color={
                        campaign.status === "Active" ? "amber" : 
                        campaign.status === "Paused" ? "lavender" : "filled"
                      }>
                        {campaign.status}
                      </Pill>
                    </td>
                    <td className="py-4 px-4 text-right text-white/70">{compact(campaign.impressions)}</td>
                    <td className="py-4 px-4 text-right text-white/70">{percent(campaign.impressions ? campaign.clicks / campaign.impressions : 0)}</td>
                    <td className="py-4 pl-4 text-right text-white">{money(campaign.spend)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    </div>
  );
}
