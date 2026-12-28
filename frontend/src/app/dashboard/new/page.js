"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import Button from "@/components/ui/Button";
import Input from "@/components/ui/Input";
import GlassCard from "@/components/ui/GlassCard";
import LoadingState from "@/components/ui/LoadingState";
import Notice from "@/components/ui/Notice";
import { apiJson } from "@/lib/api";
import { Sparkles } from "lucide-react";

const toneOptions = ["Professional", "Playful", "Bold", "Minimal", "Informative"];
const optimizeOptions = ["ROAS", "CAC", "Remarketing", "Discovery"];

export default function NewAdPage() {
  const router = useRouter();
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState(null);
  const [form, setForm] = useState({
    productName: "",
    aboutProduct: "",
    mainMessage: "",
    targetAudience: "",
    tone: "Professional",
    includeCta: true,
    ctaText: "",
    optimizeFor: "ROAS",
  });

  const updateField = (field) => (e) => {
    setForm(prev => ({ ...prev, [field]: e.target.value }));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setIsLoading(true);
    setError(null);

    const post = (path, body) => apiJson(path, { method: "POST", body: JSON.stringify(body) });
    try {
      // The brief shapes the campaign now and is saved for the copy of every creative
      const { campaign: idea } = await post("/api/v1/campaigns/generate", {
        input: `${form.productName}: ${form.mainMessage}`,
        brief: form,
      });
      const { campaign } = await post("/api/v1/campaigns", { ...idea, brief: form });
      // Opens the campaign at the choice of ad format, because each creative costs a credit
      router.push(`/dashboard/campaign/${campaign.id}?add=1`);
    } catch (err) {
      setError(err.message);
      setIsLoading(false);
    }
  };

  if (isLoading) {
    return (
      <div className="min-h-screen bg-[#0f0d15] flex items-center justify-center">
        <div className="bg-[rgba(15,13,21,0.85)] backdrop-blur-2xl rounded-3xl p-12 w-full max-w-lg border border-[rgba(250,246,241,0.08)]">
          <LoadingState 
            messages={[
              "Analyzing your brand",
              "Generating creatives",
              "Optimizing layouts",
              "Crafting copy",
              "Almost ready"
            ]}
          />
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-[#0f0d15] py-12 px-6">
      <div className="max-w-4xl mx-auto">
        {/* Header */}
        <div className="mb-10">
          <h1 className="text-3xl font-serif text-[#faf6f1] mb-2">Create New Ad</h1>
          <p className="text-sm text-white/50">Tell us about your product and we'll generate stunning ad creatives.</p>
        </div>

        {/* Form */}
        <form onSubmit={handleSubmit} className="space-y-8">
          {/* Basic Info */}
          <GlassCard className="p-8">
            <h2 className="text-lg font-medium text-white mb-6">Product Details</h2>
            <div className="grid gap-6 md:grid-cols-2">
              <Input
                label="Product Name"
                placeholder="e.g., SuperWidget Pro"
                value={form.productName}
                onChange={updateField("productName")}
                required
              />
              <Input
                label="Target Audience"
                placeholder="e.g., Young GenZ professionals"
                value={form.targetAudience}
                onChange={updateField("targetAudience")}
                required
              />
            </div>
            <div className="mt-6">
              <label className="block text-xs font-medium uppercase tracking-[0.08em] text-white/50 mb-2">About Product</label>
              <textarea
                aria-label="About product"
                value={form.aboutProduct}
                onChange={updateField("aboutProduct")}
                placeholder="Briefly describe the product, audience, differentiators..."
                className="w-full py-4 px-5 rounded-2xl bg-[rgba(250,246,241,0.03)] border border-[rgba(250,246,241,0.08)] text-[#faf6f1] text-base placeholder:text-white/35 min-h-28 resize-none transition-all duration-300 focus:outline-none focus:border-[rgba(232,168,124,0.4)]"
                required
              />
            </div>
          </GlassCard>

          {/* Campaign Goals */}
          <GlassCard className="p-8">
            <h2 className="text-lg font-medium text-white mb-6">Campaign Goals</h2>
            <div className="space-y-6">
              <Input
                label="Main Message / Goal"
                placeholder="e.g., Increase brand awareness, Drive sales"
                value={form.mainMessage}
                onChange={updateField("mainMessage")}
                required
              />

              {/* Tone Selection */}
              <div>
                <label className="block text-xs font-medium uppercase tracking-[0.08em] text-white/50 mb-3">Tone & Style</label>
                <div className="flex flex-wrap gap-2">
                  {toneOptions.map((tone) => (
                    <button
                      key={tone}
                      type="button"
                      aria-pressed={form.tone === tone}
                      onClick={() => setForm(prev => ({ ...prev, tone }))}
                      className={`inline-flex items-center justify-center px-4 py-2 rounded-full text-sm font-medium transition-all ${
                        form.tone === tone 
                          ? "bg-[rgba(232,168,124,0.2)] border border-[rgba(232,168,124,0.5)] text-[#e8a87c]" 
                          : "bg-[#252230] text-white/70 hover:bg-white/10"
                      }`}
                    >
                      {tone}
                    </button>
                  ))}
                </div>
              </div>

              {/* Optimize For */}
              <div>
                <label className="block text-xs font-medium uppercase tracking-[0.08em] text-white/50 mb-3">Optimize For</label>
                <div className="flex flex-wrap gap-2">
                  {optimizeOptions.map((opt) => (
                    <button
                      key={opt}
                      type="button"
                      aria-pressed={form.optimizeFor === opt}
                      onClick={() => setForm(prev => ({ ...prev, optimizeFor: opt }))}
                      className={`inline-flex items-center justify-center px-4 py-2 rounded-full text-sm font-medium transition-all ${
                        form.optimizeFor === opt 
                          ? "bg-[rgba(232,168,124,0.2)] border border-[rgba(232,168,124,0.5)] text-[#e8a87c]" 
                          : "bg-[#252230] text-white/70 hover:bg-white/10"
                      }`}
                    >
                      {opt}
                    </button>
                  ))}
                </div>
              </div>
            </div>
          </GlassCard>

          {/* CTA Options */}
          <GlassCard className="p-8">
            <h2 className="text-lg font-medium text-white mb-6">Call to Action</h2>
            <div className="space-y-6">
              <div className="flex items-center gap-4">
                <label className="text-sm text-white/70">Include CTA button?</label>
                <button
                  type="button"
                  role="switch"
                  aria-checked={form.includeCta}
                  aria-label="Include CTA button"
                  onClick={() => setForm(prev => ({ ...prev, includeCta: !prev.includeCta }))}
                  className={`relative w-12 h-6 rounded-full transition-colors ${
                    form.includeCta ? "bg-[#e8a87c]" : "bg-white/10"
                  }`}
                >
                  <div 
                    className={`absolute top-1 w-4 h-4 rounded-full bg-white shadow-sm transition-all duration-200 ${
                      form.includeCta ? "left-7" : "left-1"
                    }`}
                  />
                </button>
              </div>

              {form.includeCta && (
                <Input
                  label="CTA Text"
                  placeholder="e.g., Shop Now, Learn More, Get Started"
                  value={form.ctaText}
                  onChange={updateField("ctaText")}
                />
              )}
            </div>
          </GlassCard>

          {error && <Notice>{error}</Notice>}

          {/* Submit */}
          <div className="flex justify-end gap-4">
            <Button variant="outline" type="button" onClick={() => router.back()}>
              Cancel
            </Button>
            <Button variant="magic" type="submit">
              <Sparkles className="w-4 h-4" />
              <span>Generate Ads</span>
            </Button>
          </div>
        </form>
      </div>
    </div>
  );
}
