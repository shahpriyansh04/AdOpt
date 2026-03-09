"use client";

import { useState } from "react";
import Button from "@/components/ui/Button";
import Input from "@/components/ui/Input";
import GlassCard from "@/components/ui/GlassCard";
import Pill from "@/components/ui/Pill";
import { User2, Camera } from "lucide-react";

export default function ProfilePage() {
  const [profile, setProfile] = useState({
    name: "John Doe",
    email: "john@company.com",
    company: "Acme Inc.",
    website: "https://acme.com",
  });

  const updateField = (field) => (e) => {
    setProfile(prev => ({ ...prev, [field]: e.target.value }));
  };

  const handleSave = () => {
    // Save profile logic
  };

  return (
    <div className="min-h-screen bg-[#0f0d15] py-12 px-6">
      <div className="max-w-2xl mx-auto">
        {/* Header */}
        <div className="mb-10">
          <h1 className="text-3xl font-serif text-[#faf6f1] mb-2">Profile</h1>
          <p className="text-sm text-white/50">Manage your account settings and preferences.</p>
        </div>

        {/* Avatar Section */}
        <GlassCard 
          className="p-8 mb-6 opacity-0 animate-fade-in" 
          style={{ animationDelay: "0.1s", animationFillMode: "forwards" }}
        >
          <div className="flex items-center gap-6">
            <div className="relative">
              <div className="w-20 h-20 rounded-full bg-gradient-to-br from-[rgba(232,168,124,0.2)] to-[rgba(232,168,124,0.05)] flex items-center justify-center">
                <User2 className="w-10 h-10 text-[#e8a87c]" />
              </div>
              <button className="absolute -bottom-1 -right-1 w-8 h-8 rounded-full bg-[#1c1924] border border-white/10 flex items-center justify-center hover:bg-white/10 transition-colors">
                <Camera className="w-4 h-4 text-white/60" />
              </button>
            </div>
            <div>
              <h2 className="text-xl font-medium text-white">{profile.name}</h2>
              <p className="text-sm text-white/50">{profile.email}</p>
              <div className="flex gap-2 mt-2">
                <Pill color="amber">Pro Plan</Pill>
                <Pill color="filled">Verified</Pill>
              </div>
            </div>
          </div>
        </GlassCard>

        {/* Profile Form */}
        <GlassCard 
          className="p-8 opacity-0 animate-fade-in" 
          style={{ animationDelay: "0.2s", animationFillMode: "forwards" }}
        >
          <h2 className="text-lg font-medium text-white mb-6">Account Details</h2>
          
          <div className="space-y-6">
            <div className="grid gap-6 md:grid-cols-2">
              <Input
                label="Full Name"
                value={profile.name}
                onChange={updateField("name")}
              />
              <Input
                label="Email"
                type="email"
                value={profile.email}
                onChange={updateField("email")}
              />
            </div>
            
            <div className="grid gap-6 md:grid-cols-2">
              <Input
                label="Company"
                value={profile.company}
                onChange={updateField("company")}
              />
              <Input
                label="Website"
                value={profile.website}
                onChange={updateField("website")}
              />
            </div>

            <div className="pt-4 flex justify-end">
              <Button variant="primary" onClick={handleSave}>
                Save Changes
              </Button>
            </div>
          </div>
        </GlassCard>

        {/* Danger Zone */}
        <div 
          className="mt-6 rounded-2xl border border-red-500/20 bg-red-500/5 p-6 opacity-0 animate-fade-in"
          style={{ animationDelay: "0.3s", animationFillMode: "forwards" }}
        >
          <h3 className="text-lg font-medium text-red-400 mb-2">Danger Zone</h3>
          <p className="text-sm text-white/50 mb-4">
            Once you delete your account, there is no going back. Please be certain.
          </p>
          <Button variant="outline" className="border-red-500/30 text-red-400 hover:bg-red-500/10">
            Delete Account
          </Button>
        </div>
      </div>
    </div>
  );
}
