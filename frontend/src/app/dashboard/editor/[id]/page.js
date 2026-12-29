"use client";

import { useState, useEffect } from "react";
import { useRouter, useParams, useSearchParams } from "next/navigation";
import PictureAd from "@/components/ad/PictureAd";
import SearchAd from "@/components/ad/SearchAd";
import Button from "@/components/ui/Button";
import DemoBadge from "@/components/ui/DemoBadge";
import Modal from "@/components/ui/Modal";
import Notice from "@/components/ui/Notice";
import { Band } from "@/components/ui/Page";
import { useBrand } from "@/contexts/BrandContext";
import { useDraft } from "@/lib/useDraft";
import { apiFetch } from "@/lib/api";
import Input, { fieldStyle, labelStyle } from "@/components/ui/Input";
import Slider from "@/components/ui/Slider";
import { Accordion, AccordionItem } from "@/components/ui/Accordion";
import { Wand2, Undo2, Redo2, Save, X, Loader2, Coins } from "lucide-react";

// Preview widths: as large as the window allows, up to these
const PREVIEW_WIDTHS = {
  "1:1": "min(500px, 100dvh - 230px)",
  "9:16": "min(400px, (100dvh - 200px) * 9 / 16)",
  "1.91:1": "700px",
};

export default function EditorPage() {
  const router = useRouter();
  const brand = useBrand();
  const params = useParams();
  const searchParams = useSearchParams();
  const creativeId = params.id;
  const campaignId = searchParams.get("campaignId");

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [creative, setCreative] = useState(null);

  // Everything the user can edit, with undo and redo
  const { draft, setDraft, edit, undo, redo, canUndo, canRedo } = useDraft();
  const { headline, description, cta, fontSize, brightness, imageVisible, headerVisible, descVisible, ctaVisible } = draft || {};

  const [version, setVersion] = useState(1);
  const [showImageModal, setShowImageModal] = useState(false);
  const [imagePrompt, setImagePrompt] = useState("");
  const [replacingImage, setReplacingImage] = useState(false);
  const [saving, setSaving] = useState(false);
  const [showSavedToast, setShowSavedToast] = useState(false);
  const [actionError, setActionError] = useState(null);

  const openReplaceImageModal = () => {
    setActionError(null);
    setShowImageModal(true);
  };

  const handleReplaceImage = async () => {
    if (!campaignId || !creativeId) return;

    const token = localStorage.getItem("authToken");
    if (!token) {
      router.push("/auth/login");
      return;
    }

    setReplacingImage(true);
    setActionError(null);
    try {
      const res = await apiFetch(
        `/api/v1/campaigns/${campaignId}/creatives/${creativeId}/image`,
        {
          method: "POST",
          body: JSON.stringify({
            prompt: imagePrompt || null,
          }),
        }
      );

      if (!res.ok) {
        const data = await res.json().catch(() => ({}));
        if (res.status === 402) {
          router.push("/dashboard/credits");
          return;
        }
        throw new Error(data.error || "Failed to regenerate image");
      }

      const data = await res.json();
      if (data.creative) {
        setCreative((prev) => ({
          ...prev,
          imageUrl: data.creative.imageUrl,
          isDemo: data.creative.isDemo,
        }));
        setVersion((v) => v + 1);
        setDraft((current) => ({ ...current, imageVisible: true }));
      }

      setShowImageModal(false);
    } catch (err) {
      setActionError(err.message || "Failed to regenerate image");
    } finally {
      setReplacingImage(false);
    }
  };

  // Fetch creative data
  useEffect(() => {
    const fetchCreative = async () => {
      const token = localStorage.getItem("authToken");
      if (!token) {
        router.push("/auth/login");
        return;
      }

      if (!campaignId) {
        setError("Campaign ID is required");
        setLoading(false);
        return;
      }

      try {
        const res = await apiFetch(`/api/v1/campaigns/${campaignId}/creatives/${creativeId}`);

        if (!res.ok) {
          if (res.status === 404) {
            throw new Error("Creative not found");
          }
          throw new Error("Failed to load creative");
        }

        const data = await res.json();
        const creativeData = data.creative;
        setCreative(creativeData);

        setDraft({
          headline: creativeData.headline || "",
          description: creativeData.description || "",
          cta: creativeData.ctaText || "",
          fontSize: creativeData.fontSize || 32,
          brightness: creativeData.brightness,
          imageVisible: creativeData.imageVisible,
          headerVisible: creativeData.headerVisible,
          descVisible: creativeData.descriptionVisible,
          ctaVisible: creativeData.ctaVisible,
        });
      } catch (err) {
        console.error("Error fetching creative:", err);
        setError(err.message);
      } finally {
        setLoading(false);
      }
    };

    fetchCreative();
  }, [creativeId, campaignId, router, setDraft]);

  const handleSave = async () => {
    if (!campaignId || !creativeId) return;

    const token = localStorage.getItem("authToken");
    if (!token) {
      router.push("/auth/login");
      return;
    }

    setSaving(true);
    setActionError(null);

    try {
      const res = await apiFetch(
        `/api/v1/campaigns/${campaignId}/creatives/${creativeId}`,
        {
          method: "PATCH",
          body: JSON.stringify({
            headline,
            description,
            // Always persist CTA text; visibility is controlled separately
            ctaText: cta,
            imageVisible,
            headerVisible,
            descriptionVisible: descVisible,
            ctaVisible,
            brightness,
            fontSize,
          }),
        }
      );

      if (!res.ok) {
        const data = await res.json().catch(() => ({}));
        throw new Error(data.error || "Failed to save creative");
      }

      const data = await res.json();
      if (data.creative) {
        setCreative(data.creative);
        setVersion((v) => v + 1);

        // Show "saved" toast briefly
        setShowSavedToast(true);
        setTimeout(() => {
          setShowSavedToast(false);
        }, 2000);
      }
    } catch (err) {
      setActionError(err.message || "Failed to save creative");
    } finally {
      setSaving(false);
    }
  };

  // Long headlines get a smaller size, so the copy leaves room for the image
  const handleFixLayout = () => {
    edit({ fontSize: headline.length > 32 ? 24 : 28 });
  };

  if (loading) {
    return (
      <div role="status" aria-label="Loading creative" className="min-h-screen flex items-center justify-center">
        <Loader2 className="w-8 h-8 animate-spin" strokeWidth={1.4} />
      </div>
    );
  }

  if (error || !creative || !draft) {
    return (
      <div className="min-h-screen px-6 flex flex-col items-center justify-center text-center">
        <p role="alert" className="text-xl font-medium mb-6">{error || "Creative not found"}</p>
        <Button variant="outline" onClick={() => router.back()}>
          Go Back
        </Button>
      </div>
    );
  }

  const isSearchAd = creative.adType === "google_search";
  const preview = { ...creative, headline, description, ctaText: cta, fontSize, brightness, imageVisible, headerVisible, descriptionVisible: descVisible, ctaVisible };

  return (
    <div className="min-h-dvh lg:h-dvh flex flex-col lg:flex-row">
      {showSavedToast && (
        <Notice tone="success" className="fixed top-4 right-4 z-50 max-w-sm shadow-[0_12px_30px_rgba(30,36,31,0.18)]">Changes saved successfully</Notice>
      )}
      {actionError && !showImageModal && (
        <Notice className="fixed top-4 right-4 z-50 max-w-sm shadow-[0_12px_30px_rgba(30,36,31,0.18)]">{actionError}</Notice>
      )}

      {/* Left Panel - Preview */}
      <main className="flex-1 min-w-0 flex flex-col lg:overflow-y-auto">
        <Band className="gap-x-6">
          {brand.name && <span className="font-semibold">{brand.name}</span>}
          <span>Version {version}</span>
          {creative.isDemo && <DemoBadge>Demo content</DemoBadge>}
        </Band>
        <div className="flex-1 flex flex-col items-center justify-center gap-7 px-5 md:px-10 py-8">
          <div className="w-full" style={{ maxWidth: isSearchAd ? 600 : `max(260px, ${PREVIEW_WIDTHS[creative.aspectRatio] || "500px"})` }}>
            {isSearchAd ? <SearchAd creative={preview} /> : <PictureAd creative={preview} />}
          </div>
          <Button variant="outline" onClick={handleFixLayout}>
            <Wand2 className="w-[18px] h-[18px]" strokeWidth={1.6} />
            <span>Fix Layout</span>
          </Button>
        </div>
      </main>

      {/* Right Panel - Controls */}
      <aside className="lg:w-96 shrink-0 flex flex-col bg-rail">
        <div className="pl-6 pr-3 min-h-[68px] flex items-center justify-between border-b border-line">
          <h1 className="text-xl font-medium tracking-[-0.015em]">Edit Creative</h1>
          <div className="flex items-center">
            <button onClick={undo} disabled={!canUndo} aria-label="Undo" className="p-3 hover:bg-hover transition-colors disabled:opacity-35">
              <Undo2 className="w-[18px] h-[18px]" strokeWidth={1.6} />
            </button>
            <button onClick={redo} disabled={!canRedo} aria-label="Redo" className="p-3 hover:bg-hover transition-colors disabled:opacity-35">
              <Redo2 className="w-[18px] h-[18px]" strokeWidth={1.6} />
            </button>
          </div>
        </div>

        <div className="flex-1 lg:overflow-y-auto">
          <Accordion>
            {!isSearchAd && (
              <AccordionItem
                title="Image"
                defaultOpen
                showVisibilityToggle
                isVisible={imageVisible}
                onVisibilityChange={(imageVisible) => edit({ imageVisible })}
              >
                <div className="space-y-5">
                  <Button variant="outline" className="w-full" onClick={openReplaceImageModal}>
                    Replace Image
                  </Button>
                  <Slider
                    label="Brightness"
                    min={0}
                    max={100}
                    value={brightness}
                    onChange={(e) => edit({ brightness: Number(e.target.value) })}
                  />
                </div>
              </AccordionItem>
            )}

            <AccordionItem
              title="Header"
              defaultOpen
              showVisibilityToggle
              isVisible={headerVisible}
              onVisibilityChange={(headerVisible) => edit({ headerVisible })}
            >
              <div className="space-y-5">
                <Input
                  label="Headline"
                  value={headline}
                  onChange={(e) => edit({ headline: e.target.value })}
                />
                <Slider
                  label="Font Size"
                  min={16}
                  max={48}
                  value={fontSize}
                  onChange={(e) => edit({ fontSize: Number(e.target.value) })}
                />
              </div>
            </AccordionItem>

            <AccordionItem
              title="Description"
              showVisibilityToggle
              isVisible={descVisible}
              onVisibilityChange={(descVisible) => edit({ descVisible })}
            >
              <textarea
                aria-label="Description text"
                value={description}
                onChange={(e) => edit({ description: e.target.value })}
                className={`${fieldStyle} block py-3 min-h-28 resize-none`}
                placeholder="Enter description..."
              />
            </AccordionItem>

            <AccordionItem
              title="Call to Action"
              defaultOpen
              showVisibilityToggle
              isVisible={ctaVisible}
              onVisibilityChange={(ctaVisible) => edit({ ctaVisible })}
            >
              <Input
                label="Button Text"
                value={cta}
                onChange={(e) => edit({ cta: e.target.value })}
              />
            </AccordionItem>
          </Accordion>
        </div>

        {/* Footer Actions */}
        <div className="sticky bottom-0 px-6 py-4 bg-rail border-t border-line flex gap-3">
          <Button variant="outline" onClick={() => router.back()} className="flex-1">
            <X className="w-[18px] h-[18px]" strokeWidth={1.6} />
            <span>Cancel</span>
          </Button>
          <Button onClick={handleSave} className="flex-1" disabled={saving}>
            {saving ? (
              <>
                <Loader2 className="w-[18px] h-[18px] animate-spin" />
                <span>Saving...</span>
              </>
            ) : (
              <>
                <Save className="w-[18px] h-[18px]" strokeWidth={1.6} />
                <span>Save</span>
              </>
            )}
          </Button>
        </div>
      </aside>

      {/* Replace Image Modal */}
      <Modal
        isOpen={showImageModal}
        onClose={() => setShowImageModal(false)}
        busy={replacingImage}
        title="Regenerate image"
        description="Update the visual while keeping the same copy. Costs 1 credit."
        className="max-w-lg"
      >
        <label>
          <span className={labelStyle}>Image prompt (optional)</span>
          <textarea
            aria-label="Image prompt"
            value={imagePrompt}
            onChange={(e) => setImagePrompt(e.target.value)}
            placeholder="Describe how you want this ad image to look..."
            className={`${fieldStyle} block py-3 min-h-28 resize-none`}
          />
        </label>
        <p className="mt-2 text-sm text-ink-soft">
          Leave blank to let your brand DNA and campaign context drive the image automatically.
        </p>
        {actionError && <Notice className="mt-4">{actionError}</Notice>}
        <div className="mt-7 flex flex-wrap items-center justify-between gap-4">
          <span className="flex items-center gap-2 text-sm text-ink-soft">
            <Coins className="w-4 h-4" strokeWidth={1.6} />
            Uses 1 credit
          </span>
          <div className="flex gap-3">
            <Button variant="outline" onClick={() => setShowImageModal(false)} disabled={replacingImage}>
              Cancel
            </Button>
            <Button onClick={handleReplaceImage} disabled={replacingImage}>
              {replacingImage ? (
                <>
                  <Loader2 className="w-[18px] h-[18px] animate-spin" />
                  <span>Generating</span>
                </>
              ) : (
                <>
                  <Wand2 className="w-[18px] h-[18px]" strokeWidth={1.6} />
                  <span>Generate</span>
                </>
              )}
            </Button>
          </div>
        </div>
      </Modal>
    </div>
  );
}
