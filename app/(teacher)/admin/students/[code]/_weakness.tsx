"use client";

import { useEffect, useState } from "react";
import WeaknessPanel from "@/components/subskills/WeaknessPanel";
import type { WeaknessResult } from "@/lib/subskills/weakness";

/** Panel "Điểm yếu · nên giao gì" — cùng dữ liệu học viên thấy ở /subskills. */
export function StudentWeaknessPanel({ code }: { code: string }) {
  const [result, setResult] = useState<WeaknessResult | null | undefined>(undefined);
  useEffect(() => {
    let cancelled = false;
    fetch(`/api/admin/students/${encodeURIComponent(code)}/weakness`)
      .then((r) => (r.ok ? r.json() : null))
      .then((j) => {
        if (cancelled) return;
        if (j?.state === "ok") j.lastMeasured = new Date(j.lastMeasured);
        setResult(j);
      })
      .catch(() => !cancelled && setResult(null));
    return () => { cancelled = true; };
  }, [code]);
  if (result === undefined) return null;
  return <WeaknessPanel result={result} teacher />;
}
