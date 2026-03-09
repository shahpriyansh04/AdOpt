"use client";

import { useRouter } from "next/navigation";

export default function BrandDNAPage() {
  const router = useRouter();

  // Keep old route working, but render within dashboard layout.
  // Using replace avoids polluting history with deprecated route.
  router.replace("/dashboard/brand-dna");
  return null;
}
