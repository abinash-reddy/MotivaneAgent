import React from "react";
import { cn } from "@/lib/utils";

interface MotivaneLogoProps {
  variant?: "night" | "day" | "mono";
  showWordmark?: boolean;
  className?: string;
}

/**
 * Original Motivane logo: a weather-vane arrow whose tail forms a low car roofline,
 * drawn with one continuous stroke, readable at 20 px.
 */
export function MotivaneLogo({
  variant = "day",
  showWordmark = true,
  className,
}: MotivaneLogoProps) {
  const strokeColor =
    variant === "night"
      ? "#F6B81A"
      : variant === "mono"
        ? "currentColor"
        : "#12202B";
  const textColor =
    variant === "night"
      ? "text-night-text"
      : variant === "mono"
        ? "text-current"
        : "text-ink";

  return (
    <span className={cn("inline-flex items-center gap-2.5 select-none", className)}>
      <svg
        width="28"
        height="28"
        viewBox="0 0 32 32"
        fill="none"
        aria-hidden="true"
        className="shrink-0"
      >
        <path
          d="M3.5 20.5H11C14.2 20.5 16.5 15.8 20.2 15.8H28L23 11M28 15.8L23 20.8"
          stroke={strokeColor}
          strokeWidth="2.4"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      </svg>
      {showWordmark && (
        <span className={cn("font-display font-extrabold text-[20px] tracking-[-0.03em] leading-none", textColor)}>
          Motivane
        </span>
      )}
    </span>
  );
}
