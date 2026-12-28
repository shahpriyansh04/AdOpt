"use client";

import { Suspense, useState, useEffect, useCallback } from "react";
import { useSearchParams } from "next/navigation";
import { useAuth } from "@/contexts/AuthContext";
import GlassCard from "@/components/ui/GlassCard";
import Button from "@/components/ui/Button";
import Modal from "@/components/ui/Modal";
import DemoBadge from "@/components/ui/DemoBadge";
import Notice from "@/components/ui/Notice";
import { apiFetch, apiJson } from "@/lib/api";
import { Coins, Sparkles, Check, ArrowRight, History, Zap } from "lucide-react";

// useSearchParams needs a Suspense boundary to build
export default function CreditsPage() {
  return (
    <Suspense>
      <Credits />
    </Suspense>
  );
}

function Credits() {
  const { token } = useAuth();
  const searchParams = useSearchParams();
  const [credits, setCredits] = useState(0);
  const [history, setHistory] = useState([]);
  const [packages, setPackages] = useState([]);
  const [loading, setLoading] = useState(true);
  const [checkoutLoading, setCheckoutLoading] = useState(null);
  const [success, setSuccess] = useState(null);
  const [mode, setMode] = useState(null);
  const [error, setError] = useState(null);
  const [demoPackage, setDemoPackage] = useState(null);

  const fetchCredits = useCallback(async () => {
    if (!token) return;
    try {
      const res = await apiFetch("/api/payments/credits");
      if (res.ok) {
        const data = await res.json();
        setCredits(data.credits);
        setHistory(data.history || []);
      }
    } catch (error) {
      console.error("Failed to fetch credits:", error);
    } finally {
      setLoading(false);
    }
  }, [token]);

  const fetchPackages = useCallback(async () => {
    try {
      const data = await apiJson("/api/payments/packages");
      setPackages(data.packages || []);
      setMode(data.mode);
    } catch (error) {
      setError(error.message);
    }
  }, []);

  // Fetch user credits and packages
  useEffect(() => {
    fetchCredits();
    fetchPackages();
  }, [fetchCredits, fetchPackages]);

  // Back from the Dodo checkout. Credits arrive by webhook, so look again a few times.
  const returned = searchParams.get("success") === "true";
  const paymentStatus = searchParams.get("status");
  useEffect(() => {
    if (!returned) return;
    if (paymentStatus && paymentStatus !== "succeeded") {
      setError("The payment was not completed. No credits were added.");
      return;
    }
    setSuccess("Your credits have been added to your account.");
    const timers = [2000, 5000, 10000].map((ms) => setTimeout(fetchCredits, ms));
    timers.push(setTimeout(() => setSuccess(null), 12000));
    return () => timers.forEach(clearTimeout);
  }, [returned, paymentStatus, fetchCredits]);

  const finishDemoCheckout = async () => {
    setCheckoutLoading(demoPackage.id);
    setError(null);
    try {
      await apiJson("/api/payments/demo-checkout", {
        method: "POST",
        body: JSON.stringify({ productId: demoPackage.id }),
      });
      setSuccess(`Demo purchase: ${demoPackage.credits} credits were added. No money was charged.`);
      setTimeout(() => setSuccess(null), 8000);
      fetchCredits();
    } catch (error) {
      setError(error.message);
    } finally {
      setCheckoutLoading(null);
      setDemoPackage(null);
    }
  };

  const handleBuyCredits = async (productId) => {
    if (!token) return;
    setError(null);
    if (mode === "demo") {
      setDemoPackage(packages.find((p) => p.id === productId));
      return;
    }
    setCheckoutLoading(productId);

    try {
      const data = await apiJson("/api/payments/checkout", {
        method: "POST",
        body: JSON.stringify({ productId }),
      });
      // Redirect to Dodo checkout
      window.location.href = data.checkoutUrl;
    } catch (error) {
      setError(error.message);
    } finally {
      setCheckoutLoading(null);
    }
  };

  const formatDate = (dateString) => {
    // SQLite stores timestamps in UTC, append 'Z' if not present to parse as UTC
    const utcString = dateString.endsWith("Z") ? dateString : dateString + "Z";
    const date = new Date(utcString);
    
    return date.toLocaleString("en-IN", {
      month: "short",
      day: "numeric",
      hour: "2-digit",
      minute: "2-digit",
      hour12: true,
    });
  };

  return (
    <div className="min-h-screen bg-[#0f0d15]">
      <div className="max-w-5xl mx-auto px-6 py-12">
        {success && (
          <Notice tone="success" className="mb-8">
            <strong className="block font-medium">Payment successful!</strong>
            {success}
          </Notice>
        )}
        {error && <Notice className="mb-8">{error}</Notice>}

        {/* Header */}
        <div className="mb-12">
          <h1 className="text-3xl font-serif text-white mb-2">Credits</h1>
          <p className="text-white/50">Purchase credits to generate AI-powered ads</p>
        </div>

        {/* Current Balance */}
        <GlassCard className="mb-8" variant="heavy">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-4">
              <div className="w-14 h-14 rounded-2xl bg-gradient-to-br from-[#e8a87c] to-[#d49468] flex items-center justify-center shadow-lg shadow-[#e8a87c]/20">
                <Coins className="w-7 h-7 text-[#0f0d15]" />
              </div>
              <div>
                <p className="text-white/50 text-sm mb-1">Available Credits</p>
                <p className="text-4xl font-light text-white">
                  {loading ? "..." : credits}
                </p>
              </div>
            </div>
            <div className="text-right">
              <p className="text-white/30 text-xs uppercase tracking-wider mb-1">Cost per ad</p>
              <p className="text-white/70">1 credit</p>
            </div>
          </div>
        </GlassCard>

        {/* Credit Packages */}
        <div className="mb-12">
          <h2 className="text-lg font-medium text-white mb-6 flex items-center gap-2">
            <Zap className="w-5 h-5 text-[#e8a87c]" />
            Buy Credits
            {mode === "demo" && <DemoBadge>Demo payments, no charge</DemoBadge>}
          </h2>
          {mode === "off" && (
            <p className="text-white/50 text-sm">Buying credits is not available on this server yet.</p>
          )}
          
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            {packages.map((pkg) => (
              <GlassCard 
                key={pkg.id} 
                className={`relative overflow-hidden transition-all hover:scale-[1.02] ${
                  pkg.popular ? "ring-2 ring-[#e8a87c]/50" : ""
                }`}
              >
                {pkg.popular && (
                  <div className="absolute top-0 right-0 px-3 py-1 bg-gradient-to-r from-[#e8a87c] to-[#d49468] text-[#0f0d15] text-xs font-semibold rounded-bl-xl">
                    Popular
                  </div>
                )}
                
                <div className="mb-6">
                  <h3 className="text-xl font-medium text-white mb-1">{pkg.name}</h3>
                  <p className="text-white/40 text-sm">
                    {pkg.description || `${pkg.credits} credits`}
                  </p>
                </div>
                
                <div className="mb-6">
                  <span className="text-3xl font-light text-white">{pkg.priceDisplay}</span>
                  {pkg.credits > 0 && pkg.price > 0 && (
                    <span className="text-white/40 text-sm ml-2">
                      ({(pkg.price / 100 / pkg.credits).toFixed(2)}/credit)
                    </span>
                  )}
                </div>
                
                <ul className="space-y-2 mb-6">
                  <li className="flex items-center gap-2 text-white/60 text-sm">
                    <Check className="w-4 h-4 text-[#e8a87c]" />
                    {pkg.credits} ad generations
                  </li>
                  <li className="flex items-center gap-2 text-white/60 text-sm">
                    <Check className="w-4 h-4 text-[#e8a87c]" />
                    No expiry
                  </li>
                  <li className="flex items-center gap-2 text-white/60 text-sm">
                    <Check className="w-4 h-4 text-[#e8a87c]" />
                    Instant delivery
                  </li>
                </ul>
                
                <Button
                  variant={pkg.popular ? "primary" : "outline"}
                  className="w-full"
                  onClick={() => handleBuyCredits(pkg.id)}
                  disabled={checkoutLoading === pkg.id}
                >
                  {checkoutLoading === pkg.id ? (
                    "Loading..."
                  ) : (
                    <>
                      Buy Now
                      <ArrowRight className="w-4 h-4" />
                    </>
                  )}
                </Button>
              </GlassCard>
            ))}
          </div>
        </div>

        {/* Transaction History */}
        <div>
          <h2 className="text-lg font-medium text-white mb-6 flex items-center gap-2">
            <History className="w-5 h-5 text-[#e8a87c]" />
            Transaction History
          </h2>
          
          <GlassCard>
            {loading ? (
              <p className="text-white/40 text-center py-8">Loading...</p>
            ) : history.length === 0 ? (
              <div className="text-center py-12">
                <Sparkles className="w-12 h-12 text-white/20 mx-auto mb-4" />
                <p className="text-white/40">No transactions yet</p>
                <p className="text-white/30 text-sm mt-1">Purchase credits to get started</p>
              </div>
            ) : (
              <div className="divide-y divide-white/5">
                {history.map((tx) => (
                  <div key={tx.id} className="flex items-center justify-between py-4 first:pt-0 last:pb-0">
                    <div className="flex items-center gap-3">
                      <div className={`w-8 h-8 rounded-full flex items-center justify-center ${
                        tx.amount > 0 
                          ? "bg-green-500/20 text-green-400" 
                          : "bg-white/10 text-white/60"
                      }`}>
                        {tx.amount > 0 ? "+" : "-"}
                      </div>
                      <div>
                        <p className="text-white/80 text-sm">{tx.description || tx.type}</p>
                        <p className="text-white/40 text-xs">{formatDate(tx.created_at)}</p>
                      </div>
                    </div>
                    <span className={`font-medium ${
                      tx.amount > 0 ? "text-green-400" : "text-white/60"
                    }`}>
                      {tx.amount > 0 ? "+" : ""}{tx.amount}
                    </span>
                  </div>
                ))}
              </div>
            )}
          </GlassCard>
        </div>
      </div>

      {/* Demo checkout */}
      <Modal isOpen={Boolean(demoPackage)} onClose={() => setDemoPackage(null)} title="Demo checkout">
        {demoPackage && (
          <>
            <p className="text-white/60 text-sm mb-6">
              Payments are simulated here. No card is needed and nothing is charged.
            </p>
            <p className="text-white mb-6">
              {demoPackage.name}, {demoPackage.credits} credits: {demoPackage.priceDisplay}
            </p>
            <Button className="w-full" onClick={finishDemoCheckout} disabled={Boolean(checkoutLoading)}>
              {checkoutLoading ? "Adding credits..." : "Complete demo purchase"}
            </Button>
          </>
        )}
      </Modal>
    </div>
  );
}
