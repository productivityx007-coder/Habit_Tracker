import React, { useState, useEffect, useRef } from 'react';
import {
  Sun,
  Moon,
  Laptop,
  Download,
  FileSpreadsheet,
  Trash2,
  RotateCcw,
  Sparkles,
  Cloud,
  HardDrive,
  LogOut,
  Upload,
  Shield,
  ShieldCheck,
  Lock,
  EyeOff,
  Users,
  Globe,
  Camera,
  Check,
  Save,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useHabits } from '../context/HabitContext';
import { exportService } from '../services/exportService';
import { useToast } from '../components/common/Toast';
import { UserAvatar } from '../components/common/UserAvatar';
import { DeleteConfirmModal } from '../components/habits/DeleteConfirmModal';
import { PageHeader } from '../components/common/PageHeader';
import { compressImageFile, AVATAR_PRESETS } from '../utils/imageUtils';
import type { ProfileVisibility, UserPrivacySettings } from '../types/habit';
import { DEFAULT_PRIVACY_SETTINGS } from '../types/habit';

export const SettingsPage: React.FC = () => {
  const { user, isFirebaseMode, logout, deleteAccount, updateUserProfile } = useAuth();
  const { habits, completions, clearAllData } = useHabits();
  const toast = useToast();

  const [theme, setTheme] = useState<'light' | 'dark' | 'system'>(() => {
    return (localStorage.getItem('habitflow_theme') as any) || 'light';
  });

  const [displayNameInput, setDisplayNameInput] = useState<string>('');
  const [isSavingName, setIsSavingName] = useState<boolean>(false);
  const [isUploadingPhoto, setIsUploadingPhoto] = useState<boolean>(false);
  const [showPresetPicker, setShowPresetPicker] = useState<boolean>(false);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const [privacyDraft, setPrivacyDraft] = useState<UserPrivacySettings>(() => ({
    ...DEFAULT_PRIVACY_SETTINGS,
    ...(user?.privacy || {}),
  }));
  const [isSavingPrivacy, setIsSavingPrivacy] = useState<boolean>(false);

  useEffect(() => {
    if (user) {
      setDisplayNameInput(user.displayName || '');
      setPrivacyDraft({
        ...DEFAULT_PRIVACY_SETTINGS,
        ...(user.privacy || {}),
      });
    }
  }, [user]);

  const [isDeleteModalOpen, setIsDeleteModalOpen] = useState(false);
  const [isResetModalOpen, setIsResetModalOpen] = useState(false);

  useEffect(() => {
    const handleThemeSync = () => {
      setTheme((localStorage.getItem('habitflow_theme') as any) || 'light');
    };
    window.addEventListener('habitflow-theme-change', handleThemeSync);
    return () => window.removeEventListener('habitflow-theme-change', handleThemeSync);
  }, []);

  const handleThemeChange = (newTheme: 'light' | 'dark' | 'system') => {
    setTheme(newTheme);
    localStorage.setItem('habitflow_theme', newTheme);

    if (newTheme === 'system') {
      const isSystemDark = window.matchMedia('(prefers-color-scheme: dark)').matches;
      document.documentElement.setAttribute('data-theme', isSystemDark ? 'dark' : 'light');
    } else {
      document.documentElement.setAttribute('data-theme', newTheme);
    }
    window.dispatchEvent(new CustomEvent('habitflow-theme-change', { detail: newTheme }));
    toast.success(`Theme updated to ${newTheme} mode`);
  };

  const handleExportJSON = () => {
    exportService.exportToJSON(habits, completions, user?.displayName || 'User');
    toast.success('Habit data exported to JSON!');
  };

  const handleExportCSV = () => {
    exportService.exportToCSV(habits, completions);
    toast.success('Completion history exported to CSV!');
  };

  const handleSaveDisplayName = async (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = displayNameInput.trim();
    if (!trimmed) {
      toast.error('Display name cannot be empty.');
      return;
    }
    if (trimmed.length > 40) {
      toast.error('Display name must be 40 characters or fewer.');
      return;
    }

    try {
      setIsSavingName(true);
      await updateUserProfile({ displayName: trimmed });
      toast.success('Display name updated successfully!');
    } catch (err: any) {
      toast.error(err.message || 'Failed to update display name.');
    } finally {
      setIsSavingName(false);
    }
  };

  const handleFileSelect = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = e.target.files;
    if (!files || files.length === 0) return;

    const file = files[0];
    try {
      setIsUploadingPhoto(true);
      const compressedDataUrl = await compressImageFile(file);
      await updateUserProfile({ customPhotoURL: compressedDataUrl });
      toast.success('Custom profile picture updated!');
    } catch (err: any) {
      toast.error(err.message || 'Failed to process image file.');
    } finally {
      setIsUploadingPhoto(false);
      if (fileInputRef.current) {
        fileInputRef.current.value = '';
      }
    }
  };

  const handleSelectPreset = async (presetUrl: string) => {
    try {
      setIsUploadingPhoto(true);
      await updateUserProfile({ customPhotoURL: presetUrl });
      toast.success('Preset avatar selected!');
      setShowPresetPicker(false);
    } catch (err: any) {
      toast.error(err.message || 'Failed to set avatar preset.');
    } finally {
      setIsUploadingPhoto(false);
    }
  };

  const handleRemoveCustomPhoto = async () => {
    try {
      setIsUploadingPhoto(true);
      await updateUserProfile({ customPhotoURL: null });
      if (user?.googlePhotoURL) {
        toast.success('Custom photo removed. Restored Google profile photo.');
      } else {
        toast.success('Custom photo removed. Restored default avatar.');
      }
    } catch (err: any) {
      toast.error(err.message || 'Failed to remove custom photo.');
    } finally {
      setIsUploadingPhoto(false);
    }
  };

  const handleUpdatePrivacyVisibility = (visibility: ProfileVisibility) => {
    setPrivacyDraft((prev) => ({
      ...prev,
      profileVisibility: visibility,
    }));
  };

  const handleTogglePrivacySetting = (key: keyof Omit<UserPrivacySettings, 'profileVisibility'>) => {
    setPrivacyDraft((prev) => ({
      ...prev,
      [key]: !prev[key],
    }));
  };

  const handleSavePrivacySettings = async () => {
    try {
      setIsSavingPrivacy(true);
      await updateUserProfile({ privacy: privacyDraft });
      toast.success('Privacy settings saved successfully!');
    } catch (err: any) {
      toast.error(err.message || 'Failed to save privacy settings.');
    } finally {
      setIsSavingPrivacy(false);
    }
  };

  const hasCustomPhoto = Boolean(user?.customPhotoURL);
  const hasGooglePhoto = Boolean(!hasCustomPhoto && user?.googlePhotoURL);

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '20px', maxWidth: '1040px' }}>
      <PageHeader
        title="Settings"
        description="Manage your profile, privacy controls, appearance, and backups."
        actions={
          <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
            <span className={`badge ${isFirebaseMode ? 'badge-emerald' : 'badge-neutral'}`}>
              {isFirebaseMode ? <Cloud size={13} /> : <HardDrive size={13} />}
              <span>{isFirebaseMode ? 'Firebase Cloud' : 'Local Demo'}</span>
            </span>
            <button type="button" onClick={() => logout()} className="btn btn-secondary">
              <LogOut size={14} />
              <span>Log Out</span>
            </button>
          </div>
        }
      />

      {/* Profile Customization Card */}
      <div className="card">
        <div className="card-header">
          <div>
            <h2 className="card-title">Profile</h2>
            <span className="card-subtitle">Display name, avatar, and account details</span>
          </div>
        </div>

        <div className="card-body" style={{ display: 'flex', flexDirection: 'column', gap: '22px' }}>
          <div
            style={{
              display: 'flex',
              alignItems: 'flex-start',
              gap: '18px',
              flexWrap: 'wrap',
              paddingBottom: '18px',
              borderBottom: '1px solid var(--border-divider)',
            }}
          >
            <div style={{ position: 'relative' }}>
              <UserAvatar
                photoURL={user?.photoURL}
                displayName={user?.displayName}
                style={{
                  width: '72px',
                  height: '72px',
                  borderRadius: '50%',
                  border: '1px solid var(--border-strong)',
                  objectFit: 'cover',
                }}
              />
              <span
                style={{
                  position: 'absolute',
                  bottom: 0,
                  right: 0,
                  backgroundColor: 'var(--bg-secondary)',
                  padding: '5px',
                  borderRadius: '50%',
                  border: '1px solid var(--border-strong)',
                  display: 'flex',
                  color: 'var(--text-secondary)',
                }}
                title="Profile Photo"
              >
                <Camera size={12} />
              </span>
            </div>

            <div style={{ flex: 1, minWidth: '220px', display: 'flex', flexDirection: 'column', gap: '10px' }}>
              <div>
                <div style={{ display: 'flex', alignItems: 'center', gap: '8px', flexWrap: 'wrap' }}>
                  <h3 style={{ fontSize: '1.05rem', fontWeight: 600 }}>{user?.displayName || 'Habit Explorer'}</h3>
                  <span className={`badge ${hasCustomPhoto ? 'badge-emerald' : hasGooglePhoto ? 'badge-info' : 'badge-neutral'}`}>
                    {hasCustomPhoto ? 'Custom Picture' : hasGooglePhoto ? 'Google Photo' : 'Initials'}
                  </span>
                </div>
                <p style={{ fontSize: '0.82rem', color: 'var(--text-muted)', marginTop: '2px' }}>
                  Upload an image, choose a preset avatar, or use your Google account photo.
                </p>
              </div>

              <div style={{ display: 'flex', alignItems: 'center', gap: '8px', flexWrap: 'wrap' }}>
                <input
                  type="file"
                  ref={fileInputRef}
                  onChange={handleFileSelect}
                  accept="image/png, image/jpeg, image/webp, image/gif"
                  style={{ display: 'none' }}
                />

                <button
                  type="button"
                  onClick={() => fileInputRef.current?.click()}
                  disabled={isUploadingPhoto}
                  className="btn btn-secondary"
                >
                  <Upload size={14} />
                  <span>{isUploadingPhoto ? 'Processing...' : 'Upload Photo'}</span>
                </button>

                <button
                  type="button"
                  onClick={() => setShowPresetPicker(!showPresetPicker)}
                  className="btn btn-secondary"
                >
                  <Sparkles size={14} />
                  <span>{showPresetPicker ? 'Close Presets' : 'Choose Preset'}</span>
                </button>

                {hasCustomPhoto && (
                  <button
                    type="button"
                    onClick={handleRemoveCustomPhoto}
                    disabled={isUploadingPhoto}
                    className="btn btn-ghost"
                    style={{ color: 'var(--error-text)' }}
                    title="Remove custom photo and revert to Google profile photo"
                  >
                    <RotateCcw size={14} />
                    <span>Remove</span>
                  </button>
                )}
              </div>

              {showPresetPicker && (
                <div
                  style={{
                    marginTop: '4px',
                    padding: '12px',
                    borderRadius: 'var(--radius-md)',
                    backgroundColor: 'var(--bg-secondary)',
                    border: '1px solid var(--border-subtle)',
                  }}
                >
                  <p style={{ fontSize: '0.76rem', fontWeight: 600, color: 'var(--text-secondary)', marginBottom: '10px' }}>
                    Preset Avatars
                  </p>
                  <div style={{ display: 'flex', gap: '10px', flexWrap: 'wrap' }}>
                    {AVATAR_PRESETS.map((preset) => (
                      <button
                        key={preset.id}
                        type="button"
                        onClick={() => handleSelectPreset(preset.url)}
                        title={preset.name}
                        style={{
                          border: user?.customPhotoURL === preset.url ? '2px solid var(--primary)' : '1px solid var(--border-subtle)',
                          borderRadius: '50%',
                          padding: '2px',
                          cursor: 'pointer',
                          display: 'flex',
                          backgroundColor: 'var(--bg-surface)',
                        }}
                      >
                        <img
                          src={preset.url}
                          alt={preset.name}
                          style={{ width: '38px', height: '38px', borderRadius: '50%' }}
                        />
                      </button>
                    ))}
                  </div>
                </div>
              )}
            </div>
          </div>

          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(260px, 1fr))', gap: '16px' }}>
            <form onSubmit={handleSaveDisplayName} style={{ display: 'flex', flexDirection: 'column', gap: '7px' }}>
              <label htmlFor="user-display-name" className="form-label">
                Display Name
              </label>
              <div style={{ display: 'flex', gap: '8px' }}>
                <input
                  id="user-display-name"
                  type="text"
                  className="form-input"
                  value={displayNameInput}
                  onChange={(e) => setDisplayNameInput(e.target.value)}
                  placeholder="Enter your display name"
                  maxLength={40}
                  style={{ flex: 1 }}
                />
                <button
                  type="submit"
                  disabled={isSavingName || displayNameInput.trim() === (user?.displayName || '')}
                  className="btn btn-primary"
                >
                  <Save size={14} />
                  <span>{isSavingName ? 'Saving...' : 'Save'}</span>
                </button>
              </div>
              <span style={{ fontSize: '0.74rem', color: 'var(--text-muted)' }}>
                Shown to friends if social discovery is enabled. Max 40 chars.
              </span>
            </form>

            <div style={{ display: 'flex', flexDirection: 'column', gap: '7px' }}>
              <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
                <label htmlFor="user-email-readonly" className="form-label">
                  Account Email
                </label>
                <span style={{ display: 'inline-flex', alignItems: 'center', gap: '4px', fontSize: '0.72rem', color: 'var(--text-muted)' }}>
                  <Lock size={11} />
                  <span>Read-only</span>
                </span>
              </div>
              <div style={{ position: 'relative' }}>
                <input
                  id="user-email-readonly"
                  type="email"
                  className="form-input"
                  value={user?.email || 'guest@habitflow.app'}
                  readOnly
                  disabled
                  style={{
                    width: '100%',
                    opacity: 0.72,
                    cursor: 'not-allowed',
                    paddingRight: '34px',
                  }}
                />
                <Lock
                  size={14}
                  style={{
                    position: 'absolute',
                    right: '11px',
                    top: '50%',
                    transform: 'translateY(-50%)',
                    color: 'var(--text-muted)',
                  }}
                />
              </div>
              <span style={{ fontSize: '0.74rem', color: 'var(--text-muted)' }}>
                {user?.isGuest
                  ? 'Demo guest email cannot be changed.'
                  : 'Managed by your connected Google account.'}
              </span>
            </div>
          </div>
        </div>
      </div>

      {/* Privacy & Social Settings Card */}
      <div className="card">
        <div className="card-header">
          <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
            <ShieldCheck size={17} color="var(--primary)" />
            <div>
              <h2 className="card-title">Privacy &amp; Social</h2>
              <span className="card-subtitle">Control profile visibility and friend permissions</span>
            </div>
          </div>

          <span
            className={`badge ${
              privacyDraft.profileVisibility === 'private'
                ? 'badge-emerald'
                : privacyDraft.profileVisibility === 'friends'
                ? 'badge-neutral'
                : 'badge-info'
            }`}
          >
            {privacyDraft.profileVisibility === 'private'
              ? 'Private'
              : privacyDraft.profileVisibility === 'friends'
              ? 'Friends Only'
              : 'Public'}
          </span>
        </div>

        <div className="card-body" style={{ display: 'flex', flexDirection: 'column', gap: '20px' }}>
          <div
            style={{
              display: 'flex',
              alignItems: 'flex-start',
              gap: '12px',
              padding: '12px 14px',
              borderRadius: 'var(--radius-md)',
              backgroundColor: 'var(--bg-secondary)',
              border: '1px solid var(--border-subtle)',
            }}
          >
            <Shield size={18} color="var(--primary)" style={{ flexShrink: 0, marginTop: '2px' }} />
            <p style={{ fontSize: '0.8rem', color: 'var(--text-secondary)', lineHeight: 1.5 }}>
              <strong style={{ color: 'var(--text-primary)', fontWeight: 600 }}>Private by default:</strong> Private profiles never appear in member searches or leaderboards, and individual habit details are always owner-only.
            </p>
          </div>

          <div>
            <label className="form-label" style={{ display: 'block', marginBottom: '10px' }}>
              Profile Visibility
            </label>

            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(210px, 1fr))', gap: '10px' }}>
              <button
                type="button"
                onClick={() => handleUpdatePrivacyVisibility('private')}
                style={{
                  padding: '14px',
                  borderRadius: 'var(--radius-md)',
                  border: privacyDraft.profileVisibility === 'private'
                    ? '1.5px solid var(--primary)'
                    : '1px solid var(--border-subtle)',
                  backgroundColor: privacyDraft.profileVisibility === 'private'
                    ? 'var(--primary-light)'
                    : 'var(--bg-secondary)',
                  display: 'flex',
                  flexDirection: 'column',
                  alignItems: 'flex-start',
                  gap: '6px',
                  textAlign: 'left',
                  transition: 'border-color 0.15s ease, background-color 0.15s ease',
                }}
              >
                <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', width: '100%' }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '7px' }}>
                    <EyeOff size={15} color="var(--primary)" />
                    <span style={{ fontWeight: 600, fontSize: '0.88rem' }}>Private</span>
                  </div>
                  {privacyDraft.profileVisibility === 'private' && <Check size={14} color="var(--primary)" />}
                </div>
                <p style={{ fontSize: '0.76rem', color: 'var(--text-secondary)', lineHeight: 1.45 }}>
                  Hidden from search, friend discovery, and leaderboards.
                </p>
              </button>

              <button
                type="button"
                onClick={() => handleUpdatePrivacyVisibility('friends')}
                style={{
                  padding: '14px',
                  borderRadius: 'var(--radius-md)',
                  border: privacyDraft.profileVisibility === 'friends'
                    ? '1.5px solid var(--primary)'
                    : '1px solid var(--border-subtle)',
                  backgroundColor: privacyDraft.profileVisibility === 'friends'
                    ? 'var(--primary-light)'
                    : 'var(--bg-secondary)',
                  display: 'flex',
                  flexDirection: 'column',
                  alignItems: 'flex-start',
                  gap: '6px',
                  textAlign: 'left',
                  transition: 'border-color 0.15s ease, background-color 0.15s ease',
                }}
              >
                <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', width: '100%' }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '7px' }}>
                    <Users size={15} color="var(--text-secondary)" />
                    <span style={{ fontWeight: 600, fontSize: '0.88rem' }}>Friends</span>
                  </div>
                  {privacyDraft.profileVisibility === 'friends' && <Check size={14} color="var(--primary)" />}
                </div>
                <p style={{ fontSize: '0.76rem', color: 'var(--text-secondary)', lineHeight: 1.45 }}>
                  Approved friends can view your high-level milestone summary.
                </p>
              </button>

              <button
                type="button"
                onClick={() => handleUpdatePrivacyVisibility('public')}
                style={{
                  padding: '14px',
                  borderRadius: 'var(--radius-md)',
                  border: privacyDraft.profileVisibility === 'public'
                    ? '1.5px solid var(--primary)'
                    : '1px solid var(--border-subtle)',
                  backgroundColor: privacyDraft.profileVisibility === 'public'
                    ? 'var(--primary-light)'
                    : 'var(--bg-secondary)',
                  display: 'flex',
                  flexDirection: 'column',
                  alignItems: 'flex-start',
                  gap: '6px',
                  textAlign: 'left',
                  transition: 'border-color 0.15s ease, background-color 0.15s ease',
                }}
              >
                <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', width: '100%' }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '7px' }}>
                    <Globe size={15} color="var(--accent-cyan)" />
                    <span style={{ fontWeight: 600, fontSize: '0.88rem' }}>Public</span>
                  </div>
                  {privacyDraft.profileVisibility === 'public' && <Check size={14} color="var(--primary)" />}
                </div>
                <p style={{ fontSize: '0.76rem', color: 'var(--text-secondary)', lineHeight: 1.45 }}>
                  Discoverable across HabitFlow search for friend requests.
                </p>
              </button>
            </div>
          </div>

          <div style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
            {[
              {
                key: 'allowFriendRequests' as const,
                title: 'Allow Friend Requests',
                desc: 'Permit other members to send you friend requests.',
                blockedNote: 'Blocked while profile is Private.',
              },
              {
                key: 'participateInLeaderboard' as const,
                title: 'Participate in Leaderboard',
                desc: 'Include your consistency streaks in community or friend leaderboards.',
                blockedNote: 'Excluded while profile is Private.',
              },
              {
                key: 'allowFriendsToSeeProgress' as const,
                title: 'Share Progress Summary with Friends',
                desc: 'Let approved friends view your aggregate completion rate and streak count.',
                blockedNote: 'Hidden while profile is Private.',
              },
            ].map((item) => {
              const checked = privacyDraft[item.key];
              return (
                <div key={item.key} className="habit-row-item">
                  <div style={{ flex: 1, minWidth: '200px' }}>
                    <p style={{ fontWeight: 600, fontSize: '0.865rem', color: 'var(--text-primary)' }}>
                      {item.title}
                    </p>
                    <p style={{ fontSize: '0.76rem', color: 'var(--text-muted)', marginTop: '2px' }}>
                      {item.desc}
                      {privacyDraft.profileVisibility === 'private' && (
                        <span style={{ color: 'var(--accent-amber)', display: 'block', marginTop: '2px' }}>
                          {item.blockedNote}
                        </span>
                      )}
                    </p>
                  </div>

                  <button
                    type="button"
                    role="switch"
                    aria-checked={checked}
                    onClick={() => handleTogglePrivacySetting(item.key)}
                    style={{
                      width: '42px',
                      height: '24px',
                      borderRadius: '999px',
                      backgroundColor: checked ? 'var(--primary)' : 'var(--bg-surface)',
                      border: `1px solid ${checked ? 'var(--primary)' : 'var(--border-strong)'}`,
                      position: 'relative',
                      cursor: 'pointer',
                      transition: 'background-color 0.18s ease, border-color 0.18s ease',
                      flexShrink: 0,
                    }}
                  >
                    <span
                      style={{
                        width: '18px',
                        height: '18px',
                        borderRadius: '50%',
                        backgroundColor: checked ? 'var(--text-inverse)' : 'var(--text-secondary)',
                        position: 'absolute',
                        top: '2px',
                        left: checked ? '20px' : '2px',
                        transition: 'left 0.18s cubic-bezier(0.22, 1, 0.36, 1)',
                      }}
                    />
                  </button>
                </div>
              );
            })}
          </div>

          <div style={{ display: 'flex', justifyContent: 'flex-end', paddingTop: '10px', borderTop: '1px solid var(--border-divider)' }}>
            <button
              type="button"
              onClick={handleSavePrivacySettings}
              disabled={isSavingPrivacy}
              className="btn btn-primary"
            >
              <Save size={14} />
              <span>{isSavingPrivacy ? 'Saving...' : 'Save Privacy Settings'}</span>
            </button>
          </div>
        </div>
      </div>

      {/* Theme Appearance Card */}
      <div className="editorial-settings-group">
        <div className="editorial-settings-aside">
          <h2 className="editorial-settings-heading">Appearance</h2>
          <p className="editorial-settings-desc">Switch between Pale Cream botanical daylight and Deep Forest dark mode.</p>
        </div>
        <div className="card">
          <div className="card-body">
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(150px, 1fr))', gap: '12px' }}>
              {[
                { id: 'light' as const, label: 'Botanical Light', icon: Sun, bg: '#EDF1D6', surface: '#9DC08B', accent: '#609966' },
                { id: 'dark' as const, label: 'Forest Dark', icon: Moon, bg: '#1B2319', surface: '#2F3D2B', accent: '#9DC08B' },
                { id: 'system' as const, label: 'System', icon: Laptop, bg: 'linear-gradient(135deg, #EDF1D6 50%, #1B2319 50%)', surface: 'var(--bg-surface)', accent: 'var(--primary)' },
              ].map((t) => {
                const Icon = t.icon;
                const active = theme === t.id;
                return (
                  <button
                    key={t.id}
                    type="button"
                    onClick={() => handleThemeChange(t.id)}
                    aria-pressed={active}
                    style={{
                      padding: '12px',
                      borderRadius: 'var(--radius-md)',
                      border: active ? '1.5px solid var(--primary)' : '1px solid var(--border-subtle)',
                      backgroundColor: active ? 'var(--primary-light)' : 'var(--bg-surface)',
                      display: 'flex',
                      flexDirection: 'column',
                      alignItems: 'stretch',
                      gap: '10px',
                      transition: 'border-color var(--dur-fast) ease, background-color var(--dur-fast) ease',
                    }}
                  >
                    <div
                      style={{
                        height: '44px',
                        borderRadius: '6px',
                        background: t.bg,
                        border: '1px solid var(--border-subtle)',
                        padding: '6px',
                        display: 'flex',
                        alignItems: 'center',
                        gap: '5px',
                      }}
                      aria-hidden="true"
                    >
                      <div style={{ width: '10px', height: '100%', borderRadius: '3px', backgroundColor: t.surface, opacity: 0.9 }} />
                      <div style={{ flex: 1, height: '100%', borderRadius: '3px', backgroundColor: t.surface, padding: '5px', display: 'flex', flexDirection: 'column', gap: '4px' }}>
                        <span style={{ width: '60%', height: '4px', borderRadius: '2px', backgroundColor: t.accent }} />
                        <span style={{ width: '85%', height: '3px', borderRadius: '2px', backgroundColor: 'var(--border-strong)' }} />
                      </div>
                    </div>
                    <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '6px' }}>
                      <Icon size={15} color={active ? 'var(--primary)' : 'var(--text-muted)'} />
                      <span style={{ fontSize: '0.84rem', fontWeight: 600, color: active ? 'var(--text-primary)' : 'var(--text-secondary)' }}>
                        {t.label}
                      </span>
                    </div>
                  </button>
                );
              })}
            </div>
          </div>
        </div>
      </div>

      {/* Data Export & Backup */}
      <div className="card">
        <div className="card-header">
          <div>
            <h2 className="card-title">Data &amp; Export</h2>
            <span className="card-subtitle">Download your habit library and check-in history</span>
          </div>
        </div>
        <div className="card-body" style={{ display: 'flex', flexWrap: 'wrap', gap: '10px' }}>
          <button type="button" onClick={handleExportCSV} className="btn btn-secondary">
            <FileSpreadsheet size={15} />
            <span>Export CSV</span>
          </button>
          <button type="button" onClick={handleExportJSON} className="btn btn-secondary">
            <Download size={15} />
            <span>Export JSON</span>
          </button>
        </div>
      </div>

      {/* Danger Zone */}
      <div className="card" style={{ borderColor: 'rgba(166, 68, 62, 0.3)' }}>
        <div className="card-header">
          <div>
            <h2 className="card-title" style={{ color: 'var(--error-text)' }}>Danger Zone</h2>
            <span className="card-subtitle">Irreversible data and account actions</span>
          </div>
        </div>
        <div className="card-body" style={{ display: 'flex', flexDirection: 'column', gap: '14px' }}>
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: '12px' }}>
            <div>
              <p style={{ fontWeight: 600, fontSize: '0.875rem' }}>Reset All Habit Data</p>
              <p style={{ fontSize: '0.78rem', color: 'var(--text-muted)' }}>Remove all habits and daily logs for this user</p>
            </div>
            <button type="button" onClick={() => setIsResetModalOpen(true)} className="btn btn-danger">
              <RotateCcw size={14} />
              <span>Reset Data</span>
            </button>
          </div>

          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: '12px', borderTop: '1px solid var(--border-divider)', paddingTop: '14px' }}>
            <div>
              <p style={{ fontWeight: 600, fontSize: '0.875rem' }}>Delete Account</p>
              <p style={{ fontSize: '0.78rem', color: 'var(--text-muted)' }}>Erase your local account session and log out</p>
            </div>
            <button type="button" onClick={() => setIsDeleteModalOpen(true)} className="btn btn-danger">
              <Trash2 size={14} />
              <span>Delete Account</span>
            </button>
          </div>
        </div>
      </div>

      <DeleteConfirmModal
        isOpen={isResetModalOpen}
        onClose={() => setIsResetModalOpen(false)}
        title="Reset All Data"
        message="Are you sure you want to reset all your habits and check-in history? This will give you a clean slate."
        onConfirm={async () => {
          await clearAllData();
        }}
      />

      <DeleteConfirmModal
        isOpen={isDeleteModalOpen}
        onClose={() => setIsDeleteModalOpen(false)}
        title="Delete Account"
        message="Are you sure you want to delete your account session and habit tracking history? You will be logged out immediately."
        onConfirm={async () => {
          await deleteAccount();
        }}
      />
    </div>
  );
};
