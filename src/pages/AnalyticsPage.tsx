import React from 'react';
import {
  ResponsiveContainer,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip,
  CartesianGrid,
  PieChart,
  Pie,
  Cell,
} from 'recharts';
import { Flame, Trophy, Calendar, CheckCircle2 } from 'lucide-react';
import { useHabits } from '../context/HabitContext';
import { getLastNDays, parseLocalDate } from '../utils/dateUtils';
import { PageHeader } from '../components/common/PageHeader';

const CATEGORY_COLORS: Record<string, string> = {
  productivity: '#65D69A',
  health: '#A0E8BE',
  fitness: '#7CA9D6',
  study: '#F0B45B',
  mindfulness: '#A79BF2',
  finance: '#4FB8A9',
  personal: '#E58A9B',
};

export const AnalyticsPage: React.FC = () => {
  const { habits, completions, monthOverview } = useHabits();
  const activeHabits = habits.filter((h) => !h.archived);

  // 1. Heatmap: Last 90 days
  const last90Days = getLastNDays(90);
  const completionByDate = new Map<string, number>();
  completions.forEach((c) => {
    if (c.completed) {
      completionByDate.set(c.date, (completionByDate.get(c.date) || 0) + 1);
    }
  });

  // 2. Weekday Consistency (Sun to Sat)
  const weekdayTotals = [0, 1, 2, 3, 4, 5, 6].map((dayIdx) => {
    const daysOfType = monthOverview.allDays.filter((d) => {
      const parsed = parseLocalDate(d.date);
      return parsed.getDay() === dayIdx;
    });
    const completed = daysOfType.reduce((acc, d) => acc + d.completedCount, 0);
    const goals = daysOfType.reduce((acc, d) => acc + d.goalCount, 0);
    const rate = goals > 0 ? Math.round((completed / goals) * 100) : 0;
    const names = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
    return { weekday: names[dayIdx], rate, completed, goals };
  });

  // 3. Category Breakdown
  const categoryStats: Record<string, number> = {};
  activeHabits.forEach((h) => {
    const stats = monthOverview.habitStats[h.id];
    categoryStats[h.category] = (categoryStats[h.category] || 0) + (stats?.completedCount || 0);
  });

  const categoryChartData = Object.entries(categoryStats)
    .filter(([, count]) => count > 0)
    .map(([cat, count]) => ({
      name: cat.charAt(0).toUpperCase() + cat.slice(1),
      value: count,
      color: CATEGORY_COLORS[cat] || '#65D69A',
    }));

  // 4. Habit comparison data
  const habitComparisonData = activeHabits.map((h) => {
    const s = monthOverview.habitStats[h.id] || { completedCount: 0, percentage: 0 };
    return {
      name: h.name.length > 15 ? h.name.substring(0, 14) + '…' : h.name,
      percentage: s.percentage,
    };
  });

  const totalCompletedAllTime = completions.filter((c) => c.completed).length;
  const bestStreakAllTime = Math.max(
    ...Object.values(monthOverview.habitStats).map((s) => s.bestStreak),
    0
  );
  const topWeekday = [...weekdayTotals].sort((a, b) => b.rate - a.rate)[0]?.weekday || 'Mon';

  const tooltipStyle = {
    backgroundColor: 'var(--bg-sidebar)',
    borderColor: 'var(--border-strong)',
    borderRadius: '8px',
    fontSize: '0.8rem',
    color: 'var(--text-primary)',
  };

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '20px' }}>
      <PageHeader
        title="Analytics"
        description="Consistency trends, weekday performance, and completion breakdown."
        meta={
          <span className="badge badge-neutral">
            {monthOverview.monthName}
          </span>
        }
      />

      {/* High-level stats */}
      <div className="stats-grid">
        <div className="stat-card">
          <div className="stat-card-top">
            <span className="stat-label">Total Check-ins</span>
            <div className="stat-icon-wrapper" style={{ color: 'var(--primary)' }}>
              <CheckCircle2 size={16} />
            </div>
          </div>
          <div className="stat-content">
            <span className="stat-value">{totalCompletedAllTime}</span>
            <span className="stat-subtext">All-time completions</span>
          </div>
        </div>

        <div className="stat-card">
          <div className="stat-card-top">
            <span className="stat-label">Best Streak</span>
            <div className="stat-icon-wrapper" style={{ color: 'var(--accent-amber)' }}>
              <Flame size={16} />
            </div>
          </div>
          <div className="stat-content">
            <div className="stat-value-row">
              <span className="stat-value">{bestStreakAllTime}</span>
              <span className="stat-subtext">days</span>
            </div>
            <span className="stat-subtext">Longest active run</span>
          </div>
        </div>

        <div className="stat-card">
          <div className="stat-card-top">
            <span className="stat-label">Strongest Day</span>
            <div className="stat-icon-wrapper" style={{ color: 'var(--primary-mint)' }}>
              <Trophy size={16} />
            </div>
          </div>
          <div className="stat-content">
            <span className="stat-value">{topWeekday}</span>
            <span className="stat-subtext">Highest weekday rate</span>
          </div>
        </div>

        <div className="stat-card">
          <div className="stat-card-top">
            <span className="stat-label">Monthly Rate</span>
            <div className="stat-icon-wrapper" style={{ color: 'var(--text-secondary)' }}>
              <Calendar size={16} />
            </div>
          </div>
          <div className="stat-content">
            <span className="stat-value">{monthOverview.monthlyPercentage}%</span>
            <span className="stat-subtext">{monthOverview.monthName}</span>
          </div>
        </div>
      </div>

      {/* Activity Heatmap (Last 90 Days) */}
      <div className="card">
        <div className="card-header">
          <div>
            <h2 className="card-title">90-Day Consistency Heatmap</h2>
            <span className="card-subtitle">Daily check-in volume over the past 90 days</span>
          </div>
        </div>
        <div className="card-body" style={{ overflowX: 'auto' }}>
          <div style={{ display: 'inline-flex', flexDirection: 'column', gap: '10px', minWidth: '100%' }}>
            <div style={{ display: 'flex', flexWrap: 'wrap', gap: '4px' }}>
              {last90Days.map((dateStr) => {
                const count = completionByDate.get(dateStr) || 0;
                let bg = 'var(--bg-secondary)';
                let border = '1px solid var(--border-divider)';
                if (count >= 7) {
                  bg = 'var(--primary)';
                  border = '1px solid var(--primary)';
                } else if (count >= 5) {
                  bg = 'rgba(101, 214, 154, 0.72)';
                  border = '1px solid rgba(101, 214, 154, 0.72)';
                } else if (count >= 3) {
                  bg = 'rgba(101, 214, 154, 0.44)';
                  border = '1px solid rgba(101, 214, 154, 0.44)';
                } else if (count >= 1) {
                  bg = 'rgba(101, 214, 154, 0.2)';
                  border = '1px solid rgba(101, 214, 154, 0.25)';
                }

                return (
                  <div
                    key={dateStr}
                    style={{
                      width: '13px',
                      height: '13px',
                      borderRadius: '3px',
                      backgroundColor: bg,
                      border,
                    }}
                    title={`${dateStr}: ${count} ${count === 1 ? 'habit' : 'habits'} completed`}
                  />
                );
              })}
            </div>
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'flex-end', gap: '6px', fontSize: '0.72rem', color: 'var(--text-muted)' }}>
              <span>Less</span>
              <span style={{ width: '10px', height: '10px', borderRadius: '2px', backgroundColor: 'var(--bg-secondary)', border: '1px solid var(--border-divider)' }} />
              <span style={{ width: '10px', height: '10px', borderRadius: '2px', backgroundColor: 'rgba(101, 214, 154, 0.2)' }} />
              <span style={{ width: '10px', height: '10px', borderRadius: '2px', backgroundColor: 'rgba(101, 214, 154, 0.44)' }} />
              <span style={{ width: '10px', height: '10px', borderRadius: '2px', backgroundColor: 'var(--primary)' }} />
              <span>More</span>
            </div>
          </div>
        </div>
      </div>

      {/* Weekday Consistency & Category Distribution */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(290px, 1fr))', gap: '16px' }}>
        <div className="card">
          <div className="card-header">
            <div>
              <h2 className="card-title">Weekday Consistency</h2>
              <span className="card-subtitle">Average completion rate by day</span>
            </div>
          </div>
          <div className="card-body" style={{ height: '250px', padding: '16px' }}>
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={weekdayTotals} margin={{ top: 8, right: 8, left: -22, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="var(--border-divider)" />
                <XAxis dataKey="weekday" stroke="var(--text-muted)" fontSize={11} tickLine={false} axisLine={{ stroke: 'var(--border-subtle)' }} />
                <YAxis domain={[0, 100]} stroke="var(--text-muted)" fontSize={11} tickFormatter={(v) => `${v}%`} tickLine={false} axisLine={false} />
                <Tooltip formatter={(val: any) => [`${val}%`, 'Completion Rate']} contentStyle={tooltipStyle} cursor={{ fill: 'rgba(255, 255, 255, 0.03)' }} />
                <Bar dataKey="rate" fill="var(--primary)" radius={[4, 4, 0, 0]} maxBarSize={36} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="card">
          <div className="card-header">
            <div>
              <h2 className="card-title">Category Breakdown</h2>
              <span className="card-subtitle">Completions by focus area</span>
            </div>
          </div>
          <div className="card-body" style={{ minHeight: '250px', display: 'flex', flexDirection: 'column', justifyContent: 'center' }}>
            {categoryChartData.length === 0 ? (
              <p style={{ color: 'var(--text-muted)', textAlign: 'center', fontSize: '0.85rem' }}>
                Complete habits this month to see category distribution.
              </p>
            ) : (
              <div style={{ display: 'flex', alignItems: 'center', gap: '16px', flexWrap: 'wrap' }}>
                <div style={{ flex: '1 1 180px', height: '190px' }}>
                  <ResponsiveContainer width="100%" height="100%">
                    <PieChart>
                      <Pie
                        data={categoryChartData}
                        cx="50%"
                        cy="50%"
                        outerRadius={76}
                        innerRadius={48}
                        paddingAngle={3}
                        stroke="none"
                        dataKey="value"
                      >
                        {categoryChartData.map((entry, index) => (
                          <Cell key={`cell-${index}`} fill={entry.color} />
                        ))}
                      </Pie>
                      <Tooltip contentStyle={tooltipStyle} />
                    </PieChart>
                  </ResponsiveContainer>
                </div>
                <div style={{ flex: '1 1 130px', display: 'flex', flexDirection: 'column', gap: '8px' }}>
                  {categoryChartData.map((item) => (
                    <div key={item.name} style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', fontSize: '0.8rem' }}>
                      <div style={{ display: 'flex', alignItems: 'center', gap: '7px' }}>
                        <span style={{ width: '8px', height: '8px', borderRadius: '50%', backgroundColor: item.color }} />
                        <span style={{ color: 'var(--text-secondary)' }}>{item.name}</span>
                      </div>
                      <span className="tabular-nums" style={{ fontWeight: 600, color: 'var(--text-primary)', fontFamily: 'var(--font-mono)' }}>
                        {item.value}
                      </span>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Habit Comparison Bar Chart */}
      <div className="card">
        <div className="card-header">
          <div>
            <h2 className="card-title">Habit Comparison</h2>
            <span className="card-subtitle">{monthOverview.monthName} completion rate per habit</span>
          </div>
        </div>
        <div className="card-body" style={{ height: Math.max(240, habitComparisonData.length * 34 + 40) }}>
          {habitComparisonData.length === 0 ? (
            <p style={{ color: 'var(--text-muted)', textAlign: 'center', paddingTop: '60px', fontSize: '0.85rem' }}>
              No active habits to compare yet.
            </p>
          ) : (
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={habitComparisonData} layout="vertical" margin={{ top: 6, right: 24, left: 16, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" horizontal={false} stroke="var(--border-divider)" />
                <XAxis type="number" domain={[0, 100]} stroke="var(--text-muted)" fontSize={11} tickFormatter={(v) => `${v}%`} tickLine={false} />
                <YAxis dataKey="name" type="category" stroke="var(--text-secondary)" fontSize={12} tickLine={false} axisLine={false} width={115} />
                <Tooltip formatter={(val: any) => [`${val}%`, 'Completed']} contentStyle={tooltipStyle} cursor={{ fill: 'rgba(255, 255, 255, 0.03)' }} />
                <Bar dataKey="percentage" fill="var(--primary)" radius={[0, 4, 4, 0]} maxBarSize={20} />
              </BarChart>
            </ResponsiveContainer>
          )}
        </div>
      </div>
    </div>
  );
};
