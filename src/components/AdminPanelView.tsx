import { useState } from 'react';
import type { Language, Post, User } from '../types/litesms';
import { t } from '../utils/i18n';
import { computeAdminStats, formatRelativeTime } from '../utils/store';
import { Avatar } from './Avatar';
import {
  BadgeCheck,
  Ban,
  Download,
  Shield,
  Trash2,
  VerifiedCheck,
} from './Icons';

interface AdminPanelViewProps {
  currentUser: User;
  users: User[];
  posts: Post[];
  language: Language;
  onToggleVerify: (userId: string) => void;
  onToggleBan: (userId: string) => void;
  onDeletePost: (postId: string) => void;
  onNotify: (text: string) => void;
}

type AdminSubTab = 'users' | 'posts' | 'export';

export function AdminPanelView({
  currentUser,
  users,
  posts,
  language,
  onToggleVerify,
  onToggleBan,
  onDeletePost,
  onNotify,
}: AdminPanelViewProps) {
  const [subTab, setSubTab] = useState<AdminSubTab>('users');
  const stats = computeAdminStats({
    users,
    posts,
    stories: [],
    messages: [],
    friendRequests: [],
    gallery: [],
    communities: [],
    notifications: [],
    savedLocations: [],
    language,
    currentUserId: currentUser.id,
  });
  const userMap = new Map(users.map((u) => [u.id, u]));

  function roleLabel(role: User['role']): string {
    if (role === 'superadmin') return t(language, 'roleSuperAdmin');
    if (role === 'admin') return t(language, 'roleAdmin');
    return t(language, 'roleUser');
  }

  return (
    <section className="ls-card" style={{ overflow: 'hidden' }} aria-label={t(language, 'adminTitle')}>
      <div className="ls-admin-hero">
        <h2 className="ls-admin-title">
          <Shield size={20} />
          <span>{t(language, 'adminTitle')}</span>
        </h2>
        <p className="ls-admin-subtitle">{t(language, 'adminSubtitle')}</p>
      </div>

      {/* Live Stats */}
      <div className="ls-stats-grid tabular">
        <div className="ls-stat-tile">
          <div className="ls-stat-number">{stats.totalUsers}</div>
          <div className="ls-stat-label">{t(language, 'statTotalUsers')}</div>
        </div>
        <div className="ls-stat-tile">
          <div className="ls-stat-number">{stats.verifiedUsers}</div>
          <div className="ls-stat-label">{t(language, 'statVerifiedUsers')}</div>
        </div>
        <div className="ls-stat-tile">
          <div className="ls-stat-number">{stats.totalPosts}</div>
          <div className="ls-stat-label">{t(language, 'statTotalPosts')}</div>
        </div>
      </div>

      {/* Sub-navigation */}
      <div className="ls-segmented" role="tablist">
        <button
          type="button"
          role="tab"
          aria-selected={subTab === 'users'}
          className={`ls-seg-btn ${subTab === 'users' ? 'active' : ''}`}
          onClick={() => setSubTab('users')}
        >
          {t(language, 'adminSubUsers')}
        </button>
        <button
          type="button"
          role="tab"
          aria-selected={subTab === 'posts'}
          className={`ls-seg-btn ${subTab === 'posts' ? 'active' : ''}`}
          onClick={() => setSubTab('posts')}
        >
          {t(language, 'adminSubPosts')}
        </button>
        <button
          type="button"
          role="tab"
          aria-selected={subTab === 'export'}
          className={`ls-seg-btn ${subTab === 'export' ? 'active' : ''}`}
          onClick={() => setSubTab('export')}
        >
          {t(language, 'adminSubExport')}
        </button>
      </div>

      {subTab === 'users' && (
        <div>
          {users.map((user) => {
            const isSuper = user.role === 'superadmin';
            return (
              <div key={user.id} className="ls-admin-user-row">
                <div className="ls-admin-user-top">
                  <Avatar user={user} size={42} />
                  <div style={{ flex: 1, minWidth: 0 }}>
                    <div
                      style={{
                        fontWeight: 700,
                        fontSize: 15,
                        display: 'flex',
                        alignItems: 'center',
                        gap: 5,
                      }}
                    >
                      <span>{user.fullName}</span>
                      {user.isVerified && <VerifiedCheck size={14} />}
                    </div>
                    <div className="ls-meta-line">
                      <span>{user.contact}</span>
                      <span aria-hidden="true">·</span>
                      <span style={{ fontWeight: 600 }}>{roleLabel(user.role)}</span>
                      <span aria-hidden="true">·</span>
                      <span
                        style={{
                          color: user.isBanned ? 'var(--ls-red)' : '#2E7D32',
                          fontWeight: 600,
                        }}
                      >
                        {user.isBanned
                          ? t(language, 'statusBanned')
                          : t(language, 'statusActive')}
                      </span>
                    </div>
                  </div>
                </div>

                <div className="ls-admin-actions" style={{ gridTemplateColumns: 'repeat(2, 1fr)' }}>
                  <button
                    type="button"
                    className={`ls-btn ls-btn-sm ${
                      user.isVerified ? 'ls-btn-light' : 'ls-btn-blue'
                    }`}
                    style={{ fontSize: 12, padding: '6px 8px' }}
                    onClick={() => onToggleVerify(user.id)}
                  >
                    <BadgeCheck size={14} />
                    <span>
                      {user.isVerified
                        ? t(language, 'unverifyBtn')
                        : t(language, 'verifyBtn')}
                    </span>
                  </button>

                  <button
                    type="button"
                    className={`ls-btn ls-btn-sm ${
                      user.isBanned ? 'ls-btn-green' : 'ls-btn-red'
                    }`}
                    style={{ fontSize: 12, padding: '6px 8px', opacity: isSuper ? 0.5 : 1 }}
                    disabled={isSuper}
                    onClick={() => onToggleBan(user.id)}
                  >
                    <Ban size={14} />
                    <span>
                      {user.isBanned
                        ? t(language, 'unbanBtn')
                        : t(language, 'banBtn')}
                    </span>
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {subTab === 'posts' && (
        <div>
          {posts.length === 0 ? (
            <div className="ls-empty">{t(language, 'noPosts')}</div>
          ) : (
            posts.map((post) => {
              const author = userMap.get(post.authorId);
              return (
                <div key={post.id} className="ls-admin-mod-post">
                  <div style={{ flex: 1, minWidth: 0 }}>
                    <div
                      style={{
                        fontWeight: 700,
                        fontSize: 14,
                        display: 'flex',
                        alignItems: 'center',
                        gap: 5,
                      }}
                    >
                      <span>{author?.fullName || 'Unknown'}</span>
                      {author?.isVerified && <VerifiedCheck size={13} />}
                      <span style={{ fontSize: 12, color: 'var(--ls-muted)', fontWeight: 400 }}>
                        · {formatRelativeTime(post.createdAt, language)}
                      </span>
                    </div>
                    <p style={{ fontSize: 13, marginTop: 4, lineHeight: 1.4, wordBreak: 'break-word' }}>
                      {post.text}
                    </p>
                  </div>
                  <button
                    type="button"
                    className="ls-btn ls-btn-red ls-btn-sm"
                    aria-label={t(language, 'deletePost')}
                    onClick={() => onDeletePost(post.id)}
                  >
                    <Trash2 size={14} />
                  </button>
                </div>
              );
            })
          )}
        </div>
      )}

      {subTab === 'export' && (
        <div>
          <div className="ls-export-row">
            <div>
              <div style={{ fontWeight: 700, fontSize: 14 }}>litesms-standalone.html</div>
              <div style={{ fontSize: 12, color: 'var(--ls-muted)' }}>
                {language === 'bn'
                  ? 'ব্রাউজারে সরাসরি চালানোর জন্য সিঙ্গেল-ফাইল HTML (localStorage)'
                  : 'Single-file standalone HTML preview using localStorage'}
              </div>
            </div>
            <a
              href="/litesms-standalone.html"
              download="litesms-standalone.html"
              className="ls-btn ls-btn-blue ls-btn-sm"
              style={{ textDecoration: 'none' }}
              onClick={() => onNotify(t(language, 'toastDownloaded'))}
            >
              <Download size={14} />
              <span>Download</span>
            </a>
          </div>

          <div className="ls-export-row">
            <div>
              <div style={{ fontWeight: 700, fontSize: 14 }}>app.py</div>
              <div style={{ fontSize: 12, color: 'var(--ls-muted)' }}>
                {language === 'bn'
                  ? 'প্রজেক্ট রুটে সংরক্ষিত Python Flask + SQLite ব্যাকএন্ড'
                  : 'Python Flask + SQLite backend saved in workspace root (/app.py)'}
              </div>
            </div>
            <span style={{ fontSize: 12, color: 'var(--ls-blue)', fontWeight: 600 }}>/app.py</span>
          </div>

          <div className="ls-export-row">
            <div>
              <div style={{ fontWeight: 700, fontSize: 14 }}>templates/index.html</div>
              <div style={{ fontSize: 12, color: 'var(--ls-muted)' }}>
                {language === 'bn'
                  ? 'Flask API-যুক্ত Pure HTML5 + Custom CSS3 + Vanilla JS'
                  : 'Pure HTML5 + custom CSS3 + Vanilla JS template for Flask'}
              </div>
            </div>
            <span style={{ fontSize: 12, color: 'var(--ls-blue)', fontWeight: 600 }}>
              /templates/index.html
            </span>
          </div>
        </div>
      )}
    </section>
  );
}
