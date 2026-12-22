import React from 'react';
import { Flame, Trophy } from 'lucide-react';
import { Link } from 'react-router-dom';
import { useHabits } from '../../context/HabitContext';
import { HabitBadge } from '../common/HabitBadge';

export const TopHabitsCard: React.FC = () => {
  const { habits, monthOverview } = useHabits();
  const activeHabits = habits.filter((h) => !h.archived);

  // Rank habits by completion percentage descending, then by streak
  const rankedHabits = [...activeHabits].sort((a, b) => {
    const statsA = monthOverview.habitStats[a.id]?.percentage || 0;
    const statsB = monthOverview.habitStats[b.id]?.percentage || 0;
    if (statsB !== statsA) return statsB - statsA;
    const streakA = monthOverview.habitStats[a.id]?.currentStreak || 0;
    const streakB = monthOverview.habitStats[b.id]?.currentStreak || 0;
    return streakB - streakA;
  }).slice(0, 6);

  return (
    <section className="editorial-section" aria-label="Top Habits">
      <div className="editorial-section-head">
        <div>
          <h2 className="editorial-section-title" style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
            <Trophy size={16} color="var(--primary)" />
            <span>Steady Habits</span>
          </h2>
          <span className="editorial-section-meta">Ranked by {monthOverview.monthName} consistency</span>
        </div>
      </div>
      <div>
        {rankedHabits.length === 0 ? (
          <p style={{ color: 'var(--text-muted)', textAlign: 'center', padding: '24px', fontSize: '0.85rem' }}>
            No active habits yet.
          </p>
        ) : (
          <div style={{ display: 'flex', flexDirection: 'column' }}>
            {rankedHabits.map((habit, index) => {
              const stats = monthOverview.habitStats[habit.id] || {
                completedCount: 0,
                goalCount: habit.goal,
                percentage: 0,
                currentStreak: 0,
              };

              return (
                <Link
                  key={habit.id}
                  to={`/habit/${habit.id}`}
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    gap: '12px',
                    padding: '10px 6px',
                    borderBottom: '1px solid var(--border-divider)',
                    textDecoration: 'none',
                    color: 'inherit',
                    transition: 'background-color var(--dur-fast) ease',
                  }}
                >
                  <span
                    className="tabular-nums"
                    style={{
                      width: '20px',
                      fontFamily: 'var(--font-mono)',
                      fontSize: '0.75rem',
                      fontWeight: 600,
                      color: index === 0 ? 'var(--primary)' : 'var(--text-muted)',
                      flexShrink: 0,
                    }}
                  >
                    {index + 1}.
                  </span>

                  <HabitBadge icon={habit.icon} color={habit.color} size="sm" />
                  <div style={{ flex: 1, minWidth: 0 }}>
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '8px' }}>
                      <p style={{ fontSize: '0.86rem', fontWeight: 500, whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
                        {habit.name}
                      </p>
                      <span className="tabular-nums" style={{ fontSize: '0.78rem', fontWeight: 600, color: 'var(--text-secondary)', fontFamily: 'var(--font-mono)' }}>
                        {stats.percentage}%
                      </span>
                    </div>

                    <div className="progress-track" style={{ height: '4px', marginTop: '5px' }}>
                      <div
                        className="progress-fill"
                        style={{
                          width: `${Math.min(100, stats.percentage)}%`,
                          backgroundColor: 'var(--primary)',
                        }}
                      />
                    </div>
                  </div>

                  {stats.currentStreak > 0 && (
                    <span className="badge badge-neutral tabular-nums" style={{ padding: '2px 7px', fontSize: '0.7rem' }} title={`${stats.currentStreak} day streak`}>
                      <Flame size={11} color="var(--primary)" />
                      {stats.currentStreak}d
                    </span>
                  )}
                </Link>
              );
            })}
          </div>
        )}
      </div>
    </section>
  );
};
