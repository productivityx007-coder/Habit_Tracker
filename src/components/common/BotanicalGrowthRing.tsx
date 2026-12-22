import React from 'react';

interface BotanicalGrowthRingProps {
  percentage: number;
  size?: number;
  strokeWidth?: number;
  label?: string;
}

/**
 * Custom botanical SVG progress ring with subtle organic leaf tick at active progress.
 */
export const BotanicalGrowthRing: React.FC<BotanicalGrowthRingProps> = ({
  percentage,
  size = 132,
  strokeWidth = 7,
  label = 'today',
}) => {
  const clamped = Math.max(0, Math.min(100, Math.round(percentage)));
  const center = size / 2;
  const radius = center - strokeWidth - 6;
  const circumference = 2 * Math.PI * radius;
  const offset = circumference - (clamped / 100) * circumference;

  // Position a tiny leaf-bud marker at the leading edge of the progress arc
  const angleRad = (-90 + (clamped / 100) * 360) * (Math.PI / 180);
  const dotX = center + radius * Math.cos(angleRad);
  const dotY = center + radius * Math.sin(angleRad);

  return (
    <div className="botanical-ring-wrap" style={{ width: size, height: size }}>
      <svg width={size} height={size} viewBox={`0 0 ${size} ${size}`} aria-hidden="true">
        {/* Quiet sage track */}
        <circle
          cx={center}
          cy={center}
          r={radius}
          fill="none"
          stroke="var(--sage-track)"
          strokeWidth={strokeWidth}
        />
        {/* Inner botanical guide hairline */}
        <circle
          cx={center}
          cy={center}
          r={radius - strokeWidth - 4}
          fill="none"
          stroke="var(--border-divider)"
          strokeWidth={1}
          strokeDasharray="2 4"
        />
        {/* Active fern stem */}
        <circle
          cx={center}
          cy={center}
          r={radius}
          fill="none"
          stroke="var(--primary)"
          strokeWidth={strokeWidth}
          strokeLinecap="round"
          strokeDasharray={circumference}
          strokeDashoffset={offset}
          transform={`rotate(-90 ${center} ${center})`}
          style={{
            transition: 'stroke-dashoffset var(--dur-slow) var(--ease-out)',
          }}
        />
        {/* Leaf-bud indicator */}
        {clamped > 0 && clamped < 100 && (
          <circle
            cx={dotX}
            cy={dotY}
            r={strokeWidth * 0.55}
            fill="var(--text-primary)"
            stroke="var(--bg-primary)"
            strokeWidth={1.5}
          />
        )}
      </svg>
      <div className="botanical-ring-center">
        <span className="botanical-ring-value tabular-nums">{clamped}%</span>
        <span className="botanical-ring-label">{label}</span>
      </div>
    </div>
  );
};
