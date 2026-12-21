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

      {/* 4 Metric Summary Cards */}
      <SummaryCards />

      {/* Primary Action: Today's Focus Checklist */}
      <TodayHabitsList onOpenAddHabit={onOpenAddHabit} />

      {/* Visual Analytics Charts Row */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(290px, 1fr))', gap: '16px' }}>
        <div style={{ minWidth: 0 }}>
          <MonthlyTrendChart />
        </div>
        <div style={{ minWidth: 0 }}>
          <MonthlyDonutChart />
        </div>
      </div>

      {/* Top Habits Row */}
      <div>
        <TopHabitsCard />
      </div>
    </div>
  );
};
