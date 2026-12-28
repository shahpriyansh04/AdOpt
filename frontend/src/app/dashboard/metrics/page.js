"use client";

import { useState, useEffect } from "react";
import { TrendingUp, TrendingDown, Minus } from "lucide-react";
import DemoBadge from "@/components/ui/DemoBadge";
import Notice from "@/components/ui/Notice";
import { Band, PageHeader } from "@/components/ui/Page";
import Tag from "@/components/ui/Tag";
import { apiJson } from "@/lib/api";
import { compact, money, percent, sampleMetrics, withExamples } from "@/lib/sampleMetrics";

const TRENDS = {
  up: { icon: TrendingUp, color: "text-ink" },
  down: { icon: TrendingDown, color: "text-danger" },
  neutral: { icon: Minus, color: "text-ink-soft" },
};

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
    <div className="pb-16">
      <PageHeader title="Performance Metrics" description="Track your campaign performance across all channels." />
      <Band className="gap-x-4">
        <DemoBadge>Sample data</DemoBadge>
        <p className="flex-1 basis-72">No ad account is connected. These numbers show what results for your campaigns could look like here.</p>
      </Band>
      {error && <Notice className="mx-5 md:mx-12 mt-8">{error}</Notice>}

      {/* Metrics Grid: the gaps draw the lines */}
      <dl className="mx-5 md:mx-12 grid grid-cols-2 lg:grid-cols-3 gap-px bg-line border-b border-line">
        {metrics.map((metric) => {
          const trend = TRENDS[metric.trend];
          return (
            <div key={metric.label} className="py-6 md:py-8 pr-3 odd:pl-0 even:pl-4 lg:odd:pl-7 lg:even:pl-7 lg:nth-[3n+1]:pl-0 bg-surface">
              <dt className="text-sm text-ink-soft">{metric.label}</dt>
              <dd className="mt-1.5 flex flex-wrap items-baseline gap-x-4 gap-y-1">
                <span className="text-[28px] md:text-[38px] leading-tight font-medium tracking-[-0.03em]">{metric.value}</span>
                <span className={`flex items-center gap-1.5 text-sm font-medium ${trend.color}`}>
                  <trend.icon className="w-4 h-4" strokeWidth={1.6} />
                  {metric.change}
                </span>
              </dd>
            </div>
          );
        })}
      </dl>

      {/* Campaigns Table, two lines per campaign on phones */}
      <section className="mt-12 md:mt-16 px-5 md:px-12">
        <h2 className="mb-4 text-xl font-medium">Campaign Performance</h2>
        <table className="w-full text-[15px] max-md:block">
          <thead className="max-md:hidden">
            <tr className="border-b border-line-strong text-sm text-ink-soft">
              <th className="py-3 pr-4 text-left font-medium">Campaign</th>
              <th className="py-3 px-4 text-left font-medium">Status</th>
              <th className="py-3 px-4 text-right font-medium">Impressions</th>
              <th className="py-3 px-4 text-right font-medium">CTR</th>
              <th className="py-3 pl-4 text-right font-medium">Spend</th>
            </tr>
          </thead>
          <tbody className="max-md:block max-md:border-t max-md:border-line-strong">
            {totals.rows.map((campaign) => (
              <tr key={campaign.id} className="border-b border-line max-md:py-4 max-md:grid max-md:grid-cols-3 max-md:gap-y-3">
                <td className="py-4 max-md:py-0 pr-4 font-medium max-md:col-span-2">{campaign.name}</td>
                <td className="py-4 max-md:py-0 md:px-4 max-md:text-right">
                  <Tag strong={campaign.status === "Active"}>{campaign.status}</Tag>
                </td>
                <Figure label="Impressions">{compact(campaign.impressions)}</Figure>
                <Figure label="CTR">{percent(campaign.impressions ? campaign.clicks / campaign.impressions : 0)}</Figure>
                <Figure label="Spend" last>{money(campaign.spend)}</Figure>
              </tr>
            ))}
          </tbody>
        </table>
      </section>
    </div>
  );
}

/** A number in the table. On phones it carries its own column name. */
function Figure({ label, last = false, children }) {
  return (
    <td className={`py-4 md:text-right max-md:py-0 ${last ? "md:pl-4 max-md:text-right" : "md:px-4"}`}>
      <span className="md:hidden block text-xs text-ink-soft">{label}</span>
      {children}
    </td>
  );
}
