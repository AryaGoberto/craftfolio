"use client";

import { useFoldyPrefs } from "@/lib/foldy-prefs";
import { FoldyMascot } from "@/components/mascot/FoldyMascot";

export function LandingFoldyCtaBadge() {
  const prefs = useFoldyPrefs();
  if (prefs.visibility === "hidden") return null;

  return (
    <div className="flex justify-start">
      <FoldyMascot
        mood="happy"
        size="sm"
        engine="ambient"
        interactiveClick
        showShadow
        ariaLabel="Foldy menyemangati untuk mulai membuat CV"
      />
    </div>
  );
}
