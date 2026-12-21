import React, { useState, useMemo } from 'react';
import {
  Search,
  Plus,
  Flame,
  Edit3,
  Archive,
  Trash2,
  RotateCcw,
  CheckSquare,
} from 'lucide-react';
import { Link } from 'react-router-dom';
import { useHabits } from '../context/HabitContext';
import type { Habit } from '../types/habit';
import { AddEditHabitModal } from '../components/habits/AddEditHabitModal';
import { DeleteConfirmModal } from '../components/habits/DeleteConfirmModal';
import { PageHeader } from '../components/common/PageHeader';
import { EmptyState } from '../components/common/EmptyState';

export const HabitsPage: React.FC = () => {
  const {
    habits,
    updateHabit,
    deleteHabit,
    archiveHabit,
    unarchiveHabit,
    addHabit,
    monthOverview,
  } = useHabits();

  const [searchQuery, setSearchQuery] = useState('');
  const [selectedCategory, setSelectedCategory] = useState<string>('all');
  const [statusFilter, setStatusFilter] = useState<'active' | 'archived'>('active');
  const [sortBy, setSortBy] = useState<'name' | 'percentage' | 'streak'>('name');

  const [isAddModalOpen, setIsAddModalOpen] = useState(false);
  const [editingHabit, setEditingHabit] = useState<Habit | null>(null);
  const [deletingHabitId, setDeletingHabitId] = useState<string | null>(null);

  const categories: { id: string; label: string }[] = [
    { id: 'all', label: 'All Categories' },
    { id: 'productivity', label: 'Productivity' },
    { id: 'health', label: 'Health' },
    { id: 'fitness', label: 'Fitness' },
    { id: 'study', label: 'Study' },
    { id: 'mindfulness', label: 'Mindfulness' },
    { id: 'finance', label: 'Finance' },
  ];

  const filteredHabits = useMemo(() => {
    return habits
      .filter((h) => {
        if (statusFilter === 'active' && h.archived) return false;
        if (statusFilter === 'archived' && !h.archived) return false;
        if (selectedCategory !== 'all' && h.category !== selectedCategory) return false;
        if (searchQuery.trim()) {
          const q = searchQuery.toLowerCase();
          const matchName = h.name.toLowerCase().includes(q);
          const matchDesc = h.description?.toLowerCase().includes(q);
          if (!matchName && !matchDesc) return false;
        }
        return true;
      })
      .sort((a, b) => {
        const statsA = monthOverview.habitStats[a.id] || { percentage: 0, currentStreak: 0 };
        const statsB = monthOverview.habitStats[b.id] || { percentage: 0, currentStreak: 0 };

        if (sortBy === 'percentage') return statsB.percentage - statsA.percentage;
        if (sortBy === 'streak') return statsB.currentStreak - statsA.currentStreak;
        return a.name.localeCompare(b.name);
      });
  }, [habits, statusFilter, selectedCategory, searchQuery, sortBy, monthOverview]);

  const targetHabitToDelete = habits.find((h) => h.id === deletingHabitId);

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '20px' }}>
      <PageHeader
        title="Manage Habits"
        description="Configure schedules, monthly targets, and organize your routine."
        actions={
          <button type="button" onClick={() => setIsAddModalOpen(true)} className="btn btn-primary">
            <Plus size={16} strokeWidth={2.25} />
            <span>New Habit</span>
          </button>
        }
      />

      {/* Filter and Search Bar */}
      <div className="card" style={{ padding: '14px 18px' }}>
        <div style={{ display: 'flex', flexWrap: 'wrap', gap: '12px', alignItems: 'center', justifyContent: 'space-between' }}>
          <div style={{ position: 'relative', flex: '1 1 220px', maxWidth: '380px' }}>
            <Search size={16} style={{ position: 'absolute', left: '12px', top: '50%', transform: 'translateY(-50%)', color: 'var(--text-muted)' }} />
            <input
              type="text"
              className="form-input"
              style={{ width: '100%', paddingLeft: '36px' }}
              placeholder="Search habits..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
            />
          </div>

          <div style={{ display: 'flex', flexWrap: 'wrap', gap: '10px', alignItems: 'center' }}>
            <div className="segmented-control">
              <button
                type="button"
                onClick={() => setStatusFilter('active')}
                className={`segmented-btn ${statusFilter === 'active' ? 'active' : ''}`}
              >
                Active
              </button>
              <button
                type="button"
                onClick={() => setStatusFilter('archived')}
                className={`segmented-btn ${statusFilter === 'archived' ? 'active' : ''}`}
              >
                Archived
              </button>
            </div>

            <select
              className="custom-select"
              value={selectedCategory}
              onChange={(e) => setSelectedCategory(e.target.value)}
            >
              {categories.map((c) => (
                <option key={c.id} value={c.id}>{c.label}</option>
              ))}
            </select>

            <select
              className="custom-select"
              value={sortBy}
              onChange={(e) => setSortBy(e.target.value as any)}
            >
              <option value="name">Sort: Name (A–Z)</option>
              <option value="percentage">Sort: Completion Rate</option>
              <option value="streak">Sort: Streak Length</option>
            </select>
          </div>
        </div>
      </div>

      {/* Habits Grid */}
      {filteredHabits.length === 0 ? (
        <EmptyState
          icon={<CheckSquare size={22} />}
          title="No habits found"
          description={
            searchQuery
              ? 'Try clearing your search query or adjusting your filters.'
              : statusFilter === 'archived'
              ? 'You have no archived habits.'
              : 'Get started by creating your first daily habit.'
          }
          action={
            statusFilter === 'active' ? (
              <button type="button" onClick={() => setIsAddModalOpen(true)} className="btn btn-primary">
                <Plus size={15} />
                <span>Create Habit</span>
              </button>
            ) : undefined
          }
        />
      ) : (
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(290px, 1fr))', gap: '16px' }}>
          {filteredHabits.map((habit) => {
            const stats = monthOverview.habitStats[habit.id] || {
              completedCount: 0,
              goalCount: habit.goal,
              percentage: 0,
              currentStreak: 0,
            };

            return (
              <div key={habit.id} className="card" style={{ display: 'flex', flexDirection: 'column' }}>
                <div className="card-header" style={{ borderBottom: 'none', paddingBottom: '8px' }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '12px', minWidth: 0 }}>
                    <div
                      style={{
                        width: '40px',
                        height: '40px',
                        borderRadius: 'var(--radius-sm)',
                        backgroundColor: 'var(--bg-secondary)',
                        border: '1px solid var(--border-subtle)',
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                        fontSize: '1.25rem',
                        flexShrink: 0,
                      }}
                    >
                      {habit.icon}
                    </div>

                    <div style={{ minWidth: 0 }}>
                      <Link
                        to={`/habit/${habit.id}`}
                        style={{
                          fontSize: '0.98rem',
                          fontWeight: 600,
                          color: 'var(--text-primary)',
                          textDecoration: 'none',
                          display: 'block',
                          whiteSpace: 'nowrap',
                          overflow: 'hidden',
                          textOverflow: 'ellipsis',
                        }}
                      >
                        {habit.name}
                      </Link>
                      <div style={{ display: 'flex', alignItems: 'center', gap: '6px', marginTop: '2px' }}>
                        <span style={{ fontSize: '0.7rem', fontWeight: 500, textTransform: 'capitalize', color: 'var(--text-muted)' }}>
                          {habit.category}
                        </span>
                        <span style={{ fontSize: '0.7rem', color: 'var(--text-muted)' }}>·</span>
                        <span style={{ fontSize: '0.7rem', color: 'var(--text-muted)', textTransform: 'capitalize' }}>
                          {habit.frequency}
                        </span>
                      </div>
                    </div>
                  </div>

                  {stats.currentStreak > 0 && (
                    <span className="badge badge-amber tabular-nums" title="Active streak">
                      <Flame size={12} />
                      {stats.currentStreak}d
                    </span>
                  )}
                </div>

                <div className="card-body" style={{ flex: 1, display: 'flex', flexDirection: 'column', justifyContent: 'space-between', gap: '14px', paddingTop: '6px' }}>
                  {habit.description && (
                    <p style={{ fontSize: '0.825rem', color: 'var(--text-secondary)', lineHeight: 1.5 }}>
                      {habit.description}
                    </p>
                  )}

                  <div>
                    <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.775rem', marginBottom: '6px' }}>
                      <span style={{ color: 'var(--text-muted)' }}>Monthly goal: {habit.goal} days</span>
                      <span className="tabular-nums" style={{ fontWeight: 600, color: 'var(--text-primary)', fontFamily: 'var(--font-mono)' }}>
                        {stats.completedCount}/{habit.goal} ({stats.percentage}%)
                      </span>
                    </div>
                    <div className="progress-track">
                      <div
                        className="progress-fill"
                        style={{
                          width: `${Math.min(100, stats.percentage)}%`,
                          backgroundColor: 'var(--primary)',
                        }}
                      />
                    </div>
                  </div>

                  <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'flex-end', gap: '4px', borderTop: '1px solid var(--border-divider)', paddingTop: '10px' }}>
                    <button
                      type="button"
                      onClick={() => setEditingHabit(habit)}
                      className="btn btn-ghost"
                      style={{ padding: '6px 10px', fontSize: '0.78rem', minHeight: '32px' }}
                      title="Edit habit"
                    >
                      <Edit3 size={13} />
                      <span>Edit</span>
                    </button>

                    {habit.archived ? (
                      <button
                        type="button"
                        onClick={() => unarchiveHabit(habit.id)}
                        className="btn btn-ghost"
                        style={{ padding: '6px 10px', fontSize: '0.78rem', minHeight: '32px', color: 'var(--primary)' }}
                        title="Restore habit"
                      >
                        <RotateCcw size={13} />
                        <span>Restore</span>
                      </button>
                    ) : (
                      <button
                        type="button"
                        onClick={() => archiveHabit(habit.id)}
                        className="btn btn-ghost"
                        style={{ padding: '6px 10px', fontSize: '0.78rem', minHeight: '32px' }}
                        title="Archive habit"
                      >
                        <Archive size={13} />
                        <span>Archive</span>
                      </button>
                    )}

                    <button
                      type="button"
                      onClick={() => setDeletingHabitId(habit.id)}
                      className="btn btn-ghost"
                      style={{ padding: '6px 10px', fontSize: '0.78rem', minHeight: '32px', color: 'var(--error-text)' }}
                      title="Delete habit"
                    >
                      <Trash2 size={13} />
                      <span>Delete</span>
                    </button>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Add / Edit Modal */}
      <AddEditHabitModal
        isOpen={isAddModalOpen || Boolean(editingHabit)}
        onClose={() => {
          setIsAddModalOpen(false);
          setEditingHabit(null);
        }}
        initialHabit={editingHabit}
        onSave={async (data) => {
          if (editingHabit) {
            await updateHabit(editingHabit.id, data);
          } else {
            await addHabit(data);
          }
        }}
      />

      {/* Delete Confirmation Modal */}
      <DeleteConfirmModal
        isOpen={Boolean(deletingHabitId)}
        onClose={() => setDeletingHabitId(null)}
        title="Delete Habit"
        message={`Are you sure you want to delete "${targetHabitToDelete?.name}"? All historical completion data for this habit will be removed permanently.`}
        onConfirm={async () => {
          if (deletingHabitId) {
            await deleteHabit(deletingHabitId);
          }
        }}
      />
    </div>
  );
};
