import React from 'react';
import { Check, Plus, Minus, Flame, ArrowRight, CheckSquare } from 'lucide-react';
import { Link } from 'react-router-dom';
import { useHabits } from '../../context/HabitContext';
import { getTodayString, formatFriendlyDate } from '../../utils/dateUtils';
import { isHabitScheduledOnDate } from '../../utils/analyticsUtils';
import { EmptyState } from '../common/EmptyState';

interface TodayHabitsListProps {
  onOpenAddHabit: () => void;
}

export const TodayHabitsList: React.FC<TodayHabitsListProps> = ({ onOpenAddHabit }) => {
  const {
    habits,
    completions,
    toggleHabitCompletion,
    updateHabitNumericValue,
    monthOverview,
    todayStr: contextTodayStr,
  } = useHabits();

  const todayStr = contextTodayStr || getTodayString();
  const friendlyDate = formatFriendlyDate(todayStr);
  const activeHabits = habits.filter((h) => !h.archived);
  const scheduledToday = activeHabits.filter((h) => isHabitScheduledOnDate(h, todayStr));

  // Completion map for today
  const todayCompletions = new Map<string, { completed: boolean; value: number }>();
  completions.forEach((c) => {
    if (c.date === todayStr) {
      todayCompletions.set(c.habitId, { completed: c.completed, value: c.value });
    }
  });

  if (scheduledToday.length === 0) {
    return (
      <EmptyState
        icon={<CheckSquare size={22} />}
        title="No habits scheduled for today"
        description="Add a new daily habit or adjust your schedule to start tracking progress."
        action={
          <button type="button" onClick={onOpenAddHabit} className="btn btn-primary">
            <Plus size={15} />
            <span>Create Habit</span>
          </button>
        }
      />
    );
  }

  return (
    <div className="card">
      <div className="card-header">
        <div>
          <h2 className="card-title">Today&apos;s Checklist</h2>
          <span className="card-subtitle">
            {friendlyDate} · {scheduledToday.length} scheduled
          </span>
        </div>
        <Link to="/matrix" className="btn btn-ghost" style={{ fontSize: '0.82rem' }}>
          <span>View Matrix</span>
          <ArrowRight size={14} />
        </Link>
      </div>

      <div className="card-body" style={{ padding: '16px 20px' }}>
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(275px, 1fr))', gap: '10px' }}>
          {scheduledToday.map((habit) => {
            const rec = todayCompletions.get(habit.id);
            const isDone = Boolean(rec?.completed);
            const currentValue = rec?.value || 0;
            const stats = monthOverview.habitStats[habit.id];

            return (
              <div
                key={habit.id}
                className={`habit-row-item ${isDone ? 'is-done' : ''}`}
              >
                {/* Left: Icon, Name, Category */}
                <div style={{ display: 'flex', alignItems: 'center', gap: '11px', minWidth: 0 }}>
                  <div
                    style={{
                      width: '36px',
                      height: '36px',
                      borderRadius: 'var(--radius-sm)',
                      backgroundColor: 'var(--bg-surface)',
                      border: '1px solid var(--border-subtle)',
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                      fontSize: '1.15rem',
                      flexShrink: 0,
                    }}
                  >
                    {habit.icon}
                  </div>

                  <div style={{ minWidth: 0 }}>
                    <Link
                      to={`/habit/${habit.id}`}
                      style={{
                        fontSize: '0.885rem',
                        fontWeight: 600,
                        color: isDone ? 'var(--text-secondary)' : 'var(--text-primary)',
                        textDecoration: isDone ? 'line-through' : 'none',
                        display: 'block',
                        whiteSpace: 'nowrap',
                        overflow: 'hidden',
                        textOverflow: 'ellipsis',
                      }}
                    >
                      {habit.name}
                    </Link>

                    <div style={{ display: 'flex', alignItems: 'center', gap: '6px', marginTop: '3px' }}>
                      <span
                        style={{
                          fontSize: '0.68rem',
                          fontWeight: 500,
                          textTransform: 'capitalize',
                          color: 'var(--text-muted)',
                        }}
                      >
                        {habit.category}
                      </span>

                      {stats?.currentStreak > 0 && (
                        <span className="badge badge-amber tabular-nums" style={{ padding: '1px 6px', fontSize: '0.68rem' }}>
                          <Flame size={10} />
                          {stats.currentStreak}d
                        </span>
                      )}
                    </div>
                  </div>
                </div>

                {/* Right: Action button */}
                <div style={{ flexShrink: 0 }}>
                  {habit.targetType === 'numeric' ? (
                    <div
                      style={{
                        display: 'inline-flex',
                        alignItems: 'center',
                        gap: '4px',
                        padding: '2px',
                        borderRadius: 'var(--radius-sm)',
                        backgroundColor: 'var(--bg-surface)',
                        border: '1px solid var(--border-subtle)',
                      }}
                    >
                      <button
                        type="button"
                        onClick={() => updateHabitNumericValue(habit.id, todayStr, -1)}
                        disabled={currentValue <= 0}
                        className="btn-ghost"
                        style={{
                          width: '30px',
                          height: '30px',
                          borderRadius: '6px',
                          border: '1px solid var(--border-subtle)',
                          display: 'flex',
                          alignItems: 'center',
                          justifyContent: 'center',
                          opacity: currentValue <= 0 ? 0.35 : 1,
                        }}
                        aria-label="Decrement count"
                      >
                        <Minus size={13} />
                      </button>

                      <span
                        className="tabular-nums"
                        style={{
                          fontFamily: 'var(--font-mono)',
                          fontSize: '0.78rem',
                          fontWeight: 600,
                          minWidth: '36px',
                          textAlign: 'center',
                          color: isDone ? 'var(--primary)' : 'var(--text-primary)',
                        }}
                      >
                        {currentValue}/{habit.targetCount || 1}
                      </span>

                      <button
                        type="button"
                        onClick={() => updateHabitNumericValue(habit.id, todayStr, 1)}
                        style={{
                          width: '30px',
                          height: '30px',
                          borderRadius: '6px',
                          border: `1px solid ${isDone ? 'var(--primary)' : 'var(--border-strong)'}`,
                          display: 'flex',
                          alignItems: 'center',
                          justifyContent: 'center',
                          backgroundColor: isDone ? 'var(--primary)' : 'var(--bg-secondary)',
                          color: isDone ? 'var(--text-inverse)' : 'var(--text-primary)',
                        }}
                        aria-label="Increment count"
                      >
                        <Plus size={13} />
                      </button>
                    </div>
                  ) : (
                    <button
                      type="button"
                      onClick={() => toggleHabitCompletion(habit.id, todayStr)}
                      style={{
                        width: '30px',
                        height: '30px',
                        borderRadius: 'var(--radius-sm)',
                        backgroundColor: isDone ? 'var(--primary)' : 'var(--bg-surface)',
                        border: `1.5px solid ${isDone ? 'var(--primary)' : 'var(--border-strong)'}`,
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                        cursor: 'pointer',
                        transition: 'background-color 0.15s ease, border-color 0.15s ease, transform 0.12s ease',
                      }}
                      aria-label={`Mark ${habit.name} ${isDone ? 'incomplete' : 'complete'} for today`}
                    >
                      {isDone && <Check size={16} strokeWidth={2.75} color="var(--text-inverse)" />}
                    </button>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
};
