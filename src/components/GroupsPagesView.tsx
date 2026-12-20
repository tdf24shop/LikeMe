import { useState, type FormEvent } from 'react';
import type { Community, CommunityKind, Language, User } from '../types/litesms';
import { t, type TranslationKey } from '../utils/i18n';
import {
  COMMUNITY_CATEGORIES,
  COMMUNITY_COLORS,
  formatRelativeTime,
  isSuperAdmin,
} from '../utils/store';
import { Avatar } from './Avatar';
import {
  ArrowLeft,
  Flag,
  Plus,
  Search,
  Send,
  ThumbsUp,
  Trash2,
  GroupsPagesIcon,
  VerifiedCheck,
  X,
} from './Icons';

interface GroupsPagesViewProps {
  currentUser: User;
  users: User[];
  communities: Community[];
  language: Language;
  onCreateCommunity: (input: {
    kind: CommunityKind;
    name: string;
    category: string;
    description: string;
    coverColor: string;
  }) => void;
  onToggleJoin: (communityId: string) => void;
  onAddPost: (communityId: string, text: string) => void;
  onToggleLikePost: (communityId: string, postId: string) => void;
  onDeleteCommunity: (communityId: string) => void;
  onDeletePost: (communityId: string, postId: string) => void;
}

const CATEGORY_LABEL_KEYS: Record<string, TranslationKey> = {
  community: 'catCommunity',
  tech: 'catTech',
  news: 'catNews',
  education: 'catEducation',
  business: 'catBusiness',
  sports: 'catSports',
  entertainment: 'catEntertainment',
};

