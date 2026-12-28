"use client";

import { useEffect, useState } from "react";
import Button from "@/components/ui/Button";
import GlassCard from "@/components/ui/GlassCard";
import Input from "@/components/ui/Input";
import Notice from "@/components/ui/Notice";
import Pill from "@/components/ui/Pill";
import { apiJson, clearGeminiKey, getGeminiKey, saveGeminiKey } from "@/lib/api";

const MODES = {
  "own-key": { label: "Using your key", text: "Brand analysis, copy and images are made by Gemini with your key." },
  "server-key": { label: "Using the server key", text: "Brand analysis, copy and images are made by Gemini. Add a key to use your own quota." },
  demo: { label: "Demo mode", text: "No key is set, so AI answers are simulated and marked as demo." },
};

/** State and actions for the key saved in this browser. */
function useGeminiKey() {
  const [savedKey, setSavedKey] = useState("");
  const [mode, setMode] = useState(null);
  const [notice, setNotice] = useState(null);
  const [checking, setChecking] = useState(false);

  const refresh = () => {
    setSavedKey(getGeminiKey());
    return apiJson("/api/ai/status").then((data) => setMode(data.mode)).catch(() => setMode(null));
  };
  useEffect(() => {
    refresh();
  }, []);

  const save = (key) => {
    saveGeminiKey(key);
    setNotice({ tone: "success", text: "Key saved in this browser." });
    refresh();
  };
  const clear = () => {
    clearGeminiKey();
    setNotice({ tone: "success", text: "Key removed." });
    refresh();
  };
  const check = async () => {
    setChecking(true);
    setNotice(null);
    try {
      await apiJson("/api/ai/verify", { method: "POST" });
      setNotice({ tone: "success", text: "Gemini accepted this key." });
    } catch (err) {
      setNotice({ tone: "error", text: err.message });
    } finally {
      setChecking(false);
    }
  };

  return { savedKey, mode, notice, checking, save, clear, check };
}

export default function IntegrationsPage() {
  const { savedKey, mode, notice, checking, save, clear, check } = useGeminiKey();
  const [value, setValue] = useState("");

  const handleSave = (e) => {
    e.preventDefault();
    if (!value.trim()) return;
    save(value);
    setValue("");
  };

  return (
    <div className="max-w-2xl mx-auto px-6 py-12 space-y-6">
      <h1 className="text-3xl font-serif text-[#faf6f1]">Integrations</h1>

      <GlassCard>
        <div className="flex items-center justify-between gap-4 mb-2">
          <h2 className="text-lg font-medium text-white">Gemini API key</h2>
          {mode && <Pill color={mode === "demo" ? "lavender" : "amber"}>{MODES[mode].label}</Pill>}
        </div>
        <p className="text-sm text-white/50 mb-6">
          {mode && MODES[mode].text} The key stays in this browser and is sent only with your own requests. We never store it.
        </p>

        <form onSubmit={handleSave} className="space-y-4">
          <Input
            label="API key"
            type="password"
            autoComplete="off"
            placeholder={savedKey ? `Saved, ends in ${savedKey.slice(-4)}` : "Paste your key"}
            value={value}
            onChange={(e) => setValue(e.target.value)}
          />
          <div className="flex flex-wrap gap-3">
            <Button type="submit" disabled={!value.trim()}>Save key</Button>
            <Button type="button" variant="outline" onClick={check} disabled={!savedKey || checking}>
              {checking ? "Checking..." : "Check key"}
            </Button>
            <Button type="button" variant="outline" onClick={clear} disabled={!savedKey}>Remove key</Button>
          </div>
        </form>
        {notice && <Notice tone={notice.tone} className="mt-4">{notice.text}</Notice>}
      </GlassCard>
    </div>
  );
}
