import React from 'react';
import { CheckCircle2, Flame, Calendar, TrendingUp } from 'lucide-react';
import { useHabits } from '../../context/HabitContext';

export const SummaryCards: React.FC = () => {
  const { todayStats, monthOverview, habits } = useHabits();

  // Find highest current streak among habits
  const highestStreak = Object.values(monthOverview.habitStats).reduce(
    (max, s) => Math.max(max, s.currentStreak),
    0
  );

  const activeCount = habits.filter((h) => !h.archived).length;

  return (
    <div className="stats-grid">
      {/* Today's Completion */}
      <div className="stat-card">
        <div className="stat-card-top">
          <span className="stat-label">Today&apos;s Progress</span>
          <div className="stat-icon-wrapper" style={{ color: 'var(--primary)' }}>
            <CheckCircle2 size={16} />
          </div>
        </div>
        <div className="stat-content">
          <div className="stat-value-row">
            <span className="stat-value">{todayStats.percentage}%</span>
            <span className="stat-subtext tabular-nums">
              {todayStats.completedToday}/{todayStats.totalScheduled}
            </span>
          </div>
          <span className="stat-subtext">
            {todayStats.remaining === 0 && todayStats.totalScheduled > 0
              ? 'All scheduled habits complete'
              : `${todayStats.remaining} remaining today`}
          </span>
        </div>
        <div className="progress-track" style={{ marginTop: '2px' }}>
          <div
            className="progress-fill"
            style={{
              width: `${Math.min(100, todayStats.percentage)}%`,
              backgroundColor: 'var(--primary)',
            }}
          />
        </div>
      </div>

      {/* Monthly Rate */}
      <div className="stat-card">
        <div className="stat-card-top">
          <span className="stat-label">Monthly Rate</span>
          <div className="stat-icon-wrapper" style={{ color: 'var(--primary-mint)' }}>
            <TrendingUp size={16} />
          </div>
        </div>
        <div className="stat-content">
          <div className="stat-value-row">
            <span className="stat-value">{monthOverview.monthlyPercentage}%</span>
            <span className="stat-subtext tabular-nums">
              {monthOverview.totalCompleted}/{monthOverview.totalGoal}
            </span>
          </div>
          <span className="stat-subtext">{monthOverview.monthName} aggregate</span>
        </div>
        <div className="progress-track" style={{ marginTop: '2px' }}>
          <div
            className="progress-fill"
            style={{
              width: `${Math.min(100, monthOverview.monthlyPercentage)}%`,
              backgroundColor: 'var(--primary-mint)',
            }}
          />
        </div>
      </div>

      {/* Best Streak */}
      <div className="stat-card">
        <div className="stat-card-top">
          <span className="stat-label">Top Current Streak</span>
          <div className="stat-icon-wrapper" style={{ color: 'var(--accent-amber)' }}>
            <Flame size={16} />
          </div>
        </div>
        <div className="stat-content">
          <div className="stat-value-row">
            <span className="stat-value">{highestStreak}</span>
            <span className="stat-subtext">days</span>
          </div>
          <span className="stat-subtext">
            {highestStreak > 0 ? 'Active daily momentum' : 'Complete a habit to start'}
          </span>
        </div>
      </div>

      {/* Active Habits */}
      <div className="stat-card">
        <div className="stat-card-top">
          <span className="stat-label">Active Habits</span>
          <div className="stat-icon-wrapper" style={{ color: 'var(--text-secondary)' }}>
            <Calendar size={16} />
          </div>
        </div>
        <div className="stat-content">
          <div className="stat-value-row">
            <span className="stat-value">{activeCount}</span>
            <span className="stat-subtext">{activeCount === 1 ? 'habit' : 'habits'}</span>
          </div>
          <span className="stat-subtext">Tracked in your routine</span>
        </div>
      </div>
    </div>
  );
};
