"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import Button from "@/components/ui/Button";
import Input, { fieldStyle, labelStyle } from "@/components/ui/Input";
import LoadingState from "@/components/ui/LoadingState";
import Notice from "@/components/ui/Notice";
import { Band, FormSection, PageHeader } from "@/components/ui/Page";
import { useBrand } from "@/contexts/BrandContext";
import { apiJson } from "@/lib/api";
import { Sparkles } from "lucide-react";

const toneOptions = ["Professional", "Playful", "Bold", "Minimal", "Informative"];
const optimizeOptions = ["ROAS", "CAC", "Remarketing", "Discovery"];

/** One choice out of a few, shown side by side. */
function Choice({ label, options, value, onChange }) {
  return (
    <fieldset>
      <legend className={labelStyle}>{label}</legend>
      <div className="flex flex-wrap gap-2">
        {options.map((option) => (
          <button
            key={option}
            type="button"
            aria-pressed={value === option}
            onClick={() => onChange(option)}
            className={`min-h-11 px-4 border text-[15px] font-medium transition-colors ${
              value === option ? "bg-solid border-solid text-on-solid" : "border-line-strong hover:bg-hover"
            }`}
          >
            {option}
          </button>
        ))}
      </div>
    </fieldset>
  );
}

export default function NewAdPage() {
  const router = useRouter();
  const brand = useBrand();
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

  const header = (
    <PageHeader title="Create New Ad" description="Tell us about your product and we'll generate stunning ad creatives." />
  );

  if (isLoading) {
    return (
      <div>
        {header}
        <Band>
          <div className="w-full max-w-[860px] py-6">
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
        </Band>
      </div>
    );
  }

  return (
    <div className="pb-16">
      {header}
      <Band>{brand.name && <span className="font-semibold">{brand.name}</span>}</Band>

      <form onSubmit={handleSubmit} className="px-5 md:px-12 max-w-[1000px]">
        <FormSection title="Product Details">
          <div className="grid gap-5 sm:grid-cols-2">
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
            <label className="sm:col-span-2">
              <span className={labelStyle}>About Product</span>
              <textarea
                aria-label="About product"
                value={form.aboutProduct}
                onChange={updateField("aboutProduct")}
                placeholder="Briefly describe the product, audience, differentiators..."
                className={`${fieldStyle} block py-3 min-h-32 resize-none`}
                required
              />
            </label>
          </div>
        </FormSection>

        <FormSection title="Campaign Goals">
          <div className="space-y-6">
            <Input
              label="Main Message / Goal"
              placeholder="e.g., Increase brand awareness, Drive sales"
              value={form.mainMessage}
              onChange={updateField("mainMessage")}
              required
            />
            <Choice label="Tone & Style" options={toneOptions} value={form.tone} onChange={(tone) => setForm((prev) => ({ ...prev, tone }))} />
            <Choice label="Optimize For" options={optimizeOptions} value={form.optimizeFor} onChange={(optimizeFor) => setForm((prev) => ({ ...prev, optimizeFor }))} />
          </div>
        </FormSection>

        <FormSection title="Call to Action">
          <div className="space-y-5">
            <div className="flex items-center gap-4 min-h-8">
              <span className="text-[15px]">Include CTA button?</span>
              <button
                type="button"
                role="switch"
                aria-checked={form.includeCta}
                aria-label="Include CTA button"
                onClick={() => setForm(prev => ({ ...prev, includeCta: !prev.includeCta }))}
                className={`relative w-[52px] h-7 border transition-colors ${form.includeCta ? "bg-solid border-solid" : "border-line-strong"}`}
              >
                <span className={`absolute top-[3px] left-[3px] w-5 h-5 transition-transform duration-200 ${form.includeCta ? "translate-x-6 bg-on-solid" : "bg-line-strong"}`} />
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
        </FormSection>

        {error && <Notice className="mb-6">{error}</Notice>}

        <div className="flex justify-end gap-3 pt-6 border-t border-line">
          <Button variant="outline" type="button" onClick={() => router.back()}>
            Cancel
          </Button>
          <Button type="submit">
            <Sparkles className="w-[18px] h-[18px]" strokeWidth={1.6} />
            <span>Generate Ads</span>
          </Button>
        </div>
      </form>
    </div>
  );
}
