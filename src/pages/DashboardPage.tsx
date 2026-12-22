import React from 'react';
import { Link, useOutletContext } from 'react-router-dom';
import { Table2, BarChart3 } from 'lucide-react';
import { PageHeader } from '../components/common/PageHeader';
import { SummaryCards } from '../components/dashboard/SummaryCards';
import { TodayHabitsList } from '../components/dashboard/TodayHabitsList';
import { MonthlyTrendChart } from '../components/dashboard/MonthlyTrendChart';
import { MonthlyDonutChart } from '../components/dashboard/MonthlyDonutChart';
import { TopHabitsCard } from '../components/dashboard/TopHabitsCard';
import { useHabits } from '../context/HabitContext';

export const DashboardPage: React.FC = () => {
  const { onOpenAddHabit } = useOutletContext<{ onOpenAddHabit: () => void }>();
  const { monthOverview, todayStats } = useHabits();

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '20px' }}>
      <PageHeader
        title="Dashboard"
        description={`${monthOverview.monthName} overview and daily execution checklist.`}
        meta={
          todayStats.totalScheduled > 0 ? (
            <span className={`badge ${todayStats.remaining === 0 ? 'badge-emerald' : 'badge-neutral'} tabular-nums`}>
              {todayStats.completedToday}/{todayStats.totalScheduled} completed today
            </span>
          ) : undefined
        }
        actions={
          <>
            <Link to="/analytics" className="btn btn-secondary">
              <BarChart3 size={15} />
              <span>Analytics</span>
            </Link>
            <Link to="/matrix" className="btn btn-secondary">
              <Table2 size={15} />
              <span>Open Matrix</span>
            </Link>
          </>
        }
      />

      {/* Botanical Editorial Masthead */}
      <SummaryCards />

      {/* Row 1: Primary Daily Practice + Monthly Completion */}
      <div className="dashboard-workspace">
        <div style={{ minWidth: 0 }}>
          <TodayHabitsList onOpenAddHabit={onOpenAddHabit} />
        </div>
        <div style={{ minWidth: 0, height: '100%' }}>
          <MonthlyDonutChart />
        </div>
      </div>

      {/* Row 2: Daily Progress Trend + Steady Habits Ranking */}
      <div className="dashboard-workspace">
        <div style={{ minWidth: 0, height: '100%' }}>
          <MonthlyTrendChart />
        </div>
        <div style={{ minWidth: 0 }}>
          <TopHabitsCard />
        </div>
      </div>
    </div>
  );
};
