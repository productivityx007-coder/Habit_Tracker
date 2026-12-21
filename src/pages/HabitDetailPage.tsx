import React, { useState } from 'react';
import { useParams, useNavigate, Link } from 'react-router-dom';
import {
  ArrowLeft,
  Flame,
  Trophy,
  Calendar,
  Edit3,
  Archive,
  Trash2,
  CheckCircle2,
  Clock,
  RotateCcw,
  Check,
} from 'lucide-react';
import { useHabits } from '../context/HabitContext';
import { getLastNDays } from '../utils/dateUtils';
import { AddEditHabitModal } from '../components/habits/AddEditHabitModal';
import { DeleteConfirmModal } from '../components/habits/DeleteConfirmModal';
import { EmptyState } from '../components/common/EmptyState';

export const HabitDetailPage: React.FC = () => {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const {
    habits,
    completions,
    updateHabit,
    deleteHabit,
    archiveHabit,
    unarchiveHabit,
    monthOverview,
  } = useHabits();

  const [isEditOpen, setIsEditOpen] = useState(false);
  const [isDeleteOpen, setIsDeleteOpen] = useState(false);

  const habit = habits.find((h) => h.id === id);

  if (!habit) {
    return (
      <EmptyState
        icon={<Calendar size={22} />}
        title="Habit not found"
        description="The habit you are looking for does not exist or has been deleted."
        action={
          <Link to="/habits" className="btn btn-primary">
            Back to Habits
          </Link>
        }
      />
    );
  }

  const stats = monthOverview.habitStats[habit.id] || {
    completedCount: 0,
    goalCount: habit.goal,
    leftCount: habit.goal,
    percentage: 0,
    currentStreak: 0,
    bestStreak: 0,
  };

  const last30Days = getLastNDays(30);
  const habitCompletionDates = new Set(
    completions.filter((c) => c.habitId === habit.id && c.completed).map((c) => c.date)
  );

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '20px' }}>
      {/* Top back navigation and actions */}
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: '12px' }}>
        <button
          type="button"
          onClick={() => navigate(-1)}
          className="btn btn-ghost"
          style={{ paddingLeft: '8px' }}
        >
          <ArrowLeft size={16} />
          <span>Back</span>
        </button>

        <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
          <button type="button" onClick={() => setIsEditOpen(true)} className="btn btn-secondary">
            <Edit3 size={14} />
            <span>Edit</span>
          </button>

          {habit.archived ? (
            <button
              type="button"
              onClick={async () => {
                await unarchiveHabit(habit.id);
              }}
              className="btn btn-secondary"
              style={{ color: 'var(--primary)' }}
            >
              <RotateCcw size={14} />
              <span>Restore</span>
            </button>
          ) : (
            <button
              type="button"
              onClick={async () => {
                await archiveHabit(habit.id);
              }}
              className="btn btn-secondary"
            >
              <Archive size={14} />
              <span>Archive</span>
            </button>
          )}

          <button type="button" onClick={() => setIsDeleteOpen(true)} className="btn btn-danger">
            <Trash2 size={14} />
            <span>Delete</span>
          </button>
        </div>
      </div>

      {/* Main Habit Header Card */}
      <div className="card" style={{ padding: '24px' }}>
        <div style={{ display: 'flex', alignItems: 'flex-start', gap: '18px', flexWrap: 'wrap' }}>
          <div
            style={{
              width: '56px',
              height: '56px',
              borderRadius: 'var(--radius-md)',
              backgroundColor: 'var(--bg-secondary)',
              border: '1px solid var(--border-subtle)',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              fontSize: '1.75rem',
              flexShrink: 0,
            }}
          >
            {habit.icon}
          </div>

          <div style={{ flex: 1, minWidth: '220px' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '10px', flexWrap: 'wrap' }}>
              <h1 style={{ fontSize: '1.4rem', fontWeight: 600, letterSpacing: '-0.02em' }}>{habit.name}</h1>
              <span className="badge badge-neutral" style={{ textTransform: 'capitalize' }}>
                {habit.category}
              </span>
              {habit.archived && (
                <span className="badge badge-amber">Archived</span>
              )}
            </div>

            {habit.description && (
              <p style={{ color: 'var(--text-secondary)', marginTop: '6px', fontSize: '0.885rem', lineHeight: 1.5 }}>
                {habit.description}
              </p>
            )}

            <div style={{ display: 'flex', flexWrap: 'wrap', gap: '16px', marginTop: '14px', fontSize: '0.8rem', color: 'var(--text-muted)' }}>
              <span style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
                <Calendar size={14} />
                <span>Frequency: <strong style={{ color: 'var(--text-primary)', fontWeight: 500, textTransform: 'capitalize' }}>{habit.frequency}</strong></span>
              </span>
              <span style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
                <CheckCircle2 size={14} />
                <span>Goal: <strong className="tabular-nums" style={{ color: 'var(--text-primary)', fontWeight: 500 }}>{habit.goal} days/month</strong></span>
              </span>
              {habit.reminderEnabled && (
                <span style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
                  <Clock size={14} />
                  <span>Reminder: <strong className="tabular-nums" style={{ color: 'var(--text-primary)', fontWeight: 500 }}>{habit.reminderTime}</strong></span>
                </span>
              )}
            </div>
          </div>
        </div>
      </div>

      {/* Stats Cards */}
      <div className="stats-grid" style={{ gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))' }}>
        <div className="stat-card">
          <div className="stat-card-top">
            <span className="stat-label">Current Streak</span>
            <div className="stat-icon-wrapper" style={{ color: 'var(--accent-amber)' }}>
              <Flame size={16} />
            </div>
          </div>
          <div className="stat-content">
            <div className="stat-value-row">
              <span className="stat-value">{stats.currentStreak}</span>
              <span className="stat-subtext">days</span>
            </div>
            <span className="stat-subtext">Active run</span>
          </div>
        </div>

        <div className="stat-card">
          <div className="stat-card-top">
            <span className="stat-label">Best Streak</span>
            <div className="stat-icon-wrapper" style={{ color: 'var(--primary-mint)' }}>
              <Trophy size={16} />
            </div>
          </div>
          <div className="stat-content">
            <div className="stat-value-row">
              <span className="stat-value">{stats.bestStreak}</span>
              <span className="stat-subtext">days</span>
            </div>
            <span className="stat-subtext">All-time record</span>
          </div>
        </div>

        <div className="stat-card">
          <div className="stat-card-top">
            <span className="stat-label">Monthly Rate</span>
            <div className="stat-icon-wrapper" style={{ color: 'var(--primary)' }}>
              <CheckCircle2 size={16} />
            </div>
          </div>
          <div className="stat-content">
            <span className="stat-value">{stats.percentage}%</span>
            <span className="stat-subtext tabular-nums">{stats.completedCount} of {stats.goalCount} days</span>
          </div>
          <div className="progress-track" style={{ marginTop: '2px' }}>
            <div
              className="progress-fill"
              style={{
                width: `${Math.min(100, stats.percentage)}%`,
                backgroundColor: 'var(--primary)',
              }}
            />
          </div>
        </div>
      </div>

      {/* 30-Day Check-in Log */}
      <div className="card">
        <div className="card-header">
          <div>
            <h2 className="card-title">Last 30 Days</h2>
            <span className="card-subtitle">Daily completion history</span>
          </div>
        </div>
        <div className="card-body">
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(120px, 1fr))', gap: '8px' }}>
            {last30Days.map((d) => {
              const isDone = habitCompletionDates.has(d);
              return (
                <div
                  key={d}
                  className="tabular-nums"
                  style={{
                    padding: '9px 11px',
                    borderRadius: 'var(--radius-sm)',
                    backgroundColor: isDone ? 'rgba(101, 214, 154, 0.08)' : 'var(--bg-secondary)',
                    border: `1px solid ${isDone ? 'rgba(101, 214, 154, 0.28)' : 'var(--border-subtle)'}`,
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'space-between',
                  }}
                >
                  <span style={{ fontSize: '0.78rem', fontWeight: 500, fontFamily: 'var(--font-mono)', color: isDone ? 'var(--text-primary)' : 'var(--text-secondary)' }}>
                    {d.slice(5)}
                  </span>
                  {isDone ? (
                    <span style={{ color: 'var(--primary)', display: 'inline-flex', alignItems: 'center' }}>
                      <Check size={14} strokeWidth={2.5} />
                    </span>
                  ) : (
                    <span style={{ color: 'var(--text-muted)', fontSize: '0.75rem' }}>—</span>
                  )}
                </div>
              );
            })}
          </div>
        </div>
      </div>

      <AddEditHabitModal
        isOpen={isEditOpen}
        onClose={() => setIsEditOpen(false)}
        initialHabit={habit}
        onSave={async (data) => {
          await updateHabit(habit.id, data);
        }}
      />

      <DeleteConfirmModal
        isOpen={isDeleteOpen}
        onClose={() => setIsDeleteOpen(false)}
        title="Delete Habit"
        message={`Delete "${habit.name}"? This cannot be undone.`}
        onConfirm={async () => {
          await deleteHabit(habit.id);
          navigate('/habits');
        }}
      />
    </div>
  );
};
