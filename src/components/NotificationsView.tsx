import { useState } from 'react';
import type { AppNotification, Language, User } from '../types/litesms';
import { t } from '../utils/i18n';
import { formatRelativeTime } from '../utils/store';
import { Avatar } from './Avatar';
import {
  Bell,
  BellOff,
  CheckCheck,
  MessageCircle,
  PhoneIncoming,
  Share2,
  Sparkles,
  ThumbsUp,
  Trash2,
  UserPlus,
  GroupsPagesIcon,
  VerifiedCheck,
} from './Icons';

interface NotificationsViewProps {
  currentUser: User;
  users: User[];
  notifications: AppNotification[];
  language: Language;
  nowMs?: number;
  onMarkRead: (notifId: string) => void;
  onMarkAllRead: () => void;
  onClearAll: () => void;
  onDelete: (notifId: string) => void;
  onOpenNotification: (notif: AppNotification) => void;
  onNotify: (msg: string) => void;
}

function getSafeBrowserPermission(): string {
  try {
    if (typeof window === 'undefined' || typeof Notification === 'undefined') {
      return 'unsupported';
    }
    return Notification.permission || 'default';
  } catch {
    return 'unsupported';
  }
}

export function NotificationsView({
  currentUser,
  users,
  notifications,
  language,
  nowMs,
  onMarkRead,
  onMarkAllRead,
  onClearAll,
  onDelete,
  onOpenNotification,
  onNotify,
}: NotificationsViewProps) {
  const [filter, setFilter] = useState<'all' | 'unread'>('all');
  const [browserPerm, setBrowserPerm] = useState<string>(() => getSafeBrowserPermission());

  const userMap = new Map(users.map((u) => [u.id, u]));
  const mine = notifications.filter(
    (n) => n.recipientId === currentUser.id && userMap.has(n.actorId),
  );
  const unreadCount = mine.filter((n) => !n.read).length;
  const visible = filter === 'unread' ? mine.filter((n) => !n.read) : mine;

  function renderIcon(type: AppNotification['type']) {
    switch (type) {
      case 'like':
        return <ThumbsUp size={13} />;
      case 'comment':
      case 'message':
        return <MessageCircle size={13} />;
      case 'share':
        return <Share2 size={13} />;
      case 'friend_request':
      case 'friend_accept':
        return <UserPlus size={13} />;
      case 'call':
        return <PhoneIncoming size={13} />;
      case 'story_react':
        return <Sparkles size={13} />;
      case 'group_post':
      case 'group_join':
        return <GroupsPagesIcon size={14} strokeWidth={2} />;
      default:
        return <Bell size={13} />;
    }
  }

  function handleRequestBrowserPermission() {
    try {
      if (typeof window === 'undefined' || typeof Notification === 'undefined') {
        setBrowserPerm('unsupported');
        onNotify(t(language, 'browserAlertsUnsupported'));
        return;
      }
      const handlePerm = (perm: NotificationPermission) => {
        setBrowserPerm(perm);
        if (perm === 'granted') {
          onNotify(t(language, 'toastBrowserAlertsOn'));
        } else {
          onNotify(t(language, 'toastBrowserAlertsBlocked'));
        }
      };
      const maybePromise = Notification.requestPermission(handlePerm);
      if (maybePromise && typeof maybePromise.then === 'function') {
        maybePromise.then(handlePerm).catch(() => {
          onNotify(t(language, 'toastBrowserAlertsBlocked'));
        });
      }
    } catch {
      onNotify(t(language, 'toastBrowserAlertsBlocked'));
    }
  }

  return (
    <section className="ls-card" aria-label={t(language, 'notificationsTitle')}>
      <div className="ls-card-header" style={{ flexWrap: 'wrap', gap: 10 }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
          <h2 className="ls-card-title">{t(language, 'notificationsTitle')}</h2>
          {unreadCount > 0 && <span className="ls-unread-pill tabular">{unreadCount}</span>}
        </div>
        <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap', alignItems: 'center' }}>
          {browserPerm !== 'unsupported' && browserPerm !== 'granted' && (
            <button
              type="button"
              className="ls-btn ls-btn-light ls-btn-sm"
              onClick={handleRequestBrowserPermission}
            >
              <BellOff size={14} />
              <span>{t(language, 'enableBrowserAlerts')}</span>
            </button>
          )}
          {browserPerm === 'granted' && (
            <span className="ls-status-inline">
              <Bell size={13} />
              <span>{t(language, 'browserAlertsOn')}</span>
            </span>
          )}
          {unreadCount > 0 && (
            <button
              type="button"
              className="ls-btn ls-btn-blue ls-btn-sm"
              onClick={onMarkAllRead}
            >
              <CheckCheck size={14} />
              <span>{t(language, 'markAllRead')}</span>
            </button>
          )}
          {mine.length > 0 && (
            <button
              type="button"
              className="ls-btn ls-btn-outline ls-btn-sm"
              onClick={onClearAll}
            >
              <Trash2 size={14} />
              <span>{t(language, 'clearAllNotifs')}</span>
            </button>
          )}
        </div>
      </div>

      <div className="ls-segmented" role="tablist">
        <button
          type="button"
          role="tab"
          aria-selected={filter === 'all'}
          className={`ls-seg-btn ${filter === 'all' ? 'active' : ''}`}
          onClick={() => setFilter('all')}
        >
          {t(language, 'filterAllChats')} ({mine.length})
        </button>
        <button
          type="button"
          role="tab"
          aria-selected={filter === 'unread'}
          className={`ls-seg-btn ${filter === 'unread' ? 'active' : ''}`}
          onClick={() => setFilter('unread')}
        >
          {t(language, 'filterUnreadChats')} ({unreadCount})
        </button>
      </div>

      <div>
        {visible.length === 0 ? (
          <div className="ls-empty">{t(language, 'noNotifications')}</div>
        ) : (
          visible.map((notif) => {
            const actor = userMap.get(notif.actorId);
            if (!actor) return null;
            return (
              <div
                key={notif.id}
                className={`ls-notif-row ${notif.read ? '' : 'unread'}`}
              >
                <button
                  type="button"
                  className="ls-notif-main"
                  onClick={() => {
                    onMarkRead(notif.id);
                    onOpenNotification(notif);
                  }}
                >
                  <div className="ls-notif-avatar-wrap">
                    <Avatar user={actor} size={44} />
                    <span className={`ls-notif-type-badge type-${notif.type}`}>
                      {renderIcon(notif.type)}
                    </span>
                  </div>
                  <div className="ls-notif-body">
                    <div className="ls-notif-text">
                      <strong>{actor.fullName}</strong>{' '}
                      {actor.isVerified && (
                        <span style={{ display: 'inline-flex', verticalAlign: 'middle', marginRight: 4 }}>
                          <VerifiedCheck size={12} />
                        </span>
                      )}
                      <span>{notif.text}</span>
                    </div>
                    <div className="ls-meta-line">
                      {formatRelativeTime(notif.createdAt, language, nowMs)}
                    </div>
                  </div>
                  {!notif.read && <span className="ls-notif-dot" aria-label="Unread" />}
                </button>
                <button
                  type="button"
                  className="ls-icon-circle"
                  style={{ width: 32, height: 32, color: 'var(--ls-muted)', flexShrink: 0 }}
                  aria-label="Delete notification"
                  onClick={() => onDelete(notif.id)}
                >
                  <Trash2 size={14} />
                </button>
              </div>
            );
          })
        )}
      </div>
    </section>
  );
}
