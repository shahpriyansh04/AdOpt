"use client";

import { useState } from "react";
import GlassCard from "@/components/ui/GlassCard";
import Button from "@/components/ui/Button";
import { Bell, KeyRound, ShieldCheck, Trash2 } from "lucide-react";

const DEFAULT_PREFS = {
    emailAlerts: true,
    smsAlerts: false,
    weeklyDigest: true,
    autoOptimize: true,
    shareAccess: false,
};

export default function SettingsPage() {
    const [preferences, setPreferences] = useState(DEFAULT_PREFS);
    const [apiKey, setApiKey] = useState("adopt_live_7b28c3a1");

    function togglePref(key) {
        setPreferences((prev) => ({ ...prev, [key]: !prev[key] }));
    }

    function regenerateKey() {
        const suffix = Math.random().toString(36).slice(2, 8);
        setApiKey(`adopt_live_${suffix}`);
    }

    return (
        <div className="relative min-h-[100dvh] bg-grid-glow px-6 py-10">
            <div className="pointer-events-none absolute inset-0 opacity-40">
                <div className="absolute -top-20 -left-20 h-[30rem] w-[30rem] rounded-full bg-gradient-to-tr from-cyan-400/20 via-indigo-500/20 to-fuchsia-500/20 blur-3xl" />
                <div className="absolute -bottom-20 -right-20 h-[26rem] w-[26rem] rounded-full bg-gradient-to-tr from-fuchsia-500/20 via-indigo-500/20 to-cyan-400/20 blur-3xl" />
            </div>

            <div className="relative z-10 mx-auto max-w-5xl space-y-8">
                <header>
                    <h1 className="title-gradient text-3xl font-semibold tracking-tight">Settings</h1>
                    <p className="mt-1 text-sm text-white/60">Adjust workspace preferences, alerts, and API access.</p>
                </header>

                <div className="grid gap-6 lg:grid-cols-2">
                    <GlassCard className="p-6 space-y-5">
                        <div className="flex items-center gap-3">
                            <Bell className="h-5 w-5 text-white/70" />
                            <div>
                                <h2 className="text-lg font-semibold text-white">Notifications</h2>
                                <p className="text-sm text-white/60">Control what you want to hear about.</p>
                            </div>
                        </div>

                        {[
                            { key: "emailAlerts", label: "Email alerts", helper: "Critical campaign events and approvals." },
                            { key: "smsAlerts", label: "SMS alerts", helper: "Only urgent spend alerts." },
                            { key: "weeklyDigest", label: "Weekly digest", helper: "Summary of KPIs every Monday." },
                        ].map((item) => (
                            <ToggleRow
                                key={item.key}
                                label={item.label}
                                helper={item.helper}
                                checked={preferences[item.key]}
                                onChange={() => togglePref(item.key)}
                            />
                        ))}
                    </GlassCard>

                    <GlassCard className="p-6 space-y-5">
                        <div className="flex items-center gap-3">
                            <ShieldCheck className="h-5 w-5 text-white/70" />
                            <div>
                                <h2 className="text-lg font-semibold text-white">Security</h2>
                                <p className="text-sm text-white/60">Manage access and data retention.</p>
                            </div>
                        </div>

                        {[
                            { key: "autoOptimize", label: "Auto-optimize budgets", helper: "Allow AdOpt to rebalance spend nightly." },
                            { key: "shareAccess", label: "Allow workspace sharing", helper: "Enable teammates to request access." },
                        ].map((item) => (
                            <ToggleRow
                                key={item.key}
                                label={item.label}
                                helper={item.helper}
                                checked={preferences[item.key]}
                                onChange={() => togglePref(item.key)}
                            />
                        ))}

                        <div className="rounded-2xl border border-amber-500/40 bg-amber-500/10 p-4 text-sm text-white/80">
                            Tip: You can pause auto-optimization before major launches.
                        </div>
                    </GlassCard>
                </div>

                <GlassCard className="p-6 space-y-6">
                    <div className="flex items-center gap-3">
                        <KeyRound className="h-5 w-5 text-white/70" />
                        <div>
                            <h2 className="text-lg font-semibold text-white">API Access</h2>
                            <p className="text-sm text-white/60">Use automation to trigger new campaigns.</p>
                        </div>
                    </div>
                    <div className="rounded-2xl border border-white/10 bg-white/5 p-4">
                        <label className="text-xs uppercase tracking-wide text-white/60">Live Key</label>
                        <div className="mt-2 flex flex-col gap-3 md:flex-row md:items-center">
                            <input
                                value={apiKey}
                                onChange={(e) => setApiKey(e.target.value)}
                                className="input flex-1"
                                spellCheck={false}
                            />
                            <Button type="button" onClick={regenerateKey} className="w-full md:w-auto">
                                Regenerate
                            </Button>
                        </div>
                        <p className="mt-2 text-xs text-white/50">Keep this secret. Regenerating revokes older keys instantly.</p>
                    </div>
                </GlassCard>

                <GlassCard className="p-6 border border-red-500/30 bg-red-500/5">
                    <div className="flex flex-col gap-4 md:flex-row md:items-center md:justify-between">
                        <div>
                            <h2 className="text-lg font-semibold text-white">Danger Zone</h2>
                            <p className="text-sm text-white/60">Removing your workspace deletes ad history permanently.</p>
                        </div>
                        <Button className="bg-red-500/90 hover:bg-red-500" type="button">
                            <Trash2 className="h-4 w-4" />
                            Delete Workspace
                        </Button>
                    </div>
                </GlassCard>
            </div>
        </div>
    );
}

function ToggleRow({ label, helper, checked, onChange }) {
    return (
        <label className="flex items-start justify-between gap-4 rounded-2xl border border-white/10 bg-white/5 p-4 text-sm text-white/80">
            <div>
                <div className="font-semibold text-white">{label}</div>
                <div className="text-xs text-white/60">{helper}</div>
            </div>
            <input
                type="checkbox"
                checked={checked}
                onChange={onChange}
                className="relative h-6 w-11 cursor-pointer appearance-none rounded-full border border-white/20 bg-white/10 transition-colors before:absolute before:left-0.5 before:top-1/2 before:h-5 before:w-5 before:-translate-y-1/2 before:rounded-full before:bg-white before:transition-transform checked:bg-gradient-to-r checked:from-fuchsia-500 checked:to-cyan-400 checked:before:translate-x-5"
            />
        </label>
    );
}


