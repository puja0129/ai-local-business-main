"use client";

import { FlaskConical } from "lucide-react";

interface DemoBannerProps {
  message?: string;
}

export function DemoBanner({
  message = "Demo Mode — Some data shown is simulated and clearly labelled. No real Google operations are performed.",
}: DemoBannerProps) {
  return (
    <div className="bg-blue-500/10 border-b border-blue-500/20 px-4 py-2 transition-colors">
      <div className="flex items-center gap-2 text-blue-700 dark:text-blue-300 text-xs">
        <FlaskConical className="h-3.5 w-3.5 flex-shrink-0 text-blue-600 dark:text-blue-400" />
        <span className="font-semibold">Demo Mode</span>
        <span className="opacity-60">—</span>
        <span className="opacity-90">{message}</span>
      </div>
    </div>
  );
}
