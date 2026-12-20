import { useState } from 'react';
import type { FriendRequest, Language, User } from '../types/litesms';
import { t } from '../utils/i18n';
import {
  formatRelativeTime,
  getFriendshipState,
  getMutualFriendsCount,
  isFollowingUser,
  isSuperAdmin,
  isUserBlocked,
} from '../utils/store';
import { Avatar } from './Avatar';
import {
  Ban,
  MessageCircle,
  Search,
  UserCheck,
  UserMinus,
  UserPlus,
  UserX,
  VerifiedCheck,
} from './Icons';

interface FriendsViewProps {
  currentUser: User;
  users: User[];
  friendRequests: FriendRequest[];
  language: Language;
  nowMs?: number;
  onSendRequest: (targetUserId: string) => void;
  onAcceptRequest: (fromUserId: string) => void;
  onDeclineRequest: (fromUserId: string) => void;
  onRemoveFriend: (otherUserId: string) => void;
  onToggleFollow: (targetUserId: string) => void;
  onToggleBlock: (targetUserId: string) => void;
  onViewProfile: (userId: string) => void;
  onOpenMessage: (userId: string) => void;
}

type FriendsSubTab = 'requests' | 'sent' | 'all' | 'suggest' | 'blocked';

export function FriendsView({
  currentUser,
  users,
  friendRequests,
  language,
  nowMs,
  onSendRequest,
  onAcceptRequest,
  onDeclineRequest,
  onRemoveFriend,
  onToggleFollow,
  onToggleBlock,
  onViewProfile,
  onOpenMessage,
}: FriendsViewProps) {
  const hasIncoming = users.some(
    (u) =>
      u.id !== currentUser.id &&
      !u.isBanned &&
      !isUserBlocked(currentUser, u.id) &&
      getFriendshipState(friendRequests, currentUser.id, u.id) === 'incoming',
  );
  const [subTab, setSubTab] = useState<FriendsSubTab>(hasIncoming ? 'requests' : 'suggest');
  const [query, setQuery] = useState('');

  const others = users.filter((u) => u.id !== currentUser.id && !u.isBanned);
  const nonBlocked = others.filter((u) => !isUserBlocked(currentUser, u.id));
  const blockedUsers = others.filter((u) => isUserBlocked(currentUser, u.id));

  const q = query.trim().toLowerCase();
  const matches = (u: User) =>
    !q ||
    u.fullName.toLowerCase().includes(q) ||
    u.location.toLowerCase().includes(q) ||
    u.username.toLowerCase().includes(q) ||
    (u.workplace || '').toLowerCase().includes(q) ||
    (u.education || '').toLowerCase().includes(q);

  const incoming = nonBlocked.filter(
    (u) => matches(u) && getFriendshipState(friendRequests, currentUser.id, u.id) === 'incoming',
  );
  const sent = nonBlocked.filter(
    (u) => matches(u) && getFriendshipState(friendRequests, currentUser.id, u.id) === 'outgoing',
  );
  const accepted = nonBlocked.filter(
    (u) => matches(u) && getFriendshipState(friendRequests, currentUser.id, u.id) === 'friends',
  );
  const suggestions = nonBlocked.filter(
    (u) => matches(u) && getFriendshipState(friendRequests, currentUser.id, u.id) === 'none',
  );
  const filteredBlocked = blockedUsers.filter(matches);

  const totalIncoming = nonBlocked.filter(
    (u) => getFriendshipState(friendRequests, currentUser.id, u.id) === 'incoming',
  ).length;
  const totalSent = nonBlocked.filter(
    (u) => getFriendshipState(friendRequests, currentUser.id, u.id) === 'outgoing',
  ).length;
  const totalFriends = nonBlocked.filter(
    (u) => getFriendshipState(friendRequests, currentUser.id, u.id) === 'friends',
  ).length;

  function getReqTime(otherId: string): string | null {
    const match = friendRequests.find(
      (r) =>
        (r.fromUserId === otherId && r.toUserId === currentUser.id) ||
        (r.fromUserId === currentUser.id && r.toUserId === otherId),
    );
    return match ? formatRelativeTime(match.createdAt, language, nowMs) : null;
  }

  function renderPersonHeader(user: User, extraTime?: string | null) {
    const mutual = getMutualFriendsCount(friendRequests, currentUser.id, user.id);
    return (
      <button
        type="button"
        className="ls-friend-top-btn"
        onClick={() => onViewProfile(user.id)}
      >
        <Avatar user={user} size={52} />
        <div style={{ minWidth: 0, textAlign: 'left' }}>
          <div className="ls-post-name">
            <span className="ls-truncate">{user.fullName}</span>
            {user.isVerified && <VerifiedCheck size={14} />}
          </div>
          <div className="ls-meta-line ls-truncate">{user.workplace || user.location}</div>
          <div className="ls-meta-line" style={{ fontSize: 11 }}>
            {mutual > 0 && (
              <span>
                {mutual} {t(language, 'mutualFriendsCount')}
              </span>
            )}
            {mutual > 0 && extraTime && <span aria-hidden="true"> · </span>}
            {extraTime && <span>{extraTime}</span>}
          </div>
        </div>
      </button>
    );
  }

  return (
    <section className="ls-card" style={{ overflow: 'hidden' }} aria-label={t(language, 'friendsTitle')}>
      <div className="ls-card-header">
        <h2 className="ls-card-title">{t(language, 'friendsTitle')}</h2>
        <span className="tabular" style={{ fontSize: 12, color: 'var(--ls-muted)' }}>
          {totalFriends} {t(language, 'mutualFriends')}
        </span>
      </div>

      <div style={{ padding: '10px 14px 0' }}>
        <div className="ls-search-wrap">
          <Search size={16} className="ls-search-icon" />
          <label htmlFor="friends-search" className="sr-only">
            {t(language, 'searchFriendsPlaceholder')}
          </label>
          <input
            id="friends-search"
            type="search"
            className="ls-search-input"
            style={{ background: 'var(--ls-bg)' }}
            placeholder={t(language, 'searchFriendsPlaceholder')}
            value={query}
            onChange={(e) => setQuery(e.target.value)}
          />
        </div>
      </div>

      <div className="ls-segmented ls-friends-tabs" role="tablist" style={{ marginTop: 10 }}>
        <button
          type="button"
          role="tab"
          aria-selected={subTab === 'requests'}
          className={`ls-seg-btn ${subTab === 'requests' ? 'active' : ''}`}
          onClick={() => setSubTab('requests')}
        >
          {t(language, 'friendsSubRequests')}
          {totalIncoming > 0 ? ` (${totalIncoming})` : ''}
        </button>
        <button
          type="button"
          role="tab"
          aria-selected={subTab === 'sent'}
          className={`ls-seg-btn ${subTab === 'sent' ? 'active' : ''}`}
          onClick={() => setSubTab('sent')}
        >
          {t(language, 'friendsSubSent')}
          {totalSent > 0 ? ` (${totalSent})` : ''}
        </button>
        <button
          type="button"
          role="tab"
          aria-selected={subTab === 'all'}
          className={`ls-seg-btn ${subTab === 'all' ? 'active' : ''}`}
          onClick={() => setSubTab('all')}
        >
          {t(language, 'friendsSubAll')} ({totalFriends})
        </button>
        <button
          type="button"
          role="tab"
          aria-selected={subTab === 'suggest'}
          className={`ls-seg-btn ${subTab === 'suggest' ? 'active' : ''}`}
          onClick={() => setSubTab('suggest')}
        >
          {t(language, 'friendsSubSuggest')}
        </button>
        <button
          type="button"
          role="tab"
          aria-selected={subTab === 'blocked'}
          className={`ls-seg-btn ${subTab === 'blocked' ? 'active' : ''}`}
          onClick={() => setSubTab('blocked')}
        >
          {t(language, 'friendsSubBlocked')}
          {blockedUsers.length > 0 ? ` (${blockedUsers.length})` : ''}
        </button>
      </div>

      {subTab === 'requests' && (
        <div className="ls-friends-grid">
          {incoming.length === 0 ? (
            <div className="ls-empty" style={{ gridColumn: '1 / -1' }}>
              {t(language, 'noRequests')}
            </div>
          ) : (
            incoming.map((user) => (
              <article key={user.id} className="ls-friend-card">
                {renderPersonHeader(user, getReqTime(user.id))}
                <div className="ls-grid-2">
                  <button
                    type="button"
                    className="ls-btn ls-btn-blue ls-btn-sm"
                    onClick={() => onAcceptRequest(user.id)}
                  >
                    <UserCheck size={14} />
                    <span>{t(language, 'acceptRequest')}</span>
                  </button>
                  <button
                    type="button"
                    className="ls-btn ls-btn-light ls-btn-sm"
                    onClick={() => onDeclineRequest(user.id)}
                  >
                    <UserX size={14} />
                    <span>{t(language, 'declineRequest')}</span>
                  </button>
                </div>
              </article>
            ))
          )}
        </div>
      )}

      {subTab === 'sent' && (
        <div className="ls-friends-grid">
          {sent.length === 0 ? (
            <div className="ls-empty" style={{ gridColumn: '1 / -1' }}>
              {t(language, 'noSentRequests')}
            </div>
          ) : (
            sent.map((user) => (
              <article key={user.id} className="ls-friend-card">
                {renderPersonHeader(user, getReqTime(user.id))}
                <div className="ls-grid-2">
                  <button
                    type="button"
                    className="ls-btn ls-btn-light ls-btn-sm"
                    onClick={() => onRemoveFriend(user.id)}
                  >
                    <UserX size={14} />
                    <span>{t(language, 'cancelRequest')}</span>
                  </button>
                  <button
                    type="button"
                    className="ls-btn ls-btn-outline ls-btn-sm"
                    onClick={() => onViewProfile(user.id)}
                  >
                    <span>{t(language, 'viewProfile')}</span>
                  </button>
                </div>
              </article>
            ))
          )}
        </div>
      )}

      {subTab === 'all' && (
        <div className="ls-friends-grid">
          {accepted.length === 0 ? (
            <div className="ls-empty" style={{ gridColumn: '1 / -1' }}>
              {t(language, 'noFriendsYet')}
            </div>
          ) : (
            accepted.map((user) => (
              <article key={user.id} className="ls-friend-card">
                {renderPersonHeader(user)}
                <div className="ls-grid-2">
                  <button
                    type="button"
                    className="ls-btn ls-btn-blue ls-btn-sm"
                    onClick={() => onOpenMessage(user.id)}
                  >
                    <MessageCircle size={14} />
                    <span>{t(language, 'messageBtn')}</span>
                  </button>
                  <button
                    type="button"
                    className="ls-btn ls-btn-outline ls-btn-sm"
                    onClick={() => onRemoveFriend(user.id)}
                  >
                    <UserMinus size={14} />
                    <span>{t(language, 'unfriend')}</span>
                  </button>
                </div>
              </article>
            ))
          )}
        </div>
      )}

      {subTab === 'suggest' && (
        <div className="ls-friends-grid">
          {suggestions.length === 0 ? (
            <div className="ls-empty" style={{ gridColumn: '1 / -1' }}>
              {t(language, 'noSuggestions')}
            </div>
          ) : (
            suggestions.map((user) => {
              const following = isFollowingUser(currentUser, user.id);
              return (
                <article key={user.id} className="ls-friend-card">
                  {renderPersonHeader(user)}
                  <div className="ls-tri-action-row">
                    <button
                      type="button"
                      className="ls-btn ls-btn-blue ls-btn-sm ls-tri-btn"
                      onClick={() => onSendRequest(user.id)}
                    >
                      <UserPlus size={14} />
                      <span>{t(language, 'addFriend')}</span>
                    </button>
                    <button
                      type="button"
                      className={`ls-btn ls-btn-sm ls-tri-btn ${following ? 'ls-btn-light' : 'ls-btn-outline'}`}
                      onClick={() => onToggleFollow(user.id)}
                    >
                      <span>{following ? t(language, 'followingBtn') : t(language, 'followBtn')}</span>
                    </button>
                    <button
                      type="button"
                      className="ls-btn ls-btn-light ls-btn-sm ls-tri-btn"
                      onClick={() => onOpenMessage(user.id)}
                    >
                      <MessageCircle size={14} />
                      <span>{t(language, 'messageBtn')}</span>
                    </button>
                  </div>
                  {!isSuperAdmin(user) && (
                    <div className="ls-friend-card-footer" style={{ justifyContent: 'flex-end' }}>
                      <button
                        type="button"
                        className="ls-text-link-btn danger"
                        onClick={() => onToggleBlock(user.id)}
                      >
                        <Ban size={13} />
                        <span>{t(language, 'blockBtn')}</span>
                      </button>
                    </div>
                  )}
                </article>
              );
            })
          )}
        </div>
      )}

      {subTab === 'blocked' && (
        <div className="ls-friends-grid">
          {filteredBlocked.length === 0 ? (
            <div className="ls-empty" style={{ gridColumn: '1 / -1' }}>
              {t(language, 'noBlockedUsers')}
            </div>
          ) : (
            filteredBlocked.map((user) => (
              <article key={user.id} className="ls-friend-card">
                {renderPersonHeader(user)}
                <button
                  type="button"
                  className="ls-btn ls-btn-light ls-btn-sm ls-btn-full"
                  onClick={() => onToggleBlock(user.id)}
                >
                  <span>{t(language, 'unblockBtn')}</span>
                </button>
              </article>
            ))
          )}
        </div>
      )}
    </section>
  );
}
