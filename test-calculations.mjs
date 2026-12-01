import assert from 'node:assert';
import {
  formatLocalDate,
  parseLocalDate,
  getDaysInMonth,
  getMonthDaysGrouped
} from './src/utils/dateUtils.ts';
import {
  isHabitScheduledOnDate,
  calculateHabitStreaks,
  calculateMonthOverview,
  calculateTodayStats
} from './src/utils/analyticsUtils.ts';
import { generateSeedData } from './src/utils/seedData.ts';

console.log('🧪 Starting Full Calculation & Analytics Test Suite...\n');

// 1. Date utilities tests
console.log('1. Testing Date Utilities...');
const testDate = new Date(2026, 8, 24); // Sep 24, 2026
assert.strictEqual(formatLocalDate(testDate), '2026-09-24');
assert.strictEqual(getDaysInMonth(2026, 8), 30); // September has 30 days
assert.strictEqual(getDaysInMonth(2024, 1), 29); // 2024 leap year Feb has 29 days

// 2. Month days grouped into weeks (Reference 1 & 2 layout)
console.log('2. Testing Month Week Chunking...');
const sep2026 = getMonthDaysGrouped(2026, 8);
assert.strictEqual(sep2026.totalDays, 30);
assert.strictEqual(sep2026.weeks.length, 5); // 5 weeks
assert.strictEqual(sep2026.weeks[0].days.length, 7); // Days 1 to 7
assert.strictEqual(sep2026.weeks[4].days.length, 2); // Days 29 to 30 (2 days)
assert.strictEqual(sep2026.weeks[0].days[0].weekday, 'Tue'); // Sep 1, 2026 is Tuesday!

// 3. Habit Scheduling Filter
console.log('3. Testing Frequency Rules...');
const dailyHabit = {
  id: 'h1',
  userId: 'u1',
  name: 'Daily',
  icon: '⏰',
  color: '#3b82f6',
  frequency: 'daily',
  goal: 30,
  targetType: 'boolean',
  category: 'productivity',
  priority: 'high',
  startDate: '2026-09-01',
  archived: false,
  createdAt: '2026-09-01',
  updatedAt: '2026-09-01',
};
const weekdayHabit = {
  ...dailyHabit,
  id: 'h2',
  name: 'Weekdays Only',
  frequency: 'weekdays',
};

assert.strictEqual(isHabitScheduledOnDate(dailyHabit, '2026-09-01'), true); // Tue -> true
assert.strictEqual(isHabitScheduledOnDate(dailyHabit, '2026-09-06'), true); // Sun -> true
assert.strictEqual(isHabitScheduledOnDate(weekdayHabit, '2026-09-01'), true); // Tue -> true
assert.strictEqual(isHabitScheduledOnDate(weekdayHabit, '2026-09-06'), false); // Sun -> false

// 4. Streak Calculations
console.log('4. Testing Streak Algorithms...');
const completions = [
  { id: '1', habitId: 'h1', date: '2026-09-24', completed: true, value: 1, updatedAt: '' },
  { id: '2', habitId: 'h1', date: '2026-09-23', completed: true, value: 1, updatedAt: '' },
  { id: '3', habitId: 'h1', date: '2026-09-22', completed: true, value: 1, updatedAt: '' },
];
const streakRes = calculateHabitStreaks(dailyHabit, completions, '2026-09-24');
assert.strictEqual(streakRes.currentStreak, 3);
assert.strictEqual(streakRes.bestStreak, 3);

// 5. Reference Seed Data & Overview Calculations
console.log('5. Testing Seed Data & Overview Aggregates...');
const seed = generateSeedData('user_test', 2026, 8);
assert.strictEqual(seed.habits.length, 9);
assert.ok(seed.completions.length > 50);

const overview = calculateMonthOverview(seed.habits, seed.completions, 2026, 8);
assert.strictEqual(overview.weeks.length, 5);
assert.ok(overview.totalCompleted > 0);
assert.ok(overview.monthlyPercentage > 0);
assert.ok(overview.monthlyPercentage <= 100);

// Check first habit (Wake up at 6AM) has 23 completions in seed
const wakeUpStats = overview.habitStats['seed-habit-1'];
assert.strictEqual(wakeUpStats.completedCount, 23);
assert.strictEqual(wakeUpStats.percentage, 77); // 23/30 = 76.66% -> 77% (Matches Reference 2 screenshot!)

// 6. Today Stats & Edge Cases
console.log('6. Testing Today Stats & Division-by-Zero Protection...');
const todayStats = calculateTodayStats([], []);
assert.strictEqual(todayStats.totalScheduled, 0);
assert.strictEqual(todayStats.percentage, 0);

console.log('\n🎉 ALL 6 COMPREHENSIVE TEST SUITES PASSED WITH 100% SUCCESS!');
