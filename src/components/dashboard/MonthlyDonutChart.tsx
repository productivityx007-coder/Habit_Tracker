import React from 'react';
import { ResponsiveContainer, PieChart, Pie, Cell, Tooltip } from 'recharts';
import { useHabits } from '../../context/HabitContext';

export const MonthlyDonutChart: React.FC = () => {
  const { monthOverview } = useHabits();

  const completed = monthOverview.totalCompleted;
  const left = monthOverview.totalLeft;
  const percentage = monthOverview.monthlyPercentage;

  const data = [
    { name: 'Completed', value: completed, color: 'var(--primary)' },
    { name: 'Remaining', value: left, color: 'var(--bg-secondary)' },
  ];

  return (
    <div className="card" style={{ height: '100%', display: 'flex', flexDirection: 'column' }}>
      <div className="card-header">
        <div>
          <h2 className="card-title">Monthly Completion</h2>
          <span className="card-subtitle">{monthOverview.monthName}</span>
        </div>
      </div>
      <div
        className="card-body"
        style={{
          flex: 1,
          display: 'flex',
          flexDirection: 'column',
          alignItems: 'center',
          justifyContent: 'center',
          position: 'relative',
          minHeight: '250px',
          padding: '16px 20px',
        }}
      >
        <div style={{ width: '100%', height: '170px', position: 'relative' }}>
          <ResponsiveContainer width="100%" height="100%">
            <PieChart>
              <Pie
                data={data}
                cx="50%"
                cy="50%"
                innerRadius={54}
                outerRadius={72}
                paddingAngle={3}
                stroke="none"
                dataKey="value"
                startAngle={90}
                endAngle={-270}
              >
                {data.map((entry, index) => (
                  <Cell key={`cell-${index}`} fill={entry.color} />
                ))}
              </Pie>
              <Tooltip
                formatter={(val: any, name: any) => [`${val} check-ins`, name]}
                contentStyle={{
                  backgroundColor: 'var(--bg-sidebar)',
                  borderColor: 'var(--border-strong)',
                  borderRadius: '8px',
                  fontSize: '0.8rem',
                  color: 'var(--text-primary)',
                }}
              />
            </PieChart>
          </ResponsiveContainer>

          <div
            style={{
              position: 'absolute',
              top: '50%',
              left: '50%',
              transform: 'translate(-50%, -50%)',
              textAlign: 'center',
              pointerEvents: 'none',
            }}
          >
            <span className="tabular-nums" style={{ fontSize: '1.5rem', fontWeight: 600, color: 'var(--text-primary)', lineHeight: 1 }}>
              {percentage}%
            </span>
            <span style={{ display: 'block', fontSize: '0.68rem', color: 'var(--text-muted)', fontWeight: 500, textTransform: 'uppercase', marginTop: '3px', letterSpacing: '0.05em' }}>
              Done
            </span>
          </div>
        </div>

        <div
          style={{
            display: 'grid',
            gridTemplateColumns: '1fr 1fr',
            width: '100%',
            marginTop: '12px',
            borderTop: '1px solid var(--border-divider)',
            paddingTop: '12px',
            gap: '12px',
          }}
        >
          <div style={{ textAlign: 'center' }}>
            <div style={{ display: 'inline-flex', alignItems: 'center', gap: '6px' }}>
              <span style={{ width: '7px', height: '7px', borderRadius: '50%', backgroundColor: 'var(--primary)' }} />
              <span style={{ fontSize: '0.7rem', fontWeight: 600, color: 'var(--text-muted)', letterSpacing: '0.04em' }}>COMPLETED</span>
            </div>
            <p className="tabular-nums" style={{ fontSize: '1.05rem', fontWeight: 600, color: 'var(--text-primary)', marginTop: '2px' }}>
              {completed}
            </p>
          </div>

          <div style={{ textAlign: 'center', borderLeft: '1px solid var(--border-divider)' }}>
            <div style={{ display: 'inline-flex', alignItems: 'center', gap: '6px' }}>
              <span style={{ width: '7px', height: '7px', borderRadius: '50%', backgroundColor: 'var(--text-muted)' }} />
              <span style={{ fontSize: '0.7rem', fontWeight: 600, color: 'var(--text-muted)', letterSpacing: '0.04em' }}>REMAINING</span>
            </div>
            <p className="tabular-nums" style={{ fontSize: '1.05rem', fontWeight: 600, color: 'var(--text-primary)', marginTop: '2px' }}>
              {left}
            </p>
          </div>
        </div>
      </div>
    </div>
  );
};
