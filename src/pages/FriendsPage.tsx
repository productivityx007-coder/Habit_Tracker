import React, { useState } from 'react';
import {
  Users,
  Search,
  UserPlus,
  UserCheck,
  Clock,
  Check,
  X,
  UserMinus,
  ShieldCheck,
  Eye,
} from 'lucide-react';
import { useFriends } from '../context/FriendsContext';
import { UserAvatar } from '../components/common/UserAvatar';
import { FriendProfileModal } from '../components/friends/FriendProfileModal';
import { DeleteConfirmModal } from '../components/habits/DeleteConfirmModal';
import { PageHeader } from '../components/common/PageHeader';
import { EmptyState } from '../components/common/EmptyState';
import type { PublicUserProfile, FriendItem, FriendViewProfile, FriendRequest } from '../types/friend';

export const FriendsPage: React.FC = () => {
  const {
    friends,
    incomingRequests,
    outgoingRequests,
    loading,
    searchUsers,
    sendFriendRequest,
    cancelFriendRequest,
    acceptFriendRequest,
    declineFriendRequest,
    removeFriend,
    getFriendProfile,
  } = useFriends();

  const [activeTab, setActiveTab] = useState<'friends' | 'requests' | 'search'>('friends');
  const [searchQuery, setSearchQuery] = useState('');
  const [searchResults, setSearchResults] = useState<PublicUserProfile[]>([]);
  const [isSearching, setIsSearching] = useState(false);
  const [hasSearched, setHasSearched] = useState(false);

  const [selectedFriendProfile, setSelectedFriendProfile] = useState<FriendViewProfile | null>(null);
  const [isProfileModalOpen, setIsProfileModalOpen] = useState(false);

  const [friendToRemove, setFriendToRemove] = useState<FriendItem | null>(null);
  const [isRemoveModalOpen, setIsRemoveModalOpen] = useState(false);

  const handleSearch = async (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    const query = searchQuery.trim();
    if (!query) {
      setSearchResults([]);
      setHasSearched(false);
      return;
    }

    try {
      setIsSearching(true);
      setHasSearched(true);
      const results = await searchUsers(query);
      setSearchResults(results);
    } catch (err) {
      console.error('Search failed:', err);
    } finally {
      setIsSearching(false);
    }
  };

  const handleOpenFriendProfile = async (friend: FriendItem) => {
    const profile = await getFriendProfile(friend.friendUid);
    if (profile) {
      setSelectedFriendProfile({
        ...profile,
        friendSince: friend.friendSince,
      });
    } else {
      // Fallback when a friend's public profile is private or unavailable
      setSelectedFriendProfile({
        uid: friend.friendUid,
        displayName: friend.friendDisplayName,
        photoURL: friend.friendPhotoURL,
        friendSince: friend.friendSince,
        profileVisibility: 'private',
        allowFriendsToSeeProgress: false,
      });
    }
    setIsProfileModalOpen(true);
  };

  type RelationshipStatus =
    | { type: 'friends' }
    | { type: 'outgoing'; requestId: string }
    | { type: 'incoming'; request: FriendRequest }
    | { type: 'none' };

  const getRelationshipStatus = (targetUid: string): RelationshipStatus => {
    if (friends.some((f) => f.friendUid === targetUid)) {
      return { type: 'friends' };
    }
    const outgoing = outgoingRequests.find((r) => r.toUserId === targetUid);
    if (outgoing) {
      return { type: 'outgoing', requestId: outgoing.id };
    }
    const incoming = incomingRequests.find((r) => r.fromUserId === targetUid);
    if (incoming) {
      return { type: 'incoming', request: incoming };
    }
    return { type: 'none' };
  };

  const totalRequestsCount = incomingRequests.length + outgoingRequests.length;

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '20px' }}>
      <PageHeader
        title="Friends & Social"
        description="Connect with friends, manage requests, and stay accountable together."
        actions={
          <div className="segmented-control" role="tablist" aria-label="Friends sections">
            <button
              type="button"
              role="tab"
              aria-selected={activeTab === 'friends'}
              onClick={() => setActiveTab('friends')}
              className={`segmented-btn ${activeTab === 'friends' ? 'active' : ''}`}
            >
              <Users size={14} />
              <span>Friends</span>
              <span className="badge badge-neutral tabular-nums" style={{ padding: '1px 6px', fontSize: '0.68rem' }}>
                {friends.length}
              </span>
            </button>

            <button
              type="button"
              role="tab"
              aria-selected={activeTab === 'requests'}
              onClick={() => setActiveTab('requests')}
              className={`segmented-btn ${activeTab === 'requests' ? 'active' : ''}`}
            >
              <Clock size={14} />
              <span>Requests</span>
              {totalRequestsCount > 0 && (
                <span
                  className={`badge tabular-nums ${incomingRequests.length > 0 ? 'badge-emerald' : 'badge-neutral'}`}
                  style={{ padding: '1px 6px', fontSize: '0.68rem' }}
                >
                  {totalRequestsCount}
                </span>
              )}
            </button>

            <button
              type="button"
              role="tab"
              aria-selected={activeTab === 'search'}
              onClick={() => setActiveTab('search')}
              className={`segmented-btn ${activeTab === 'search' ? 'active' : ''}`}
            >
              <Search size={14} />
              <span>Discover</span>
            </button>
          </div>
        }
      />

      {/* TAB 1: MY FRIENDS */}
      {activeTab === 'friends' && (
        <div>
          {loading ? (
            <div style={{ display: 'flex', flexDirection: 'column', gap: '10px' }} aria-label="Loading friends">
              <div className="skeleton-row" />
              <div className="skeleton-row" />
              <div className="skeleton-row" />
            </div>
          ) : friends.length === 0 ? (
            <EmptyState
              icon={<Users size={22} />}
              title="No friends connected yet"
              description="Search for HabitFlow members by display name to connect and follow milestones."
              action={
                <button type="button" onClick={() => setActiveTab('search')} className="btn btn-primary">
                  <Search size={15} />
                  <span>Find Friends</span>
                </button>
              }
            />
          ) : (
            <section className="editorial-section" aria-label="Friends Directory">
              <div className="editorial-section-head">
                <h2 className="editorial-section-title">Accountability Circle</h2>
                <span className="editorial-section-meta tabular-nums">
                  {friends.length} {friends.length === 1 ? 'connection' : 'connections'}
                </span>
              </div>

              <div style={{ display: 'flex', flexDirection: 'column' }}>
                {friends.map((friend) => (
                  <div
                    key={friend.friendshipId}
                    style={{
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'space-between',
                      flexWrap: 'wrap',
                      gap: '12px',
                      padding: '14px 6px',
                      borderBottom: '1px solid var(--border-divider)',
                    }}
                  >
                    <div style={{ display: 'flex', alignItems: 'center', gap: '14px', minWidth: 0 }}>
                      <UserAvatar
                        photoURL={friend.friendPhotoURL}
                        displayName={friend.friendDisplayName}
                        style={{
                          width: '44px',
                          height: '44px',
                          borderRadius: '50%',
                          border: '1px solid var(--border-strong)',
                          objectFit: 'cover',
                          flexShrink: 0,
                        }}
                      />
                      <div style={{ minWidth: 0 }}>
                        <p style={{ fontWeight: 600, fontSize: '0.96rem', textOverflow: 'ellipsis', overflow: 'hidden', whiteSpace: 'nowrap' }}>
                          {friend.friendDisplayName}
                        </p>
                        <p style={{ fontSize: '0.76rem', color: 'var(--text-muted)', marginTop: '2px' }}>
                          Connected since{' '}
                          {new Date(friend.friendSince).toLocaleDateString(undefined, {
                            month: 'short',
                            year: 'numeric',
                          })}
                        </p>
                      </div>
                    </div>

                    <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                      <button
                        type="button"
                        onClick={() => handleOpenFriendProfile(friend)}
                        className="btn btn-secondary"
                        style={{ fontSize: '0.8rem', minHeight: '34px' }}
                      >
                        <Eye size={14} />
                        <span>View Profile</span>
                      </button>

                      <button
                        type="button"
                        onClick={() => {
                          setFriendToRemove(friend);
                          setIsRemoveModalOpen(true);
                        }}
                        className="icon-btn"
                        style={{ width: '34px', height: '34px', color: 'var(--text-muted)' }}
                        title="Remove Friend"
                        aria-label="Remove friend"
                      >
                        <UserMinus size={15} />
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            </section>
          )}
        </div>
      )}

      {/* TAB 2: FRIEND REQUESTS */}
      {activeTab === 'requests' && (
        <div style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
          <div className="card">
            <div className="card-header">
              <div>
                <h2 className="card-title">Incoming Requests</h2>
                <span className="card-subtitle">Members who want to connect with you</span>
              </div>
              <span className={`badge tabular-nums ${incomingRequests.length > 0 ? 'badge-emerald' : 'badge-neutral'}`}>
                {incomingRequests.length} Pending
              </span>
            </div>

            <div className="card-body">
              {incomingRequests.length === 0 ? (
                <p style={{ textAlign: 'center', padding: '20px', color: 'var(--text-muted)', fontSize: '0.85rem' }}>
                  No incoming requests right now.
                </p>
              ) : (
                <div style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
                  {incomingRequests.map((req) => (
                    <div key={req.id} className="habit-row-item" style={{ flexWrap: 'wrap' }}>
                      <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
                        <UserAvatar
                          photoURL={req.fromPhotoURL}
                          displayName={req.fromDisplayName}
                          style={{ width: '38px', height: '38px', borderRadius: '50%', border: '1px solid var(--border-strong)' }}
                        />
                        <div>
                          <p style={{ fontWeight: 600, fontSize: '0.9rem' }}>{req.fromDisplayName}</p>
                          <p style={{ fontSize: '0.74rem', color: 'var(--text-muted)' }}>
                            Sent{' '}
                            {new Date(req.createdAt).toLocaleDateString(undefined, {
                              month: 'short',
                              day: 'numeric',
                            })}
                          </p>
                        </div>
                      </div>

                      <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                        <button
                          type="button"
                          onClick={() => acceptFriendRequest(req)}
                          className="btn btn-primary"
                          style={{ fontSize: '0.8rem', minHeight: '34px', padding: '6px 12px' }}
                        >
                          <Check size={14} />
                          <span>Accept</span>
                        </button>
                        <button
                          type="button"
                          onClick={() => declineFriendRequest(req.id)}
                          className="btn btn-secondary"
                          style={{ fontSize: '0.8rem', minHeight: '34px', padding: '6px 12px' }}
                        >
                          <X size={14} />
                          <span>Decline</span>
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>

          <div className="card">
            <div className="card-header">
              <div>
                <h2 className="card-title">Sent Requests</h2>
                <span className="card-subtitle">Requests awaiting a response</span>
              </div>
              <span className="badge badge-neutral tabular-nums">
                {outgoingRequests.length} Sent
              </span>
            </div>

            <div className="card-body">
              {outgoingRequests.length === 0 ? (
                <p style={{ textAlign: 'center', padding: '20px', color: 'var(--text-muted)', fontSize: '0.85rem' }}>
                  No pending sent requests.
                </p>
              ) : (
                <div style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
                  {outgoingRequests.map((req) => (
                    <div key={req.id} className="habit-row-item" style={{ flexWrap: 'wrap' }}>
                      <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
                        <UserAvatar
                          photoURL={req.toPhotoURL}
                          displayName={req.toDisplayName}
                          style={{ width: '38px', height: '38px', borderRadius: '50%', border: '1px solid var(--border-strong)' }}
                        />
                        <div>
                          <p style={{ fontWeight: 600, fontSize: '0.9rem' }}>{req.toDisplayName}</p>
                          <p style={{ fontSize: '0.74rem', color: 'var(--text-muted)' }}>
                            Pending · Sent{' '}
                            {new Date(req.createdAt).toLocaleDateString(undefined, {
                              month: 'short',
                              day: 'numeric',
                            })}
                          </p>
                        </div>
                      </div>

                      <button
                        type="button"
                        onClick={() => cancelFriendRequest(req.id)}
                        className="btn btn-secondary"
                        style={{ fontSize: '0.8rem', minHeight: '34px', padding: '6px 12px' }}
                      >
                        <X size={14} />
                        <span>Cancel</span>
                      </button>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        </div>
      )}

      {/* TAB 3: DISCOVER */}
      {activeTab === 'search' && (
        <div style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
          <div className="card">
            <div className="card-header">
              <div>
                <h2 className="card-title">Discover Members</h2>
                <span className="card-subtitle">Search by display name</span>
              </div>
              <span className="badge badge-emerald">
                <ShieldCheck size={12} />
                <span>Privacy-Safe Search</span>
              </span>
            </div>

            <div className="card-body">
              <form onSubmit={handleSearch} style={{ display: 'flex', gap: '10px', flexWrap: 'wrap' }}>
                <div style={{ position: 'relative', flex: '1 1 220px' }}>
                  <Search
                    size={16}
                    style={{
                      position: 'absolute',
                      left: '12px',
                      top: '50%',
                      transform: 'translateY(-50%)',
                      color: 'var(--text-muted)',
                    }}
                  />
                  <input
                    type="text"
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    placeholder="Search by display name..."
                    className="form-input"
                    style={{ width: '100%', paddingLeft: '36px' }}
                  />
                </div>
                <button
                  type="submit"
                  disabled={isSearching || !searchQuery.trim()}
                  className="btn btn-primary"
                >
                  <Search size={14} />
                  <span>{isSearching ? 'Searching...' : 'Search'}</span>
                </button>
              </form>

              <p style={{ marginTop: '12px', fontSize: '0.76rem', color: 'var(--text-muted)' }}>
                Members with <strong style={{ color: 'var(--text-secondary)', fontWeight: 600 }}>Private</strong> profiles are hidden and never appear in discovery results.
              </p>
            </div>
          </div>

          {hasSearched && (
            <div className="card">
              <div className="card-header">
                <h3 className="card-title">Search Results</h3>
                <span className="card-subtitle tabular-nums">
                  {searchResults.length} {searchResults.length === 1 ? 'member' : 'members'} found
                </span>
              </div>

              <div className="card-body">
                {searchResults.length === 0 ? (
                  <div style={{ textAlign: 'center', padding: '28px 16px', color: 'var(--text-muted)' }}>
                    <p style={{ fontWeight: 600, fontSize: '0.9rem', color: 'var(--text-secondary)', marginBottom: '4px' }}>
                      No members found
                    </p>
                    <p style={{ fontSize: '0.8rem' }}>
                      Try a different display name. Private accounts do not appear in search.
                    </p>
                  </div>
                ) : (
                  <div style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
                    {searchResults.map((target) => {
                      const rel = getRelationshipStatus(target.uid);

                      return (
                        <div key={target.uid} className="habit-row-item" style={{ flexWrap: 'wrap' }}>
                          <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
                            <UserAvatar
                              photoURL={target.photoURL}
                              displayName={target.displayName}
                              style={{ width: '40px', height: '40px', borderRadius: '50%', border: '1px solid var(--border-strong)' }}
                            />
                            <div>
                              <div style={{ display: 'flex', alignItems: 'center', gap: '8px', flexWrap: 'wrap' }}>
                                <p style={{ fontWeight: 600, fontSize: '0.925rem' }}>{target.displayName}</p>
                                <span className={`badge ${target.profileVisibility === 'public' ? 'badge-info' : 'badge-neutral'}`}>
                                  {target.profileVisibility === 'public' ? 'Public' : 'Friends'}
                                </span>
                              </div>
                              <p style={{ fontSize: '0.74rem', color: 'var(--text-muted)', marginTop: '2px' }}>
                                Joined {new Date(target.createdAt).toLocaleDateString(undefined, { month: 'short', year: 'numeric' })}
                              </p>
                            </div>
                          </div>

                          <div>
                            {rel.type === 'friends' ? (
                              <span className="badge badge-emerald">
                                <UserCheck size={13} />
                                <span>Friends</span>
                              </span>
                            ) : rel.type === 'outgoing' ? (
                              <button
                                type="button"
                                onClick={() => cancelFriendRequest(rel.requestId)}
                                className="btn btn-secondary"
                                style={{ fontSize: '0.8rem', minHeight: '34px' }}
                              >
                                <Clock size={13} />
                                <span>Requested · Cancel</span>
                              </button>
                            ) : rel.type === 'incoming' ? (
                              <button
                                type="button"
                                onClick={() => acceptFriendRequest(rel.request)}
                                className="btn btn-primary"
                                style={{ fontSize: '0.8rem', minHeight: '34px' }}
                              >
                                <Check size={13} />
                                <span>Accept Request</span>
                              </button>
                            ) : !target.allowFriendRequests ? (
                              <span className="badge badge-neutral">Requests Off</span>
                            ) : (
                              <button
                                type="button"
                                onClick={() => sendFriendRequest(target)}
                                className="btn btn-primary"
                                style={{ fontSize: '0.8rem', minHeight: '34px' }}
                              >
                                <UserPlus size={14} />
                                <span>Add Friend</span>
                              </button>
                            )}
                          </div>
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>
            </div>
          )}
        </div>
      )}

      <FriendProfileModal
        isOpen={isProfileModalOpen}
        onClose={() => setIsProfileModalOpen(false)}
        profile={selectedFriendProfile}
        onRemoveFriend={(friendUid) => {
          const item = friends.find((f) => f.friendUid === friendUid);
          if (item) {
            setFriendToRemove(item);
            setIsRemoveModalOpen(true);
          }
        }}
      />

      <DeleteConfirmModal
        isOpen={isRemoveModalOpen}
        onClose={() => {
          setIsRemoveModalOpen(false);
          setFriendToRemove(null);
        }}
        title="Remove Friend"
        message={`Are you sure you want to remove ${friendToRemove?.friendDisplayName || 'this friend'} from your friends list?`}
        confirmLabel="Remove Friend"
        cancelLabel="Keep Friend"
        warningText="You will no longer be friends or see each other's social milestones."
        onConfirm={async () => {
          if (friendToRemove) {
            await removeFriend(friendToRemove.friendshipId);
          }
        }}
      />
    </div>
  );
};
