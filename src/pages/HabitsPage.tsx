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
import { HabitBadge } from '../components/common/HabitBadge';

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
        <div className="filter-toolbar">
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
        <section className="editorial-section" aria-label="Habit Directory">
          <div className="editorial-section-head">
            <h2 className="editorial-section-title">
              {statusFilter === 'active' ? 'Active Routine' : 'Archived Habits'}
            </h2>
            <span className="editorial-section-meta tabular-nums">
              {filteredHabits.length} {filteredHabits.length === 1 ? 'habit' : 'habits'}
            </span>
          </div>

          <div style={{ display: 'flex', flexDirection: 'column' }}>
            {filteredHabits.map((habit) => {
              const stats = monthOverview.habitStats[habit.id] || {
                completedCount: 0,
                goalCount: habit.goal,
                percentage: 0,
                currentStreak: 0,
              };

              return (
                <div
                  key={habit.id}
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'space-between',
                    flexWrap: 'wrap',
                    gap: '14px',
                    padding: '15px 6px',
                    borderBottom: '1px solid var(--border-divider)',
                  }}
                >
                  {/* Identity & Description */}
                  <div style={{ display: 'flex', alignItems: 'center', gap: '14px', flex: '1 1 260px', minWidth: 0 }}>
                    <HabitBadge icon={habit.icon} color={habit.color} size="md" />

                    <div style={{ minWidth: 0 }}>
                      <div style={{ display: 'flex', alignItems: 'center', gap: '8px', flexWrap: 'wrap' }}>
                        <Link
                          to={`/habit/${habit.id}`}
                          style={{
                            fontSize: '0.98rem',
                            fontWeight: 600,
                            color: 'var(--text-primary)',
                            textDecoration: 'none',
                          }}
                        >
                          {habit.name}
                        </Link>
                        {stats.currentStreak > 0 && (
                          <span className="badge badge-neutral tabular-nums" title="Active streak">
                            <Flame size={11} color="var(--primary)" />
                            {stats.currentStreak}d
                          </span>
                        )}
                      </div>

                      <div style={{ display: 'flex', alignItems: 'center', gap: '8px', flexWrap: 'wrap', marginTop: '2px', fontSize: '0.76rem', color: 'var(--text-muted)' }}>
                        <span style={{ textTransform: 'capitalize' }}>{habit.category}</span>
                        <span>·</span>
                        <span style={{ textTransform: 'capitalize' }}>{habit.frequency}</span>
                        {habit.description && (
                          <>
                            <span>·</span>
                            <span style={{ color: 'var(--text-secondary)' }}>{habit.description}</span>
                          </>
                        )}
                      </div>
                    </div>
                  </div>

                  {/* Progress Meter & Actions */}
                  <div style={{ display: 'flex', alignItems: 'center', gap: '18px', flexWrap: 'wrap' }}>
                    <div style={{ minWidth: '145px' }}>
                      <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.74rem', marginBottom: '5px', gap: '10px' }}>
                        <span style={{ color: 'var(--text-muted)' }}>Progress</span>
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

                    <div style={{ display: 'flex', alignItems: 'center', gap: '4px' }}>
                      <button
                        type="button"
                        onClick={() => setEditingHabit(habit)}
                        className="btn btn-ghost"
                        style={{ padding: '6px 10px', fontSize: '0.78rem', minHeight: '34px' }}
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
                          style={{ padding: '6px 10px', fontSize: '0.78rem', minHeight: '34px', color: 'var(--primary)' }}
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
                          style={{ padding: '6px 10px', fontSize: '0.78rem', minHeight: '34px' }}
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
                        style={{ padding: '6px 10px', fontSize: '0.78rem', minHeight: '34px', color: 'var(--error-text)' }}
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
        </section>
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
