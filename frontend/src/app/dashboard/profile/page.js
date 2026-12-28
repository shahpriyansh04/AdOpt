"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import Button from "@/components/ui/Button";
import Input from "@/components/ui/Input";
import Modal from "@/components/ui/Modal";
import Notice from "@/components/ui/Notice";
import { Band, FormSection, PageHeader } from "@/components/ui/Page";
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
    <div className="pb-16">
      <PageHeader title="Profile" description="Manage your account settings and preferences." />

      <Band className="py-6 md:py-7 !gap-x-6 !gap-y-5">
        <div className="relative shrink-0">
          <div className="w-[72px] h-[72px] bg-band-ink/12 flex items-center justify-center">
            <User2 className="w-9 h-9" strokeWidth={1.2} />
          </div>
          <button aria-label="Change photo" className="absolute -bottom-2 -right-2 w-9 h-9 bg-raised text-ink border border-line-strong flex items-center justify-center hover:bg-rail transition-colors">
            <Camera className="w-4 h-4" strokeWidth={1.6} />
          </button>
        </div>
        <div className="min-w-0 flex-1 basis-40">
          <h2 className="text-[22px] leading-tight font-medium tracking-[-0.02em] truncate">{saved?.name || "Your profile"}</h2>
          <p className="mt-0.5 truncate">{saved?.email}</p>
        </div>
        <div className="flex gap-6">
          <span>Pro Plan</span>
          <span>Verified</span>
        </div>
      </Band>

      <div className="px-5 md:px-12 max-w-[1000px]">
        {notice && <Notice tone={notice.tone} className="mt-8">{notice.text}</Notice>}

        <FormSection title="Account Details">
          <form onSubmit={handleSave}>
            <div className="grid gap-5 sm:grid-cols-2">
              <Input label="Full Name" value={profile.name} onChange={updateField("name")} />
              <Input label="Email" type="email" required value={profile.email} onChange={updateField("email")} />
              <Input label="Company" value={profile.company} onChange={updateField("company")} />
              <Input label="Website" value={profile.website} onChange={updateField("website")} />
            </div>
            <div className="mt-7 flex justify-end">
              <Button variant="primary" type="submit" disabled={saving || !saved}>
                {saving ? "Saving..." : "Save Changes"}
              </Button>
            </div>
          </form>
        </FormSection>

        <FormSection title="Danger Zone" tone="danger">
          <p className="mb-5 max-w-[60ch] text-[15px] text-ink-soft">
            Once you delete your account, there is no going back. Please be certain.
          </p>
          <Button variant="danger-outline" onClick={() => setConfirmDelete(true)}>
            Delete Account
          </Button>
        </FormSection>
      </div>

      <Modal isOpen={confirmDelete} onClose={() => setConfirmDelete(false)} title="Delete your account?">
        <p className="mb-6 text-ink-soft">Your brand DNA, campaigns, creatives and credits will be deleted. This cannot be undone.</p>
        <Button variant="danger" className="w-full" onClick={handleDelete}>Delete my account</Button>
      </Modal>
    </div>
  );
}
