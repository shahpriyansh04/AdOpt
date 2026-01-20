"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import Button from "@/components/ui/Button";
import Input from "@/components/ui/Input";
import LoadingState from "@/components/ui/LoadingState";

export default function OnboardingPage() {
  const router = useRouter();
  const [step, setStep] = useState("input"); // input, loading
  const [brandUrl, setBrandUrl] = useState("");

  const handleContinue = () => {
    if (!brandUrl.trim()) return;
    
    // Store brand URL
    localStorage.setItem("brandUrl", brandUrl.trim());
    
    // Show loading state
    setStep("loading");
    
    // Simulate loading then redirect
    setTimeout(() => {
      router.push("/brand-dna");
    }, 4000);
  };

  return (
    <div className="relative min-h-screen bg-luxury overflow-hidden">
      {/* Background glow effect */}
      <div className="pointer-events-none absolute inset-0">
        <div 
          className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[600px] h-[400px] rounded-full animate-glow-pulse"
          style={{
            background: "radial-gradient(ellipse, rgba(178, 204, 132, 0.08) 0%, transparent 70%)"
          }}
        />
      </div>

      {/* Main Content - Centered Modal */}
      <div className="relative z-10 flex items-center justify-center min-h-screen px-6 py-12">
        {step === "input" && (
          <div 
            className="glass-heavy rounded-3xl p-8 md:p-12 w-full max-w-lg animate-scale-in"
            style={{
              boxShadow: "0 25px 80px rgba(0, 0, 0, 0.6), inset 0 1px 0 rgba(255, 255, 255, 0.08)"
            }}
          >
            <div className="text-center mb-8">
              <h1 className="heading-xl mb-3">Enter your brand</h1>
              <p className="text-body">
                Drop your website URL and we'll analyze your brand identity
              </p>
            </div>

            <div className="space-y-6">
              <Input
                id="brandUrl"
                placeholder="https://yourbrand.com"
                value={brandUrl}
                onChange={(e) => setBrandUrl(e.target.value)}
                className="text-center text-lg"
                onKeyDown={(e) => e.key === "Enter" && handleContinue()}
              />

              <Button 
                variant="primary" 
                onClick={handleContinue}
                className="w-full"
                disabled={!brandUrl.trim()}
              >
                Continue
              </Button>
            </div>
          </div>
        )}

        {step === "loading" && (
          <div 
            className="glass-heavy rounded-3xl p-8 md:p-12 w-full max-w-lg animate-scale-in"
            style={{
              boxShadow: "0 25px 80px rgba(0, 0, 0, 0.6), inset 0 1px 0 rgba(255, 255, 255, 0.08)"
            }}
          >
            <LoadingState 
              messages={[
                "Gathering colors",
                "Studying values",
                "Analyzing typography",
                "Extracting patterns",
                "Building DNA profile"
              ]}
            />
          </div>
        )}
      </div>
    </div>
  );
}
