"use client";

import { createContext, useContext, useEffect, useState } from "react";
import { useAuth } from "@/contexts/AuthContext";
import { apiJson } from "@/lib/api";
import { bandColors } from "@/lib/brandColor";

const NO_BRAND = { name: "", colors: bandColors(null) };
const BrandContext = createContext(NO_BRAND);

/** Loads the signed-in brand's name and colours. Without a brand the band stays neutral. */
export function BrandProvider({ children }) {
  const { isAuthenticated } = useAuth();
  const [brand, setBrand] = useState(NO_BRAND);

  useEffect(() => {
    if (!isAuthenticated) return;
    let ignore = false;
    (async () => {
      const { job_id: jobId, has_data: hasData } = await apiJson("/api/v1/onboarding/user-status");
      if (!hasData) return;
      const dna = await apiJson(`/api/v1/onboarding/brand-dna/${jobId}`);
      if (!ignore) setBrand({ name: dna.brand_name || "", colors: bandColors(dna.palette?.dominantColors) });
    })().catch((err) => console.warn("Brand colours not loaded:", err.message));
    return () => {
      ignore = true;
    };
  }, [isAuthenticated]);

  return <BrandContext.Provider value={brand}>{children}</BrandContext.Provider>;
}

export const useBrand = () => useContext(BrandContext);
