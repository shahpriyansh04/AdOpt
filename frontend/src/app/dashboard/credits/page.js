"use client";

import { Suspense, useState, useEffect, useCallback } from "react";
import { useSearchParams } from "next/navigation";
import { useAuth } from "@/contexts/AuthContext";
import Button from "@/components/ui/Button";
import Modal from "@/components/ui/Modal";
import DemoBadge from "@/components/ui/DemoBadge";
import Notice from "@/components/ui/Notice";
import { Band, PageHeader } from "@/components/ui/Page";
import Tag from "@/components/ui/Tag";
import { apiFetch, apiJson } from "@/lib/api";
import { Check, ArrowRight } from "lucide-react";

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
    <div className="pb-16">
      {success && (
        <Notice tone="success" className="mx-5 md:mx-12 mt-6">
          <strong className="block font-medium">Payment successful!</strong>
          {success}
        </Notice>
      )}
      {error && <Notice className="mx-5 md:mx-12 mt-6">{error}</Notice>}

      <PageHeader title="Credits" description="Purchase credits to generate AI-powered ads" />

      {/* Current Balance */}
      <Band className="py-6 md:py-7 justify-between items-end">
        <div>
          <p>Available Credits</p>
          <p className="text-[52px] md:text-[64px] leading-none font-medium tracking-[-0.04em] mt-1">{loading ? "..." : credits}</p>
        </div>
        <div className="text-right">
          <p>Cost per ad</p>
          <p className="text-xl">1 credit</p>
        </div>
      </Band>

      {/* Credit Packages */}
      <section className="px-5 md:px-12 pt-10">
        <h2 className="flex flex-wrap items-center gap-x-4 gap-y-2 text-xl font-medium">
          Buy Credits
          {mode === "demo" && <DemoBadge>Demo payments, no charge</DemoBadge>}
        </h2>
        {mode === "off" && (
          <p className="mt-3 text-ink-soft">Buying credits is not available on this server yet.</p>
        )}

        <div className="mt-6 grid lg:grid-cols-3 border border-line-strong empty:hidden divide-y lg:divide-y-0 lg:divide-x divide-line-strong">
          {packages.map((pkg) => (
            <div key={pkg.id} className={`flex flex-col p-6 md:p-7 ${pkg.popular ? "bg-raised" : ""}`}>
              <div className="flex items-start justify-between gap-3">
                <h3 className="text-xl font-medium">{pkg.name}</h3>
                {pkg.popular && <Tag strong>Popular</Tag>}
              </div>
              <p className="mt-0.5 text-[15px] text-ink-soft">{pkg.description || `${pkg.credits} credits`}</p>

              <p className="mt-6 flex items-baseline gap-2.5">
                <span className="text-[38px] leading-none font-medium tracking-[-0.03em]">{pkg.priceDisplay}</span>
                {pkg.credits > 0 && pkg.price > 0 && (
                  <span className="text-sm text-ink-soft">({(pkg.price / 100 / pkg.credits).toFixed(2)}/credit)</span>
                )}
              </p>

              <ul className="mt-6 mb-7 space-y-2 text-[15px]">
                {[`${pkg.credits} ad generations`, "No expiry", "Instant delivery"].map((item) => (
                  <li key={item} className="flex items-center gap-2.5">
                    <Check className="w-4 h-4 shrink-0" strokeWidth={1.8} />
                    {item}
                  </li>
                ))}
              </ul>

              <Button
                variant={pkg.popular ? "primary" : "outline"}
                className="w-full mt-auto"
                onClick={() => handleBuyCredits(pkg.id)}
                disabled={checkoutLoading === pkg.id}
              >
                {checkoutLoading === pkg.id ? (
                  "Loading..."
                ) : (
                  <>
                    Buy Now
                    <ArrowRight className="w-[18px] h-[18px]" strokeWidth={1.6} />
                  </>
                )}
              </Button>
            </div>
          ))}
        </div>
      </section>

      {/* Transaction History */}
      <section className="px-5 md:px-12 mt-12 md:mt-16">
        <h2 className="pb-4 border-b border-line-strong text-xl font-medium">Transaction History</h2>
        {loading ? (
          <p role="status" className="py-6 text-ink-soft">Loading...</p>
        ) : history.length === 0 ? (
          <div className="py-8">
            <p className="font-medium">No transactions yet</p>
            <p className="mt-1 text-[15px] text-ink-soft">Purchase credits to get started</p>
          </div>
        ) : (
          <ul>
            {history.map((tx) => (
              <li key={tx.id} className="flex items-baseline justify-between gap-6 py-3.5 border-b border-line">
                <span className="min-w-0 md:flex-1 md:grid md:grid-cols-[1fr_200px] md:gap-6 md:items-baseline">
                  <span className="block text-[15px] [overflow-wrap:anywhere]">{tx.description || tx.type}</span>
                  <span className="block text-sm text-ink-soft">{formatDate(tx.created_at)}</span>
                </span>
                <span className={`w-14 shrink-0 text-right font-medium ${tx.amount > 0 ? "text-success" : ""}`}>
                  {tx.amount > 0 ? "+" : ""}{tx.amount}
                </span>
              </li>
            ))}
          </ul>
        )}
      </section>

      {/* Demo checkout */}
      <Modal
        isOpen={Boolean(demoPackage)}
        onClose={() => setDemoPackage(null)}
        title="Demo checkout"
        description="Payments are simulated here. No card is needed and nothing is charged."
      >
        {demoPackage && (
          <>
            <p className="mb-6 py-4 border-y border-line flex justify-between gap-4 font-medium">
              <span>{demoPackage.name}, {demoPackage.credits} credits</span>
              <span>{demoPackage.priceDisplay}</span>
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
