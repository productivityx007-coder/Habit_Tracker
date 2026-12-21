import React from 'react';
import {
  ResponsiveContainer,
  AreaChart,
  Area,
  XAxis,
  YAxis,
  Tooltip,
  CartesianGrid,
} from 'recharts';
import { useHabits } from '../../context/HabitContext';

const TrendTooltip = ({ active, payload }: any) => {
  if (active && payload && payload.length) {
    const data = payload[0].payload;
    return (
      <div
        style={{
          backgroundColor: 'var(--bg-sidebar)',
          border: '1px solid var(--border-strong)',
          borderRadius: 'var(--radius-sm)',
          padding: '10px 12px',
          boxShadow: 'var(--shadow-md)',
          fontSize: '0.8rem',
        }}
      >
        <p style={{ fontWeight: 600, color: 'var(--text-primary)', marginBottom: '2px' }}>
          Day {data.day} · {data.weekday}
        </p>
        <p className="tabular-nums" style={{ color: 'var(--primary)', fontWeight: 600 }}>
          {data.percentage}% completed
        </p>
        <p className="tabular-nums" style={{ color: 'var(--text-muted)', fontSize: '0.74rem' }}>
          {data.completed} of {data.goal} habits
        </p>
      </div>
    );
  }
  return null;
};

export const MonthlyTrendChart: React.FC = () => {
  const { monthOverview } = useHabits();

  const chartData = monthOverview.allDays.map((d) => ({
    day: d.dayNumber,
    date: d.date,
    weekday: d.weekday,
    percentage: d.percentage,
    completed: d.completedCount,
    goal: d.goalCount,
  }));

  return (
    <div className="card" style={{ height: '100%' }}>
      <div className="card-header">
        <div>
          <h2 className="card-title">Daily Progress Trend</h2>
          <span className="card-subtitle">{monthOverview.monthName} completion trajectory</span>
        </div>
      </div>
      <div className="card-body" style={{ height: '270px', padding: '16px 16px 12px' }}>
        <ResponsiveContainer width="100%" height="100%">
          <AreaChart data={chartData} margin={{ top: 8, right: 8, left: -22, bottom: 0 }}>
            <defs>
              <linearGradient id="progressGrad" x1="0" y1="0" x2="0" y2="1">
                <stop offset="5%" stopColor="var(--primary)" stopOpacity={0.22} />
                <stop offset="95%" stopColor="var(--primary)" stopOpacity={0.0} />
              </linearGradient>
            </defs>
            <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="var(--border-divider)" />
            <XAxis
              dataKey="day"
              stroke="var(--text-muted)"
              fontSize={11}
              tickLine={false}
              axisLine={{ stroke: 'var(--border-subtle)' }}
            />
            <YAxis
              domain={[0, 100]}
              stroke="var(--text-muted)"
              fontSize={11}
              tickFormatter={(v) => `${v}%`}
              tickLine={false}
              axisLine={false}
            />
            <Tooltip content={<TrendTooltip />} />
            <Area
              type="monotone"
              dataKey="percentage"
              stroke="var(--primary)"
              strokeWidth={2}
              fillOpacity={1}
              fill="url(#progressGrad)"
              dot={false}
              activeDot={{ r: 5, fill: 'var(--primary)', stroke: 'var(--bg-surface)', strokeWidth: 2 }}
            />
          </AreaChart>
        </ResponsiveContainer>
      </div>
    </div>
  );
};
