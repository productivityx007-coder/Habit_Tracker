import React from 'react';
import { useHabits } from '../../context/HabitContext';
import { BotanicalGrowthRing } from '../common/BotanicalGrowthRing';

export const SummaryCards: React.FC = () => {
  const { todayStats, monthOverview, habits } = useHabits();

  const highestStreak = Object.values(monthOverview.habitStats).reduce(
    (max, s) => Math.max(max, s.currentStreak),
    0
  );

  const activeCount = habits.filter((h) => !h.archived).length;

  const headline =
    todayStats.totalScheduled === 0
      ? 'Quiet day ahead'
      : todayStats.remaining === 0
        ? 'Today’s practice complete'
        : `${todayStats.remaining} ${todayStats.remaining === 1 ? 'habit' : 'habits'} left today`;

  const subnote =
    todayStats.totalScheduled === 0
      ? 'Add a habit or adjust your schedule to build daily momentum.'
      : `${todayStats.completedToday} of ${todayStats.totalScheduled} scheduled check-ins recorded for ${monthOverview.monthName}.`;

  return (
    <section className="editorial-masthead" aria-label="Daily overview">
      <div className="editorial-masthead-lead">
        <BotanicalGrowthRing percentage={todayStats.percentage} size={122} strokeWidth={7} label="today" />

        <div className="editorial-masthead-copy">
          <h2 className="editorial-masthead-heading">{headline}</h2>
          <p className="editorial-masthead-note">{subnote}</p>
        </div>
      </div>

      <div className="editorial-ledger-grid">
        <div className="editorial-ledger-cell">
          <span className="editorial-ledger-label">Monthly Rate</span>
          <span className="editorial-ledger-figure">{monthOverview.monthlyPercentage}%</span>
          <span className="editorial-ledger-sub tabular-nums">
            {monthOverview.totalCompleted}/{monthOverview.totalGoal} done
          </span>
        </div>

        <div className="editorial-ledger-cell">
          <span className="editorial-ledger-label">Top Streak</span>
          <span className="editorial-ledger-figure">{highestStreak}d</span>
          <span className="editorial-ledger-sub">
            {highestStreak > 0 ? 'Active streak' : 'Ready to start'}
          </span>
        </div>

        <div className="editorial-ledger-cell">
          <span className="editorial-ledger-label">Active Routine</span>
          <span className="editorial-ledger-figure">{activeCount}</span>
          <span className="editorial-ledger-sub">{activeCount === 1 ? 'habit tracked' : 'habits tracked'}</span>
        </div>
      </div>
    </section>
  );
};
