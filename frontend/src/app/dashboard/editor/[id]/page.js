"use client";

import { useState, useEffect } from "react";
import { useRouter, useParams, useSearchParams } from "next/navigation";
import Button from "@/components/ui/Button";
import Pill from "@/components/ui/Pill";
import DemoBadge from "@/components/ui/DemoBadge";
import Notice from "@/components/ui/Notice";
import { useDraft } from "@/lib/useDraft";
import { apiFetch, assetUrl } from "@/lib/api";
import Input from "@/components/ui/Input";
import Slider from "@/components/ui/Slider";
import { Accordion, AccordionItem } from "@/components/ui/Accordion";
import { Wand2, Undo2, Redo2, Save, X, Loader2, Coins } from "lucide-react";

export default function EditorPage() {
  const router = useRouter();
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
      <div className="min-h-screen bg-[#0f0d15] flex items-center justify-center">
        <Loader2 className="w-8 h-8 text-[#e8a87c] animate-spin" />
      </div>
    );
  }

  if (error || !creative || !draft) {
    return (
      <div className="min-h-screen bg-[#0f0d15] flex items-center justify-center">
        <div className="text-center">
          <p className="text-white/60 mb-4">{error || "Creative not found"}</p>
          <Button variant="outline" onClick={() => router.back()}>
            Go Back
          </Button>
        </div>
      </div>
    );
  }

  const isSearchAd = creative.adType === "google_search";
  const imageUrl = assetUrl(creative.imageUrl) || null;

  // Calculate appropriate width based on aspect ratio
  const getPreviewWidth = () => {
    if (isSearchAd) return "w-[600px]";
    if (creative.aspectRatio === "1:1") return "w-[500px]"; // Square - Instagram Feed
    if (creative.aspectRatio === "9:16") return "w-[400px]"; // Vertical - Instagram Story/Reels
    if (creative.aspectRatio === "1.91:1") return "w-[700px]"; // Wide - Google Display
    return "w-[500px]"; // Default
  };

  return (
    <div className="min-h-screen bg-[#0f0d15] flex relative">
      {/* Saved Toast */}
      {showSavedToast && (
        <div className="fixed top-6 right-6 z-50 px-4 py-2 rounded-xl bg-emerald-500/90 text-sm text-white shadow-lg border border-emerald-300/50">
          Changes saved successfully
        </div>
      )}
      {actionError && !showImageModal && (
        <Notice className="fixed top-6 right-6 z-50 max-w-sm">{actionError}</Notice>
      )}
      {/* Left Panel - Preview */}
      <div className="flex-1 flex items-center justify-center p-8 bg-[#0a0812] relative">
        <div className="relative">
          {/* Version History Pill */}
          <div className="absolute -top-14 left-1/2 -translate-x-1/2 flex items-center gap-2">
            <Pill color="filled" className="whitespace-nowrap">Version {version}</Pill>
            {creative.isDemo && <DemoBadge>Demo content</DemoBadge>}
          </div>

          {/* Phone Preview */}
          <div
            className={`relative ${getPreviewWidth()} rounded-3xl overflow-hidden bg-[#171520] shadow-2xl`}
            style={{
              aspectRatio: isSearchAd ? "auto" : creative.aspectRatio === "1:1" ? "1/1" : creative.aspectRatio === "9:16" ? "9/16" : creative.aspectRatio === "1.91:1" ? "1.91/1" : "9/16",
              boxShadow: "0 25px 80px rgba(0, 0, 0, 0.6)",
              minHeight: isSearchAd ? "300px" : "auto"
            }}
          >
            {/* Image */}
            {imageVisible && imageUrl && !isSearchAd && (
              <div
                className="absolute inset-0 transition-opacity"
                style={{
                  backgroundImage: `url(${imageUrl})`,
                  backgroundSize: "cover",
                  backgroundPosition: "center",
                  backgroundRepeat: "no-repeat",
                  width: "100%",
                  height: "100%",
                  filter: `brightness(${0.5 + brightness / 100})`
                }}
              />
            )}

            {/* Gradient Overlay */}
            {!isSearchAd && (
              <div className="absolute inset-0 bg-gradient-to-t from-black/90 via-black/40 to-transparent" />
            )}

            {/* Content */}
            <div className={`absolute bottom-0 left-0 right-0 p-6 ${isSearchAd ? "bg-white text-gray-900" : ""
              }`}>
              {isSearchAd ? (
                <div className="space-y-2">
                  <div className="text-xs text-green-600 font-medium">Ad · {creative.displayUrl || "example.com"}</div>
                  {headerVisible && headline && (
                    <h3 className="text-lg font-medium text-blue-600 hover:underline cursor-pointer">
                      {headline}
                    </h3>
                  )}
                  {creative.extraHeadlines && creative.extraHeadlines.length > 0 && headerVisible && (
                    creative.extraHeadlines.map((h, i) => (
                      <p key={i} className="text-base text-blue-600">{h}</p>
                    ))
                  )}
                  {descVisible && description && (
                    <p className="text-sm text-gray-600 mt-2">
                      {description}
                    </p>
                  )}
                  {creative.extraDescriptions && creative.extraDescriptions.length > 0 && descVisible && (
                    creative.extraDescriptions.map((d, i) => (
                      <p key={i} className="text-sm text-gray-600">{d}</p>
                    ))
                  )}
                </div>
              ) : (
                <>
                  {headerVisible && headline && (
                    <h2
                      className="font-serif text-white mb-2"
                      style={{ fontSize: `${fontSize}px`, lineHeight: 1.2 }}
                    >
                      {headline}
                    </h2>
                  )}
                  {descVisible && description && (
                    <p className="text-sm text-white/70 mb-4">{description}</p>
                  )}
                  {ctaVisible && cta && (
                    <button className="inline-flex items-center justify-center py-2 px-4 rounded-full bg-gradient-to-r from-[#c47f50] to-[#e8a87c] text-[#0f0d15] text-sm font-semibold">
                      {cta}
                    </button>
                  )}
                </>
              )}
            </div>
          </div>

          {/* Fix Layout Button */}
          <div className="absolute -bottom-16 left-1/2 -translate-x-1/2">
            <Button variant="magic" onClick={handleFixLayout}>
              <Wand2 className="w-4 h-4" />
              <span>Fix Layout</span>
            </Button>
          </div>
        </div>
      </div>

      {/* Right Panel - Controls */}
      <div className="w-96 bg-[#171520] border-l border-white/5 flex flex-col">
        {/* Header */}
        <div className="p-6 border-b border-white/5 flex items-center justify-between">
          <h2 className="text-xl font-serif text-white/90">Edit Creative</h2>
          <div className="flex items-center gap-1">
            <button
              onClick={undo}
              disabled={!canUndo}
              aria-label="Undo"
              className="p-2 rounded-lg hover:bg-white/5 text-white/60 hover:text-white transition-colors disabled:opacity-30"
            >
              <Undo2 className="w-4 h-4" />
            </button>
            <button
              onClick={redo}
              disabled={!canRedo}
              aria-label="Redo"
              className="p-2 rounded-lg hover:bg-white/5 text-white/60 hover:text-white transition-colors disabled:opacity-30"
            >
              <Redo2 className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* Controls */}
        <div className="flex-1 overflow-y-auto p-6">
          <Accordion>
            {!isSearchAd && (
              <AccordionItem
                title="Image"
                defaultOpen
                showVisibilityToggle
                isVisible={imageVisible}
                onVisibilityChange={(imageVisible) => edit({ imageVisible })}
              >
                <div className="space-y-4">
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
              <div className="space-y-4">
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
              <div className="space-y-4">
                <textarea
                  aria-label="Description text"
                  value={description}
                  onChange={(e) => edit({ description: e.target.value })}
                  className="w-full py-4 px-5 rounded-2xl bg-[rgba(250,246,241,0.03)] border border-[rgba(250,246,241,0.08)] text-[#faf6f1] text-base placeholder:text-white/35 min-h-24 resize-none transition-all duration-300 focus:outline-none focus:border-[rgba(232,168,124,0.4)]"
                  placeholder="Enter description..."
                />
              </div>
            </AccordionItem>

            <AccordionItem
              title="Call to Action"
              defaultOpen
              showVisibilityToggle
              isVisible={ctaVisible}
              onVisibilityChange={(ctaVisible) => edit({ ctaVisible })}
            >
              <div className="space-y-4">
                <Input
                  label="Button Text"
                  value={cta}
                  onChange={(e) => edit({ cta: e.target.value })}
                />
              </div>
            </AccordionItem>
          </Accordion>
        </div>

        {/* Footer Actions */}
        <div className="p-6 border-t border-white/5 flex gap-3">
          <Button variant="outline" onClick={() => router.back()} className="flex-1">
            <X className="w-4 h-4" />
            <span>Cancel</span>
          </Button>
          <Button
            variant="primary"
            onClick={handleSave}
            className="flex-1"
            disabled={saving}
          >
            {saving ? (
              <>
                <Loader2 className="w-4 h-4 animate-spin" />
                <span>Saving...</span>
              </>
            ) : (
              <>
                <Save className="w-4 h-4" />
                <span>Save</span>
              </>
            )}
          </Button>
        </div>
      </div>

      {/* Replace Image Modal */}
      {showImageModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-6">
          <div
            className="absolute inset-0 bg-black/60 backdrop-blur-sm"
            onClick={replacingImage ? undefined : () => setShowImageModal(false)}
          />
          <div role="dialog" aria-label="Regenerate image" className="relative bg-[#171520] rounded-3xl max-w-md w-full shadow-2xl border border-white/10">
            <div className="flex items-center justify-between px-5 py-4 border-b border-white/5">
              <div>
                <h3 className="text-sm font-medium text-white">Regenerate image</h3>
                <p className="text-xs text-white/50 mt-1">
                  Update the visual while keeping the same copy. Costs 1 credit.
                </p>
              </div>
              <button
                onClick={() => setShowImageModal(false)}
                disabled={replacingImage}
                className="p-1.5 rounded-lg hover:bg-white/5 text-white/60 hover:text-white disabled:opacity-50 disabled:cursor-not-allowed"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <div className="px-5 py-4 space-y-3">
              <label className="text-xs font-medium text-white/80">
                Image prompt (optional)
              </label>
              <textarea
                aria-label="Image prompt"
                value={imagePrompt}
                onChange={(e) => setImagePrompt(e.target.value)}
                placeholder="Describe how you want this ad image to look..."
                className="w-full py-2.5 px-3 rounded-2xl bg-[rgba(6,5,15,0.9)] border border-[rgba(250,246,241,0.12)] text-[#faf6f1] text-xs placeholder:text-white/30 min-h-[80px] resize-none transition-all duration-300 focus:outline-none focus:border-[rgba(232,168,124,0.55)] focus:shadow-[0_0_0_1px_rgba(232,168,124,0.25)]"
              />
              <p className="text-[11px] text-white/45">
                Leave blank to let your brand DNA and campaign context drive the image automatically.
              </p>
              {actionError && <Notice>{actionError}</Notice>}
            </div>
            <div className="px-5 py-4 border-t border-white/5 flex items-center justify-between">
              <div className="flex items-center gap-1.5 text-[11px] text-white/50">
                <Coins className="w-3 h-3 text-[#e8a87c]" />
                <span>Uses 1 credit</span>
              </div>
              <div className="flex gap-2">
                <Button
                  variant="outline"
                  onClick={() => setShowImageModal(false)}
                  disabled={replacingImage}
                >
                  Cancel
                </Button>
                <Button
                  variant="primary"
                  onClick={handleReplaceImage}
                  disabled={replacingImage}
                >
                  {replacingImage ? (
                    <>
                      <Loader2 className="w-4 h-4 animate-spin" />
                      <span>Generating</span>
                    </>
                  ) : (
                    <>
                      <Wand2 className="w-4 h-4" />
                      <span>Generate</span>
                    </>
                  )}
                </Button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
