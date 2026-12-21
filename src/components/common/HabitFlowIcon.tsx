import React from 'react';

/**
 * HabitFlow brand icon — minimal geometric calendar with emerald checkmark.
 */
interface HabitFlowIconProps {
  size?: number;
  className?: string;
}

export const HabitFlowIcon: React.FC<HabitFlowIconProps> = ({
  size = 20,
  className,
}) => (
  <svg
    xmlns="http://www.w3.org/2000/svg"
    width={size}
    height={size}
    viewBox="0 0 24 24"
    fill="none"
    aria-hidden="true"
    className={className}
  >
    <rect
      x="3"
      y="4.5"
      width="18"
      height="16.5"
      rx="3.5"
      fill="#171F27"
      stroke="#28333D"
      strokeWidth="1.5"
    />
    <line
      x1="3.75"
      y1="9.25"
      x2="20.25"
      y2="9.25"
      stroke="#28333D"
      strokeWidth="1.25"
    />
    <rect x="7.25" y="2.25" width="2" height="4" rx="1" fill="#9AA8B5" />
    <rect x="14.75" y="2.25" width="2" height="4" rx="1" fill="#9AA8B5" />
    <polyline
      points="8.25,14.75 11,17.5 16,12.25"
      stroke="#65D69A"
      strokeWidth="2.1"
      strokeLinecap="round"
      strokeLinejoin="round"
      fill="none"
    />
  </svg>
);
