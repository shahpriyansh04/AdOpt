import Link from "next/link";
import { ArrowRight } from "lucide-react";
import DemoBadge from "@/components/ui/DemoBadge";
import { ANGLES } from "@/lib/angles";

/** One campaign in a list, like a track on a sleeve. */
export default function CampaignRow({ campaign }) {
  const angle = ANGLES[campaign.angle];
  const count = campaign.creativeCount || 0;

  return (
    <Link
      href={`/dashboard/campaign/${campaign.id}`}
      className="group relative isolate py-5 md:py-6 grid grid-cols-[1fr_auto] md:grid-cols-[120px_minmax(0,1fr)_110px_20px] items-baseline gap-x-6 gap-y-2 border-b border-line before:absolute before:-z-10 before:inset-y-0 before:-inset-x-3 before:transition-colors hover:before:bg-hover"
    >
      <span className="flex items-center gap-2 text-sm">
        {angle && <angle.icon className="w-[17px] h-[17px]" strokeWidth={1.6} />}
        {angle?.label}
      </span>
      <span className="col-span-2 md:col-span-1 row-start-2 md:row-start-auto min-w-0">
        <span className="flex flex-wrap items-center gap-x-3 gap-y-1">
          <span className="min-w-0 text-xl leading-snug font-medium tracking-[-0.015em] [overflow-wrap:anywhere]">{campaign.name}</span>
          {campaign.isDemo && <DemoBadge />}
        </span>
        {campaign.description && <span className="block mt-1 max-w-[68ch] text-[15px] text-ink-soft">{campaign.description}</span>}
      </span>
      <span className="text-sm text-ink-soft md:text-right">{count} {count === 1 ? "creative" : "creatives"}</span>
      <ArrowRight className="hidden md:block self-center w-[18px] h-[18px] transition-transform group-hover:translate-x-1" strokeWidth={1.6} />
    </Link>
  );
}
