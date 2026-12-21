import React from 'react';
import { Link } from 'react-router-dom';
import { Compass } from 'lucide-react';
import { EmptyState } from '../components/common/EmptyState';

export const NotFoundPage: React.FC = () => {
  return (
    <div style={{ minHeight: '75vh', display: 'flex', alignItems: 'center', justifyContent: 'center', padding: '24px' }}>
      <div style={{ width: '100%', maxWidth: '440px' }}>
        <EmptyState
          icon={<Compass size={22} />}
          title="404 — Page not found"
          description="The page you are looking for doesn't exist or has moved."
          action={
            <Link to="/dashboard" className="btn btn-primary">
              Return to Dashboard
            </Link>
          }
        />
      </div>
    </div>
  );
};
