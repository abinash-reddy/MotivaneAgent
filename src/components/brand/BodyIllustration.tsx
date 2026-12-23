import React from "react";
import { BODY_TYPE_LABELS, type BodyType } from "@/lib/types/car";
import { cn } from "@/lib/utils";

interface BodyIllustrationProps {
  bodyType: BodyType;
  showLabel?: boolean;
  className?: string;
  strokeColor?: string;
  fillColor?: string;
}

/**
 * Clean side-profile SVG illustrations drawn at matching scale on a shared road line.
 * Labelled "Illustration" whenever used in place of a real car photograph.
 */
export function BodyIllustration({
  bodyType,
  showLabel = true,
  className,
  strokeColor = "#12202B",
  fillColor = "#E6ECEE",
}: BodyIllustrationProps) {
  const renderProfile = () => {
    switch (bodyType) {
      case "hatchback":
        return (
          <g>
            <path
              d="M36 78 L34 62 L44 57 L64 42 L106 42 L120 58 L126 78 Z"
              fill={fillColor}
              stroke={strokeColor}
              strokeWidth="2.4"
              strokeLinejoin="round"
            />
            <path d="M52 57 L66 46 L102 46 L112 57 Z" fill="#FFFFFF" stroke={strokeColor} strokeWidth="1.6" />
            <circle cx="52" cy="78" r="10.5" fill="#12202B" />
            <circle cx="52" cy="78" r="4.5" fill="#F3F6F5" />
            <circle cx="108" cy="78" r="10.5" fill="#12202B" />
            <circle cx="108" cy="78" r="4.5" fill="#F3F6F5" />
          </g>
        );
      case "sedan":
        return (
          <g>
            <path
              d="M22 78 L24 61 L48 56 L66 42 L106 42 L124 57 L140 60 L142 78 Z"
              fill={fillColor}
              stroke={strokeColor}
              strokeWidth="2.4"
              strokeLinejoin="round"
            />
            <path d="M56 56 L69 46 L103 46 L117 56 Z" fill="#FFFFFF" stroke={strokeColor} strokeWidth="1.6" />
            <circle cx="46" cy="78" r="10.5" fill="#12202B" />
            <circle cx="46" cy="78" r="4.5" fill="#F3F6F5" />
            <circle cx="116" cy="78" r="10.5" fill="#12202B" />
            <circle cx="116" cy="78" r="4.5" fill="#F3F6F5" />
          </g>
        );
      case "compact-suv":
        return (
          <g>
            <path
              d="M32 76 L32 56 L50 52 L64 36 L114 36 L128 53 L130 76 Z"
              fill={fillColor}
              stroke={strokeColor}
              strokeWidth="2.4"
              strokeLinejoin="round"
            />
            <path d="M56 51 L67 40 L110 40 L120 51 Z" fill="#FFFFFF" stroke={strokeColor} strokeWidth="1.6" />
            <line x1="68" y1="33" x2="108" y2="33" stroke={strokeColor} strokeWidth="2.4" strokeLinecap="round" />
            <circle cx="51" cy="77" r="11.5" fill="#12202B" />
            <circle cx="51" cy="77" r="4.8" fill="#F3F6F5" />
            <circle cx="111" cy="77" r="11.5" fill="#12202B" />
            <circle cx="111" cy="77" r="4.8" fill="#F3F6F5" />
          </g>
        );
      case "suv":
        return (
          <g>
            <path
              d="M22 76 L24 53 L48 50 L62 32 L124 32 L138 51 L140 76 Z"
              fill={fillColor}
              stroke={strokeColor}
              strokeWidth="2.4"
              strokeLinejoin="round"
            />
            <path d="M54 49 L65 36 L120 36 L129 49 Z" fill="#FFFFFF" stroke={strokeColor} strokeWidth="1.6" />
            <line x1="66" y1="29" x2="122" y2="29" stroke={strokeColor} strokeWidth="2.6" strokeLinecap="round" />
            <circle cx="46" cy="77" r="12" fill="#12202B" />
            <circle cx="46" cy="77" r="5" fill="#F3F6F5" />
            <circle cx="117" cy="77" r="12" fill="#12202B" />
            <circle cx="117" cy="77" r="5" fill="#F3F6F5" />
          </g>
        );
      case "mpv":
        return (
          <g>
            <path
              d="M20 77 L22 57 L42 52 L56 32 L128 32 L140 48 L142 77 Z"
              fill={fillColor}
              stroke={strokeColor}
              strokeWidth="2.4"
              strokeLinejoin="round"
            />
            <path d="M47 50 L59 36 L124 36 L133 49 Z" fill="#FFFFFF" stroke={strokeColor} strokeWidth="1.6" />
            <circle cx="45" cy="78" r="11" fill="#12202B" />
            <circle cx="45" cy="78" r="4.6" fill="#F3F6F5" />
            <circle cx="119" cy="78" r="11" fill="#12202B" />
            <circle cx="119" cy="78" r="4.6" fill="#F3F6F5" />
          </g>
        );
      case "luxury":
        return (
          <g>
            <path
              d="M14 78 L18 62 L52 57 L74 41 L114 41 L134 57 L148 61 L148 78 Z"
              fill={fillColor}
              stroke={strokeColor}
              strokeWidth="2.4"
              strokeLinejoin="round"
            />
            <path d="M60 56 L77 45 L111 45 L125 56 Z" fill="#FFFFFF" stroke={strokeColor} strokeWidth="1.5" />
            <circle cx="43" cy="78" r="11" fill="#12202B" />
            <circle cx="43" cy="78" r="5" fill="#F3F6F5" />
            <circle cx="122" cy="78" r="11" fill="#12202B" />
            <circle cx="122" cy="78" r="5" fill="#F3F6F5" />
          </g>
        );
    }
  };

  return (
    <div className={cn("relative flex flex-col items-center justify-end", className)}>
      <svg
        viewBox="0 0 162 96"
        className="w-full h-auto"
        role="img"
        aria-label={`${BODY_TYPE_LABELS[bodyType]} side-profile illustration`}
      >
        {/* Shared road baseline */}
        <line x1="2" y1="89" x2="160" y2="89" stroke="#7C8B94" strokeWidth="1.5" strokeDasharray="6 4" />
        {renderProfile()}
      </svg>
      {showLabel && (
        <span className="mt-1 text-[11px] font-medium text-muted tracking-wide">
          Illustration
        </span>
      )}
    </div>
  );
}
