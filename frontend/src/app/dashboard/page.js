<<<<<<< Updated upstream
import Link from "next/link";
import { Megaphone } from "lucide-react";

export default function Page() {
    return (
        <div className="w-full">
            <div className="flex h-[calc(100vh-4rem)] w-full items-center justify-center">
                <div className="flex h-full w-full flex-col items-center justify-center rounded-xl border border-dashed bg-card p-10 text-center">
                    <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-full bg-secondary">
                        <Megaphone className="h-7 w-7 text-muted-foreground" />
                    </div>
                    <h1 className="mt-5 text-3xl font-semibold tracking-tight">No ads yet</h1>
                    <p className="mt-2 max-w-md text-sm text-muted-foreground">
                        When you create ads, they will show up here. Start with your first one below.
                    </p>
                    <div className="mt-6">
                        <Link
                            href="/dashboard/new"
                            className="inline-flex items-center justify-center rounded-md bg-secondary px-5 py-3 text-sm font-medium text-foreground hover:opacity-90"
                        >
                            Create your first ad
                        </Link>
                    </div>
                </div>
            </div>
        </div>
    );
}


=======
"use client";

import GlassCard from "@/components/ui/GlassCard";
import Button from "@/components/ui/Button";
import { useState } from "react";

export default function DashboardPage() {
  const [form, setForm] = useState({
    brand: "",
    product: "",
    audience: "",
    goal: "",
    tone: "",
  });

  function update(field) {
    return (e) => setForm((f) => ({ ...f, [field]: e.target.value }));
  }

  return (
    <div className="relative min-h-[100dvh] bg-grid-glow px-6 py-12">
      <div className="pointer-events-none absolute inset-0 opacity-40">
        <div className="absolute -top-20 -left-20 h-[30rem] w-[30rem] rounded-full bg-gradient-to-tr from-cyan-400/20 via-indigo-500/20 to-fuchsia-500/20 blur-3xl" />
        <div className="absolute -bottom-20 -right-20 h-[26rem] w-[26rem] rounded-full bg-gradient-to-tr from-fuchsia-500/20 via-indigo-500/20 to-cyan-400/20 blur-3xl" />
      </div>

      <div className="relative z-10 mx-auto max-w-6xl">
        <header className="mb-10 flex items-center justify-between">
          <div>
            <h1 className="title-gradient text-3xl font-semibold tracking-tight">Campaign Input</h1>
            <p className="mt-1 text-sm text-white/60">Define your campaign parameters for AI optimization</p>
          </div>
          <Button>
            <span>Optimize</span>
          </Button>
        </header>

        <GlassCard className="p-8">
          <form className="grid grid-cols-1 gap-8 md:grid-cols-2">
            <div className="md:col-span-1">
              <label htmlFor="brand" className="text-sm text-white/80">Brand Name</label>
              <input
                id="brand"
                className="input mt-2"
                placeholder='e.g., "TechFlow", "GreenLeaf Organics"'
                value={form.brand}
                onChange={update("brand")}
              />
              <p className="helper">Your company or product brand identity</p>
            </div>

            <div className="md:col-span-1">
              <label htmlFor="product" className="text-sm text-white/80">Product/Service</label>
              <input
                id="product"
                className="input mt-2"
                placeholder='e.g., "AI-powered project management tool"'
                value={form.product}
                onChange={update("product")}
              />
              <p className="helper">What you're advertising</p>
            </div>

            <div className="md:col-span-2">
              <label htmlFor="audience" className="text-sm text-white/80">Target Audience</label>
              <textarea
                id="audience"
                rows={4}
                className="input mt-2 resize-y"
                placeholder='e.g., "Tech-savvy professionals 25-40, seeking productivity tools"'
                value={form.audience}
                onChange={update("audience")}
              />
              <p className="helper">Demographics, interests, pain points</p>
            </div>

            <div className="md:col-span-1">
              <label htmlFor="goal" className="text-sm text-white/80">Campaign Goal</label>
              <input
                id="goal"
                className="input mt-2"
                placeholder='e.g., "Increase conversions by 30%"'
                value={form.goal}
                onChange={update("goal")}
              />
              <p className="helper">Primary objective</p>
            </div>

            <div className="md:col-span-1">
              <label htmlFor="tone" className="text-sm text-white/80">Tone & Style</label>
              <input
                id="tone"
                className="input mt-2"
                placeholder='e.g., "Professional & trustworthy"'
                value={form.tone}
                onChange={update("tone")}
              />
              <p className="helper">Voice of your ad</p>
            </div>

            <div className="md:col-span-2 flex items-center justify-end gap-3 pt-2">
              <button type="button" className="rounded-xl border border-white/10 px-5 py-3 text-sm text-white/80 hover:bg-white/5 transition-colors">Reset</button>
              <Button type="submit">
                <span>Generate Strategy</span>
              </Button>
            </div>
          </form>
        </GlassCard>
      </div>
    </div>
  );
}

>>>>>>> Stashed changes
