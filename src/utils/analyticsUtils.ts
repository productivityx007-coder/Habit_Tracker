import type { Habit, HabitCompletion, MonthOverview, HabitStats, DaySummary, WeekSummary } from '../types/habit';
import { getMonthDaysGrouped, parseLocalDate, formatLocalDate } from './dateUtils';

/**
 * Checks if a habit is scheduled for a given date (based on frequency & customDays)
 */
export function isHabitScheduledOnDate(habit: Habit, dateStr: string): boolean {
  if (habit.archived) return false;
  if (habit.startDate && dateStr < habit.startDate) return false;
  if (habit.endDate && dateStr > habit.endDate) return false;

  const date = parseLocalDate(dateStr);
  const dayOfWeek = date.getDay(); // 0 = Sun, 6 = Sat

  switch (habit.frequency) {
    case 'daily':
      return true;
    case 'weekdays':
      return dayOfWeek >= 1 && dayOfWeek <= 5;
    case 'weekends':
      return dayOfWeek === 0 || dayOfWeek === 6;
    case 'custom':
      return habit.customDays ? habit.customDays.includes(dayOfWeek) : true;
    default:
      return true;
  }
}

/**
 * Calculates current streak and longest streak for a habit
 */
export function calculateHabitStreaks(
  habit: Habit,
  completions: HabitCompletion[],
  currentDateStr: string = formatLocalDate(new Date())
): { currentStreak: number; bestStreak: number } {
  const completedDates = new Set(
    completions
      .filter((c) => c.habitId === habit.id && c.completed)
      .map((c) => c.date)
  );

  let currentStreak = 0;
  let bestStreak = 0;
  let tempStreak = 0;

  const checkDate = parseLocalDate(currentDateStr);
  let streakOngoing = true;

  for (let i = 0; i < 365; i++) {
    const d = new Date(checkDate);
    d.setDate(checkDate.getDate() - i);
    const dateStr = formatLocalDate(d);

    if (habit.startDate && dateStr < habit.startDate) {
      break;
    }

    const scheduled = isHabitScheduledOnDate(habit, dateStr);
    if (!scheduled) {
      continue;
    }

    const isCompleted = completedDates.has(dateStr);

    if (streakOngoing) {
      if (isCompleted) {
        currentStreak++;
      } else {
        if (i === 0) {
          continue;
        } else {
          streakOngoing = false;
        }
      }
    }
  }

  const sortedDates = Array.from(completedDates).sort();
  tempStreak = 0;
  for (let i = 0; i < sortedDates.length; i++) {
    tempStreak++;
    if (tempStreak > bestStreak) {
      bestStreak = tempStreak;
    }
  }
  bestStreak = Math.max(bestStreak, currentStreak);

  return { currentStreak, bestStreak };
}

/**
 * Calculates complete month overview matching reference screenshots!
 */
export function calculateMonthOverview(
  habits: Habit[],
  completions: HabitCompletion[],
  year: number,
  month: number
): MonthOverview {
  const activeHabits = habits.filter((h) => !h.archived);
  const grouped = getMonthDaysGrouped(year, month);

  const completionMap = new Map<string, boolean>();
  completions.forEach((c) => {
    if (c.completed) {
      completionMap.set(`${c.habitId}_${c.date}`, true);
    }
  });

  const habitStats: Record<string, HabitStats> = {};
  activeHabits.forEach((habit) => {
    let completedCount = 0;
    grouped.allDays.forEach((d) => {
      if (completionMap.get(`${habit.id}_${d.date}`)) {
        completedCount++;
      }
    });

    const goalCount = habit.goal || grouped.totalDays;
    const leftCount = Math.max(0, goalCount - completedCount);
    const percentage = goalCount > 0 ? Math.round((completedCount / goalCount) * 100) : 0;
    const { currentStreak, bestStreak } = calculateHabitStreaks(habit, completions);

    habitStats[habit.id] = {
      habitId: habit.id,
      completedCount,
      goalCount,
      leftCount,
      percentage,
      currentStreak,
      bestStreak,
    };
  });

  const allDaysSummaries: DaySummary[] = grouped.allDays.map((d) => {
    let completedCount = 0;
    let goalCount = 0;

    activeHabits.forEach((habit) => {
      const scheduled = isHabitScheduledOnDate(habit, d.date);
      if (scheduled) {
        goalCount++;
        if (completionMap.get(`${habit.id}_${d.date}`)) {
          completedCount++;
        }
      }
    });

    const leftCount = Math.max(0, goalCount - completedCount);
    const percentage = goalCount > 0 ? Math.round((completedCount / goalCount) * 100) : 0;

    return {
      date: d.date,
      dayNumber: d.dayNumber,
      weekday: d.weekday,
      isToday: d.isToday,
      completedCount,
      goalCount,
      leftCount,
      percentage,
    };
  });

  const weeksSummaries: WeekSummary[] = grouped.weeks.map((w) => {
    const weekDays = allDaysSummaries.filter((d) =>
      w.days.some((wd) => wd.date === d.date)
    );
    const completed = weekDays.reduce((acc, d) => acc + d.completedCount, 0);
    const totalGoal = weekDays.reduce((acc, d) => acc + d.goalCount, 0);
    const percentage = totalGoal > 0 ? Math.round((completed / totalGoal) * 100) : 0;

    return {
      weekNumber: w.weekNumber,
      label: w.label,
      days: weekDays,
      completed,
      totalGoal,
      percentage,
    };
  });

  const totalCompleted = allDaysSummaries.reduce((acc, d) => acc + d.completedCount, 0);
  const totalGoal = allDaysSummaries.reduce((acc, d) => acc + d.goalCount, 0);
  const totalLeft = Math.max(0, totalGoal - totalCompleted);
  const monthlyPercentage = totalGoal > 0 ? Math.round((totalCompleted / totalGoal) * 100) : 0;

  return {
    year,
    month,
    monthName: grouped.monthName,
    totalDays: grouped.totalDays,
    weeks: weeksSummaries,
    allDays: allDaysSummaries,
    totalCompleted,
    totalGoal,
    totalLeft,
    monthlyPercentage,
    habitStats,
  };
}

