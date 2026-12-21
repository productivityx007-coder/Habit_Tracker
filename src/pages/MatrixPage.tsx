import React from 'react';
import { Link } from 'react-router-dom';
import { SlidersHorizontal } from 'lucide-react';
import { HabitMatrix } from '../components/matrix/HabitMatrix';
import { PageHeader } from '../components/common/PageHeader';

export const MatrixPage: React.FC = () => {
  return (
    <div className="matrix-page-root" style={{ display: 'flex', flexDirection: 'column', gap: '18px' }}>
      <PageHeader
        title="Habit Matrix"
        description="Monthly grid view with daily check-ins, targets, and weekly progress rollups."
        actions={
          <Link to="/habits" className="btn btn-secondary">
            <SlidersHorizontal size={15} />
            <span>Manage Habits</span>
          </Link>
        }
      />

      <HabitMatrix />
    </div>
  );
};
