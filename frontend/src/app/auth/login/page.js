"use client";

import { useState, useEffect } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import Button from "@/components/ui/Button";
import Input from "@/components/ui/Input";
import GlassCard from "@/components/ui/GlassCard";
import { useAuth } from "@/contexts/AuthContext";

const API_BASE = process.env.NEXT_PUBLIC_API_BASE || "http://localhost:4000";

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
    return (
      <div className="min-h-screen bg-[#0f0d15] flex items-center justify-center">
        <div className="text-white/50">Loading...</div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-[#0f0d15] overflow-hidden relative">
      {/* Subtle glow */}
      <div className="pointer-events-none absolute inset-0">
        <div 
          className="absolute top-1/3 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[600px] h-[400px] rounded-full animate-glow-pulse"
          style={{
            background: "radial-gradient(ellipse, rgba(232, 168, 124, 0.06) 0%, transparent 70%)"
          }}
        />
      </div>

      <div className="relative z-10 flex items-center justify-center min-h-screen px-6 py-20">
        <div className="w-full max-w-md">
          {/* Logo */}
          <div className="text-center mb-10 opacity-0 animate-fade-in" style={{ animationDelay: "0.1s", animationFillMode: "forwards" }}>
            <Link href="/">
              <h1 className="text-4xl font-serif bg-gradient-to-r from-[#e8a87c] to-[#f5c9a8] bg-clip-text text-transparent tracking-tight mb-2">AdOpt</h1>
            </Link>
            <p className="text-sm text-white/50">AI-powered advertising optimization</p>
          </div>

          {/* Login Card */}
          <GlassCard 
            variant="heavy" 
            className="p-8 opacity-0 animate-fade-in"
            style={{ animationDelay: "0.2s", animationFillMode: "forwards" }}
          >
            <h2 className="text-xl font-medium text-white text-center mb-6">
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

              {error && (
                <p className="text-sm text-[#e8a87c] text-center">{error}</p>
              )}

              <Button type="submit" className="w-full" disabled={isLoading}>
                {isLoading ? "Please wait..." : (isSignup ? "Create account" : "Sign in")}
              </Button>
            </form>

            <div className="mt-6 text-center space-y-3">
              <button 
                type="button"
                onClick={() => {
                  setIsSignup(!isSignup);
                  setError("");
                }}
                className="text-sm text-white/50 hover:text-white/70 transition-colors"
              >
                {isSignup ? "Already have an account? Sign in" : "Don't have an account? Sign up"}
              </button>
            </div>
          </GlassCard>

          {/* Footer */}
          <p 
            className="mt-8 text-center text-xs text-white/40 opacity-0 animate-fade-in"
            style={{ animationDelay: "0.4s", animationFillMode: "forwards" }}
          >
            By continuing, you agree to AdOpt's Terms and Privacy Policy.
          </p>
        </div>
      </div>
    </div>
  );
}
