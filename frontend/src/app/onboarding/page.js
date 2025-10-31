"use client";

import Link from "next/link";
import GlassCard from "@/components/ui/GlassCard";
import Button from "@/components/ui/Button";
import { Sparkles, Zap, Target, Rocket } from "lucide-react";
import { useState } from "react";

export default function OnboardingPage() {
  const [currentStep, setCurrentStep] = useState(0);

  const steps = [
    {
      icon: Sparkles,
      title: "Welcome to AdOpt",
      description: "Your AI-powered ad optimization platform. Transform your campaigns with intelligent automation.",
    },
    {
      icon: Zap,
      title: "AI-Powered Creation",
      description: "Generate stunning ad creatives in seconds. Our AI understands your brand and crafts compelling content.",
    },
    {
      icon: Target,
      title: "Smart Optimization",
      description: "Automatically optimize your campaigns for maximum ROI. Track metrics and refine strategies effortlessly.",
    },
    {
      icon: Rocket,
      title: "Launch & Scale",
      description: "Deploy your optimized ads across platforms and watch your conversions soar.",
    },
  ];

  const handleNext = () => {
    if (currentStep < steps.length - 1) {
      setCurrentStep(currentStep + 1);
    }
  };

  const handlePrev = () => {
    if (currentStep > 0) {
      setCurrentStep(currentStep - 1);
    }
  };

  const isLastStep = currentStep === steps.length - 1;
  const StepIcon = steps[currentStep].icon;

  return (
    <div className="relative min-h-[100dvh] bg-grid-glow overflow-hidden">
      <div className="pointer-events-none absolute inset-0 opacity-40">
        <div className="absolute -top-40 left-1/2 h-[40rem] w-[40rem] -translate-x-1/2 rounded-full bg-gradient-to-tr from-fuchsia-500/20 via-indigo-500/20 to-cyan-400/20 blur-3xl" />
        <div className="absolute -bottom-40 right-0 h-[35rem] w-[35rem] rounded-full bg-gradient-to-tr from-cyan-400/20 via-indigo-500/20 to-fuchsia-500/20 blur-3xl" />
      </div>

      <div className="relative z-10 mx-auto flex min-h-[100dvh] max-w-4xl items-center justify-center px-6 py-16">
        <div className="w-full">
          <div className="mb-8 text-center">
            <h1 className="title-gradient text-4xl font-semibold tracking-tight mb-2">AdOpt</h1>
            <p className="text-sm text-white/60">Futuristic AI-driven ad optimization</p>
          </div>

          <GlassCard className="p-8 md:p-12">
            <div className="space-y-8">
              {/* Progress Indicators */}
              <div className="flex items-center justify-center gap-2">
                {steps.map((_, index) => (
                  <div
                    key={index}
                    className={`h-2 rounded-full transition-all duration-300 ${
                      index === currentStep
                        ? "w-8 bg-gradient-to-r from-fuchsia-500 to-cyan-400"
                        : index < currentStep
                        ? "w-2 bg-white/40"
                        : "w-2 bg-white/10"
                    }`}
                  />
                ))}
              </div>

              {/* Step Content */}
              <div className="flex flex-col items-center text-center space-y-6 min-h-[300px] justify-center">
                <div className="relative">
                  <div className="absolute inset-0 bg-gradient-to-r from-fuchsia-500/20 via-indigo-500/20 to-cyan-400/20 rounded-full blur-xl" />
                  <div className="relative bg-gradient-to-br from-fuchsia-500/10 via-indigo-500/10 to-cyan-400/10 border border-white/10 rounded-2xl p-6">
                    <StepIcon className="h-12 w-12 mx-auto text-white/90" />
                  </div>
                </div>

                <div className="space-y-3">
                  <h2 className="text-2xl md:text-3xl font-semibold text-white">
                    {steps[currentStep].title}
                  </h2>
                  <p className="text-white/70 text-base md:text-lg max-w-md mx-auto">
                    {steps[currentStep].description}
                  </p>
                </div>
              </div>

              {/* Navigation Buttons */}
              <div className="flex items-center justify-between pt-4">
                <button
                  onClick={handlePrev}
                  disabled={currentStep === 0}
                  className={`px-5 py-2.5 rounded-xl border border-white/10 text-sm font-medium transition-all ${
                    currentStep === 0
                      ? "opacity-30 cursor-not-allowed text-white/40"
                      : "text-white/80 hover:bg-white/5 hover:border-white/20"
                  }`}
                >
                  Previous
                </button>

                {isLastStep ? (
                  <Link href="/dashboard">
                    <Button>
                      <span>Get Started</span>
                    </Button>
                  </Link>
                ) : (
                  <button
                    onClick={handleNext}
                    className="btn-primary"
                  >
                    <span>Next</span>
                  </button>
                )}
              </div>

              {/* Skip Option */}
              {!isLastStep && (
                <div className="text-center">
                  <Link
                    href="/dashboard"
                    className="text-xs text-white/50 hover:text-white/70 transition-colors"
                  >
                    Skip onboarding
                  </Link>
                </div>
              )}
            </div>
          </GlassCard>
        </div>
      </div>
    </div>
  );
}
