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
  productivity: '#609966',
  health: '#9DC08B',
  fitness: '#40513B',
  study: '#75A578',
  mindfulness: '#527B58',
  finance: '#88B07B',
  personal: '#354831',
};

export const AnalyticsPage: React.FC = () => {
  const { habits, completions, monthOverview } = useHabits();
  const activeHabits = habits.filter((h) => !h.archived);

  // 1. Heatmap: Last 91 days structured into 13 week columns (Mon-Sun rows)
  const last91Days = getLastNDays(91);
  const completionByDate = new Map<string, number>();
  completions.forEach((c) => {
    if (c.completed) {
      completionByDate.set(c.date, (completionByDate.get(c.date) || 0) + 1);
    }
  });

  // Pad leading empty slots so rows strictly correspond to Mon (0) .. Sun (6)
  const firstParsed = last91Days[0] ? parseLocalDate(last91Days[0]) : new Date();
  const leadingPad = (firstParsed.getDay() + 6) % 7;
  const paddedHeatmapDays: (string | null)[] = [
    ...Array.from({ length: leadingPad }, () => null),
    ...last91Days,
  ];
  const heatmapWeeks: (string | null)[][] = [];
  for (let i = 0; i < paddedHeatmapDays.length; i += 7) {
    const slice = paddedHeatmapDays.slice(i, i + 7);
    while (slice.length < 7) slice.push(null);
    heatmapWeeks.push(slice);
  }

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
      color: CATEGORY_COLORS[cat] || '#609966',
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
  const activeDaysLast91 = last91Days.filter((d) => (completionByDate.get(d) || 0) > 0).length;
  const totalCheckInsLast91 = last91Days.reduce((sum, d) => sum + (completionByDate.get(d) || 0), 0);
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

      {/* Botanical Ruled Metric Strip */}
      <section className="editorial-stat-band" aria-label="Analytics summary">
        <div className="editorial-stat-item">
          <span className="editorial-ledger-label" style={{ display: 'inline-flex', alignItems: 'center', gap: '6px' }}>
            <CheckCircle2 size={14} color="var(--primary)" />
            <span>Total Check-ins</span>
          </span>
          <span className="editorial-ledger-figure">{totalCompletedAllTime}</span>
          <span className="editorial-ledger-sub">All-time completions</span>
        </div>

        <div className="editorial-stat-item">
          <span className="editorial-ledger-label" style={{ display: 'inline-flex', alignItems: 'center', gap: '6px' }}>
            <Flame size={14} color="var(--primary)" />
            <span>Best Streak</span>
          </span>
          <span className="editorial-ledger-figure">{bestStreakAllTime}d</span>
          <span className="editorial-ledger-sub">Longest recorded run</span>
        </div>

        <div className="editorial-stat-item">
          <span className="editorial-ledger-label" style={{ display: 'inline-flex', alignItems: 'center', gap: '6px' }}>
            <Trophy size={14} color="var(--primary)" />
            <span>Strongest Day</span>
          </span>
          <span className="editorial-ledger-figure">{topWeekday}</span>
          <span className="editorial-ledger-sub">Highest weekday rate</span>
        </div>

        <div className="editorial-stat-item">
          <span className="editorial-ledger-label" style={{ display: 'inline-flex', alignItems: 'center', gap: '6px' }}>
            <Calendar size={14} color="var(--primary)" />
            <span>Monthly Rate</span>
          </span>
          <span className="editorial-ledger-figure">{monthOverview.monthlyPercentage}%</span>
          <span className="editorial-ledger-sub">{monthOverview.monthName}</span>
        </div>
      </section>

      {/* Row 1: 90-Day Heatmap + Category Breakdown */}
      <div className="analytics-grid-2">
        <div className="card" style={{ display: 'flex', flexDirection: 'column', height: '100%' }}>
          <div className="card-header">
            <div>
              <h2 className="card-title">90-Day Consistency Heatmap</h2>
              <span className="card-subtitle">Daily check-ins by weekday over 13 weeks</span>
            </div>
            <div style={{ display: 'flex', alignItems: 'center', gap: '5px', fontSize: '0.72rem', color: 'var(--text-muted)' }}>
              <span>Less</span>
              <span style={{ width: '10px', height: '10px', borderRadius: '2px', backgroundColor: 'var(--bg-primary)', border: '1px solid var(--border-subtle)' }} />
              <span style={{ width: '10px', height: '10px', borderRadius: '2px', backgroundColor: 'rgba(157, 192, 139, 0.42)' }} />
              <span style={{ width: '10px', height: '10px', borderRadius: '2px', backgroundColor: '#9DC08B' }} />
              <span style={{ width: '10px', height: '10px', borderRadius: '2px', backgroundColor: '#609966' }} />
              <span style={{ width: '10px', height: '10px', borderRadius: '2px', backgroundColor: '#40513B' }} />
              <span>More</span>
            </div>
          </div>
          <div className="card-body" style={{ flex: 1, display: 'flex', flexDirection: 'column', justifyContent: 'space-between', gap: '16px' }}>
            <div className="heatmap-scroll-wrap">
              <div
                className="heatmap-week-columns"
                style={{ gridTemplateColumns: `32px repeat(${heatmapWeeks.length}, minmax(14px, 1fr))`, width: '100%' }}
              >
                <div className="heatmap-weekday-col">
                  <span>Mon</span>
                  <span />
                  <span>Wed</span>
                  <span />
                  <span>Fri</span>
                  <span />
                  <span>Sun</span>
                </div>

                {heatmapWeeks.map((week, wIdx) => (
                  <div key={wIdx} className="heatmap-week-col">
                    {week.map((dateStr, dIdx) => {
                      if (!dateStr) {
                        return <div key={`pad-${wIdx}-${dIdx}`} style={{ width: '14px', height: '14px' }} />;
                      }
                      const count = completionByDate.get(dateStr) || 0;
                      let bg = 'var(--bg-primary)';
                      let border = '1px solid var(--border-subtle)';
                      if (count >= 7) {
                        bg = '#40513B';
                        border = '1px solid #40513B';
                      } else if (count >= 5) {
                        bg = '#609966';
                        border = '1px solid #609966';
                      } else if (count >= 3) {
                        bg = '#9DC08B';
                        border = '1px solid #9DC08B';
                      } else if (count >= 1) {
                        bg = 'rgba(157, 192, 139, 0.42)';
                        border = '1px solid rgba(157, 192, 139, 0.55)';
                      }

                      return (
                        <div
                          key={dateStr}
                          className="heatmap-cell"
                          style={{ backgroundColor: bg, border }}
                          title={`${dateStr}: ${count} ${count === 1 ? 'habit' : 'habits'} completed`}
                        />
                      );
                    })}
                  </div>
                ))}
              </div>
            </div>

            <div
              style={{
                display: 'grid',
                gridTemplateColumns: 'repeat(3, minmax(0, 1fr))',
                gap: '12px',
                borderTop: '1px solid var(--border-divider)',
                paddingTop: '12px',
              }}
            >
              <div>
                <p style={{ fontSize: '0.72rem', color: 'var(--text-muted)' }}>Active Days</p>
                <p className="tabular-nums" style={{ fontFamily: 'var(--font-mono)', fontSize: '0.95rem', fontWeight: 600 }}>
                  {activeDaysLast91}/91
                </p>
              </div>
              <div>
                <p style={{ fontSize: '0.72rem', color: 'var(--text-muted)' }}>91-Day Check-ins</p>
                <p className="tabular-nums" style={{ fontFamily: 'var(--font-mono)', fontSize: '0.95rem', fontWeight: 600 }}>
                  {totalCheckInsLast91}
                </p>
              </div>
              <div>
                <p style={{ fontSize: '0.72rem', color: 'var(--text-muted)' }}>Daily Avg</p>
                <p className="tabular-nums" style={{ fontFamily: 'var(--font-mono)', fontSize: '0.95rem', fontWeight: 600 }}>
                  {(totalCheckInsLast91 / 91).toFixed(1)}
                </p>
              </div>
            </div>
          </div>
        </div>

        <div className="card" style={{ display: 'flex', flexDirection: 'column', height: '100%' }}>
          <div className="card-header">
            <div>
              <h2 className="card-title">Category Breakdown</h2>
              <span className="card-subtitle">Completions by focus area</span>
            </div>
          </div>
          <div className="card-body" style={{ flex: 1, minHeight: '240px', display: 'flex', flexDirection: 'column', justifyContent: 'center' }}>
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
                        animationDuration={520}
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

      {/* Row 2: Weekday Consistency + Habit Comparison */}
      <div className="analytics-grid-2">
        <div className="card" style={{ display: 'flex', flexDirection: 'column', height: '100%' }}>
          <div className="card-header">
            <div>
              <h2 className="card-title">Weekday Consistency</h2>
              <span className="card-subtitle">Average completion rate by day</span>
            </div>
          </div>
          <div className="card-body" style={{ flex: 1, minHeight: '250px', padding: '16px' }}>
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={weekdayTotals} margin={{ top: 8, right: 8, left: -22, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="var(--border-divider)" />
                <XAxis dataKey="weekday" stroke="var(--text-muted)" fontSize={11} tickLine={false} axisLine={{ stroke: 'var(--border-subtle)' }} />
                <YAxis domain={[0, 100]} stroke="var(--text-muted)" fontSize={11} tickFormatter={(v) => `${v}%`} tickLine={false} axisLine={false} />
                <Tooltip formatter={(val: any) => [`${val}%`, 'Completion Rate']} contentStyle={tooltipStyle} cursor={{ fill: 'var(--sage-tint)' }} />
                <Bar dataKey="rate" fill="var(--primary)" radius={[4, 4, 0, 0]} maxBarSize={36} animationDuration={520} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="card" style={{ display: 'flex', flexDirection: 'column', height: '100%' }}>
          <div className="card-header">
            <div>
              <h2 className="card-title">Habit Comparison</h2>
              <span className="card-subtitle">{monthOverview.monthName} completion rate per habit</span>
            </div>
          </div>
          <div className="card-body" style={{ flex: 1, minHeight: Math.max(250, habitComparisonData.length * 32 + 32) }}>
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
                  <Tooltip formatter={(val: any) => [`${val}%`, 'Completed']} contentStyle={tooltipStyle} cursor={{ fill: 'var(--sage-tint)' }} />
                  <Bar dataKey="percentage" fill="var(--primary)" radius={[0, 4, 4, 0]} maxBarSize={20} animationDuration={520} />
                </BarChart>
              </ResponsiveContainer>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};
