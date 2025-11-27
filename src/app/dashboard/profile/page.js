"use client";

import { useState } from "react";
import GlassCard from "@/components/ui/GlassCard";
import Button from "@/components/ui/Button";
import { Camera, Mail, Phone, UserRound } from "lucide-react";

const INITIAL_PROFILE = {
    fullName: "Aditi Sharma",
    title: "Growth Marketing Lead",
    email: "aditi@adopt.io",
    phone: "+91 98765 43210",
    company: "AdOpt Labs",
    timezone: "Asia/Kolkata (UTC+5:30)",
    bio: "Focus on performance marketing, brand launches, and AI-driven optimization.",
};

export default function ProfilePage() {
    const [profile, setProfile] = useState(INITIAL_PROFILE);
    const [saving, setSaving] = useState(false);

    function update(field) {
        return (e) => setProfile((prev) => ({ ...prev, [field]: e.target.value }));
    }

    async function onSave(e) {
        e.preventDefault();
        setSaving(true);
        await new Promise((resolve) => setTimeout(resolve, 900));
        setSaving(false);
    }

    return (
        <div className="relative min-h-[100dvh] bg-grid-glow px-6 py-10">
            <div className="pointer-events-none absolute inset-0 opacity-40">
                <div className="absolute -top-20 -left-20 h-[30rem] w-[30rem] rounded-full bg-gradient-to-tr from-cyan-400/20 via-indigo-500/20 to-fuchsia-500/20 blur-3xl" />
                <div className="absolute -bottom-20 -right-20 h-[26rem] w-[26rem] rounded-full bg-gradient-to-tr from-fuchsia-500/20 via-indigo-500/20 to-cyan-400/20 blur-3xl" />
            </div>

            <div className="relative z-10 mx-auto max-w-4xl space-y-8">
                <header>
                    <h1 className="title-gradient text-3xl font-semibold tracking-tight">Profile</h1>
                    <p className="mt-1 text-sm text-white/60">Manage the details teammates see and the info we use in campaigns.</p>
                </header>

                <GlassCard className="p-6">
                    <div className="flex flex-col gap-4 md:flex-row md:items-center md:justify-between">
                        <div className="flex items-center gap-4">
                            <div className="relative h-20 w-20 rounded-2xl bg-white/10 flex items-center justify-center text-3xl text-white/80">
                                {profile.fullName
                                    .split(" ")
                                    .map((chunk) => chunk[0])
                                    .join("")
                                    .slice(0, 2)}
                                <button className="absolute -bottom-2 -right-2 rounded-full bg-white/90 p-2 text-black shadow-lg">
                                    <Camera className="h-4 w-4" />
                                </button>
                            </div>
                            <div>
                                <div className="text-xl font-semibold text-white">{profile.fullName}</div>
                                <div className="text-sm text-white/60">{profile.title}</div>
                            </div>
                        </div>
                        <div className="flex gap-3">
                            <Button variant="ghost" className="border border-white/20 bg-transparent">
                                Share Profile
                            </Button>
                            <Button>Set Status</Button>
                        </div>
                    </div>
                </GlassCard>

                <GlassCard className="p-6">
                    <form className="grid gap-6" onSubmit={onSave}>
                        <SectionHeading icon={UserRound} title="Basic Info" />
                        <div className="grid gap-4 md:grid-cols-2">
                            <Field label="Full Name" value={profile.fullName} onChange={update("fullName")} />
                            <Field label="Job Title" value={profile.title} onChange={update("title")} />
                        </div>
                        <div className="grid gap-4 md:grid-cols-2">
                            <Field label="Company" value={profile.company} onChange={update("company")} />
                            <Field label="Timezone" value={profile.timezone} onChange={update("timezone")} />
                        </div>

                        <SectionHeading icon={Mail} title="Contact" />
                        <div className="grid gap-4 md:grid-cols-2">
                            <Field label="Email" value={profile.email} onChange={update("email")} type="email" />
                            <Field label="Phone" value={profile.phone} onChange={update("phone")} />
                        </div>

                        <SectionHeading icon={Phone} title="Bio" />
                        <div>
                            <label className="text-sm text-white/80">About</label>
                            <textarea
                                className="input mt-2 min-h-32 resize-y"
                                value={profile.bio}
                                onChange={update("bio")}
                            />
                            <p className="helper">We'll use this context in AI-generated outreach.</p>
                        </div>

                        <div className="flex items-center justify-end gap-3 pt-4">
                            <button
                                type="button"
                                className="rounded-xl border border-white/10 px-5 py-3 text-sm text-white/80 hover:bg-white/5 transition-colors"
                                onClick={() => setProfile(INITIAL_PROFILE)}
                            >
                                Reset
                            </button>
                            <Button type="submit" disabled={saving}>
                                {saving ? "Saving..." : "Save Changes"}
                            </Button>
                        </div>
                    </form>
                </GlassCard>
            </div>
        </div>
    );
}

function Field({ label, value, onChange, type = "text" }) {
    return (
        <div>
            <label className="text-sm text-white/80">{label}</label>
            <input className="input mt-2" value={value} onChange={onChange} type={type} />
        </div>
    );
}

function SectionHeading({ icon: Icon, title }) {
    return (
        <div className="flex items-center gap-2 text-sm font-semibold text-white">
            <Icon className="h-4 w-4 text-white/60" />
            {title}
        </div>
    );
}


