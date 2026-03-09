"use client";

import Pill from "@/components/ui/Pill";
import { TrendingUp, TrendingDown, Minus } from "lucide-react";

const metrics = [
  { label: "Total Impressions", value: "1.2M", change: "+12.5%", trend: "up" },
  { label: "Click-through Rate", value: "4.2%", change: "+0.8%", trend: "up" },
  { label: "Conversions", value: "8,432", change: "-2.1%", trend: "down" },
  { label: "Cost per Click", value: "$0.42", change: "0%", trend: "neutral" },
  { label: "Return on Ad Spend", value: "3.8x", change: "+0.4x", trend: "up" },
  { label: "Total Spend", value: "$12,450", change: "+5.2%", trend: "up" },
];

const campaigns = [
  { name: "Summer Sale 2024", status: "Active", impressions: "450K", ctr: "5.2%", spend: "$4,200" },
  { name: "Brand Awareness Q1", status: "Paused", impressions: "320K", ctr: "3.1%", spend: "$3,800" },
  { name: "Product Launch", status: "Active", impressions: "280K", ctr: "4.8%", spend: "$2,900" },
  { name: "Holiday Special", status: "Completed", impressions: "150K", ctr: "3.9%", spend: "$1,550" },
];

export default function MetricsPage() {
  return (
    <div className="min-h-screen bg-[#0f0d15] py-12 px-6">
      <div className="max-w-6xl mx-auto">
        {/* Header */}
        <div className="mb-10">
          <h1 className="text-3xl font-serif text-[#faf6f1] mb-2">Performance Metrics</h1>
          <p className="text-sm text-white/50">Track your campaign performance across all channels.</p>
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
                {campaigns.map((campaign) => (
                  <tr 
                    key={campaign.name} 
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
                    <td className="py-4 px-4 text-right text-white/70">{campaign.impressions}</td>
                    <td className="py-4 px-4 text-right text-white/70">{campaign.ctr}</td>
                    <td className="py-4 pl-4 text-right text-white">{campaign.spend}</td>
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
