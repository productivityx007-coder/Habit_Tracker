import type { ComponentType } from 'react';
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

export interface HabitIconOption {
  id: string;
  label: string;
  icon: ComponentType<{ size?: number; strokeWidth?: number }>;
}

export const HABIT_ICON_OPTIONS: HabitIconOption[] = [
  { id: 'clock', label: 'Morning / Time', icon: Clock },
  { id: 'droplets', label: 'Hydration', icon: Droplets },
  { id: 'dumbbell', label: 'Strength / Gym', icon: Dumbbell },
  { id: 'brain', label: 'Mindfulness', icon: Brain },
  { id: 'book', label: 'Reading / Study', icon: BookOpen },
  { id: 'code', label: 'Deep Work / Code', icon: Code2 },
  { id: 'wallet', label: 'Finance', icon: Wallet },
  { id: 'heart', label: 'Wellness', icon: Heart },
  { id: 'sun', label: 'Daylight', icon: Sun },
  { id: 'moon', label: 'Sleep / Evening', icon: Moon },
  { id: 'leaf', label: 'Nutrition / Nature', icon: Leaf },
  { id: 'target', label: 'Focus Goal', icon: Target },
  { id: 'flame', label: 'Momentum', icon: Flame },
  { id: 'coffee', label: 'Routine', icon: Coffee },
  { id: 'pen', label: 'Writing / Journal', icon: PenLine },
  { id: 'sparkles', label: 'Skill Practice', icon: Sparkles },
];

export const LEGACY_EMOJI_ICON_MAP: Record<string, string> = {
  '⏰': 'clock',
  '💧': 'droplets',
  '🏋️‍♂️': 'dumbbell',
  '🏋️': 'dumbbell',
  '🧘': 'brain',
  '📚': 'book',
  '🎓': 'book',
  '💻': 'code',
  '💵': 'wallet',
  '❤️': 'heart',
  '🌿': 'leaf',
  '🥑': 'leaf',
  '🌽': 'leaf',
  '🍎': 'leaf',
  '🎯': 'target',
  '🔥': 'flame',
  '✍️': 'pen',
  '🏃': 'flame',
  '🚴': 'flame',
  '💊': 'heart',
  '📵': 'moon',
};
