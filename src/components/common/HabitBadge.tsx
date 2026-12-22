import React from 'react';
import {
  Clock,
  Droplets,
  Dumbbell,
  Brain,
  BookOpen,
  Code2,
  Wallet,
  Heart,
  Sun,
  Moon,
  Leaf,
  Target,
  Flame,
  Coffee,
  PenLine,
  Sparkles,
} from 'lucide-react';
import { LEGACY_EMOJI_ICON_MAP } from '../../utils/habitIcons';

interface HabitBadgeProps {
  icon: string;
  color?: string;
  size?: 'sm' | 'md' | 'lg';
}

function renderHabitVectorIcon(key: string, iconSize: number): React.ReactNode {
  switch (key) {
    case 'clock':
      return <Clock size={iconSize} strokeWidth={1.85} />;
    case 'droplets':
      return <Droplets size={iconSize} strokeWidth={1.85} />;
    case 'dumbbell':
      return <Dumbbell size={iconSize} strokeWidth={1.85} />;
    case 'brain':
      return <Brain size={iconSize} strokeWidth={1.85} />;
    case 'book':
      return <BookOpen size={iconSize} strokeWidth={1.85} />;
    case 'code':
      return <Code2 size={iconSize} strokeWidth={1.85} />;
    case 'wallet':
      return <Wallet size={iconSize} strokeWidth={1.85} />;
    case 'heart':
      return <Heart size={iconSize} strokeWidth={1.85} />;
    case 'sun':
      return <Sun size={iconSize} strokeWidth={1.85} />;
    case 'moon':
      return <Moon size={iconSize} strokeWidth={1.85} />;
    case 'leaf':
      return <Leaf size={iconSize} strokeWidth={1.85} />;
    case 'target':
      return <Target size={iconSize} strokeWidth={1.85} />;
    case 'flame':
      return <Flame size={iconSize} strokeWidth={1.85} />;
    case 'coffee':
      return <Coffee size={iconSize} strokeWidth={1.85} />;
    case 'pen':
      return <PenLine size={iconSize} strokeWidth={1.85} />;
    case 'sparkles':
      return <Sparkles size={iconSize} strokeWidth={1.85} />;
    default:
      return null;
  }
}

export const HabitBadge: React.FC<HabitBadgeProps> = ({
  icon,
  color = 'var(--primary)',
  size = 'md',
}) => {
  const mappedKey = LEGACY_EMOJI_ICON_MAP[icon] ?? icon;
  const boxSize = size === 'sm' ? 28 : size === 'lg' ? 52 : 36;
  const iconSize = size === 'sm' ? 14 : size === 'lg' ? 22 : 17;
  const radius = size === 'lg' ? 'var(--radius-md)' : 'var(--radius-sm)';
  const vectorGlyph = renderHabitVectorIcon(mappedKey, iconSize);

  return (
    <span
      className="habit-badge-box"
      style={{
        width: `${boxSize}px`,
        height: `${boxSize}px`,
        borderRadius: radius,
        color,
      }}
      aria-hidden="true"
    >
      {vectorGlyph ?? (
        <span style={{ fontSize: size === 'sm' ? '0.9rem' : size === 'lg' ? '1.5rem' : '1.05rem', lineHeight: 1 }}>
          {icon || <Target size={iconSize} strokeWidth={1.85} />}
        </span>
      )}
    </span>
  );
};
