"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import Button from "@/components/ui/Button";
import Input from "@/components/ui/Input";
import GlassCard from "@/components/ui/GlassCard";
import Modal from "@/components/ui/Modal";
import Pill from "@/components/ui/Pill";
import Notice from "@/components/ui/Notice";
import { useAuth } from "@/contexts/AuthContext";
import { apiJson } from "@/lib/api";
import { User2, Camera } from "lucide-react";

const EMPTY = { name: "", email: "", company: "", website: "" };
const toForm = (user) => Object.fromEntries(Object.keys(EMPTY).map((key) => [key, user[key] || ""]));

export default function ProfilePage() {
  const router = useRouter();
  const { login, logout } = useAuth();
  const [saved, setSaved] = useState(null);
  const [profile, setProfile] = useState(EMPTY);
  const [notice, setNotice] = useState(null);
  const [saving, setSaving] = useState(false);
  const [confirmDelete, setConfirmDelete] = useState(false);

  useEffect(() => {
    apiJson("/api/auth/me")
      .then(({ user }) => {
        setSaved(user);
        setProfile(toForm(user));
      })
      .catch((err) => setNotice({ tone: "error", text: err.message }));
  }, []);

  const updateField = (field) => (e) => {
    setProfile(prev => ({ ...prev, [field]: e.target.value }));
  };

  const handleSave = async (e) => {
    e.preventDefault();
    setSaving(true);
    setNotice(null);
    try {
      const { user, token } = await apiJson("/api/auth/me", { method: "PATCH", body: JSON.stringify(profile) });
      login(token, { id: user.id, email: user.email, name: user.name });
      setSaved(user);
      setProfile(toForm(user));
      setNotice({ tone: "success", text: "Profile saved." });
    } catch (err) {
      setNotice({ tone: "error", text: err.message });
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async () => {
    try {
      await apiJson("/api/auth/me", { method: "DELETE" });
      logout();
      router.push("/auth/login");
    } catch (err) {
      setConfirmDelete(false);
      setNotice({ tone: "error", text: err.message });
    }
  };

  return (
    <div className="min-h-screen bg-[#0f0d15] py-12 px-6">
      <div className="max-w-2xl mx-auto">
        {/* Header */}
        <div className="mb-10">
          <h1 className="text-3xl font-serif text-[#faf6f1] mb-2">Profile</h1>
          <p className="text-sm text-white/50">Manage your account settings and preferences.</p>
        </div>

        {notice && <Notice tone={notice.tone} className="mb-6">{notice.text}</Notice>}

        <GlassCard className="p-8 mb-6">
          <div className="flex items-center gap-6">
            <div className="relative">
              <div className="w-20 h-20 rounded-full bg-gradient-to-br from-[rgba(232,168,124,0.2)] to-[rgba(232,168,124,0.05)] flex items-center justify-center">
                <User2 className="w-10 h-10 text-[#e8a87c]" />
              </div>
              <button aria-label="Change photo" className="absolute -bottom-1 -right-1 w-8 h-8 rounded-full bg-[#1c1924] border border-white/10 flex items-center justify-center hover:bg-white/10 transition-colors">
                <Camera className="w-4 h-4 text-white/60" />
              </button>
            </div>
            <div>
              <h2 className="text-xl font-medium text-white">{saved?.name || "Your profile"}</h2>
              <p className="text-sm text-white/50">{saved?.email}</p>
              <div className="flex gap-2 mt-2">
                <Pill color="amber">Pro Plan</Pill>
                <Pill color="filled">Verified</Pill>
              </div>
            </div>
          </div>
        </GlassCard>

        {/* Profile Form */}
        <GlassCard className="p-8">
          <h2 className="text-lg font-medium text-white mb-6">Account Details</h2>
          <form onSubmit={handleSave} className="space-y-6">
            <div className="grid gap-6 md:grid-cols-2">
              <Input label="Full Name" value={profile.name} onChange={updateField("name")} />
              <Input label="Email" type="email" required value={profile.email} onChange={updateField("email")} />
              <Input label="Company" value={profile.company} onChange={updateField("company")} />
              <Input label="Website" value={profile.website} onChange={updateField("website")} />
            </div>
            <div className="pt-4 flex justify-end">
              <Button variant="primary" type="submit" disabled={saving || !saved}>
                {saving ? "Saving..." : "Save Changes"}
              </Button>
            </div>
          </form>
        </GlassCard>

        {/* Danger Zone */}
        <div className="mt-6 rounded-2xl border border-red-500/20 bg-red-500/5 p-6">
          <h3 className="text-lg font-medium text-red-400 mb-2">Danger Zone</h3>
          <p className="text-sm text-white/50 mb-4">
            Once you delete your account, there is no going back. Please be certain.
          </p>
          <Button variant="outline" className="border-red-500/30 text-red-400 hover:bg-red-500/10" onClick={() => setConfirmDelete(true)}>
            Delete Account
          </Button>
        </div>
      </div>

      <Modal isOpen={confirmDelete} onClose={() => setConfirmDelete(false)} title="Delete your account?">
        <p className="text-sm text-white/60 mb-6">Your brand DNA, campaigns, creatives and credits will be deleted. This cannot be undone.</p>
        <Button className="w-full" onClick={handleDelete}>Delete my account</Button>
      </Modal>
    </div>
  );
}
