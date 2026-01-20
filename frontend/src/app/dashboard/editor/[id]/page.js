"use client";

import { useState } from "react";
import { useRouter, useParams } from "next/navigation";
import Button from "@/components/ui/Button";
import Pill from "@/components/ui/Pill";
import Input from "@/components/ui/Input";
import Slider from "@/components/ui/Slider";
import { Accordion, AccordionItem } from "@/components/ui/Accordion";
import { Wand2, Undo2, Redo2, Save, X } from "lucide-react";

// Mock creative data
const mockCreative = {
  id: 1,
  title: "Summer Vibes",
  image: "/api/proxy-image?url=https://images.unsplash.com/photo-1523275335684-37898b6baf30?w=600",
  headline: "Embrace the Season",
  description: "Discover our latest summer collection with exclusive offers just for you.",
  cta: "Shop Now",
};

export default function EditorPage() {
  const router = useRouter();
  const params = useParams();
  
  const [headline, setHeadline] = useState(mockCreative.headline);
  const [description, setDescription] = useState(mockCreative.description);
  const [cta, setCta] = useState(mockCreative.cta);
  const [fontSize, setFontSize] = useState(32);
  const [imageVisible, setImageVisible] = useState(true);
  const [headerVisible, setHeaderVisible] = useState(true);
  const [descVisible, setDescVisible] = useState(true);
  const [version, setVersion] = useState(1);

  const handleSave = () => {
    router.push("/dashboard/campaign");
  };

  const handleFixLayout = () => {
    setFontSize(28);
  };

  return (
    <div className="min-h-screen bg-[#121212] flex">
      {/* Left Panel - Preview */}
      <div className="flex-1 flex items-center justify-center p-8 bg-[#0a0a0a] relative">
        <div className="relative">
          {/* Version History Pill */}
          <div className="absolute -top-14 left-1/2 -translate-x-1/2">
            <Pill color="filled">Version {version}</Pill>
          </div>

          {/* Phone Preview */}
          <div 
            className="relative w-72 rounded-3xl overflow-hidden bg-[#1a1a1a] shadow-2xl"
            style={{ 
              aspectRatio: "9/16",
              boxShadow: "0 25px 80px rgba(0, 0, 0, 0.6)" 
            }}
          >
            {/* Image */}
            {imageVisible && (
              <div 
                className="absolute inset-0 bg-cover bg-center transition-opacity"
                style={{ backgroundImage: `url(${mockCreative.image})` }}
              />
            )}
            
            {/* Gradient Overlay */}
            <div className="absolute inset-0 bg-gradient-to-t from-black/90 via-black/40 to-transparent" />
            
            {/* Content */}
            <div className="absolute bottom-0 left-0 right-0 p-6">
              {headerVisible && (
                <h2 
                  className="font-serif text-white mb-2"
                  style={{ fontSize: `${fontSize}px`, lineHeight: 1.2 }}
                >
                  {headline}
                </h2>
              )}
              {descVisible && (
                <p className="text-sm text-white/70 mb-4">{description}</p>
              )}
              <button className="inline-flex items-center justify-center py-2 px-4 rounded-full bg-gradient-to-r from-[#5a6940] to-[#7a8b5a] text-[#1a1a1a] text-sm font-semibold">
                {cta}
              </button>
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
      <div className="w-96 bg-[#1a1a1a] border-l border-white/5 flex flex-col">
        {/* Header */}
        <div className="p-6 border-b border-white/5 flex items-center justify-between">
          <h2 className="text-xl font-serif text-white/90">Edit Creative</h2>
          <div className="flex items-center gap-1">
            <button className="p-2 rounded-lg hover:bg-white/5 text-white/60 hover:text-white transition-colors">
              <Undo2 className="w-4 h-4" />
            </button>
            <button className="p-2 rounded-lg hover:bg-white/5 text-white/60 hover:text-white transition-colors">
              <Redo2 className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* Controls */}
        <div className="flex-1 overflow-y-auto p-6">
          <Accordion>
            <AccordionItem 
              title="Image" 
              defaultOpen 
              showVisibilityToggle
              isVisible={imageVisible}
              onVisibilityChange={setImageVisible}
            >
              <div className="space-y-4">
                <Button variant="outline" className="w-full">
                  Replace Image
                </Button>
                <Slider
                  label="Brightness"
                  min={0}
                  max={100}
                  value={50}
                  onChange={() => {}}
                />
              </div>
            </AccordionItem>

            <AccordionItem 
              title="Header" 
              defaultOpen
              showVisibilityToggle
              isVisible={headerVisible}
              onVisibilityChange={setHeaderVisible}
            >
              <div className="space-y-4">
                <Input
                  label="Headline"
                  value={headline}
                  onChange={(e) => setHeadline(e.target.value)}
                />
                <Slider
                  label="Font Size"
                  min={16}
                  max={48}
                  value={fontSize}
                  onChange={(e) => setFontSize(Number(e.target.value))}
                />
              </div>
            </AccordionItem>

            <AccordionItem 
              title="Description"
              showVisibilityToggle
              isVisible={descVisible}
              onVisibilityChange={setDescVisible}
            >
              <div className="space-y-4">
                <textarea
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  className="w-full py-4 px-5 rounded-2xl bg-[rgba(255,255,255,0.03)] border border-[rgba(255,255,255,0.08)] text-[#f5f5f5] text-base placeholder:text-white/35 min-h-24 resize-none transition-all duration-300 focus:outline-none focus:border-[rgba(178,204,132,0.4)]"
                  placeholder="Enter description..."
                />
              </div>
            </AccordionItem>

            <AccordionItem title="Call to Action" defaultOpen>
              <div className="space-y-4">
                <Input
                  label="Button Text"
                  value={cta}
                  onChange={(e) => setCta(e.target.value)}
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
          <Button variant="primary" onClick={handleSave} className="flex-1">
            <Save className="w-4 h-4" />
            <span>Save</span>
          </Button>
        </div>
      </div>
    </div>
  );
}
