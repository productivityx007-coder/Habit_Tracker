import React, { useState } from 'react';
import { ChevronLeft, ChevronRight, Check, Calendar as CalendarIcon } from 'lucide-react';
import { useHabits } from '../context/HabitContext';
import { MONTH_NAMES, formatLocalDate, formatFriendlyDate, getTodayString } from '../utils/dateUtils';
import { isHabitScheduledOnDate } from '../utils/analyticsUtils';
import { PageHeader } from '../components/common/PageHeader';

export const CalendarPage: React.FC = () => {
  const {
    habits,
    completions,
    selectedYear,
    selectedMonth,
    setSelectedMonth,
    nextMonth,
    prevMonth,
    toggleHabitCompletion,
    updateHabitNumericValue,
  } = useHabits();

  const [selectedDate, setSelectedDate] = useState<string>(getTodayString());

  const activeHabits = habits.filter((h) => !h.archived);

  const completionMap = new Map<string, { completed: boolean; value: number }>();
  completions.forEach((c) => {
    completionMap.set(`${c.habitId}_${c.date}`, { completed: c.completed, value: c.value });
  });

  const firstDayOfMonth = new Date(selectedYear, selectedMonth, 1).getDay();
  const totalDays = new Date(selectedYear, selectedMonth + 1, 0).getDate();
  const todayStr = getTodayString();

  const calendarDays = [];
  for (let i = 0; i < firstDayOfMonth; i++) {
    calendarDays.push(null);
  }
  for (let d = 1; d <= totalDays; d++) {
    const dateStr = formatLocalDate(new Date(selectedYear, selectedMonth, d));

    let completedCount = 0;
    let scheduledCount = 0;
    activeHabits.forEach((h) => {
      if (isHabitScheduledOnDate(h, dateStr)) {
        scheduledCount++;
        if (completionMap.get(`${h.id}_${dateStr}`)?.completed) {
          completedCount++;
        }
      }
    });

    const percent = scheduledCount > 0 ? Math.round((completedCount / scheduledCount) * 100) : 0;

    calendarDays.push({
      dayNumber: d,
      date: dateStr,
      isToday: dateStr === todayStr,
      isSelected: dateStr === selectedDate,
      completedCount,
      scheduledCount,
      percent,
    });
  }

  const habitsForSelectedDate = activeHabits.filter((h) => isHabitScheduledOnDate(h, selectedDate));

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '20px' }}>
      <PageHeader
        title="Calendar"
        description="Inspect daily completion density and update habits for any date."
      />

      {/* Month Navigator Header */}
      <div className="calendar-bar" style={{ marginBottom: 0 }}>
        <div className="calendar-bar-title">
          <button type="button" onClick={prevMonth} className="icon-btn" aria-label="Previous month">
            <ChevronLeft size={16} />
          </button>
          <span className="calendar-banner-text">
            {MONTH_NAMES[selectedMonth]} {selectedYear}
          </span>
          <button type="button" onClick={nextMonth} className="icon-btn" aria-label="Next month">
            <ChevronRight size={16} />
          </button>
        </div>

        <button
          type="button"
          onClick={() => {
            const today = new Date();
            setSelectedMonth(today.getMonth(), today.getFullYear());
            setSelectedDate(todayStr);
          }}
          className="btn btn-secondary"
        >
          <CalendarIcon size={14} color="var(--primary)" />
          <span>Today</span>
        </button>
      </div>

      {/* Main Grid: Calendar on Left, Selected Day Focus on Right */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(290px, 1fr))', gap: '16px', alignItems: 'start' }}>
        {/* Calendar Grid */}
        <div className="card" style={{ padding: '18px' }}>
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(7, 1fr)', gap: '6px', textAlign: 'center', marginBottom: '8px' }}>
            {['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'].map((wd) => (
              <div key={wd} style={{ fontSize: '0.72rem', fontWeight: 600, color: 'var(--text-muted)' }}>
                {wd}
              </div>
            ))}
          </div>

          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(7, 1fr)', gap: '6px' }}>
            {calendarDays.map((item, idx) => {
              if (!item) {
                return <div key={`empty-${idx}`} style={{ minHeight: '64px' }} />;
              }

              return (
                <button
                  key={item.date}
                  type="button"
                  onClick={() => setSelectedDate(item.date)}
                  className={`calendar-cell ${item.isToday ? 'is-today' : ''} ${item.isSelected ? 'is-selected' : ''}`}
                >
                  <span
                    className="tabular-nums"
                    style={{
                      fontSize: '0.82rem',
                      fontWeight: item.isToday || item.isSelected ? 600 : 500,
                      color: item.isSelected ? 'var(--primary)' : 'var(--text-primary)',
                    }}
                  >
                    {item.dayNumber}
                  </span>

                  {item.scheduledCount > 0 ? (
                    <div style={{ width: '100%', padding: '0 3px', textAlign: 'center' }}>
                      <span
                        className="tabular-nums"
                        style={{
                          fontSize: '0.64rem',
                          fontWeight: 600,
                          fontFamily: 'var(--font-mono)',
                          color: item.percent === 100 ? 'var(--primary)' : 'var(--text-muted)',
                        }}
                      >
                        {item.completedCount}/{item.scheduledCount}
                      </span>
                      <div className="progress-track" style={{ height: '3px', marginTop: '3px', backgroundColor: 'var(--bg-surface)' }}>
                        <div
                          className="progress-fill"
                          style={{
                            width: `${item.percent}%`,
                            backgroundColor: 'var(--primary)',
                          }}
                        />
                      </div>
                    </div>
                  ) : (
                    <span style={{ fontSize: '0.65rem', color: 'var(--text-muted)' }}>—</span>
                  )}
                </button>
              );
            })}
          </div>
        </div>

        {/* Selected Date Habits Detail Panel */}
        <div className="card">
          <div className="card-header">
            <div>
              <h2 className="card-title">{formatFriendlyDate(selectedDate)}</h2>
              <span className="card-subtitle">
                {habitsForSelectedDate.length} {habitsForSelectedDate.length === 1 ? 'habit' : 'habits'} scheduled
              </span>
            </div>
            {selectedDate === todayStr && (
              <span className="badge badge-amber">TODAY</span>
            )}
          </div>

          <div className="card-body" style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
            {habitsForSelectedDate.length === 0 ? (
              <p style={{ color: 'var(--text-muted)', textAlign: 'center', padding: '28px', fontSize: '0.85rem' }}>
                No habits scheduled for this date.
              </p>
            ) : (
              habitsForSelectedDate.map((habit) => {
                const rec = completionMap.get(`${habit.id}_${selectedDate}`);
                const isDone = Boolean(rec?.completed);

                return (
                  <div
                    key={habit.id}
                    className={`habit-row-item ${isDone ? 'is-done' : ''}`}
                  >
                    <div style={{ display: 'flex', alignItems: 'center', gap: '10px', minWidth: 0 }}>
                      <span style={{ fontSize: '1.15rem', flexShrink: 0 }}>{habit.icon}</span>
                      <div style={{ minWidth: 0 }}>
                        <p style={{ fontSize: '0.875rem', fontWeight: 500, whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
                          {habit.name}
                        </p>
                        <span style={{ fontSize: '0.7rem', color: 'var(--text-muted)', textTransform: 'capitalize' }}>
                          {habit.category}
                        </span>
                      </div>
                    </div>

                    {habit.targetType === 'numeric' ? (
                      <button
                        type="button"
                        onClick={() => {
                          const val = rec?.value || 0;
                          const max = habit.targetCount || 1;
                          updateHabitNumericValue(habit.id, selectedDate, val >= max ? -val : 1);
                        }}
                        className={`matrix-check-btn tabular-nums ${isDone ? 'checked' : ''}`}
                        style={{
                          width: '48px',
                          height: '30px',
                          fontSize: '0.74rem',
                          fontWeight: 600,
                          fontFamily: 'var(--font-mono)',
                        }}
                      >
                        {rec?.value || 0}/{habit.targetCount || 1}
                      </button>
                    ) : (
                      <button
                        type="button"
                        onClick={() => toggleHabitCompletion(habit.id, selectedDate)}
                        style={{
                          width: '32px',
                          height: '32px',
                          borderRadius: 'var(--radius-sm)',
                          backgroundColor: isDone ? 'var(--primary)' : 'var(--bg-surface)',
                          border: `1.5px solid ${isDone ? 'var(--primary)' : 'var(--border-strong)'}`,
                          display: 'flex',
                          alignItems: 'center',
                          justifyContent: 'center',
                          cursor: 'pointer',
                        }}
                        aria-label={`Toggle ${habit.name} on ${selectedDate}`}
                      >
                        {isDone && <Check size={16} strokeWidth={2.75} color="var(--text-inverse)" />}
                      </button>
                    )}
                  </div>
                );
              })
            )}
          </div>
        </div>
      </div>
    </div>
  );
};
