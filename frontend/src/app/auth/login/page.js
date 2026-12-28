"use client";

import { useState, useEffect } from "react";
import { useRouter } from "next/navigation";
import Image from "next/image";
import Link from "next/link";
import Button from "@/components/ui/Button";
import Input from "@/components/ui/Input";
import Notice from "@/components/ui/Notice";
import { useAuth } from "@/contexts/AuthContext";
import { API_BASE } from "@/lib/api";
import { bandColors, bandStyle } from "@/lib/brandColor";
import coffee from "@/assets/landing/coffee-sleeve.webp";

// The green of the example brand on the landing page
const exampleBand = bandStyle(bandColors(["#66715a"]));

export default function LoginPage() {
  const router = useRouter();
  const { login, isAuthenticated, checkUserStatus, isLoading: authLoading } = useAuth();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [isLoading, setIsLoading] = useState(false);
  const [isSignup, setIsSignup] = useState(false);
  const [name, setName] = useState("");

  // If already authenticated, check status and redirect
  useEffect(() => {
    if (!authLoading && isAuthenticated) {
      checkUserStatus().then((status) => {
        if (status?.has_data) {
          router.push("/dashboard");
        } else {
          router.push("/onboarding");
        }
      });
    }
  }, [authLoading, isAuthenticated, checkUserStatus, router]);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError("");
    setIsLoading(true);

    try {
      const endpoint = isSignup ? "/api/auth/signup" : "/api/auth/login";
      const body = isSignup 
        ? { email, password, name: name || undefined }
        : { email, password };

      const response = await fetch(`${API_BASE}${endpoint}`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json"
        },
        body: JSON.stringify(body)
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.error || "Authentication failed");
      }

      // Store token and user in context
      login(data.token, data.user);

      // Check if user has existing brand_dna data
      const statusResponse = await fetch(`${API_BASE}/api/v1/onboarding/user-status`, {
        headers: {
          Authorization: `Bearer ${data.token}`
        }
      });

      if (statusResponse.ok) {
        const status = await statusResponse.json();
        if (status.has_data) {
          // Store the job_id for the dashboard/brand-dna pages
          localStorage.setItem("scrapeJobId", status.job_id);
          router.push("/dashboard");
        } else if (status.pending_job) {
          // There's a job in progress, store it and go to onboarding
          localStorage.setItem("scrapeJobId", status.pending_job.job_id);
          router.push("/onboarding");
        } else {
          router.push("/onboarding");
        }
      } else {
        // If status check fails, just go to onboarding
        router.push("/onboarding");
      }

    } catch (err) {
      console.error("Auth error:", err);
      setError(err.message || "Something went wrong. Please try again.");
    } finally {
      setIsLoading(false);
    }
  };

  // Show loading if checking auth
  if (authLoading) {
    return <div role="status" className="min-h-screen flex items-center justify-center text-ink-soft">Loading...</div>;
  }

  return (
    <div className="min-h-svh flex flex-col bg-paper" style={exampleBand}>
      <div className="flex-1 grid md:grid-cols-[minmax(400px,37.8%)_1fr]">
        <div className="px-6 md:pl-[5vw] md:pr-10 pt-10 md:pt-16 pb-12 flex flex-col">
          <Link href="/" className="self-start">
            <h1 className="text-[44px] md:text-[52px] leading-none font-medium tracking-[-0.04em]">AdOpt</h1>
          </Link>
          <p className="mt-3 text-[15px] text-ink-soft">AI-powered advertising optimization</p>

          <div className="mt-12 md:my-auto md:py-10 w-full max-w-[400px]">
            <h2 className="text-[26px] font-medium tracking-[-0.02em] mb-6">
              {isSignup ? "Create an account" : "Welcome back"}
            </h2>

            <form onSubmit={handleSubmit} className="space-y-5">
              {isSignup && (
                <Input
                  id="name"
                  label="Name (optional)"
                  type="text"
                  placeholder="Your name"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                />
              )}

              <Input
                id="email"
                label="Email"
                type="email"
                placeholder="you@company.com"
                value={email}
                onChange={(e) => {
                  setEmail(e.target.value);
                  setError("");
                }}
                required
              />

              <Input
                id="password"
                label="Password"
                type="password"
                placeholder="••••••••"
                value={password}
                onChange={(e) => {
                  setPassword(e.target.value);
                  setError("");
                }}
                required
              />

              {error && <Notice>{error}</Notice>}

              <Button type="submit" className="w-full" disabled={isLoading}>
                {isLoading ? "Please wait..." : (isSignup ? "Create account" : "Sign in")}
              </Button>
            </form>

            <button 
              type="button"
              onClick={() => {
                setIsSignup(!isSignup);
                setError("");
              }}
              className="mt-4 min-h-11 text-[15px] underline underline-offset-4 decoration-line-strong hover:decoration-ink"
            >
              {isSignup ? "Already have an account? Sign in" : "Don't have an account? Sign up"}
            </button>
          </div>
        </div>
        <div className="relative h-52 md:h-auto overflow-hidden">
          <Image src={coffee} alt="" fill preload placeholder="blur" sizes="(max-width: 768px) 100vw, 63vw" className="object-cover object-[30%_50%]" />
        </div>
      </div>

      <p className="px-6 md:px-[5vw] py-5 bg-band text-band-ink text-[15px] font-medium">
        By continuing, you agree to AdOpt&apos;s Terms and Privacy Policy.
      </p>
    </div>
  );
}
