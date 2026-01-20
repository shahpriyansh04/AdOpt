"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import Button from "@/components/ui/Button";
import Input from "@/components/ui/Input";
import GlassCard from "@/components/ui/GlassCard";

export default function LoginPage() {
  const router = useRouter();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");

  const handleSubmit = (e) => {
    e.preventDefault();
    router.push("/onboarding");
  };

  return (
    <div className="min-h-screen bg-[#121212] overflow-hidden relative">
      {/* Subtle glow */}
      <div className="pointer-events-none absolute inset-0">
        <div 
          className="absolute top-1/3 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[600px] h-[400px] rounded-full animate-glow-pulse"
          style={{
            background: "radial-gradient(ellipse, rgba(178, 204, 132, 0.06) 0%, transparent 70%)"
          }}
        />
      </div>

      <div className="relative z-10 flex items-center justify-center min-h-screen px-6 py-20">
        <div className="w-full max-w-md">
          {/* Logo */}
          <div className="text-center mb-10 opacity-0 animate-fade-in" style={{ animationDelay: "0.1s", animationFillMode: "forwards" }}>
            <h1 className="text-4xl font-serif bg-gradient-to-r from-[#b2cc84] to-[#d4e4b0] bg-clip-text text-transparent tracking-tight mb-2">AdOpt</h1>
            <p className="text-sm text-white/50">AI-powered advertising optimization</p>
          </div>

          {/* Login Card */}
          <GlassCard 
            variant="heavy" 
            className="p-8 opacity-0 animate-fade-in"
            style={{ animationDelay: "0.2s", animationFillMode: "forwards" }}
          >
            <form onSubmit={handleSubmit} className="space-y-6">
              <Input
                id="email"
                label="Email"
                type="email"
                placeholder="you@company.com"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                required
              />

              <Input
                id="password"
                label="Password"
                type="password"
                placeholder="••••••••"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                required
              />

              <Button type="submit" className="w-full">
                Sign in
              </Button>
            </form>

            <div className="mt-6 text-center">
              <a href="#" className="text-sm text-white/50 hover:text-white/70 transition-colors">
                Forgot password?
              </a>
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
