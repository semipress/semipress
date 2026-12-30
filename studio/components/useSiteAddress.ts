"use client";

import { useEffect, useState } from "react";
import { api } from "@/lib/client";

// The site's public address from the Site tab: undefined while loading, null
// when none is set.
export function useSiteAddress(): string | null | undefined {
  const [address, setAddress] = useState<string | null | undefined>(undefined);
  useEffect(() => {
    api<{ address: string | null }>("/api/site?addressOnly=1")
      .then((r) => setAddress(r.address))
      .catch(() => setAddress(null));
  }, []);
  return address;
}
