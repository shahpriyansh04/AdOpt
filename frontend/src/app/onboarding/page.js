"use client";

import { useState, useEffect, useCallback, useRef } from "react";
import { useRouter } from "next/navigation";
import Button from "@/components/ui/Button";
import Input from "@/components/ui/Input";
import LoadingState from "@/components/ui/LoadingState";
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
    return (
      <div className="min-h-screen bg-[#0f0d15] flex items-center justify-center">
        <div className="text-white/50">Loading...</div>
      </div>
    );
  }

  return (
    <div className="relative min-h-screen bg-[#0f0d15] overflow-hidden">
      {/* Background glow effect */}
      <div className="pointer-events-none absolute inset-0">
        <div 
          className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[600px] h-[400px] rounded-full animate-glow-pulse"
          style={{
            background: "radial-gradient(ellipse, rgba(232, 168, 124, 0.08) 0%, transparent 70%)"
          }}
        />
      </div>

      {/* Main Content - Centered Modal */}
      <div className="relative z-10 flex items-center justify-center min-h-screen px-6 py-12">
        {step === "input" && (
          <div 
            className="bg-[rgba(15,13,21,0.85)] backdrop-blur-2xl rounded-3xl p-8 md:p-12 w-full max-w-lg animate-scale-in border border-[rgba(250,246,241,0.08)]"
            style={{
              boxShadow: "0 25px 80px rgba(0, 0, 0, 0.6), inset 0 1px 0 rgba(250, 246, 241, 0.08)"
            }}
          >
            <div className="text-center mb-8">
              <h1 className="text-3xl font-serif text-[#faf6f1] mb-3">Enter your brand</h1>
              <p className="text-sm text-white/50">
                Drop your website URL and we'll analyze your brand identity
              </p>
            </div>

            <div className="space-y-6">
              <div>
                <Input
                  id="brandUrl"
                  aria-label="Website address"
                  placeholder="https://yourbrand.com"
                  value={brandUrl}
                  onChange={(e) => {
                    setBrandUrl(e.target.value);
                    setError(""); // Clear error on input change
                  }}
                  className="text-center text-lg"
                  onKeyDown={(e) => e.key === "Enter" && handleContinue()}
                />
                {error && (
                  <p className="mt-2 text-sm text-[#e8a87c] text-center">{error}</p>
                )}
              </div>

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
            className="bg-[rgba(15,13,21,0.85)] backdrop-blur-2xl rounded-3xl p-8 md:p-12 w-full max-w-lg animate-scale-in border border-[rgba(250,246,241,0.08)]"
            style={{
              boxShadow: "0 25px 80px rgba(0, 0, 0, 0.6), inset 0 1px 0 rgba(250, 246, 241, 0.08)"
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
