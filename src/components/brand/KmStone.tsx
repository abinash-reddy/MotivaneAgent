import React from "react";
import { cn } from "@/lib/utils";

type KmStoneCap = "marker" | "go" | "caution" | "route" | "muted" | "ink";

const CAP_COLORS: Record<KmStoneCap, string> = {
  marker: "#F6B81A",
  go: "#1C6B4B",
  caution: "#8A5A00",
  route: "#2B5F9E",
  muted: "#7C8B94",
  ink: "#12202B",
};

const CAP_TEXT_COLORS: Record<KmStoneCap, string> = {
  marker: "#12202B",
  go: "#FFFFFF",
  caution: "#FFFFFF",
  route: "#FFFFFF",
  muted: "#FFFFFF",
  ink: "#FFFFFF",
};

interface KmStoneProps {
  /** Number shown on the stone body (e.g., match score 0–100, step 1–4, or saved index) */
  value: string | number;
  /** Short label on the cap (e.g., "MATCH", "STEP", "SAVED") */
  label: string;
  /** Cap colour matching semantic state */
  cap?: KmStoneCap;
  /** Size preset */
  size?: "sm" | "md" | "lg";
  className?: string;
}

/**
 * Signature Indian highway kilometre stone component.
 * White stone with an arched coloured cap, a number, and a short label.
 * Reserved strictly for: (1) match score, (2) discovery progress, (3) saved-car markers.
 */
export function KmStone({
  value,
  label,
  cap = "marker",
  size = "md",
  className,
}: KmStoneProps) {
  const dims =
    size === "sm"
      ? { w: 54, h: 64 }
      : size === "lg"
        ? { w: 88, h: 104 }
        : { w: 68, h: 80 };

  const fill = CAP_COLORS[cap];
  const capText = CAP_TEXT_COLORS[cap];

  return (
    <div
      className={cn("inline-flex shrink-0 items-center justify-center", className)}
      style={{ width: dims.w, height: dims.h }}
      role="img"
      aria-label={`${label}: ${value}`}
    >
      <svg
        viewBox="0 0 80 96"
        className="w-full h-full"
        aria-hidden="true"
      >
        {/* Outer stone silhouette */}
        <path
          d="M4 90 V42 A36 36 0 0 1 76 42 V90 Q76 93 73 93 H7 Q4 93 4 90 Z"
          fill="#FFFFFF"
          stroke="#12202B"
          strokeWidth="2.5"
        />
        {/* Arched coloured cap */}
        <path
          d="M5.25 40 A34.75 34.75 0 0 1 74.75 40 V42 H5.25 Z"
          fill={fill}
        />
        {/* Divider under cap */}
        <line x1="4" y1="42" x2="76" y2="42" stroke="#12202B" strokeWidth="2" />
        {/* Cap label */}
        <text
          x="40"
          y="30"
          textAnchor="middle"
          fill={capText}
          fontSize={label.length >= 8 ? "9" : "10.5"}
          fontWeight="700"
          fontFamily="var(--font-sans), sans-serif"
          letterSpacing="0.04em"
        >
          {label.toUpperCase().slice(0, 10)}
        </text>
        {/* Large number */}
        <text
          x="40"
          y="75"
          textAnchor="middle"
          fill="#12202B"
          fontSize={String(value).length >= 3 ? "28" : "32"}
          fontWeight="800"
          fontFamily="var(--font-display), sans-serif"
          style={{ fontVariantNumeric: "tabular-nums" }}
        >
          {value}
        </text>
      </svg>
    </div>
  );
}
