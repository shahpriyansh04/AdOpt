"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import CampaignRow from "@/components/CampaignRow";
import Button from "@/components/ui/Button";
import Notice from "@/components/ui/Notice";
import { Band, PageHeader } from "@/components/ui/Page";
import { useBrand } from "@/contexts/BrandContext";
import { apiJson } from "@/lib/api";

export default function CampaignsPage() {
  const router = useRouter();
  const brand = useBrand();
  const [campaigns, setCampaigns] = useState(null);
  const [error, setError] = useState(null);

  useEffect(() => {
    apiJson("/api/v1/campaigns")
      .then((data) => setCampaigns(data.campaigns))
      .catch((err) => setError(err.message));
  }, []);

  return (
    <div className="pb-16">
      <PageHeader title="Campaigns" action={<Button onClick={() => router.push("/dashboard/new")}>New campaign</Button>} />
      <Band>{brand.name && <span className="font-semibold">{brand.name}</span>}</Band>

      <div className="px-5 md:px-12">
        {error && <Notice className="mt-8">{error}</Notice>}
        {!campaigns && !error && (
          <div role="status" aria-label="Loading campaigns">
            {[1, 2, 3].map((i) => (
              <div key={i} className="py-6 border-b border-line">
                <div className="h-6 max-w-sm bg-rail animate-pulse" />
                <div className="mt-2.5 h-4 max-w-lg bg-rail animate-pulse" />
              </div>
            ))}
          </div>
        )}
        {campaigns?.length === 0 && (
          <p className="py-14 max-w-[40ch] text-xl leading-snug font-medium">No campaigns yet. Start from a suggestion on Home or write your own brief.</p>
        )}
        {campaigns?.map((campaign) => <CampaignRow key={campaign.id} campaign={campaign} />)}
      </div>
    </div>
  );
}
