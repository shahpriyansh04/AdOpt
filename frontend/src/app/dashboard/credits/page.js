"use client";

import { useState, useEffect } from "react";
import { useSearchParams } from "next/navigation";
import { useAuth } from "@/contexts/AuthContext";
import GlassCard from "@/components/ui/GlassCard";
import Button from "@/components/ui/Button";
import { Coins, Sparkles, Check, ArrowRight, History, Zap } from "lucide-react";

const API_BASE = process.env.NEXT_PUBLIC_API_URL || "http://localhost:4000";

export default function CreditsPage() {
  const { token } = useAuth();
  const searchParams = useSearchParams();
  const [credits, setCredits] = useState(0);
  const [history, setHistory] = useState([]);
  const [packages, setPackages] = useState([]);
  const [loading, setLoading] = useState(true);
  const [checkoutLoading, setCheckoutLoading] = useState(null);
  const [showSuccess, setShowSuccess] = useState(false);

  // Check for success redirect from Dodo checkout
  useEffect(() => {
    if (searchParams.get("success") === "true") {
      setShowSuccess(true);
      // Refresh credits after successful payment
      fetchCredits();
      // Hide success message after 5 seconds
      const timer = setTimeout(() => setShowSuccess(false), 5000);
      return () => clearTimeout(timer);
    }
  }, [searchParams]);

  // Fetch user credits and packages
  useEffect(() => {
    fetchCredits();
    fetchPackages();
  }, [token]);

  const fetchCredits = async () => {
    if (!token) return;
    try {
      const res = await fetch(`${API_BASE}/api/payments/credits`, {
        headers: { Authorization: `Bearer ${token}` },
      });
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
  };

  const fetchPackages = async () => {
    try {
      const res = await fetch(`${API_BASE}/api/payments/packages`);
      if (res.ok) {
        const data = await res.json();
        setPackages(data.packages || []);
      }
    } catch (error) {
      console.error("Failed to fetch packages:", error);
    }
  };

  const handleBuyCredits = async (productId) => {
    if (!token) return;
    setCheckoutLoading(productId);
    
    try {
      const res = await fetch(`${API_BASE}/api/payments/checkout`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({ productId }),
      });
      
      if (res.ok) {
        const data = await res.json();
        // Redirect to Dodo checkout
        window.location.href = data.checkoutUrl;
      } else {
        const error = await res.json();
        console.error("Checkout error:", error);
        alert("Failed to start checkout. Please try again.");
      }
    } catch (error) {
      console.error("Checkout error:", error);
      alert("Failed to start checkout. Please try again.");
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
        {/* Success Banner */}
        {showSuccess && (
          <div className="mb-8 p-4 rounded-2xl bg-gradient-to-r from-green-500/20 to-emerald-500/20 border border-green-500/30 flex items-center gap-3 animate-fade-in">
            <div className="w-10 h-10 rounded-full bg-green-500/20 flex items-center justify-center">
              <Check className="w-5 h-5 text-green-400" />
            </div>
            <div>
              <p className="text-green-400 font-medium">Payment successful!</p>
              <p className="text-green-400/70 text-sm">Your credits have been added to your account.</p>
            </div>
          </div>
        )}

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
          </h2>
          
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
                      ({(pkg.price / 100 / pkg.credits).toFixed(1)}/credit)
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
    </div>
  );
}
