"use client";

import { useState, useEffect, useCallback, useRef } from "react";
import { useRouter } from "next/navigation";
import Button from "@/components/ui/Button";
import { fieldStyle } from "@/components/ui/Input";
import LoadingState from "@/components/ui/LoadingState";
import Notice from "@/components/ui/Notice";
import { useAuth } from "@/contexts/AuthContext";
import { apiFetch } from "@/lib/api";

// URL validation regex as per spec
const URL_REGEX = /^https?:\/\/(www\.)?[-a-zA-Z0-9@:%._\+~#=]{1,256}\.[a-zA-Z0-9()]{1,24}\b([-a-zA-Z0-9()@:%_\+.~#?&//=]*)$/;

/**
 * Normalize URL:
 * - Prepend https:// if no protocol
 * - Remove trailing slash
 */
function normalizeUrl(rawUrl) {
  let url = rawUrl.trim();
  
  // Prepend https:// if missing protocol
  if (!/^https?:\/\//i.test(url)) {
    url = "https://" + url;
  }
  
  // Remove trailing slash
  url = url.replace(/\/+$/, "");
  
  return url;
}

export default function OnboardingPage() {
  const router = useRouter();
  const { isAuthenticated, isLoading: authLoading, checkUserStatus } = useAuth();
  const [step, setStep] = useState("checking"); // checking, input, loading
  const [brandUrl, setBrandUrl] = useState("");
  const [error, setError] = useState("");
  const [jobId, setJobId] = useState(null);
  const pollingRef = useRef(null);
  const hasCheckedRef = useRef(false);

  // Check authentication and existing data on mount
  useEffect(() => {
    if (authLoading || hasCheckedRef.current) return;

    const checkAuth = async () => {
      if (!isAuthenticated) {
        router.push("/auth/login");
        return;
      }

      // Check if user already has brand_dna data
      const status = await checkUserStatus();
      hasCheckedRef.current = true;

      // ?restart=1 analyses the website again, for example after adding an API key
      const restart = new URLSearchParams(window.location.search).has("restart");

      if (status?.has_data && !restart) {
        // User already has data, redirect to dashboard
        localStorage.setItem("scrapeJobId", status.job_id);
        router.push("/dashboard");
        return;
      }

      if (status?.pending_job) {
        // User has a job in progress, resume polling
        localStorage.setItem("scrapeJobId", status.pending_job.job_id);
        setJobId(status.pending_job.job_id);
        setStep("loading");
        return;
      }

      // No data, show input form
      if (restart) setBrandUrl(status?.url || "");
      setStep("input");
    };

    checkAuth();
  }, [authLoading, isAuthenticated, router, checkUserStatus]);

  // Poll for job status with auth
  const pollStatus = useCallback(async (jid) => {
    try {
      const res = await apiFetch(`/api/v1/onboarding/status/${jid}`);
      
      if (res.status === 401) {
        // Token expired, redirect to login
        if (pollingRef.current) {
          clearInterval(pollingRef.current);
          pollingRef.current = null;
        }
        router.push("/auth/login");
        return;
      }
      
      const data = await res.json();
      
      if (data.status === "success") {
        // Clear polling
        if (pollingRef.current) {
          clearInterval(pollingRef.current);
          pollingRef.current = null;
        }
        // Navigate to Brand DNA within dashboard
        router.push("/dashboard/brand-dna");
      } else if (data.status === "failed") {
        // Clear polling
        if (pollingRef.current) {
          clearInterval(pollingRef.current);
          pollingRef.current = null;
        }
        // Show error and go back to input
        setError(data.error?.message || "Failed to analyze website. Please try again.");
        setStep("input");
        localStorage.removeItem("scrapeJobId");
      }
      // If still queued or running, continue polling
    } catch (err) {
      console.error("Polling error:", err);
    }
  }, [router]);

  // Start polling when jobId is set
  useEffect(() => {
    if (jobId && step === "loading") {
      // Start polling every 2 seconds
      pollingRef.current = setInterval(() => {
        pollStatus(jobId);
      }, 2000);
      
      // Initial poll
      pollStatus(jobId);
      
      return () => {
        if (pollingRef.current) {
          clearInterval(pollingRef.current);
        }
      };
    }
  }, [jobId, step, pollStatus]);

  // Clean up on unmount
  useEffect(() => {
    return () => {
      if (pollingRef.current) {
        clearInterval(pollingRef.current);
      }
    };
  }, []);

  const handleContinue = async () => {
    const trimmedUrl = brandUrl.trim();
    if (!trimmedUrl) return;
    
    // Clear previous error
    setError("");
    
    // Normalize URL
    const normalizedUrl = normalizeUrl(trimmedUrl);
    
    // Validate URL format
    if (!URL_REGEX.test(normalizedUrl)) {
      setError("Please enter a valid website URL (e.g., example.com or https://example.com)");
      return;
    }
    
    // Store brand URL
    localStorage.setItem("brandUrl", normalizedUrl);
    
    // Show loading state
    setStep("loading");
    
    try {
      // Fire-and-forget POST to initiate scrape with auth
      const res = await apiFetch("/api/v1/onboarding/initiate", {
        method: "POST",
        body: JSON.stringify({
          client_timestamp: new Date().toISOString(),
          url: normalizedUrl,
          options: {
            device_emulation: "desktop",
            timeout_ms: 30000
          }
        })
      });
      
      if (res.status === 401) {
        router.push("/auth/login");
        return;
      }
      
      if (!res.ok) {
        const errorData = await res.json();
        throw new Error(errorData.error || "Failed to start analysis");
      }
      
      const data = await res.json();
      
      // Store job_id in localStorage and state
      localStorage.setItem("scrapeJobId", data.job_id);
      setJobId(data.job_id);
      
    } catch (err) {
      console.error("Initiate error:", err);
      setError(err.message || "Failed to connect to server. Please try again.");
      setStep("input");
    }
  };

  // Show loading while checking auth
  if (step === "checking" || authLoading) {
    return <div role="status" className="min-h-screen flex items-center justify-center text-ink-soft">Loading...</div>;
  }

  return (
    <main className="min-h-svh flex flex-col bg-paper">
      <p className="px-6 md:px-[5vw] pt-10 md:pt-14 text-[27px] leading-none font-medium tracking-[-0.035em]">AdOpt</p>

      <div className="flex-1 flex flex-col justify-end px-6 md:px-[5vw] pt-16 pb-9 md:pb-12">
        <h1 className="text-[38px] md:text-[56px] leading-[1.05] font-medium tracking-[-0.035em]">Enter your brand</h1>
        <p className="mt-4 max-w-[34ch] text-lg text-ink-soft">
          Drop your website URL and we&apos;ll analyze your brand identity
        </p>
      </div>

      {/* The band has no colour yet: that comes from the website */}
      <div className="min-h-[216px] md:min-h-[188px] px-6 md:px-[5vw] py-9 md:py-12 bg-band text-band-ink">
        {step === "input" && (
          <div className="flex flex-col sm:flex-row gap-3 max-w-[860px]">
            <input
              id="brandUrl"
              aria-label="Website address"
              placeholder="https://yourbrand.com"
              value={brandUrl}
              onChange={(e) => {
                setBrandUrl(e.target.value);
                setError(""); // Clear error on input change
              }}
              className={`${fieldStyle} h-14 md:h-16 text-lg md:text-[22px]`}
              onKeyDown={(e) => e.key === "Enter" && handleContinue()}
            />
            <Button 
              variant="primary" 
              onClick={handleContinue}
              className="min-h-14 md:min-h-16 px-9 text-lg disabled:opacity-100 disabled:bg-solid/60"
              disabled={!brandUrl.trim()}
            >
              Continue
            </Button>
          </div>
        )}

        {step === "loading" && (
          <div className="max-w-[860px]">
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

      <div className="flex-1 px-6 md:px-[5vw] py-6">
        {error && <Notice className="max-w-[860px]">{error}</Notice>}
      </div>
    </main>
  );
}
