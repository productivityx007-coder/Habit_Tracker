import React from 'react';

/**
 * HabitFlow brand icon — calendar with checkmark.
 * Replaces the former Sparkles icon in all branding locations.
 * Pure inline SVG; renders crisply at any `size`.
 */
interface HabitFlowIconProps {
  /** Rendered width & height in px (the SVG square is 1:1). */
  size?: number;
  /** Optional className forwarded to the <svg> element. */
  className?: string;
}

export const HabitFlowIcon: React.FC<HabitFlowIconProps> = ({
  size = 24,
  className,
}) => (
  <svg
    xmlns="http://www.w3.org/2000/svg"
    width={size}
    height={size}
    viewBox="0 0 32 32"
    fill="none"
    aria-hidden="true"
    className={className}
  >
    {/* Calendar body */}
    <rect x="2" y="6" width="28" height="24" rx="4" ry="4" fill="white" fillOpacity="0.92" />

    {/* Header band */}
    <rect x="2" y="6" width="28" height="9" rx="4" ry="4" fill="white" fillOpacity="0.3" />
    {/* Bottom straight edge over rounded top of header band */}
    <rect x="2" y="11" width="28" height="4" fill="white" fillOpacity="0.3" />

    {/* Left ring tab */}
    <rect x="9" y="3" width="4" height="7" rx="2" ry="2" fill="white" fillOpacity="0.9" />

    {/* Right ring tab */}
    <rect x="19" y="3" width="4" height="7" rx="2" ry="2" fill="white" fillOpacity="0.9" />

    {/* Checkmark — bold, centered in lower portion of calendar */}
    <polyline
      points="9,18 14,23 23,13"
      stroke="white"
      strokeWidth="3"
      strokeLinecap="round"
      strokeLinejoin="round"
      fill="none"
    />
  </svg>
);
