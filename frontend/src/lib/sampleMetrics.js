// AdOpt is not connected to an ad account, so there are no real results to show.
// These sample numbers are derived from each campaign's id, so they stay the same
// between visits, and grow with the number of creatives.

function randomFrom(seed) {
  let x = (seed * 2654435761) >>> 0;
  return () => {
    x = (Math.imul(x ^ (x >>> 15), 2246822519) + 0x9e3779b9) >>> 0;
    return x / 4294967296;
  };
}

/** Shown before there are any campaigns. */
const EXAMPLES = [
  { id: 101, name: "Summer Sale 2024", creativeCount: 5, status: "Active" },
  { id: 102, name: "Brand Awareness Q1", creativeCount: 4, status: "Paused" },
  { id: 103, name: "Product Launch", creativeCount: 3, status: "Active" },
  { id: 104, name: "Holiday Special", creativeCount: 2, status: "Completed" },
];

export const withExamples = (campaigns) =>
  campaigns.length ? campaigns.map((c) => ({ ...c, status: c.creativeCount ? "Active" : "Draft" })) : EXAMPLES;

export function sampleMetrics(campaigns) {
  const rows = campaigns.map((campaign) => {
    const random = randomFrom(campaign.id + 7);
    const impressions = Math.round((campaign.creativeCount || 0) * (9000 + random() * 14000));
    const clicks = Math.round(impressions * (0.018 + random() * 0.03));
    const conversions = Math.round(clicks * (0.03 + random() * 0.05));
    const spend = clicks * (0.35 + random() * 0.4);
    const revenue = conversions * (26 + random() * 22);
    return { ...campaign, impressions, clicks, conversions, spend, revenue };
  });

  const total = (key) => rows.reduce((sum, row) => sum + row[key], 0);
  const ratio = (a, b) => (total(b) ? total(a) / total(b) : 0);
  return {
    rows,
    impressions: total("impressions"),
    conversions: total("conversions"),
    spend: total("spend"),
    ctr: ratio("clicks", "impressions"),
    cpc: ratio("spend", "clicks"),
    roas: ratio("revenue", "spend"),
    conversionRate: ratio("conversions", "clicks"),
  };
}

export const compact = (n) => new Intl.NumberFormat("en", { notation: "compact", maximumFractionDigits: 1 }).format(n);
export const percent = (n) => `${(n * 100).toFixed(1)}%`;
export const money = (n, digits = 0) => new Intl.NumberFormat("en-US", { style: "currency", currency: "USD", minimumFractionDigits: digits, maximumFractionDigits: digits }).format(n);
