"use client";

import Link from "next/link";
import GlassCard from "@/components/ui/GlassCard";
import Button from "@/components/ui/Button";
import { useState } from "react";

export default function LoginPage() {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");

  return (
    <div className="relative min-h-[100dvh] bg-grid-glow overflow-hidden">
      <div className="pointer-events-none absolute inset-0 opacity-40">
        <div className="absolute -top-40 left-1/2 h-[40rem] w-[40rem] -translate-x-1/2 rounded-full bg-gradient-to-tr from-fuchsia-500/20 via-indigo-500/20 to-cyan-400/20 blur-3xl" />
      </div>

      <div className="relative z-10 mx-auto flex min-h-[100dvh] max-w-7xl items-center justify-center px-6 py-16">
        <div className="w-full max-w-lg">
          <div className="mb-8 text-center">
            <h1 className="title-gradient text-4xl font-semibold tracking-tight">AdOpt</h1>
            <p className="mt-2 text-sm text-white/60">Futuristic AI-driven ad optimization</p>
          </div>

          <GlassCard className="p-8">
            <div className="space-y-6">
              <div>
                <label htmlFor="email" className="text-sm text-white/80">Email</label>
                <input
                  id="email"
                  type="email"
                  placeholder="you@company.com"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  className="input mt-2"
                />
              </div>

              <div>
                <label htmlFor="password" className="text-sm text-white/80">Password</label>
                <input
                  id="password"
                  type="password"
                  placeholder="••••••••"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  className="input mt-2"
                />
              </div>

              <div className="pt-2">
                <Link href="/onboarding">
                  <Button className="w-full">
                    <span>Sign in</span>
                  </Button>
                </Link>
              </div>
            </div>
          </GlassCard>

          <p className="mt-6 text-center text-xs text-white/50">
            By continuing, you agree to AdOpt’s Terms and Privacy Policy.
          </p>
        </div>
      </div>
    </div>
  );
}