/**
 * Calculates summary metrics for today
 */
export function calculateTodayStats(
  habits: Habit[],
  completions: HabitCompletion[],
  todayStr: string = formatLocalDate(new Date())
) {
  const activeHabits = habits.filter((h) => !h.archived);
  const scheduledToday = activeHabits.filter((h) => isHabitScheduledOnDate(h, todayStr));
  
  let completedToday = 0;
  scheduledToday.forEach((habit) => {
    const isComp = completions.some(
      (c) => c.habitId === habit.id && c.date === todayStr && c.completed
    );
    if (isComp) completedToday++;
  });

  const remaining = Math.max(0, scheduledToday.length - completedToday);
  const percentage = scheduledToday.length > 0 ? Math.round((completedToday / scheduledToday.length) * 100) : 0;

  return {
    totalScheduled: scheduledToday.length,
    completedToday,
    remaining,
    percentage,
  };
}

/**
 * Deduplicates a list of habits by both unique ID and normalized habit name.
 * Prevents duplicated habit rows and boxes across the UI.
 *
 * Selection criteria when duplicates exist for the same habit name:
 * 1. Prefers the habit that has existing user completion records
 * 2. Prefers real user habits over legacy demo seed habits (id starting with 'seed-habit-')
 * 3. Prefers more recently updated or created habits
 */
export function deduplicateHabits(
  habits: Habit[],
  completions: HabitCompletion[] = []
): Habit[] {
  if (!habits || habits.length === 0) return [];

  // Count completions per habitId for tie-breaking
  const completionCounts = new Map<string, number>();
  for (const c of completions) {
    if (c.completed) {
      completionCounts.set(c.habitId, (completionCounts.get(c.habitId) || 0) + 1);
    }
  }

  // 1. First, eliminate duplicate IDs
  const byId = new Map<string, Habit>();
  for (const h of habits) {
    if (!h || !h.id) continue;
    const existing = byId.get(h.id);
    if (!existing) {
      byId.set(h.id, h);
    } else {
      const existingTime = new Date(existing.updatedAt || existing.createdAt || 0).getTime();
      const hTime = new Date(h.updatedAt || h.createdAt || 0).getTime();
      if (hTime >= existingTime) {
        byId.set(h.id, h);
      }
    }
  }

  const uniqueIdHabits = Array.from(byId.values());

  // 2. Group by normalized habit name while preserving first-seen order
  const nameGroups = new Map<string, Habit[]>();
  const orderedKeys: string[] = [];

  for (const h of uniqueIdHabits) {
    const key = (h.name || '').trim().toLowerCase();
    const groupKey = key || h.id;
    if (!nameGroups.has(groupKey)) {
      nameGroups.set(groupKey, []);
      orderedKeys.push(groupKey);
    }
    nameGroups.get(groupKey)!.push(h);
  }

  // 3. For each group, select the single best candidate
  const result: Habit[] = [];
  for (const key of orderedKeys) {
    const group = nameGroups.get(key)!;
    if (group.length === 1) {
      result.push(group[0]);
      continue;
    }

    group.sort((a, b) => {
      // 1. Habit with more completions first
      const aComps = completionCounts.get(a.id) || 0;
      const bComps = completionCounts.get(b.id) || 0;
      if (aComps !== bComps) {
        return bComps - aComps;
      }

      // 2. Real user habit over seed habit
      const aIsSeed = a.id.startsWith('seed-habit-');
      const bIsSeed = b.id.startsWith('seed-habit-');
      if (aIsSeed !== bIsSeed) {
        return aIsSeed ? 1 : -1;
      }

      // 3. Newer habit first
      const aTime = new Date(a.updatedAt || a.createdAt || 0).getTime();
      const bTime = new Date(b.updatedAt || b.createdAt || 0).getTime();
      return bTime - aTime;
    });

    result.push(group[0]);
  }

  return result;
}
