import React from 'react';
import {
  X,
  Shield,
  Calendar,
  Flame,
  CheckCircle2,
  Activity,
  UserMinus,
  Lock,
} from 'lucide-react';
import { UserAvatar } from '../common/UserAvatar';
import type { FriendViewProfile } from '../../types/friend';

interface FriendProfileModalProps {
  isOpen: boolean;
  onClose: () => void;
  profile: FriendViewProfile | null;
  onRemoveFriend?: (friendUid: string) => void;
}

export const FriendProfileModal: React.FC<FriendProfileModalProps> = ({
  isOpen,
  onClose,
  profile,
  onRemoveFriend,
}) => {
  if (!isOpen || !profile) return null;

  const formatDate = (dateStr?: string) => {
    if (!dateStr) return 'Recently';
    try {
      return new Date(dateStr).toLocaleDateString(undefined, {
        month: 'short',
        year: 'numeric',
      });
    } catch {
      return 'Recently';
    }
  };

  return (
    <div className="modal-overlay" onClick={onClose} role="dialog" aria-modal="true">
      <div
        className="modal-content animate-scale-up"
        style={{ maxWidth: '440px' }}
        onClick={(e) => e.stopPropagation()}
      >
        <div className="modal-header">
          <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
            <Shield size={16} color="var(--primary)" />
            <h3 style={{ fontSize: '1rem', fontWeight: 600 }}>Friend Profile</h3>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="icon-btn"
            style={{ width: '32px', height: '32px' }}
            aria-label="Close dialog"
          >
            <X size={16} />
          </button>
        </div>

        <div className="modal-body" style={{ gap: '18px' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '14px' }}>
            <UserAvatar
              photoURL={profile.photoURL}
              displayName={profile.displayName}
              style={{
                width: '60px',
                height: '60px',
                borderRadius: '50%',
                border: '1px solid var(--border-strong)',
                objectFit: 'cover',
              }}
            />
            <div style={{ display: 'flex', flexDirection: 'column', gap: '4px' }}>
              <h4 style={{ fontSize: '1.1rem', fontWeight: 600 }}>{profile.displayName}</h4>
              <div style={{ display: 'flex', alignItems: 'center', gap: '8px', flexWrap: 'wrap' }}>
                <span className="badge badge-emerald">Friend</span>
                <span style={{ fontSize: '0.74rem', color: 'var(--text-muted)', display: 'inline-flex', alignItems: 'center', gap: '4px' }}>
                  <Calendar size={12} /> Joined {formatDate(profile.memberSince)}
                </span>
              </div>
            </div>
          </div>

          {profile.allowFriendsToSeeProgress && profile.stats ? (
            <div style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
              <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
                <p style={{ fontSize: '0.8rem', fontWeight: 600, color: 'var(--text-secondary)' }}>
                  Progress Summary
                </p>
                <span className="badge badge-emerald" style={{ fontSize: '0.68rem' }}>
                  Sharing Enabled
                </span>
              </div>

              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: '8px' }}>
                <div style={{ padding: '12px 10px', borderRadius: 'var(--radius-md)', backgroundColor: 'var(--bg-secondary)', textAlign: 'center', border: '1px solid var(--border-subtle)' }}>
                  <Activity size={15} color="var(--text-secondary)" style={{ margin: '0 auto 4px' }} />
                  <p className="tabular-nums" style={{ fontSize: '1.05rem', fontWeight: 600 }}>{profile.stats.activeHabitCount}</p>
                  <p style={{ fontSize: '0.7rem', color: 'var(--text-muted)' }}>Active Goals</p>
                </div>

                <div style={{ padding: '12px 10px', borderRadius: 'var(--radius-md)', backgroundColor: 'var(--bg-secondary)', textAlign: 'center', border: '1px solid var(--border-subtle)' }}>
                  <Flame size={15} color="var(--primary)" style={{ margin: '0 auto 4px' }} />
                  <p className="tabular-nums" style={{ fontFamily: 'var(--font-display)', fontSize: '1.2rem', fontWeight: 500 }}>{profile.stats.bestStreak}d</p>
                  <p style={{ fontSize: '0.7rem', color: 'var(--text-muted)' }}>Best Streak</p>
                </div>

                <div style={{ padding: '12px 10px', borderRadius: 'var(--radius-md)', backgroundColor: 'var(--bg-secondary)', textAlign: 'center', border: '1px solid var(--border-subtle)' }}>
                  <CheckCircle2 size={15} color="var(--primary)" style={{ margin: '0 auto 4px' }} />
                  <p className="tabular-nums" style={{ fontSize: '1.05rem', fontWeight: 600 }}>{profile.stats.completionRate}%</p>
                  <p style={{ fontSize: '0.7rem', color: 'var(--text-muted)' }}>Completion</p>
                </div>
              </div>

              <p style={{ fontSize: '0.74rem', color: 'var(--text-muted)', lineHeight: 1.45 }}>
                Individual habit names, notes, and completion logs remain strictly private to each user.
              </p>
            </div>
          ) : (
            <div className="habit-row-item" style={{ justifyContent: 'flex-start' }}>
              <Lock size={18} color="var(--text-muted)" style={{ flexShrink: 0 }} />
              <div>
                <p style={{ fontSize: '0.84rem', fontWeight: 600 }}>Progress hidden</p>
                <p style={{ fontSize: '0.76rem', color: 'var(--text-muted)', marginTop: '2px' }}>
                  This user keeps their habit stats and streaks private.
                </p>
              </div>
            </div>
          )}
        </div>

        <div className="modal-footer" style={{ justifyContent: 'space-between' }}>
          {onRemoveFriend ? (
            <button
              type="button"
              onClick={() => {
                onRemoveFriend(profile.uid);
                onClose();
              }}
              className="btn btn-ghost"
              style={{ fontSize: '0.8rem', color: 'var(--error-text)' }}
            >
              <UserMinus size={14} />
              <span>Remove Friend</span>
            </button>
          ) : <div />}

          <button type="button" onClick={onClose} className="btn btn-secondary">
            Close
          </button>
        </div>
      </div>
    </div>
  );
};