export function GroupsPagesView({
  currentUser,
  users,
  communities,
  language,
  onCreateCommunity,
  onToggleJoin,
  onAddPost,
  onToggleLikePost,
  onDeleteCommunity,
  onDeletePost,
}: GroupsPagesViewProps) {
  const [filter, setFilter] = useState<'all' | 'group' | 'page' | 'joined'>('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [createKind, setCreateKind] = useState<CommunityKind | null>(null);
  const [newName, setNewName] = useState('');
  const [newCategory, setNewCategory] = useState<string>('community');
  const [newDesc, setNewDesc] = useState('');
  const [newColor, setNewColor] = useState<string>(COMMUNITY_COLORS[0]);
  const [postDraft, setPostDraft] = useState('');
  const [formError, setFormError] = useState('');

  const userMap = new Map(users.map((u) => [u.id, u]));
  const selected = communities.find((c) => c.id === selectedId) || null;
  const adminAccess = isSuperAdmin(currentUser);

  function catLabel(cat: string): string {
    const key = CATEGORY_LABEL_KEYS[cat];
    return key ? t(language, key) : cat;
  }

  function handleCreateSubmit(e: FormEvent) {
    e.preventDefault();
    if (!createKind) return;
    if (!newName.trim()) {
      setFormError(t(language, 'errRequiredFields'));
      return;
    }
    onCreateCommunity({
      kind: createKind,
      name: newName,
      category: newCategory,
      description: newDesc,
      coverColor: newColor,
    });
    setCreateKind(null);
    setNewName('');
    setNewDesc('');
    setFormError('');
  }

  function handlePostSubmit(e: FormEvent) {
    e.preventDefault();
    if (!selected || !postDraft.trim()) return;
    onAddPost(selected.id, postDraft);
    setPostDraft('');
  }

  if (selected) {
    const isMember = selected.memberIds.includes(currentUser.id);
    const isOwner = selected.ownerId === currentUser.id;
    const owner = userMap.get(selected.ownerId);

    return (
      <section className="ls-card ls-community-detail" aria-label={selected.name}>
        <div
          className="ls-community-banner"
          style={{ background: selected.coverColor }}
        >
          <button
            type="button"
            className="ls-icon-circle ls-banner-back"
            aria-label="Back"
            onClick={() => setSelectedId(null)}
          >
            <ArrowLeft size={18} />
          </button>
          <div className="ls-community-banner-badge">
            {selected.kind === 'group' ? <GroupsPagesIcon size={15} strokeWidth={2} /> : <Flag size={14} />}
            <span>
              {selected.kind === 'group'
                ? t(language, 'filterGroups')
                : t(language, 'filterPages')}
            </span>
          </div>
        </div>

        <div className="ls-community-detail-head">
          <div>
            <h2 style={{ fontSize: 20, fontWeight: 700, marginBottom: 4 }}>{selected.name}</h2>
            <div className="ls-meta-line">
              <span>{catLabel(selected.category)}</span>
              <span aria-hidden="true">·</span>
              <span className="tabular">
                {selected.memberIds.length} {t(language, 'membersLabel')}
              </span>
              {owner && (
                <>
                  <span aria-hidden="true">·</span>
                  <span>{owner.fullName}</span>
                </>
              )}
            </div>
            {selected.description && (
              <p style={{ fontSize: 14, color: 'var(--ls-ink)', marginTop: 8, lineHeight: 1.45 }}>
                {selected.description}
              </p>
            )}
          </div>

          <div className="ls-community-detail-actions">
            {!isOwner && (
              <button
                type="button"
                className={`ls-btn ls-btn-sm ${isMember ? 'ls-btn-light' : 'ls-btn-blue'}`}
                onClick={() => onToggleJoin(selected.id)}
              >
                {selected.kind === 'group'
                  ? isMember
                    ? t(language, 'joinedGroup')
                    : t(language, 'joinGroup')
                  : isMember
                    ? t(language, 'followingPage')
                    : t(language, 'followPage')}
              </button>
            )}
            {(isOwner || adminAccess) && (
              <button
                type="button"
                className="ls-btn ls-btn-red ls-btn-sm"
                onClick={() => {
                  onDeleteCommunity(selected.id);
                  setSelectedId(null);
                }}
              >
                <Trash2 size={14} />
                <span>{t(language, 'communityDelete')}</span>
              </button>
            )}
          </div>
        </div>

        <form className="ls-community-composer" onSubmit={handlePostSubmit}>
          <Avatar user={currentUser} size={36} />
          <input
            type="text"
            className="ls-input"
            placeholder={t(language, 'communityPostPlaceholder')}
            value={postDraft}
            onChange={(e) => setPostDraft(e.target.value)}
          />
          <button
            type="submit"
            className="ls-btn ls-btn-blue ls-btn-sm"
            aria-label={t(language, 'postButton')}
          >
            <Send size={15} />
          </button>
        </form>

        <div className="ls-community-posts">
          {selected.posts.length === 0 ? (
            <div className="ls-empty">{t(language, 'noPosts')}</div>
          ) : (
            selected.posts.map((post) => {
              const author = userMap.get(post.authorId);
              const liked = post.likedBy.includes(currentUser.id);
              const canDel = adminAccess || isOwner || post.authorId === currentUser.id;
              return (
                <article key={post.id} className="ls-community-post-card">
                  <div className="ls-post-head">
                    <Avatar user={author || currentUser} size={36} />
                    <div style={{ flex: 1, minWidth: 0 }}>
                      <div className="ls-post-name">
                        <span>{author?.fullName || 'Member'}</span>
                        {author?.isVerified && <VerifiedCheck size={13} />}
                      </div>
                      <div className="ls-meta-line">
                        {formatRelativeTime(post.createdAt, language)}
                      </div>
                    </div>
                    {canDel && (
                      <button
                        type="button"
                        className="ls-icon-circle"
                        style={{ width: 32, height: 32, color: 'var(--ls-red)' }}
                        aria-label={t(language, 'deletePost')}
                        onClick={() => onDeletePost(selected.id, post.id)}
                      >
                        <Trash2 size={15} />
                      </button>
                    )}
                  </div>
                  <p style={{ fontSize: 14.5, lineHeight: 1.5, marginTop: 8, whiteSpace: 'pre-wrap' }}>
                    {post.text}
                  </p>
                  <div style={{ marginTop: 10 }}>
                    <button
                      type="button"
                      className={`ls-btn ls-btn-sm ${liked ? 'ls-btn-blue' : 'ls-btn-light'}`}
                      onClick={() => onToggleLikePost(selected.id, post.id)}
                    >
                      <ThumbsUp size={14} />
                      <span className="tabular">{post.likedBy.length}</span>
                    </button>
                  </div>
                </article>
              );
            })
          )}
        </div>
      </section>
    );
  }

  const q = searchQuery.trim().toLowerCase();
  const visible = communities.filter((c) => {
    if (filter === 'group' && c.kind !== 'group') return false;
    if (filter === 'page' && c.kind !== 'page') return false;
    if (filter === 'joined' && !c.memberIds.includes(currentUser.id)) return false;
    if (!q) return true;
    return (
      c.name.toLowerCase().includes(q) ||
      c.description.toLowerCase().includes(q) ||
      c.category.toLowerCase().includes(q)
    );
  });

  return (
    <section className="ls-card" aria-label={t(language, 'groupsTitle')}>
      <div className="ls-card-header" style={{ flexWrap: 'wrap', gap: 10 }}>
        <h2 className="ls-card-title">{t(language, 'groupsTitle')}</h2>
        <div style={{ display: 'flex', gap: 8 }}>
          <button
            type="button"
            className="ls-btn ls-btn-blue ls-btn-sm"
            onClick={() => {
              setCreateKind('group');
              setFormError('');
            }}
          >
            <Plus size={14} />
            <span>{t(language, 'createGroupBtn')}</span>
          </button>
          <button
            type="button"
            className="ls-btn ls-btn-green ls-btn-sm"
            onClick={() => {
              setCreateKind('page');
              setFormError('');
            }}
          >
            <Flag size={14} />
            <span>{t(language, 'createPageBtn')}</span>
          </button>
        </div>
      </div>

      <div style={{ padding: '12px 14px 0' }}>
        <div className="ls-search-wrap">
          <Search size={16} className="ls-search-icon" />
          <label htmlFor="community-search" className="sr-only">
            {t(language, 'searchCommunitiesPlaceholder')}
          </label>
          <input
            id="community-search"
            type="search"
            className="ls-search-input"
            style={{ background: 'var(--ls-bg)' }}
            placeholder={t(language, 'searchCommunitiesPlaceholder')}
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
          />
        </div>
      </div>

      <div className="ls-segmented" role="tablist" style={{ marginTop: 10 }}>
        {(['all', 'group', 'page', 'joined'] as const).map((key) => {
          const labelKey: Record<typeof key, TranslationKey> = {
            all: 'filterAllCommunities',
            group: 'filterGroups',
            page: 'filterPages',
            joined: 'filterJoined',
          };
          return (
            <button
              key={key}
              type="button"
              role="tab"
              aria-selected={filter === key}
              className={`ls-seg-btn ${filter === key ? 'active' : ''}`}
              onClick={() => setFilter(key)}
            >
              {t(language, labelKey[key])}
            </button>
          );
        })}
      </div>

      {visible.length === 0 ? (
        <div className="ls-empty">{t(language, 'communityEmpty')}</div>
      ) : (
        <div className="ls-community-grid">
          {visible.map((c) => {
            const isMember = c.memberIds.includes(currentUser.id);
            const isOwner = c.ownerId === currentUser.id;
            return (
              <div key={c.id} className="ls-community-card">
                <button
                  type="button"
                  className="ls-community-card-cover"
                  style={{ background: c.coverColor }}
                  onClick={() => setSelectedId(c.id)}
                >
                  <span className="ls-community-kind-tag">
                    {c.kind === 'group' ? <GroupsPagesIcon size={13} strokeWidth={2} /> : <Flag size={12} />}
                    <span>
                      {c.kind === 'group'
                        ? t(language, 'filterGroups')
                        : t(language, 'filterPages')}
                    </span>
                  </span>
                </button>
                <div className="ls-community-card-body">
                  <button
                    type="button"
                    className="ls-community-card-title"
                    onClick={() => setSelectedId(c.id)}
                  >
                    {c.name}
                  </button>
                  <div className="ls-meta-line">
                    <span>{catLabel(c.category)}</span>
                    <span aria-hidden="true">·</span>
                    <span className="tabular">
                      {c.memberIds.length} {t(language, 'membersLabel')}
                    </span>
                  </div>
                  {c.description && (
                    <p className="ls-community-card-desc">{c.description}</p>
                  )}
                  <div style={{ display: 'flex', gap: 8, marginTop: 10 }}>
                    {!isOwner && (
                      <button
                        type="button"
                        className={`ls-btn ls-btn-sm ${isMember ? 'ls-btn-light' : 'ls-btn-blue'}`}
                        style={{ flex: 1 }}
                        onClick={() => onToggleJoin(c.id)}
                      >
                        {c.kind === 'group'
                          ? isMember
                            ? t(language, 'joinedGroup')
                            : t(language, 'joinGroup')
                          : isMember
                            ? t(language, 'followingPage')
                            : t(language, 'followPage')}
                      </button>
                    )}
                    <button
                      type="button"
                      className="ls-btn ls-btn-light ls-btn-sm"
                      style={{ flex: isOwner ? 1 : undefined }}
                      onClick={() => setSelectedId(c.id)}
                    >
                      {t(language, 'tabFeed')}
                    </button>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {createKind && (
        <div
          className="ls-modal-backdrop"
          role="dialog"
          aria-modal="true"
          aria-label={
            createKind === 'group'
              ? t(language, 'createGroupTitle')
              : t(language, 'createPageTitle')
          }
        >
          <div className="ls-modal">
            <div className="ls-modal-header">
              <h3 className="ls-modal-title">
                {createKind === 'group'
                  ? t(language, 'createGroupTitle')
                  : t(language, 'createPageTitle')}
              </h3>
              <button
                type="button"
                className="ls-icon-circle"
                aria-label={t(language, 'cancel')}
                onClick={() => setCreateKind(null)}
              >
                <X size={18} />
              </button>
            </div>
            <form className="ls-modal-body" onSubmit={handleCreateSubmit}>
              {formError && <div className="ls-error-box">{formError}</div>}
              <div>
                <label htmlFor="comm-name" className="ls-field-label">
                  {t(language, 'communityNameLabel')}
                </label>
                <input
                  id="comm-name"
                  type="text"
                  className="ls-input"
                  placeholder={t(language, 'communityNamePlaceholder')}
                  value={newName}
                  onChange={(e) => setNewName(e.target.value)}
                  autoFocus
                />
              </div>
              <div>
                <label htmlFor="comm-cat" className="ls-field-label">
                  {t(language, 'communityCategoryLabel')}
                </label>
                <select
                  id="comm-cat"
                  className="ls-select"
                  value={newCategory}
                  onChange={(e) => setNewCategory(e.target.value)}
                >
                  {COMMUNITY_CATEGORIES.map((cat) => (
                    <option key={cat} value={cat}>
                      {catLabel(cat)}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label htmlFor="comm-desc" className="ls-field-label">
                  {t(language, 'communityDescLabel')}
                </label>
                <textarea
                  id="comm-desc"
                  className="ls-textarea"
                  rows={3}
                  placeholder={t(language, 'communityDescPlaceholder')}
                  value={newDesc}
                  onChange={(e) => setNewDesc(e.target.value)}
                />
              </div>
              <div>
                <div className="ls-field-label">{t(language, 'bgStyleLabel')}</div>
                <div className="ls-color-swatches">
                  {COMMUNITY_COLORS.map((col) => (
                    <button
                      key={col}
                      type="button"
                      className={`ls-swatch ${newColor === col ? 'active' : ''}`}
                      style={{ background: col }}
                      aria-label="Cover theme"
                      onClick={() => setNewColor(col)}
                    />
                  ))}
                </div>
              </div>
              <div style={{ display: 'flex', gap: 10 }}>
                <button
                  type="button"
                  className="ls-btn ls-btn-light"
                  style={{ flex: 1 }}
                  onClick={() => setCreateKind(null)}
                >
                  {t(language, 'cancel')}
                </button>
                <button
                  type="submit"
                  className={`ls-btn ${createKind === 'group' ? 'ls-btn-blue' : 'ls-btn-green'}`}
                  style={{ flex: 1 }}
                >
                  {createKind === 'group'
                    ? t(language, 'createGroupBtn')
                    : t(language, 'createPageBtn')}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </section>
  );
}
