import React from 'react';
import { Flame, Trophy } from 'lucide-react';
import { Link } from 'react-router-dom';
import { useHabits } from '../../context/HabitContext';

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
  }).slice(0, 10);

  return (
    <div className="card" style={{ height: '100%' }}>
      <div className="card-header">
        <div>
          <h2 className="card-title">
            <Trophy size={16} color="var(--accent-amber)" />
            <span>Top Habits</span>
          </h2>
          <span className="card-subtitle">Ranked by monthly consistency</span>
        </div>
      </div>
      <div className="card-body" style={{ padding: '14px 20px' }}>
        {rankedHabits.length === 0 ? (
          <p style={{ color: 'var(--text-muted)', textAlign: 'center', padding: '24px', fontSize: '0.85rem' }}>
            No active habits yet.
          </p>
        ) : (
          <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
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
                  className="top-habit-item"
                >
                  <span
                    className="tabular-nums"
                    style={{
                      width: '22px',
                      height: '22px',
                      borderRadius: '6px',
                      backgroundColor: index === 0 ? 'var(--primary-light)' : 'var(--bg-surface)',
                      border: `1px solid ${index === 0 ? 'rgba(101, 214, 154, 0.3)' : 'var(--border-subtle)'}`,
                      color: index === 0 ? 'var(--primary)' : 'var(--text-muted)',
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                      fontSize: '0.72rem',
                      fontWeight: 600,
                      flexShrink: 0,
                    }}
                  >
                    {index + 1}
                  </span>

                  <span style={{ fontSize: '1.1rem', flexShrink: 0 }}>{habit.icon}</span>
                  <div style={{ flex: 1, minWidth: 0 }}>
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '8px' }}>
                      <p style={{ fontSize: '0.85rem', fontWeight: 500, whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
                        {habit.name}
                      </p>
                      <span className="tabular-nums" style={{ fontSize: '0.78rem', fontWeight: 600, color: 'var(--text-secondary)', fontFamily: 'var(--font-mono)' }}>
                        {stats.percentage}%
                      </span>
                    </div>

                    <div className="progress-track" style={{ height: '4px', marginTop: '5px', backgroundColor: 'var(--bg-surface)' }}>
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
                    <span className="badge badge-amber tabular-nums" style={{ padding: '2px 7px', fontSize: '0.7rem' }} title={`${stats.currentStreak} day streak`}>
                      <Flame size={11} />
                      {stats.currentStreak}d
                    </span>
                  )}
                </Link>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
};
