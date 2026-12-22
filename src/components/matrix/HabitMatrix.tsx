import React, { useEffect, useRef, useMemo } from 'react';
import { ChevronLeft, ChevronRight, Check, Calendar } from 'lucide-react';
import { useHabits } from '../../context/HabitContext';
import { MONTH_NAMES } from '../../utils/dateUtils';
import { isHabitScheduledOnDate, deduplicateHabits } from '../../utils/analyticsUtils';
import { HabitBadge } from '../common/HabitBadge';

export const HabitMatrix: React.FC = () => {
  const {
    habits,
    completions,
    selectedYear,
    selectedMonth,
    setSelectedMonth,
    nextMonth,
    prevMonth,
    jumpToToday,
    monthOverview,
    toggleHabitCompletion,
    updateHabitNumericValue,
  } = useHabits();

  const matrixContainerRef = useRef<HTMLDivElement>(null);

  // Auto-scroll today's column into view if viewing current month
  useEffect(() => {
    if (matrixContainerRef.current) {
      const todayEl = matrixContainerRef.current.querySelector('.matrix-header-day.is-today');
      if (todayEl) {
        todayEl.scrollIntoView({ behavior: 'smooth', block: 'nearest', inline: 'center' });
      }
    }
  }, [selectedYear, selectedMonth]);

  const activeHabits = useMemo(() => {
    const active = habits.filter((h) => !h.archived);
    return deduplicateHabits(active, completions);
  }, [habits, completions]);

  // Fast lookup for completion
  const completionMap = new Map<string, { completed: boolean; value: number }>();
  completions.forEach((c) => {
    completionMap.set(`${c.habitId}_${c.date}`, { completed: c.completed, value: c.value });
  });

  return (
    <div className="matrix-wrapper">
      {/* Month & Year Control Bar */}
      <div className="calendar-bar">
        <div className="calendar-bar-title">
          <button
            type="button"
            onClick={prevMonth}
            className="icon-btn"
            aria-label="Previous Month"
          >
            <ChevronLeft size={16} />
          </button>
          <span className="calendar-banner-text">
            {MONTH_NAMES[selectedMonth]} {selectedYear}
          </span>
          <button
            type="button"
            onClick={nextMonth}
            className="icon-btn"
            aria-label="Next Month"
          >
            <ChevronRight size={16} />
          </button>
        </div>

        <div className="calendar-selectors">
          <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
            <label htmlFor="matrix-year-select" style={{ fontSize: '0.72rem', fontWeight: 600, color: 'var(--text-muted)', letterSpacing: '0.04em' }}>
              YEAR
            </label>
            <select
              id="matrix-year-select"
              className="custom-select"
              value={selectedYear}
              onChange={(e) => setSelectedMonth(selectedMonth, Number(e.target.value))}
            >
              {[2024, 2025, 2026, 2027, 2028].map((y) => (
                <option key={y} value={y}>{y}</option>
              ))}
            </select>
          </div>

          <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
            <label htmlFor="matrix-month-select" style={{ fontSize: '0.72rem', fontWeight: 600, color: 'var(--text-muted)', letterSpacing: '0.04em' }}>
              MONTH
            </label>
            <select
              id="matrix-month-select"
              className="custom-select"
              value={selectedMonth}
              onChange={(e) => setSelectedMonth(Number(e.target.value))}
            >
              {MONTH_NAMES.map((m, idx) => (
                <option key={m} value={idx}>{m}</option>
              ))}
            </select>
          </div>

          <button
            type="button"
            onClick={jumpToToday}
            className="btn btn-secondary"
            title="Jump to today's date"
          >
            <Calendar size={14} color="var(--primary)" />
            <span>Today</span>
          </button>
        </div>
      </div>

      {/* Main Habit Matrix Table */}
      <div className="matrix-container" ref={matrixContainerRef}>
        <table className="matrix-table">
          <thead>
            {/* Row 1: Week group labels */}
            <tr>
              <th className="matrix-habit-col" style={{ zIndex: 20, fontSize: '0.72rem', fontWeight: 600, color: 'var(--text-secondary)', letterSpacing: '0.05em' }}>
                DAILY HABITS
              </th>
              <th className="matrix-goal-col" style={{ fontSize: '0.7rem', fontWeight: 600, letterSpacing: '0.05em' }}>
                GOAL
              </th>
              {monthOverview.weeks.map((week) => (
                <th
                  key={week.weekNumber}
                  colSpan={week.days.length}
                  className="matrix-header-week"
                >
                  {week.label}
                </th>
              ))}
              <th colSpan={4} style={{ backgroundColor: 'var(--bg-secondary)', fontWeight: 600, fontSize: '0.72rem', color: 'var(--text-secondary)', letterSpacing: '0.05em' }}>
                OVERALL PROGRESS
              </th>
            </tr>

            {/* Row 2: Day headers */}
            <tr>
              <th className="matrix-habit-col" style={{ fontSize: '0.72rem', color: 'var(--text-muted)', fontWeight: 500 }}>
                {activeHabits.length} {activeHabits.length === 1 ? 'Habit' : 'Habits'} tracked
              </th>
              <th className="matrix-goal-col" style={{ fontSize: '0.7rem' }}>Days</th>
              {monthOverview.allDays.map((day) => (
                <th
                  key={day.date}
                  className={`matrix-header-day ${day.isToday ? 'is-today' : ''}`}
                  style={{ minWidth: '36px', padding: '6px 2px' }}
                >
                  <div style={{ fontSize: '0.65rem', fontWeight: 500 }}>{day.weekday}</div>
                  <div className="tabular-nums" style={{ fontSize: '0.8rem', fontWeight: 600 }}>{day.dayNumber}</div>
                </th>
              ))}
              <th style={{ width: '48px', fontSize: '0.68rem', color: 'var(--text-muted)', fontWeight: 600, letterSpacing: '0.04em' }}>DONE</th>
              <th style={{ width: '48px', fontSize: '0.68rem', color: 'var(--text-muted)', fontWeight: 600, letterSpacing: '0.04em' }}>LEFT</th>
              <th style={{ width: '54px', fontSize: '0.68rem', color: 'var(--text-muted)', fontWeight: 600, letterSpacing: '0.04em' }}>RATE</th>
              <th style={{ minWidth: '110px', fontSize: '0.68rem', color: 'var(--text-muted)', fontWeight: 600, letterSpacing: '0.04em', textAlign: 'left', paddingLeft: '12px' }}>PROGRESS</th>
            </tr>
          </thead>

          <tbody>
            {activeHabits.length === 0 ? (
              <tr>
                <td colSpan={monthOverview.allDays.length + 6} style={{ padding: '40px', textAlign: 'center', color: 'var(--text-muted)' }}>
                  No active habits found. Click &ldquo;New Habit&rdquo; to get started.
                </td>
              </tr>
            ) : (
              activeHabits.map((habit) => {
                const stats = monthOverview.habitStats[habit.id] || {
                  completedCount: 0,
                  goalCount: habit.goal || monthOverview.totalDays,
                  leftCount: habit.goal || monthOverview.totalDays,
                  percentage: 0,
                  currentStreak: 0,
                  bestStreak: 0,
                };

                return (
                  <tr key={habit.id} className="matrix-habit-row">
                    {/* Sticky Habit Header */}
                    <td className="matrix-habit-col">
                      <div className="matrix-habit-title" title={habit.name}>
                        <HabitBadge icon={habit.icon} color={habit.color} size="sm" />
                        <span style={{ fontWeight: 500, color: 'var(--text-primary)', overflow: 'hidden', textOverflow: 'ellipsis' }}>
                          {habit.name}
                        </span>
                      </div>
                    </td>

                    {/* Goal Days */}
                    <td className="matrix-goal-col tabular-nums">{habit.goal}</td>

                    {/* Checkbox for each day */}
                    {monthOverview.allDays.map((day) => {
                      const record = completionMap.get(`${habit.id}_${day.date}`);
                      const currentVal = record?.value || 0;
                      const targetVal = habit.targetCount || 1;
                      const isCompleted = Boolean(record?.completed);
                      const isPartial = habit.targetType === 'numeric' && currentVal > 0 && !isCompleted;
                      const isScheduled = isHabitScheduledOnDate(habit, day.date);

                      return (
                        <td
                          key={day.date}
                          className={day.isToday ? 'matrix-cell-today' : ''}
                          style={{
                            padding: '5px 3px',
                            backgroundColor: day.isToday ? 'var(--sage-tint)' : undefined,
                          }}
                        >
                          {habit.targetType === 'numeric' ? (
                            <button
                              type="button"
                              onClick={() => {
                                const nextDelta = currentVal >= targetVal ? -currentVal : 1;
                                updateHabitNumericValue(habit.id, day.date, nextDelta);
                              }}
                              className={`matrix-check-btn tabular-nums ${isCompleted ? 'checked' : isPartial ? 'partial' : ''} ${!isScheduled ? 'unscheduled' : ''} ${!isCompleted && day.isToday ? 'is-today-target' : ''}`}
                              style={{
                                width: '30px',
                                height: '26px',
                                fontSize: '0.68rem',
                                fontWeight: 600,
                                fontFamily: 'var(--font-mono)',
                              }}
                              title={`${habit.name} on ${day.date}: ${currentVal}/${targetVal} ${habit.unit || ''}`}
                            >
                              {currentVal > 0 ? `${currentVal}` : '0'}
                            </button>
                          ) : (
                            <button
                              type="button"
                              onClick={() => toggleHabitCompletion(habit.id, day.date)}
                              className={`matrix-check-btn ${isCompleted ? 'checked' : ''} ${!isScheduled ? 'unscheduled' : ''} ${!isCompleted && day.isToday ? 'is-today-target' : ''}`}
                              aria-label={`Toggle ${habit.name} on ${day.date}`}
                            >
                              {isCompleted ? (
                                <Check size={14} strokeWidth={2.75} className="matrix-check-glyph" />
                              ) : !isScheduled ? (
                                <span aria-hidden="true" style={{ fontSize: '0.7rem', lineHeight: 1 }}>·</span>
                              ) : null}
                            </button>
                          )}
                        </td>
                      );
                    })}

                    {/* Overall Progress for Habit */}
                    <td className="tabular-nums" style={{ fontWeight: 600, fontFamily: 'var(--font-mono)', color: 'var(--text-primary)' }}>
                      {stats.completedCount}
                    </td>
                    <td className="tabular-nums" style={{ color: 'var(--text-muted)', fontFamily: 'var(--font-mono)' }}>
                      {stats.leftCount}
                    </td>
                    <td className="tabular-nums" style={{ fontWeight: 600, color: stats.percentage >= 80 ? 'var(--primary)' : 'var(--text-secondary)', fontFamily: 'var(--font-mono)' }}>
                      {stats.percentage}%
                    </td>
                    <td style={{ textAlign: 'left', padding: '6px 12px' }}>
                      <div className="progress-track" style={{ height: '6px' }}>
                        <div
                          className="progress-fill"
                          style={{
                            width: `${Math.min(100, stats.percentage)}%`,
                            backgroundColor: 'var(--primary)',
                          }}
                        />
                      </div>
                    </td>
                  </tr>
                );
              })
            )}

            {/* Matrix Summary Footer: GLOBAL PROGRESS */}
            <tr style={{ backgroundColor: 'var(--bg-sidebar)' }}>
              <td className="matrix-habit-col" style={{ fontWeight: 600, fontSize: '0.72rem', letterSpacing: '0.05em', color: 'var(--text-secondary)', backgroundColor: 'var(--bg-sidebar)' }}>
                GLOBAL PROGRESS
              </td>
              <td className="matrix-goal-col">—</td>
              {monthOverview.allDays.map((day) => (
                <td key={day.date} style={{ verticalAlign: 'bottom', padding: '6px 2px' }}>
                  <div className="mini-progress-bar-wrap" title={`${day.date}: ${day.percentage}% completed (${day.completedCount}/${day.goalCount})`}>
                    <div
                      className="mini-progress-bar-fill"
                      style={{ height: `${day.percentage}%` }}
                    />
                  </div>
                </td>
              ))}
              <td colSpan={4} style={{ textAlign: 'center', fontWeight: 600, fontSize: '0.72rem', letterSpacing: '0.05em', color: 'var(--text-muted)' }}>
                DAILY VOLUME
              </td>
            </tr>

            {/* Row: COMPLETED Count per day */}
            <tr>
              <td className="matrix-habit-col" style={{ fontWeight: 600, fontSize: '0.75rem', color: 'var(--primary)' }}>
                COMPLETED
              </td>
              <td className="matrix-goal-col tabular-nums" style={{ color: 'var(--text-primary)' }}>{monthOverview.totalCompleted}</td>
              {monthOverview.allDays.map((day) => (
                <td key={day.date} className="tabular-nums" style={{ fontWeight: 600, fontFamily: 'var(--font-mono)', fontSize: '0.76rem', color: day.completedCount > 0 ? 'var(--text-primary)' : 'var(--text-muted)' }}>
                  {day.completedCount}
                </td>
              ))}
              <td colSpan={4} className="tabular-nums" style={{ textAlign: 'left', paddingLeft: '12px', fontWeight: 600, fontSize: '0.78rem', color: 'var(--primary)' }}>
                Total Done: {monthOverview.totalCompleted}
              </td>
            </tr>

            {/* Row: GOAL Count per day */}
            <tr>
              <td className="matrix-habit-col" style={{ fontWeight: 500, fontSize: '0.75rem', color: 'var(--text-secondary)' }}>
                GOAL
              </td>
              <td className="matrix-goal-col tabular-nums">{monthOverview.totalGoal}</td>
              {monthOverview.allDays.map((day) => (
                <td key={day.date} className="tabular-nums" style={{ color: 'var(--text-muted)', fontFamily: 'var(--font-mono)', fontSize: '0.76rem' }}>
                  {day.goalCount}
                </td>
              ))}
              <td colSpan={4} className="tabular-nums" style={{ textAlign: 'left', paddingLeft: '12px', fontSize: '0.78rem', color: 'var(--text-muted)' }}>
                Total Goal: {monthOverview.totalGoal}
              </td>
            </tr>

            {/* Row: LEFT Count per day */}
            <tr>
              <td className="matrix-habit-col" style={{ fontWeight: 500, fontSize: '0.75rem', color: 'var(--text-muted)' }}>
                LEFT
              </td>
              <td className="matrix-goal-col tabular-nums">{monthOverview.totalLeft}</td>
              {monthOverview.allDays.map((day) => (
                <td key={day.date} className="tabular-nums" style={{ color: 'var(--text-muted)', fontFamily: 'var(--font-mono)', fontSize: '0.76rem' }}>
                  {day.leftCount}
                </td>
              ))}
              <td colSpan={4} className="tabular-nums" style={{ textAlign: 'left', paddingLeft: '12px', fontSize: '0.78rem', color: 'var(--text-muted)' }}>
                Remaining: {monthOverview.totalLeft}
              </td>
            </tr>

            {/* Row: WEEKLY PROGRESS Summary */}
            <tr style={{ backgroundColor: 'var(--sage-tint)' }}>
              <td className="matrix-habit-col" style={{ fontWeight: 600, fontSize: '0.75rem', color: 'var(--text-primary)', backgroundColor: 'var(--bg-secondary)' }}>
                WEEKLY PROGRESS
              </td>
              <td className="matrix-goal-col tabular-nums" style={{ color: 'var(--primary)', fontWeight: 600 }}>
                {monthOverview.monthlyPercentage}%
              </td>
              {monthOverview.weeks.map((week) => (
                <td
                  key={week.weekNumber}
                  colSpan={week.days.length}
                  className="tabular-nums"
                  style={{ textAlign: 'center', padding: '8px 4px', color: 'var(--text-primary)', fontWeight: 600 }}
                >
                  <div style={{ fontSize: '0.7rem', fontFamily: 'var(--font-mono)', color: 'var(--text-muted)' }}>
                    {week.completed}/{week.totalGoal}
                  </div>
                  <div style={{ fontSize: '0.8rem', fontWeight: 600, color: 'var(--primary)' }}>
                    {week.percentage}%
                  </div>
                </td>
              ))}
              <td colSpan={4} className="tabular-nums" style={{ textAlign: 'center', fontWeight: 600, fontSize: '0.8rem', color: 'var(--primary)' }}>
                Monthly Rate: {monthOverview.monthlyPercentage}%
              </td>
            </tr>
          </tbody>
        </table>
      </div>
    </div>
  );
};
