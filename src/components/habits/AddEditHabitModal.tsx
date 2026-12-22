import React, { useState, useEffect } from 'react';
import { X, Check } from 'lucide-react';
import type { Habit, HabitCategory, HabitFrequency, HabitPriority } from '../../types/habit';
import { getTodayString } from '../../utils/dateUtils';
import { HABIT_ICON_OPTIONS } from '../../utils/habitIcons';

interface AddEditHabitModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSave: (habitData: Omit<Habit, 'id' | 'userId' | 'createdAt' | 'updatedAt'>) => Promise<any>;
  initialHabit?: Habit | null;
}

const COLOR_OPTIONS = ['#609966', '#40513B', '#9DC08B', '#527B58', '#789A6C', '#4D6B4A', '#87A97A', '#354932'];
const CATEGORY_OPTIONS: { id: HabitCategory; label: string }[] = [
  { id: 'productivity', label: 'Productivity' },
  { id: 'health', label: 'Health' },
  { id: 'fitness', label: 'Fitness' },
  { id: 'study', label: 'Study' },
  { id: 'mindfulness', label: 'Mindfulness' },
  { id: 'finance', label: 'Finance' },
  { id: 'personal', label: 'Personal' },
];
const WEEKDAYS = [
  { id: 0, label: 'Sun' },
  { id: 1, label: 'Mon' },
  { id: 2, label: 'Tue' },
  { id: 3, label: 'Wed' },
  { id: 4, label: 'Thu' },
  { id: 5, label: 'Fri' },
  { id: 6, label: 'Sat' },
];

