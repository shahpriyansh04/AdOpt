"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import CampaignCard from "@/components/CampaignCard";
import Button from "@/components/ui/Button";
import Notice from "@/components/ui/Notice";
import { apiJson } from "@/lib/api";

export default function CampaignsPage() {
  const router = useRouter();
  const [campaigns, setCampaigns] = useState(null);
  const [error, setError] = useState(null);

  useEffect(() => {
    apiJson("/api/v1/campaigns")
      .then((data) => setCampaigns(data.campaigns))
      .catch((err) => setError(err.message));
  }, []);

  return (
    <div className="max-w-6xl mx-auto px-6 py-12">
      <div className="flex items-center justify-between gap-4 mb-10">
        <h1 className="text-3xl font-serif text-[#faf6f1]">Campaigns</h1>
        <Button onClick={() => router.push("/dashboard/new")}>New campaign</Button>
      </div>
      {error && <Notice>{error}</Notice>}
      {campaigns?.length === 0 && (
        <p className="text-white/50">No campaigns yet. Start from a suggestion on Home or write your own brief.</p>
      )}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
        {campaigns?.map((campaign) => <CampaignCard key={campaign.id} campaign={campaign} />)}
      </div>
    </div>
  );
}
