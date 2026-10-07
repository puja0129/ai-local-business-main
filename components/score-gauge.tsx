"use client";

import { cn } from "@/lib/utils";

interface ScoreGaugeProps {
  score: number;
  max: number;
  size?: number;
  strokeWidth?: number;
  className?: string;
}

export function ScoreGauge({
  score,
  max,
  size = 160,
  strokeWidth = 12,
  className,
}: ScoreGaugeProps) {
  const radius = (size - strokeWidth) / 2;
  const circumference = 2 * Math.PI * radius;
  const pct = score / max;
  // Only fill 75% of the circle (270 degrees, like a speedometer)
  const arcLength = circumference * 0.75;
  const dashOffset = arcLength - pct * arcLength;

  const getColor = () => {
    if (pct >= 0.7) return "#10b981"; // emerald
    if (pct >= 0.4) return "#f59e0b"; // amber
    return "#ef4444"; // red
  };

  const cx = size / 2;
  const cy = size / 2;

  return (
    <div className={cn("relative inline-flex items-center justify-center", className)}>
      <svg
        width={size}
        height={size}
        style={{ transform: "rotate(135deg)" }}
      >
        {/* Track */}
        <circle
          cx={cx}
          cy={cy}
          r={radius}
          fill="none"
          stroke="hsl(220 13% 91%)"
          strokeWidth={strokeWidth}
          strokeDasharray={`${arcLength} ${circumference}`}
          strokeLinecap="round"
        />
        {/* Fill */}
        <circle
          cx={cx}
          cy={cy}
          r={radius}
          fill="none"
          stroke={getColor()}
          strokeWidth={strokeWidth}
          strokeDasharray={`${arcLength} ${circumference}`}
          strokeDashoffset={dashOffset}
          strokeLinecap="round"
          className="transition-all duration-1000 ease-out"
        />
      </svg>
      {/* Score text */}
      <div className="absolute inset-0 flex flex-col items-center justify-center">
        <span
          className="text-3xl font-bold tabular-nums"
          style={{ color: getColor() }}
        >
          {score}
        </span>
        <span className="text-xs text-muted-foreground">out of {max}</span>
      </div>
    </div>
  );
}
