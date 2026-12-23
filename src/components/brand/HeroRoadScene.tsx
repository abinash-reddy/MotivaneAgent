"use client";

import React from "react";
import { motion } from "motion/react";

/**
 * Detailed bespoke SVG night-road scene for the Motivane hero.
 * Animates once on load (~1.4 s): headlights fade up and sweep across the road.
 */
export function HeroRoadScene() {
  return (
    <div className="pointer-events-none select-none w-full h-full overflow-hidden" aria-hidden="true">
      <svg
        viewBox="0 0 1440 720"
        preserveAspectRatio="xMidYMax slice"
        className="w-full h-full"
      >
        <defs>
          <linearGradient id="skyDawn" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#0D1922" />
            <stop offset="58%" stopColor="#122331" />
            <stop offset="76%" stopColor="#20394B" />
            <stop offset="86%" stopColor="#3B4F5A" />
            <stop offset="100%" stopColor="#0D1922" />
          </linearGradient>
          <linearGradient id="horizonGlow" x1="0" y1="0" x2="1" y2="0">
            <stop offset="0%" stopColor="#F6B81A" stopOpacity="0" />
            <stop offset="55%" stopColor="#F6B81A" stopOpacity="0.18" />
            <stop offset="80%" stopColor="#F6B81A" stopOpacity="0.06" />
            <stop offset="100%" stopColor="#F6B81A" stopOpacity="0" />
          </linearGradient>
          <linearGradient id="headlightBeam" x1="0" y1="0" x2="1" y2="0">
            <stop offset="0%" stopColor="#F6B81A" stopOpacity="0.48" />
            <stop offset="45%" stopColor="#FDE29A" stopOpacity="0.18" />
            <stop offset="100%" stopColor="#F6B81A" stopOpacity="0" />
          </linearGradient>
          <linearGradient id="roadSurface" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#16232D" />
            <stop offset="100%" stopColor="#0A131A" />
          </linearGradient>
        </defs>

        {/* Sky */}
        <rect width="1440" height="720" fill="url(#skyDawn)" />

        {/* Subtle pre-dawn horizon band */}
        <rect x="0" y="420" width="1440" height="120" fill="url(#horizonGlow)" />

        {/* Distant rolling hills (Deccan plateau silhouette) */}
        <path
          d="M0 495 L180 462 L390 480 L610 442 L840 468 L1080 434 L1290 465 L1440 450 V520 H0 Z"
          fill="#0F1F2A"
        />

        {/* Highway asphalt */}
        <path d="M0 518 H1440 V720 H0 Z" fill="url(#roadSurface)" />
        <line x1="0" y1="518" x2="1440" y2="518" stroke="#314654" strokeWidth="1.5" />

        {/* Dashed highway lane markers */}
        <line
          x1="0"
          y1="612"
          x2="1440"
          y2="612"
          stroke="#A9B7BF"
          strokeOpacity="0.22"
          strokeWidth="3"
          strokeDasharray="48 54"
        />

        {/* Subtle roadside kilometre stone on the right horizon */}
        <g transform="translate(1240, 476)">
          <path d="M0 42 V18 A18 18 0 0 1 36 18 V42 Z" fill="#D5DDDF" fillOpacity="0.82" />
          <path d="M0 18 A18 18 0 0 1 36 18 Z" fill="#F6B81A" />
          <line x1="0" y1="18" x2="36" y2="18" stroke="#0D1922" strokeWidth="1.5" />
        </g>

        {/* Sweeping headlight beams (animated once) */}
        <motion.g
          initial={{ opacity: 0, x: -24 }}
          animate={{ opacity: 1, x: 0 }}
          transition={{ duration: 0.9, delay: 0.15, ease: "easeOut" }}
        >
          <polygon points="1038,538 1440,486 1440,625 1038,564" fill="url(#headlightBeam)" />
          <polygon points="1036,546 1440,545 1440,645 1036,574" fill="url(#headlightBeam)" opacity="0.55" />
        </motion.g>

        {/* Sleek low-angle sedan silhouette */}
        <motion.g
          initial={{ opacity: 0.35, y: 8 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.8, ease: "easeOut" }}
          transform="translate(560, 466)"
        >
          {/* Ground shadow */}
          <ellipse cx="255" cy="108" rx="260" ry="12" fill="#050B0F" opacity="0.75" />
          {/* Body silhouette */}
          <path
            d="M18 96 L28 62 L112 52 L192 14 L344 14 L424 52 L486 64 L492 96 Z"
            fill="#10202B"
            stroke="#5C7180"
            strokeWidth="2"
            strokeLinejoin="round"
          />
          {/* Roofline highlight sweep */}
          <motion.path
            d="M120 50 L196 17 L342 17 L418 51"
            fill="none"
            stroke="#F6B81A"
            strokeWidth="2"
            strokeLinecap="round"
            initial={{ pathLength: 0, opacity: 0 }}
            animate={{ pathLength: 1, opacity: 0.85 }}
            transition={{ duration: 1.1, delay: 0.2, ease: "easeInOut" }}
          />
          {/* Greenhouse windows */}
          <path
            d="M138 50 L199 21 L336 21 L402 50 Z"
            fill="#0A141C"
            stroke="#334B5B"
            strokeWidth="1.5"
          />
          {/* Tail light glow */}
          <rect x="20" y="66" width="18" height="6" rx="2" fill="#B23A2A" opacity="0.9" />
          {/* Headlight glow */}
          <motion.rect
            x="466"
            y="68"
            width="22"
            height="7"
            rx="3"
            fill="#FFE699"
            initial={{ opacity: 0.1 }}
            animate={{ opacity: 1 }}
            transition={{ duration: 0.5, delay: 0.2 }}
          />
          {/* Wheels */}
          <circle cx="114" cy="96" r="30" fill="#0A1218" stroke="#314654" strokeWidth="2.5" />
          <circle cx="114" cy="96" r="14" fill="#1C2E3B" />
          <circle cx="388" cy="96" r="30" fill="#0A1218" stroke="#314654" strokeWidth="2.5" />
          <circle cx="388" cy="96" r="14" fill="#1C2E3B" />
        </motion.g>
      </svg>
    </div>
  );
}
