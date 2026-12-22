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
import { HabitBadge } from '../components/common/HabitBadge';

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
          <HabitBadge icon={habit.icon} color={habit.color} size="lg" />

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

      {/* Stats Summary Strip */}
      <section className="editorial-stat-band" style={{ gridTemplateColumns: 'repeat(3, minmax(0, 1fr))' }} aria-label="Habit metrics">
        <div className="editorial-stat-item">
          <span className="editorial-ledger-label" style={{ display: 'inline-flex', alignItems: 'center', gap: '6px' }}>
            <Flame size={14} color="var(--primary)" />
            <span>Current Streak</span>
          </span>
          <span className="editorial-ledger-figure">{stats.currentStreak}d</span>
          <span className="editorial-ledger-sub">Active daily run</span>
        </div>

        <div className="editorial-stat-item">
          <span className="editorial-ledger-label" style={{ display: 'inline-flex', alignItems: 'center', gap: '6px' }}>
            <Trophy size={14} color="var(--primary)" />
            <span>Best Streak</span>
          </span>
          <span className="editorial-ledger-figure">{stats.bestStreak}d</span>
          <span className="editorial-ledger-sub">All-time record</span>
        </div>

        <div className="editorial-stat-item">
          <span className="editorial-ledger-label" style={{ display: 'inline-flex', alignItems: 'center', gap: '6px' }}>
            <CheckCircle2 size={14} color="var(--primary)" />
            <span>Monthly Rate</span>
          </span>
          <span className="editorial-ledger-figure">{stats.percentage}%</span>
          <span className="editorial-ledger-sub tabular-nums">{stats.completedCount} of {stats.goalCount} days</span>
        </div>
      </section>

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
                    backgroundColor: isDone ? 'var(--sage-tint)' : 'var(--bg-surface)',
                    border: `1px solid ${isDone ? 'var(--sage-border)' : 'var(--border-subtle)'}`,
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
