import Link from "next/link";
import { ArrowRight, Heart, Lightbulb, Megaphone } from "lucide-react";
import DemoBadge from "@/components/ui/DemoBadge";

const ANGLES = {
  educate: { label: "Educate", Icon: Lightbulb, bg: "bg-blue-400/10", color: "text-blue-400", border: "border-blue-400/20" },
  inspire: { label: "Inspire", Icon: Heart, bg: "bg-pink-400/10", color: "text-pink-400", border: "border-pink-400/20" },
  promote: { label: "Promote", Icon: Megaphone, bg: "bg-amber-400/10", color: "text-amber-400", border: "border-amber-400/20" },
};

export default function CampaignCard({ campaign }) {
  const angle = ANGLES[campaign.angle];
  const count = campaign.creativeCount || 0;

  return (
    <Link
      href={`/dashboard/campaign/${campaign.id}`}
      className={`h-full flex flex-col rounded-2xl bg-[#1c1924] p-6 group transition-all duration-300 hover:scale-[1.02] border ${angle?.border || "border-white/5"}`}
    >
      <div className="flex items-center gap-2 mb-4">
        {angle && (
          <span className={`w-8 h-8 rounded-full flex items-center justify-center ${angle.bg}`}>
            <angle.Icon className={`w-5 h-5 ${angle.color}`} />
          </span>
        )}
        {angle && <span className={`text-xs font-medium uppercase tracking-wider ${angle.color}`}>{angle.label}</span>}
        {campaign.isDemo && <DemoBadge />}
      </div>
      <h3 className="text-lg font-medium text-white mb-2 group-hover:text-[#e8a87c] transition-colors">{campaign.name}</h3>
      {campaign.description && <p className="text-sm text-white/50 flex-grow mb-4">{campaign.description}</p>}
      <div className="flex items-center justify-between mt-auto pt-4 border-t border-white/5 text-white/30">
        <span className="text-xs">{count} {count === 1 ? "creative" : "creatives"}</span>
        <ArrowRight className="w-4 h-4" />
      </div>
    </Link>
  );
}
