import React, { useEffect, useState, useRef } from 'react';
import { NavLink, useNavigate } from 'react-router-dom';
import {
  LayoutDashboard,
  Table2,
  CheckSquare,
  CalendarDays,
  BarChart3,
  Settings,
  LogOut,
  X,
  ChevronLeft,
  ChevronRight,
  ChevronUp,
  Users,
  User as UserIcon,
} from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { UserAvatar } from '../common/UserAvatar';
import { HabitFlowIcon } from '../common/HabitFlowIcon';

interface SidebarProps {
  isMobileOpen: boolean;
  onCloseMobile: () => void;
  isCollapsed: boolean;
  onToggleCollapse: () => void;
}

export const Sidebar: React.FC<SidebarProps> = ({ 
  isMobileOpen, 
  onCloseMobile, 
  isCollapsed,
  onToggleCollapse
}) => {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const [isProfileMenuOpen, setIsProfileMenuOpen] = useState(false);
  const profileMenuRef = useRef<HTMLDivElement>(null);
  const effectiveCollapsed = isCollapsed && !isMobileOpen;

  // Close mobile drawer or profile popover on Escape key press
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        if (isProfileMenuOpen) setIsProfileMenuOpen(false);
        if (isMobileOpen) onCloseMobile();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isMobileOpen, isProfileMenuOpen, onCloseMobile]);

  // Close profile menu when clicking outside
  useEffect(() => {
    if (!isProfileMenuOpen) return;
    const handleClickOutside = (e: MouseEvent) => {
      if (profileMenuRef.current && !profileMenuRef.current.contains(e.target as Node)) {
        setIsProfileMenuOpen(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, [isProfileMenuOpen]);

  // Lock body scroll when mobile drawer is open
  useEffect(() => {
    if (isMobileOpen) {
      document.body.style.overflow = 'hidden';
    } else {
      document.body.style.overflow = '';
    }
    return () => {
      document.body.style.overflow = '';
    };
  }, [isMobileOpen]);

  const navItems = [
    { to: '/dashboard', label: 'Dashboard', icon: LayoutDashboard },
    { to: '/matrix', label: 'Habit Matrix', icon: Table2 },
    { to: '/habits', label: 'Manage Habits', icon: CheckSquare },
    { to: '/calendar', label: 'Calendar', icon: CalendarDays },
    { to: '/analytics', label: 'Analytics', icon: BarChart3 },
    { to: '/friends', label: 'Friends', icon: Users },
    { to: '/settings', label: 'Settings', icon: Settings },
  ];

  return (
    <>
      {/* Mobile Backdrop Overlay */}
      {isMobileOpen && (
        <div 
          className="drawer-overlay animate-fade-in" 
          onClick={onCloseMobile} 
          aria-label="Close menu overlay"
          role="button"
          tabIndex={0}
          onKeyDown={(e) => {
            if (e.key === 'Enter' || e.key === ' ') onCloseMobile();
          }}
        />
      )}

      {/* Sidebar / Mobile Drawer */}
      <aside 
        className={`app-sidebar ${effectiveCollapsed ? 'collapsed' : ''} ${isMobileOpen ? 'mobile-open' : ''}`}
        aria-label="Main Navigation"
      >
        {/* Brand Header */}
        <div className="sidebar-brand">
          <div className="brand-content">
            <div className="brand-icon-wrapper" title="HabitFlow">
              <HabitFlowIcon size={18} />
            </div>
            {!effectiveCollapsed && (
              <div className="brand-text-wrap">
                <span className="brand-title">HabitFlow</span>
              </div>
            )}
          </div>

          {/* Mobile close button (only visible in mobile drawer) */}
          <button 
            type="button"
            onClick={onCloseMobile} 
            className="mobile-close-btn"
            aria-label="Close menu"
          >
            <X size={20} />
          </button>
        </div>

        {/* Navigation Items */}
        <nav className="sidebar-nav">
          {navItems.map((item) => {
            const Icon = item.icon;
            return (
              <NavLink 
                key={item.to}
                to={item.to} 
                className={({ isActive }) => `nav-link ${isActive ? 'active' : ''}`}
                onClick={onCloseMobile}
                title={effectiveCollapsed ? item.label : undefined}
                data-tooltip={item.label}
              >
                <span className="nav-icon-wrap">
                  <Icon size={18} strokeWidth={1.85} />
                </span>
                {!effectiveCollapsed && <span className="nav-label">{item.label}</span>}
              </NavLink>
            );
          })}
        </nav>

        {/* Bottom-Anchored Account & Collapse Controls */}
        <div className="sidebar-bottom-stack">
          {/* Collapse toggle button for Desktop */}
          <div className="sidebar-collapse-bar">
            <button
              type="button"
              onClick={onToggleCollapse}
              className="collapse-toggle-btn"
              title={effectiveCollapsed ? 'Expand sidebar' : 'Collapse sidebar'}
              aria-label={effectiveCollapsed ? 'Expand sidebar' : 'Collapse sidebar'}
            >
              {effectiveCollapsed ? (
                <ChevronRight size={18} />
              ) : (
                <>
                  <ChevronLeft size={17} />
                  <span style={{ fontSize: '0.8rem', fontWeight: 600 }}>Collapse</span>
                </>
              )}
            </button>
          </div>

          {/* Footer User Profile & Account Menu */}
          <div className="sidebar-footer" ref={profileMenuRef}>
            {isProfileMenuOpen && user && (
              <div className="profile-popover animate-popover" role="menu" aria-label="Account options">
                <div className="profile-popover-header">
                  <p className="user-name">{user.displayName || 'Explorer'}</p>
                  <p className="user-role">{user.isGuest ? 'Demo Mode' : user.email}</p>
                </div>
                <button
                  type="button"
                  role="menuitem"
                  className="profile-popover-item"
                  onClick={() => {
                    setIsProfileMenuOpen(false);
                    onCloseMobile();
                    navigate('/settings');
                  }}
                >
                  <UserIcon size={14} />
                  <span>Profile &amp; Settings</span>
                </button>
                <button
                  type="button"
                  role="menuitem"
                  className="profile-popover-item"
                  onClick={() => {
                    setIsProfileMenuOpen(false);
                    onCloseMobile();
                    navigate('/friends');
                  }}
                >
                  <Users size={14} />
                  <span>Friends Circle</span>
                </button>
                <div className="profile-popover-divider" />
                <button
                  type="button"
                  role="menuitem"
                  className="profile-popover-item is-danger"
                  onClick={() => {
                    setIsProfileMenuOpen(false);
                    onCloseMobile();
                    logout();
                  }}
                >
                  <LogOut size={14} />
                  <span>Log out</span>
                </button>
              </div>
            )}

            {user && (
              <div className={`user-badge-container ${effectiveCollapsed ? 'collapsed' : ''}`}>
                <button
                  type="button"
                  onClick={() => setIsProfileMenuOpen((prev) => !prev)}
                  className="user-profile-trigger"
                  aria-expanded={isProfileMenuOpen}
                  aria-haspopup="menu"
                  title={effectiveCollapsed ? `${user.displayName || 'Explorer'} — Account menu` : 'Open account menu'}
                >
                  <UserAvatar
                    photoURL={user.photoURL}
                    displayName={user.displayName}
                    className="user-avatar"
                  />
                  {!effectiveCollapsed && (
                    <>
                      <div className="user-info-text">
                        <p className="user-name">{user.displayName || 'Explorer'}</p>
                        <p className="user-role">{user.isGuest ? 'Demo Mode' : user.email}</p>
                      </div>
                      <ChevronUp
                        size={14}
                        style={{
                          color: 'var(--text-muted)',
                          flexShrink: 0,
                          transform: isProfileMenuOpen ? 'rotate(180deg)' : 'rotate(0deg)',
                          transition: 'transform var(--dur-fast) var(--ease-out)',
                        }}
                      />
                    </>
                  )}
                </button>
                {!effectiveCollapsed && (
                  <button
                    type="button"
                    onClick={logout}
                    className="btn-ghost logout-btn"
                    title="Log out"
                    aria-label="Log out"
                  >
                    <LogOut size={16} />
                  </button>
                )}
              </div>
            )}
          </div>
        </div>
      </aside>
    </>
  );
};