export const AddEditHabitModal: React.FC<AddEditHabitModalProps> = ({
  isOpen,
  onClose,
  onSave,
  initialHabit,
}) => {
  const [name, setName] = useState('');
  const [description, setDescription] = useState('');
  const [icon, setIcon] = useState('clock');
  const [color, setColor] = useState('#609966');
  const [frequency, setFrequency] = useState<HabitFrequency>('daily');
  const [customDays, setCustomDays] = useState<number[]>([1, 3, 5]);
  const [goal, setGoal] = useState<number>(30);
  const [targetType, setTargetType] = useState<'boolean' | 'numeric'>('boolean');
  const [targetCount, setTargetCount] = useState<number>(1);
  const [unit, setUnit] = useState<string>('');
  const [category, setCategory] = useState<HabitCategory>('productivity');
  const [priority, setPriority] = useState<HabitPriority>('medium');
  const [reminderEnabled, setReminderEnabled] = useState(false);
  const [reminderTime, setReminderTime] = useState('08:00');
  const [startDate, setStartDate] = useState(getTodayString());
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');

  useEffect(() => {
    if (initialHabit) {
      setName(initialHabit.name);
      setDescription(initialHabit.description || '');
      setIcon(initialHabit.icon);
      setColor(initialHabit.color);
      setFrequency(initialHabit.frequency);
      setCustomDays(initialHabit.customDays && initialHabit.customDays.length > 0 ? initialHabit.customDays : [1, 3, 5]);
      setGoal(initialHabit.goal);
      setTargetType(initialHabit.targetType);
      setTargetCount(initialHabit.targetCount || 1);
      setUnit(initialHabit.unit || '');
      setCategory(initialHabit.category);
      setPriority(initialHabit.priority);
      setReminderEnabled(Boolean(initialHabit.reminderEnabled));
      setReminderTime(initialHabit.reminderTime || '08:00');
      setStartDate(initialHabit.startDate || getTodayString());
    } else {
      setName('');
      setDescription('');
      setIcon('clock');
      setColor('#609966');
      setFrequency('daily');
      setCustomDays([1, 3, 5]);
      setGoal(30);
      setTargetType('boolean');
      setTargetCount(1);
      setUnit('');
      setCategory('productivity');
      setPriority('medium');
      setReminderEnabled(false);
      setReminderTime('08:00');
      setStartDate(getTodayString());
    }
    setErrorMsg('');
  }, [initialHabit, isOpen]);

  if (!isOpen) return null;

  const toggleCustomDay = (dayId: number) => {
    setCustomDays((prev) =>
      prev.includes(dayId)
        ? prev.length > 1
          ? prev.filter((d) => d !== dayId)
          : prev
        : [...prev, dayId].sort((a, b) => a - b)
    );
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim()) {
      setErrorMsg('Please enter a habit name');
      return;
    }

    try {
      setIsSubmitting(true);
      setErrorMsg('');
      await onSave({
        name: name.trim(),
        description: description.trim(),
        icon,
        color,
        frequency,
        ...(frequency === 'custom' ? { customDays } : {}),
        goal: Number(goal) || 30,
        targetType,
        targetCount: targetType === 'numeric' ? Number(targetCount) || 1 : undefined,
        unit: targetType === 'numeric' ? unit : undefined,
        category,
        priority,
        reminderEnabled,
        reminderTime: reminderEnabled ? reminderTime : undefined,
        startDate,
        archived: initialHabit ? initialHabit.archived : false,
      });
      onClose();
    } catch (err: any) {
      setErrorMsg(err.message || 'Failed to save habit');
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="modal-overlay" onClick={onClose} role="dialog" aria-modal="true">
      <div
        className="modal-content animate-slide-up"
        onClick={(e) => e.stopPropagation()}
        style={{ maxWidth: '580px' }}
      >
        <div className="modal-header">
          <h2 style={{ fontSize: '1.05rem', fontWeight: 600 }}>
            {initialHabit ? 'Edit Habit' : 'Create New Habit'}
          </h2>
          <button type="button" onClick={onClose} className="icon-btn" style={{ width: '32px', height: '32px' }} aria-label="Close dialog">
            <X size={16} />
          </button>
        </div>

        <form onSubmit={handleSubmit}>
          <div className="modal-body">
            {errorMsg && (
              <div style={{ padding: '10px 14px', borderRadius: '8px', backgroundColor: 'var(--error-bg)', color: 'var(--error-text)', fontSize: '0.875rem' }}>
                {errorMsg}
              </div>
            )}

            {/* Habit Name */}
            <div className="form-group">
              <label className="form-label" htmlFor="habit-name">Habit Name *</label>
              <input
                id="habit-name"
                type="text"
                className="form-input"
                placeholder="e.g. Wake up at 6AM, Drink 3L Water"
                value={name}
                onChange={(e) => setName(e.target.value)}
                autoFocus
                required
              />
            </div>

            {/* Description */}
            <div className="form-group">
              <label className="form-label" htmlFor="habit-desc">Description (Optional)</label>
              <input
                id="habit-desc"
                type="text"
                className="form-input"
                placeholder="Why is this habit meaningful to you?"
                value={description}
                onChange={(e) => setDescription(e.target.value)}
              />
            </div>

            {/* Icon & Color Selector */}
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', gap: '16px' }}>
              <div className="form-group">
                <label className="form-label">Habit Icon</label>
                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(8, 1fr)', gap: '6px', padding: '8px', border: '1px solid var(--border-subtle)', borderRadius: 'var(--radius-md)', backgroundColor: 'var(--bg-secondary)' }}>
                  {HABIT_ICON_OPTIONS.map((opt) => {
                    const IconComp = opt.icon;
                    const selected = icon === opt.id;
                    return (
                      <button
                        key={opt.id}
                        type="button"
                        onClick={() => setIcon(opt.id)}
                        title={opt.label}
                        aria-label={`Select icon ${opt.label}`}
                        aria-pressed={selected}
                        style={{
                          width: '100%',
                          height: '34px',
                          display: 'inline-flex',
                          alignItems: 'center',
                          justifyContent: 'center',
                          borderRadius: '6px',
                          color: selected ? color : 'var(--text-secondary)',
                          backgroundColor: selected ? 'var(--bg-surface)' : 'transparent',
                          border: selected ? `1.5px solid ${color}` : '1px solid transparent',
                        }}
                      >
                        <IconComp size={16} strokeWidth={1.85} />
                      </button>
                    );
                  })}
                </div>
              </div>

              <div className="form-group">
                <label className="form-label">Theme Color</label>
                <div style={{ display: 'flex', flexWrap: 'wrap', gap: '10px', padding: '10px 6px' }}>
                  {COLOR_OPTIONS.map((c) => (
                    <button
                      key={c}
                      type="button"
                      onClick={() => setColor(c)}
                      aria-label={`Select color ${c}`}
                      aria-pressed={color === c}
                      style={{
                        width: '32px',
                        height: '32px',
                        borderRadius: '50%',
                        backgroundColor: c,
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                        border: color === c ? '2.5px solid var(--text-primary)' : '1px solid var(--border-subtle)',
                        boxShadow: 'var(--shadow-sm)',
                      }}
                    >
                      {color === c && (
                        <Check
                          size={14}
                          strokeWidth={2.75}
                          color={c === '#9DC08B' ? '#40513B' : '#EDF1D6'}
                        />
                      )}
                    </button>
                  ))}
                </div>
              </div>
            </div>

            {/* Category & Frequency */}
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', gap: '16px' }}>
              <div className="form-group">
                <label className="form-label" htmlFor="habit-category">Category</label>
                <select
                  id="habit-category"
                  className="form-input"
                  value={category}
                  onChange={(e) => setCategory(e.target.value as HabitCategory)}
                >
                  {CATEGORY_OPTIONS.map((c) => (
                    <option key={c.id} value={c.id}>{c.label}</option>
                  ))}
                </select>
              </div>

              <div className="form-group">
                <label className="form-label" htmlFor="habit-frequency">Frequency</label>
                <select
                  id="habit-frequency"
                  className="form-input"
                  value={frequency}
                  onChange={(e) => setFrequency(e.target.value as HabitFrequency)}
                >
                  <option value="daily">Every Day</option>
                  <option value="weekdays">Weekdays Only (Mon-Fri)</option>
                  <option value="weekends">Weekends Only (Sat-Sun)</option>
                  <option value="custom">Custom Days</option>
                </select>
              </div>
            </div>

            {frequency === 'custom' && (
              <div className="form-group">
                <label className="form-label">Select Scheduled Days</label>
                <div style={{ display: 'flex', flexWrap: 'wrap', gap: '6px' }}>
                  {WEEKDAYS.map((wd) => {
                    const selected = customDays.includes(wd.id);
                    return (
                      <button
                        key={wd.id}
                        type="button"
                        onClick={() => toggleCustomDay(wd.id)}
                        aria-pressed={selected}
                        style={{
                          padding: '6px 11px',
                          borderRadius: 'var(--radius-sm)',
                          fontSize: '0.78rem',
                          fontWeight: 600,
                          border: selected ? '1px solid var(--primary)' : '1px solid var(--border-subtle)',
                          backgroundColor: selected ? 'var(--primary-light)' : 'var(--bg-secondary)',
                          color: selected ? 'var(--primary)' : 'var(--text-secondary)',
                        }}
                      >
                        {wd.label}
                      </button>
                    );
                  })}
                </div>
              </div>
            )}

            {/* Monthly Target Days Goal */}
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', gap: '16px' }}>
              <div className="form-group">
                <label className="form-label" htmlFor="habit-goal">Monthly Goal Target (Days)</label>
                <input
                  id="habit-goal"
                  type="number"
                  min="1"
                  max="31"
                  className="form-input"
                  value={goal}
                  onChange={(e) => setGoal(Number(e.target.value))}
                />
              </div>

              <div className="form-group">
                <label className="form-label" htmlFor="habit-type">Tracking Type</label>
                <select
                  id="habit-type"
                  className="form-input"
                  value={targetType}
                  onChange={(e) => setTargetType(e.target.value as 'boolean' | 'numeric')}
                >
                  <option value="boolean">Simple Checkbox (Done/Not Done)</option>
                  <option value="numeric">Counter / Quantity (e.g. 3 Liters)</option>
                </select>
              </div>
            </div>

            {/* Counter details if numeric */}
            {targetType === 'numeric' && (
              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(180px, 1fr))', gap: '14px', padding: '12px', borderRadius: '8px', backgroundColor: 'var(--bg-secondary)', border: '1px solid var(--border-subtle)' }}>
                <div className="form-group">
                  <label className="form-label" htmlFor="habit-target-count">Daily Target Amount</label>
                  <input
                    id="habit-target-count"
                    type="number"
                    min="1"
                    className="form-input"
                    value={targetCount}
                    onChange={(e) => setTargetCount(Number(e.target.value))}
                  />
                </div>
                <div className="form-group">
                  <label className="form-label" htmlFor="habit-unit">Unit of Measure</label>
                  <input
                    id="habit-unit"
                    type="text"
                    className="form-input"
                    placeholder="liters, pages, mins"
                    value={unit}
                    onChange={(e) => setUnit(e.target.value)}
                  />
                </div>
              </div>
            )}

            {/* Reminder Setting */}
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '12px', flexWrap: 'wrap', padding: '8px 0' }}>
              <div>
                <label style={{ fontWeight: 600, fontSize: '0.88rem', cursor: 'pointer' }} htmlFor="reminder-toggle">
                  Enable Daily Reminder
                </label>
                <p style={{ fontSize: '0.76rem', color: 'var(--text-muted)' }}>Get scheduled prompts to keep your streak alive</p>
              </div>
              <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                <input
                  id="reminder-toggle"
                  type="checkbox"
                  checked={reminderEnabled}
                  onChange={(e) => setReminderEnabled(e.target.checked)}
                  style={{ width: '18px', height: '18px', cursor: 'pointer', accentColor: 'var(--primary)' }}
                />
                {reminderEnabled && (
                  <input
                    type="time"
                    className="form-input"
                    style={{ padding: '4px 8px' }}
                    value={reminderTime}
                    onChange={(e) => setReminderTime(e.target.value)}
                  />
                )}
              </div>
            </div>
          </div>

          <div className="modal-footer">
            <button type="button" onClick={onClose} className="btn btn-secondary">
              Cancel
            </button>
            <button type="submit" disabled={isSubmitting} className="btn btn-primary">
              {isSubmitting ? 'Saving...' : initialHabit ? 'Save Changes' : 'Create Habit'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
